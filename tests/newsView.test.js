// @vitest-environment jsdom
// Eseguo questo file in jsdom, un browser simulato: la view ha bisogno del DOM

import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  createNewsView,
  BUTTON_LABELS,
  STATUS_MESSAGES,
  NEW_TAB_HINT,
} from '../js/views/newsView.js';
import { formatUnixTime, DATE_NOT_AVAILABLE } from '../js/utils/formatDate.js';

// Creo una news di esempio con la stessa forma di quelle restituite dal service
const fakeStory = (id, overrides = {}) => ({
  id,
  title: `News ${id}`,
  url: `https://example.com/${id}`,
  time: 1627279200,
  ...overrides,
});

describe('createNewsView', () => {
  let list;
  let status;
  let button;
  let view;

  // Prima di ogni test ricreo la stessa struttura di index.html, così ogni test parte da zero
  beforeEach(() => {
    document.body.innerHTML = `
      <ul id="news-list"></ul>
      <p id="news-status" role="status" aria-live="polite"></p>
      <button id="load-more" type="button" hidden>Load more</button>
    `;
    list = document.querySelector('#news-list');
    status = document.querySelector('#news-status');
    button = document.querySelector('#load-more');
    view = createNewsView({ list, status, button });
  });

  describe('validazione dei parametri', () => {
    it.each([
      ['nessun parametro', undefined],
      ['nessun elemento', {}],
      ['un pulsante mancante', () => ({ list, status })],
      ['un elemento che non è un pulsante', () => ({ list, status, button: status })],
    ])('lancia un errore se riceve %s', (_label, options) => {
      const resolvedOptions = typeof options === 'function' ? options() : options;

      expect(() => createNewsView(resolvedOptions)).toThrow(TypeError);
    });
  });

  describe('appendStories', () => {
    it('aggiunge una voce per ogni news e restituisce quante ne ha aggiunte', () => {
      const added = view.appendStories([fakeStory(1), fakeStory(2)]);

      expect(added).toBe(2);
      expect(list.querySelectorAll('li')).toHaveLength(2);
    });

    it('aggiunge le nuove news in fondo, senza cancellare quelle già presenti', () => {
      view.appendStories([fakeStory(1)]);
      view.appendStories([fakeStory(2)]);

      const titles = [...list.querySelectorAll('.news__title')].map((title) => title.textContent);
      expect(titles).toEqual(['News 1', 'News 2']);
    });

    it('crea un link sicuro che si apre in una nuova scheda', () => {
      view.appendStories([fakeStory(1)]);
      const link = list.querySelector('a');

      expect(link.href).toBe('https://example.com/1');
      expect(link.target).toBe('_blank');
      expect(link.rel).toBe('noopener noreferrer');
    });

    it('mostra il titolo come testo, senza eseguire eventuale HTML', () => {
      const maliciousTitle = '<img src=x onerror="alert(1)">Titolo';
      view.appendStories([fakeStory(1, { title: maliciousTitle })]);

      const link = list.querySelector('a');
      expect(link.querySelector('.news__title').textContent).toBe(maliciousTitle);
      expect(link.querySelector('img')).toBeNull();
    });

    it('aggiunge al link un avviso per i lettori di schermo, nascosto alla vista', () => {
      view.appendStories([fakeStory(1)]);
      const hint = list.querySelector('a .visually-hidden');

      expect(hint.textContent).toBe(NEW_TAB_HINT);
      expect(list.querySelector('a').textContent).toBe(`News 1${NEW_TAB_HINT}`);
    });

    it('mostra la data leggibile e la data standard nel tag time', () => {
      view.appendStories([fakeStory(1)]);
      const time = list.querySelector('time');

      expect(time.textContent).toBe(formatUnixTime(1627279200));
      expect(time.dateTime).toBe('2021-07-26T06:00:00.000Z');
    });

    it('non aggiunge la data standard se la data non è valida', () => {
      view.appendStories([fakeStory(1, { time: undefined })]);
      const time = list.querySelector('time');

      expect(time.textContent).toBe(DATE_NOT_AVAILABLE);
      expect(time.hasAttribute('datetime')).toBe(false);
    });

    it('gestisce una lista vuota senza errori', () => {
      expect(view.appendStories([])).toBe(0);
      expect(list.children).toHaveLength(0);
    });
  });

  describe('renderState', () => {
    it('durante il caricamento disabilita il pulsante e mostra il messaggio di attesa', () => {
      view.renderState({ isLoading: true, hasMore: true });

      expect(button.hidden).toBe(false);
      expect(button.disabled).toBe(true);
      expect(button.textContent).toBe(BUTTON_LABELS.loading);
      expect(status.textContent).toBe(STATUS_MESSAGES.loading);
      expect(list.getAttribute('aria-busy')).toBe('true');
    });

    it('dopo il caricamento riattiva il pulsante e svuota il messaggio', () => {
      view.renderState({ isLoading: true });
      view.renderState({ isLoading: false, hasMore: true });

      expect(button.disabled).toBe(false);
      expect(button.textContent).toBe(BUTTON_LABELS.loadMore);
      expect(status.textContent).toBe('');
      expect(list.getAttribute('aria-busy')).toBe('false');
    });

    it('in caso di errore mostra il messaggio e trasforma il pulsante in "Riprova"', () => {
      view.renderState({ hasMore: true, errorMessage: 'Errore di rete' });

      expect(status.textContent).toBe('Errore di rete');
      expect(status.classList.contains('news__status--error')).toBe(true);
      expect(button.textContent).toBe(BUTTON_LABELS.retry);
      expect(button.hidden).toBe(false);
    });

    it('mostra "Riprova" anche se l\'errore arriva quando le news sono finite', () => {
      view.renderState({ hasMore: false, errorMessage: 'Errore di rete' });

      expect(button.hidden).toBe(false);
    });

    it("toglie lo stile di errore quando l'errore è risolto", () => {
      view.renderState({ errorMessage: 'Errore di rete' });
      view.renderState({ hasMore: true });

      expect(status.classList.contains('news__status--error')).toBe(false);
    });

    it.each([
      [1, '1 news non è stata caricata.'],
      [3, '3 news non sono state caricate.'],
    ])('avvisa se %i news non sono state caricate', (failedCount, expectedMessage) => {
      view.renderState({ hasMore: true, failedCount });

      expect(status.textContent).toBe(expectedMessage);
    });

    it('quando le news sono finite nasconde il pulsante e lo comunica', () => {
      view.renderState({ hasMore: false });

      expect(button.hidden).toBe(true);
      expect(status.textContent).toBe(STATUS_MESSAGES.noMoreNews);
    });

    it('usa valori predefiniti se riceve uno stato vuoto', () => {
      view.renderState({});

      expect(button.hidden).toBe(false);
      expect(button.textContent).toBe(BUTTON_LABELS.loadMore);
    });
  });

  describe('onLoadMore', () => {
    it('chiama la funzione a ogni clic sul pulsante', () => {
      const handler = vi.fn();
      view.onLoadMore(handler);

      button.click();
      button.click();

      expect(handler).toHaveBeenCalledTimes(2);
    });

    it('restituisce una funzione che scollega il clic', () => {
      const handler = vi.fn();
      const unsubscribe = view.onLoadMore(handler);

      unsubscribe();
      button.click();

      expect(handler).not.toHaveBeenCalled();
    });

    it('lancia un errore se non riceve una funzione', () => {
      expect(() => view.onLoadMore('non sono una funzione')).toThrow(TypeError);
    });
  });
});
