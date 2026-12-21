import { PAGE_SIZE } from '../config.js';

// Questo modulo gestisce lo stato delle news e la paginazione:
// decide quali ID caricare, ma non chiama direttamente l'API e non tocca la pagina.

// Messaggio che uso quando nessuna news della pagina richiesta è arrivata
export const PAGE_LOAD_ERROR = 'Impossibile caricare le news. Riprova.';

// Creo il controller ricevendo il service dall'esterno:
// nell'app passo il service vero, nei test un service finto.
export function createNewsController({ service, pageSize = PAGE_SIZE } = {}) {
  // Controllo subito di aver ricevuto un service con le funzioni che mi servono
  if (
    !service ||
    typeof service.getNewStoryIds !== 'function' ||
    typeof service.getStoriesByIds !== 'function'
  ) {
    throw new TypeError('Il controller richiede un service valido');
  }

  // Controllo che il numero di news per pagina sia un intero positivo
  if (!Number.isInteger(pageSize) || pageSize <= 0) {
    throw new TypeError('Il numero di news per pagina deve essere un intero positivo');
  }

  // Tengo lo stato privato: nessuno da fuori può modificarlo per sbaglio
  let storyIds = [];
  let idsLoaded = false;
  let cursor = 0;
  let loading = false;

  // Indico se ci sono ancora news da caricare.
  // Prima di aver scaricato la lista non lo so ancora, quindi rispondo di sì.
  function hasMore() {
    return !idsLoaded || cursor < storyIds.length;
  }

  // Indico se è in corso un caricamento, così la view può disabilitare il pulsante
  function isLoading() {
    return loading;
  }

  // Carico la pagina successiva di news: la uso all'avvio e a ogni clic su "Load more"
  async function loadNextPage() {
    // Se un caricamento è già in corso, ignoro la richiesta: evito news doppie e richieste inutili
    if (loading) {
      return null;
    }

    // Se le news sono finite, non faccio nessuna richiesta
    if (!hasMore()) {
      return { stories: [], failedCount: 0, hasMore: false };
    }

    loading = true;

    try {
      // Scarico la lista degli ID solo la prima volta: dopo la tengo in memoria
      if (!idsLoaded) {
        storyIds = await service.getNewStoryIds();
        idsLoaded = true;
      }

      // Prendo i prossimi ID a partire dal punto in cui ero arrivato
      const nextIds = storyIds.slice(cursor, cursor + pageSize);
      const { stories, failedCount } = await service.getStoriesByIds(nextIds);

      // Se tutte le news della pagina sono fallite, non avanzo:
      // così con "Riprova" ricarico esattamente le stesse news
      if (nextIds.length > 0 && failedCount === nextIds.length) {
        throw new Error(PAGE_LOAD_ERROR);
      }

      // Avanzo il segnaposto solo dopo un caricamento riuscito
      cursor += nextIds.length;

      return { stories, failedCount, hasMore: hasMore() };
    } finally {
      // Sblocco sempre il caricamento, anche in caso di errore, altrimenti il pulsante resterebbe bloccato
      loading = false;
    }
  }

  // Espongo solo le funzioni pubbliche e congelo l'oggetto per evitare modifiche accidentali
  return Object.freeze({ loadNextPage, hasMore, isLoading });
}
