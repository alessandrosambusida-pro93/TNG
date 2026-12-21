import { describe, it, expect, vi } from 'vitest';
import { createNewsController, PAGE_LOAD_ERROR } from '../js/controllers/newsController.js';

// Creo una news finta partendo dal suo ID
const fakeStory = (id) => ({ id, title: `News ${id}`, url: 'https://example.com/', time: 0 });

// Creo un service finto con una lista di ID: ogni news richiesta arriva senza errori
function createFakeService(ids = [1, 2, 3, 4, 5]) {
  return {
    getNewStoryIds: vi.fn(async () => ids),
    getStoriesByIds: vi.fn(async (pageIds) => ({
      stories: pageIds.map(fakeStory),
      failedCount: 0,
    })),
  };
}

describe('createNewsController', () => {
  describe('validazione dei parametri', () => {
    it.each([
      ['nessun parametro', undefined],
      ['nessun service', {}],
      ['un service senza funzioni', { service: {} }],
    ])('lancia un errore se riceve %s', (_label, options) => {
      expect(() => createNewsController(options)).toThrow(TypeError);
    });

    it.each([0, -1, 2.5, '10'])('lancia un errore se le news per pagina sono %s', (pageSize) => {
      expect(() => createNewsController({ service: createFakeService(), pageSize })).toThrow(
        TypeError,
      );
    });
  });

  describe('paginazione', () => {
    it('prima del primo caricamento indica che ci sono news da caricare', () => {
      const controller = createNewsController({ service: createFakeService() });

      expect(controller.hasMore()).toBe(true);
      expect(controller.isLoading()).toBe(false);
    });

    it('al primo caricamento scarica la lista degli ID e la prima pagina', async () => {
      const service = createFakeService();
      const controller = createNewsController({ service, pageSize: 2 });

      const result = await controller.loadNextPage();

      expect(service.getNewStoryIds).toHaveBeenCalledTimes(1);
      expect(service.getStoriesByIds).toHaveBeenCalledWith([1, 2]);
      expect(result).toEqual({
        stories: [fakeStory(1), fakeStory(2)],
        failedCount: 0,
        hasMore: true,
      });
    });

    it('ai caricamenti successivi usa gli ID seguenti senza riscaricare la lista', async () => {
      const service = createFakeService();
      const controller = createNewsController({ service, pageSize: 2 });

      await controller.loadNextPage();
      await controller.loadNextPage();

      expect(service.getNewStoryIds).toHaveBeenCalledTimes(1);
      expect(service.getStoriesByIds).toHaveBeenLastCalledWith([3, 4]);
    });

    it("all'ultima pagina carica gli ID rimasti e indica che le news sono finite", async () => {
      const service = createFakeService();
      const controller = createNewsController({ service, pageSize: 2 });

      await controller.loadNextPage();
      await controller.loadNextPage();
      const lastPage = await controller.loadNextPage();

      expect(service.getStoriesByIds).toHaveBeenLastCalledWith([5]);
      expect(lastPage.hasMore).toBe(false);
      expect(controller.hasMore()).toBe(false);
    });

    it('quando le news sono finite non fa altre richieste', async () => {
      const service = createFakeService([1]);
      const controller = createNewsController({ service, pageSize: 2 });

      await controller.loadNextPage();
      const result = await controller.loadNextPage();

      expect(result).toEqual({ stories: [], failedCount: 0, hasMore: false });
      expect(service.getStoriesByIds).toHaveBeenCalledTimes(1);
    });

    it('gestisce una lista di ID vuota senza errori', async () => {
      const service = createFakeService([]);
      const controller = createNewsController({ service });

      const result = await controller.loadNextPage();

      expect(result).toEqual({ stories: [], failedCount: 0, hasMore: false });
    });

    it('usa 10 news per pagina se non indico un valore diverso', async () => {
      const ids = Array.from({ length: 25 }, (_, index) => index + 1);
      const service = createFakeService(ids);
      const controller = createNewsController({ service });

      await controller.loadNextPage();

      expect(service.getStoriesByIds).toHaveBeenCalledWith(ids.slice(0, 10));
    });
  });

  describe('protezione dai clic ripetuti', () => {
    it('ignora un secondo caricamento mentre il primo è ancora in corso', async () => {
      const service = createFakeService();
      const controller = createNewsController({ service, pageSize: 2 });

      const firstLoad = controller.loadNextPage();
      const secondLoad = controller.loadNextPage();

      expect(controller.isLoading()).toBe(true);
      await expect(secondLoad).resolves.toBeNull();
      await firstLoad;

      expect(service.getStoriesByIds).toHaveBeenCalledTimes(1);
      expect(controller.isLoading()).toBe(false);
    });
  });

  describe('gestione degli errori', () => {
    it('se la lista degli ID non arriva, la riscarica al tentativo successivo', async () => {
      const service = createFakeService();
      service.getNewStoryIds.mockRejectedValueOnce(new Error('Rete assente'));
      const controller = createNewsController({ service, pageSize: 2 });

      await expect(controller.loadNextPage()).rejects.toThrow('Rete assente');
      expect(controller.isLoading()).toBe(false);

      const result = await controller.loadNextPage();

      expect(service.getNewStoryIds).toHaveBeenCalledTimes(2);
      expect(result.stories).toHaveLength(2);
    });

    it('se tutte le news della pagina falliscono, non avanza e riprova le stesse', async () => {
      const service = createFakeService();
      service.getStoriesByIds.mockResolvedValueOnce({ stories: [], failedCount: 2 });
      const controller = createNewsController({ service, pageSize: 2 });

      await expect(controller.loadNextPage()).rejects.toThrow(PAGE_LOAD_ERROR);
      await controller.loadNextPage();

      expect(service.getStoriesByIds).toHaveBeenNthCalledWith(1, [1, 2]);
      expect(service.getStoriesByIds).toHaveBeenNthCalledWith(2, [1, 2]);
    });

    it('se solo alcune news falliscono, mostra le altre e va avanti', async () => {
      const service = createFakeService();
      service.getStoriesByIds.mockResolvedValueOnce({ stories: [fakeStory(1)], failedCount: 1 });
      const controller = createNewsController({ service, pageSize: 2 });

      const result = await controller.loadNextPage();
      await controller.loadNextPage();

      expect(result).toEqual({ stories: [fakeStory(1)], failedCount: 1, hasMore: true });
      expect(service.getStoriesByIds).toHaveBeenLastCalledWith([3, 4]);
    });
  });
});
