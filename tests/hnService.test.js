import { describe, it, expect, vi } from 'vitest';
import { createHnService, createHttpClient, normalizeStory } from '../js/services/hnService.js';
import { API_BASE_URL, REQUEST_TIMEOUT_MS, HN_DISCUSSION_URL } from '../js/config.js';

// Preparo una news di esempio con la stessa forma di quelle restituite dall'API
const rawStory = {
  id: 1,
  type: 'story',
  title: '  Una news di prova  ',
  url: 'https://example.com/articolo',
  time: 1627279200,
};

// Creo un client HTTP finto: decido io cosa risponde, senza usare internet
function createFakeClient(getImplementation) {
  return { get: vi.fn(getImplementation) };
}

describe('createHttpClient', () => {
  it('imposta indirizzo base e timeout presi da config.js', () => {
    const client = createHttpClient();

    expect(client.defaults.baseURL).toBe(API_BASE_URL);
    expect(client.defaults.timeout).toBe(REQUEST_TIMEOUT_MS);
  });
});

describe('normalizeStory', () => {
  it('tiene solo i campi che mi servono e pulisce il titolo', () => {
    expect(normalizeStory(rawStory)).toEqual({
      id: 1,
      title: 'Una news di prova',
      url: 'https://example.com/articolo',
      time: 1627279200,
    });
  });

  it('restituisce una news congelata, che non si può modificare', () => {
    expect(Object.isFrozen(normalizeStory(rawStory))).toBe(true);
  });

  it('usa il link alla discussione se la news non ha un link esterno', () => {
    const story = normalizeStory({ ...rawStory, url: undefined });

    expect(story.url).toBe(`${HN_DISCUSSION_URL}1`);
  });

  it('usa il link alla discussione se il link esterno non è sicuro', () => {
    const story = normalizeStory({ ...rawStory, url: 'javascript:alert(1)' });

    expect(story.url).toBe(`${HN_DISCUSSION_URL}1`);
  });

  // Verifico che le news da non mostrare vengano sempre scartate
  it.each([
    ['null', null],
    ['una news cancellata', { ...rawStory, deleted: true }],
    ['una news rimossa dai moderatori', { ...rawStory, dead: true }],
    ['una news senza titolo', { ...rawStory, title: undefined }],
    ['una news con titolo vuoto', { ...rawStory, title: '   ' }],
    ['una news con ID non valido', { ...rawStory, id: 'abc' }],
  ])('restituisce null per %s', (_label, item) => {
    expect(normalizeStory(item)).toBeNull();
  });
});

describe('createHnService', () => {
  it('si crea anche senza parametri, usando il client HTTP predefinito', () => {
    const service = createHnService();

    expect(typeof service.getNewStoryIds).toBe('function');
    expect(typeof service.getStory).toBe('function');
    expect(typeof service.getStoriesByIds).toBe('function');
  });

  describe('getNewStoryIds', () => {
    it("chiama l'endpoint newstories e restituisce gli ID", async () => {
      const httpClient = createFakeClient(async () => ({ data: [3, 2, 1] }));
      const service = createHnService({ httpClient });

      await expect(service.getNewStoryIds()).resolves.toEqual([3, 2, 1]);
      expect(httpClient.get).toHaveBeenCalledWith('/newstories.json');
    });

    it('scarta gli ID non validi presenti nella lista', async () => {
      const httpClient = createFakeClient(async () => ({ data: [3, null, 'abc', -1, 1.5, 2] }));
      const service = createHnService({ httpClient });

      await expect(service.getNewStoryIds()).resolves.toEqual([3, 2]);
    });

    it("lancia un errore se l'API non restituisce una lista", async () => {
      const httpClient = createFakeClient(async () => ({ data: null }));
      const service = createHnService({ httpClient });

      await expect(service.getNewStoryIds()).rejects.toThrow(
        'La lista delle news ricevuta non è valida',
      );
    });

    it('lancia un errore chiaro se la rete non risponde, conservando la causa', async () => {
      const networkError = new Error('Network Error');
      const httpClient = createFakeClient(async () => {
        throw networkError;
      });
      const service = createHnService({ httpClient });

      await expect(service.getNewStoryIds()).rejects.toMatchObject({
        message: 'Impossibile caricare la lista delle news',
        cause: networkError,
      });
    });
  });

  describe('getStory', () => {
    it("chiama l'endpoint di dettaglio e restituisce la news pulita", async () => {
      const httpClient = createFakeClient(async () => ({ data: rawStory }));
      const service = createHnService({ httpClient });

      const story = await service.getStory(1);

      expect(httpClient.get).toHaveBeenCalledWith('/item/1.json');
      expect(story.title).toBe('Una news di prova');
    });

    it('restituisce null se la news è stata cancellata', async () => {
      const httpClient = createFakeClient(async () => ({ data: { ...rawStory, deleted: true } }));
      const service = createHnService({ httpClient });

      await expect(service.getStory(1)).resolves.toBeNull();
    });

    it('rifiuta un ID non valido senza fare richieste', async () => {
      const httpClient = createFakeClient(async () => ({ data: rawStory }));
      const service = createHnService({ httpClient });

      await expect(service.getStory('abc')).rejects.toThrow(TypeError);
      expect(httpClient.get).not.toHaveBeenCalled();
    });

    it('usa la cache: la stessa news viene scaricata una sola volta', async () => {
      const httpClient = createFakeClient(async () => ({ data: rawStory }));
      const service = createHnService({ httpClient });

      await service.getStory(1);
      await service.getStory(1);

      expect(httpClient.get).toHaveBeenCalledTimes(1);
    });

    it('unisce due richieste contemporanee per la stessa news in una sola', async () => {
      const httpClient = createFakeClient(async () => ({ data: rawStory }));
      const service = createHnService({ httpClient });

      await Promise.all([service.getStory(1), service.getStory(1)]);

      expect(httpClient.get).toHaveBeenCalledTimes(1);
    });

    it('toglie dalla cache una richiesta fallita, così posso riprovare', async () => {
      const httpClient = createFakeClient();
      httpClient.get
        .mockRejectedValueOnce(new Error('Timeout'))
        .mockResolvedValueOnce({ data: rawStory });
      const service = createHnService({ httpClient });

      await expect(service.getStory(1)).rejects.toThrow('Timeout');
      await expect(service.getStory(1)).resolves.toMatchObject({ id: 1 });
      expect(httpClient.get).toHaveBeenCalledTimes(2);
    });
  });

  describe('getStoriesByIds', () => {
    it("restituisce le news nell'ordine degli ID, scartando quelle nulle e contando gli errori", async () => {
      const httpClient = createFakeClient(async (path) => {
        if (path === '/item/1.json') return { data: { ...rawStory, id: 1 } };
        if (path === '/item/2.json') return { data: null };
        if (path === '/item/3.json') throw new Error('Timeout');
        return { data: { ...rawStory, id: 4 } };
      });
      const service = createHnService({ httpClient });

      const { stories, failedCount } = await service.getStoriesByIds([4, 1, 2, 3]);

      expect(stories.map((story) => story.id)).toEqual([4, 1]);
      expect(failedCount).toBe(1);
    });

    it('lancia un errore se non riceve una lista di ID', async () => {
      const service = createHnService({ httpClient: createFakeClient() });

      await expect(service.getStoriesByIds('1,2,3')).rejects.toThrow(TypeError);
    });
  });
});
