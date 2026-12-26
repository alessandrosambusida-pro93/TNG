import { PAGE_LOAD_ERROR } from './controllers/newsController.js';

// Questo modulo collega controller e view: decide cosa mostrare prima, durante e dopo ogni caricamento.
// Non chiama l'API e non crea elementi della pagina: coordina soltanto gli altri moduli.

// Uso un unico messaggio per qualsiasi errore di caricamento, preso dal controller
export const LOAD_ERROR_MESSAGE = PAGE_LOAD_ERROR;

// Creo l'applicazione ricevendo dall'esterno controller, view e il registro degli errori:
// nell'app uso la console del browser, nei test un registro finto per tenere pulito l'output.
export function createApp({ controller, view, logger = console } = {}) {
  // Controllo subito di aver ricevuto un controller con le funzioni che mi servono
  if (
    !controller ||
    typeof controller.loadNextPage !== 'function' ||
    typeof controller.hasMore !== 'function' ||
    typeof controller.isLoading !== 'function'
  ) {
    throw new TypeError("L'applicazione richiede un controller valido");
  }

  // Controllo subito di aver ricevuto una view con le funzioni che mi servono
  if (
    !view ||
    typeof view.appendStories !== 'function' ||
    typeof view.renderState !== 'function' ||
    typeof view.onLoadMore !== 'function'
  ) {
    throw new TypeError("L'applicazione richiede una view valida");
  }

  // Ricordo se l'applicazione è già partita e la promessa del primo caricamento
  let firstLoad = null;

  // Carico la pagina successiva di news e aggiorno la view in ogni fase
  async function loadPage() {
    // Se un caricamento è già in corso, non faccio nulla: la pagina mostra già lo stato di attesa
    if (controller.isLoading()) {
      return;
    }

    // Mostro subito lo stato di caricamento: pulsante disabilitato e messaggio di attesa
    view.renderState({ isLoading: true, hasMore: controller.hasMore() });

    try {
      const result = await controller.loadNextPage();

      // Se il controller ha ignorato la richiesta, non tocco la pagina
      if (result === null) {
        return;
      }

      // Aggiungo le news arrivate e aggiorno pulsante e messaggi
      view.appendStories(result.stories);
      view.renderState({
        isLoading: false,
        hasMore: result.hasMore,
        failedCount: result.failedCount,
      });
    } catch (error) {
      // Registro l'errore tecnico per il debug, ma all'utente mostro solo un messaggio chiaro
      logger.error('Errore durante il caricamento delle news:', error);
      view.renderState({
        isLoading: false,
        hasMore: controller.hasMore(),
        errorMessage: LOAD_ERROR_MESSAGE,
      });
    }
  }

  // Avvio l'applicazione: collego il pulsante e carico le prime news
  function start() {
    // Se l'applicazione è già partita, non collego il pulsante una seconda volta
    if (firstLoad) {
      return firstLoad;
    }

    // Collego "Load more" e "Riprova": in entrambi i casi carico la pagina successiva
    view.onLoadMore(() => loadPage());

    // Carico subito la prima pagina e restituisco la promessa, così chi mi chiama può aspettarla
    firstLoad = loadPage();
    return firstLoad;
  }

  // Espongo solo le funzioni pubbliche e congelo l'oggetto per evitare modifiche accidentali
  return Object.freeze({ start, loadPage });
}
