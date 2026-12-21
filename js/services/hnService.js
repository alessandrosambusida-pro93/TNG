import axios from 'axios';
import { API_BASE_URL, REQUEST_TIMEOUT_MS, HN_DISCUSSION_URL } from '../config.js';
import { getSafeUrl } from '../utils/safeUrl.js';

// Questo modulo è l'unico punto dell'applicazione che parla con l'API di Hacker News:
// il resto del codice riceve solo dati già controllati e puliti.

// Verifico che un ID sia un numero intero positivo, come quelli usati da Hacker News
const isValidId = (id) => Number.isInteger(id) && id > 0;

// Creo il client HTTP con indirizzo base e timeout già impostati,
// così ogni chiamata eredita la stessa configurazione
export function createHttpClient() {
  return axios.create({
    baseURL: API_BASE_URL,
    timeout: REQUEST_TIMEOUT_MS,
  });
}

// Trasformo la risposta grezza dell'API in una news con solo i campi che mi servono.
// Restituisco null per le news cancellate, rimosse o senza titolo, così la view non le mostra.
export function normalizeStory(item) {
  // Scarto le news inesistenti, cancellate dall'autore o rimosse dai moderatori
  if (!item || item.deleted || item.dead) {
    return null;
  }

  // Scarto le news con ID non valido o senza un titolo da mostrare
  if (!isValidId(item.id) || typeof item.title !== 'string' || item.title.trim() === '') {
    return null;
  }

  // Congelo l'oggetto: nessun altro modulo può modificare per sbaglio i dati di una news
  return Object.freeze({
    id: item.id,
    title: item.title.trim(),
    // Uso il link esterno solo se è sicuro, altrimenti rimando alla discussione su Hacker News
    url: getSafeUrl(item.url) ?? `${HN_DISCUSSION_URL}${item.id}`,
    // Lascio la data come timestamp: la formatto nella view, che si occupa della visualizzazione
    time: item.time,
  });
}

// Creo il service ricevendo dall'esterno il client HTTP e la cache:
// nell'app uso quelli predefiniti, nei test passo un client finto senza usare internet.
export function createHnService({ httpClient = createHttpClient(), cache = new Map() } = {}) {
  // Recupero la lista degli ID delle ultime news
  async function getNewStoryIds() {
    let response;

    try {
      response = await httpClient.get('/newstories.json');
    } catch (error) {
      // Rilancio un errore con un messaggio chiaro, conservando la causa originale per il debug
      throw new Error('Impossibile caricare la lista delle news', { cause: error });
    }

    // Controllo che l'API abbia restituito davvero una lista
    if (!Array.isArray(response.data)) {
      throw new Error('La lista delle news ricevuta non è valida');
    }

    // Tengo solo gli ID validi, scartando eventuali valori anomali
    return response.data.filter(isValidId);
  }

  // Recupero il dettaglio di una singola news, usando la cache quando è possibile
  function getStory(id) {
    // Blocco subito gli ID non validi, senza fare una richiesta inutile
    if (!isValidId(id)) {
      return Promise.reject(new TypeError(`ID della news non valido: ${id}`));
    }

    // Se ho già richiesto questa news, restituisco la richiesta salvata invece di ripeterla
    if (cache.has(id)) {
      return cache.get(id);
    }

    // Salvo nella cache la richiesta stessa e non solo il risultato:
    // così due chiamate contemporanee per la stessa news producono una sola richiesta HTTP
    const request = httpClient
      .get(`/item/${id}.json`)
      .then((response) => normalizeStory(response.data))
      .catch((error) => {
        // Se la richiesta fallisce, la tolgo dalla cache così al prossimo tentativo riprovo
        cache.delete(id);
        throw error;
      });

    cache.set(id, request);
    return request;
  }

  // Recupero più news in parallelo, senza che il fallimento di una blocchi le altre
  async function getStoriesByIds(ids) {
    // Controllo di aver ricevuto una lista di ID
    if (!Array.isArray(ids)) {
      throw new TypeError('Gli ID delle news devono essere una lista');
    }

    // Avvio tutte le richieste insieme e aspetto che ognuna finisca, con successo o con errore
    const results = await Promise.allSettled(ids.map((id) => getStory(id)));

    const stories = [];
    let failedCount = 0;

    // Separo le news arrivate correttamente da quelle fallite, mantenendo l'ordine originale
    for (const result of results) {
      if (result.status === 'rejected') {
        failedCount += 1;
      } else if (result.value) {
        stories.push(result.value);
      }
    }

    return { stories, failedCount };
  }

  // Espongo solo le tre funzioni pubbliche e congelo l'oggetto per evitare modifiche accidentali
  return Object.freeze({ getNewStoryIds, getStory, getStoriesByIds });
}
