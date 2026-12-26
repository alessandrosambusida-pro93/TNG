import { describe, it, expect, vi } from 'vitest';
import { createApp, LOAD_ERROR_MESSAGE } from '../js/app.js';

// Creo una news finta partendo dal suo ID
const fakeStory = (id) => ({ id, title: `News ${id}`, url: 'https://example.com/', time: 0 });

// Creo un controller finto: di base restituisce due news e indica che ce ne sono altre
function createFakeController() {
  return {
    loadNextPage: vi.fn(async () => ({
      stories: [fakeStory(1), fakeStory(2)],
      failedCount: 0,
      hasMore: true,
    })),
    hasMore: vi.fn(() => true),
    isLoading: vi.fn(() => false),
  };
}

// Creo una view finta che registra tutte le chiamate senza toccare nessuna pagina
function createFakeView() {
  return {
    appendStories: vi.fn(),
    renderState: vi.fn(),
    onLoadMore: vi.fn(() => () => {}),
  };
}

// Creo un registro finto degli errori, così l'output dei test resta pulito
const createFakeLogger = () => ({ error: vi.fn() });

// Preparo un'applicazione completa con controller, view e registro finti
function setup() {
  const controller = createFakeController();
  const view = createFakeView();
  const logger = createFakeLogger();
  const app = createApp({ controller, view, logger });

  return { controller, view, logger, app };
}

describe('createApp', () => {
  describe('validazione dei parametri', () => {
    it.each([
      ['nessun parametro', undefined],
      ['nessun controller', { view: createFakeView() }],
      ['un controller senza funzioni', { controller: {}, view: createFakeView() }],
      ['nessuna view', { controller: createFakeController() }],
      ['una view senza funzioni', { controller: createFakeController(), view: {} }],
    ])('lancia un errore se riceve %s', (_label, options) => {
      expect(() => createApp(options)).toThrow(TypeError);
    });

    it('si crea usando la console come registro predefinito', () => {
      const app = createApp({ controller: createFakeController(), view: createFakeView() });

      expect(typeof app.start).toBe('function');
    });
  });

  describe('start', () => {
    it('collega il pulsante e carica subito la prima pagina', async () => {
      const { controller, view, app } = setup();

      await app.start();

      expect(view.onLoadMore).toHaveBeenCalledTimes(1);
      expect(controller.loadNextPage).toHaveBeenCalledTimes(1);
      expect(view.appendStories).toHaveBeenCalledWith([fakeStory(1), fakeStory(2)]);
    });

    it('se viene chiamato due volte, non collega il pulsante una seconda volta', async () => {
      const { controller, view, app } = setup();

      await app.start();
      await app.start();

      expect(view.onLoadMore).toHaveBeenCalledTimes(1);
      expect(controller.loadNextPage).toHaveBeenCalledTimes(1);
    });

    it('al clic sul pulsante carica la pagina successiva', async () => {
      const { controller, view, app } = setup();

      await app.start();
      // Recupero la funzione che l'applicazione ha collegato al pulsante e la eseguo come un clic
      const clickHandler = view.onLoadMore.mock.calls[0][0];
      await clickHandler();

      expect(controller.loadNextPage).toHaveBeenCalledTimes(2);
    });
  });

  describe('loadPage', () => {
    it('mostra lo stato di caricamento prima di chiedere le news', async () => {
      const { view, app } = setup();

      await app.loadPage();

      expect(view.renderState).toHaveBeenNthCalledWith(1, { isLoading: true, hasMore: true });
    });

    it('dopo il caricamento passa alla view news, news fallite e disponibilità di altre news', async () => {
      const { controller, view, app } = setup();
      controller.loadNextPage.mockResolvedValueOnce({
        stories: [fakeStory(3)],
        failedCount: 1,
        hasMore: false,
      });

      await app.loadPage();

      expect(view.appendStories).toHaveBeenCalledWith([fakeStory(3)]);
      expect(view.renderState).toHaveBeenLastCalledWith({
        isLoading: false,
        hasMore: false,
        failedCount: 1,
      });
    });

    it('non fa nulla se un caricamento è già in corso', async () => {
      const { controller, view, app } = setup();
      controller.isLoading.mockReturnValue(true);

      await app.loadPage();

      expect(controller.loadNextPage).not.toHaveBeenCalled();
      expect(view.renderState).not.toHaveBeenCalled();
    });

    it('non aggiunge news se il controller ignora la richiesta', async () => {
      const { controller, view, app } = setup();
      controller.loadNextPage.mockResolvedValueOnce(null);

      await app.loadPage();

      expect(view.appendStories).not.toHaveBeenCalled();
      expect(view.renderState).toHaveBeenCalledTimes(1);
    });
  });

  describe('gestione degli errori', () => {
    it("registra l'errore tecnico e mostra all'utente il messaggio unico con Riprova", async () => {
      const { controller, view, logger, app } = setup();
      const networkError = new Error('Network Error');
      controller.loadNextPage.mockRejectedValueOnce(networkError);

      await app.loadPage();

      expect(logger.error).toHaveBeenCalledWith(
        'Errore durante il caricamento delle news:',
        networkError,
      );
      expect(view.renderState).toHaveBeenLastCalledWith({
        isLoading: false,
        hasMore: true,
        errorMessage: LOAD_ERROR_MESSAGE,
      });
      expect(view.appendStories).not.toHaveBeenCalled();
    });

    it("dopo un errore, un nuovo tentativo riuscito toglie il messaggio d'errore", async () => {
      const { controller, view, app } = setup();
      controller.loadNextPage.mockRejectedValueOnce(new Error('Timeout'));

      await app.start();
      const clickHandler = view.onLoadMore.mock.calls[0][0];
      await clickHandler();

      expect(view.appendStories).toHaveBeenCalledTimes(1);
      expect(view.renderState).toHaveBeenLastCalledWith({
        isLoading: false,
        hasMore: true,
        failedCount: 0,
      });
    });
  });
});
