// Raccolgo in un unico file tutte le costanti dell'applicazione:
// se un valore cambia, lo modifico qui e si aggiorna in tutto il progetto.

// Indirizzo base dell'API di Hacker News, comune a tutte le chiamate
export const API_BASE_URL = 'https://hacker-news.firebaseio.com/v0';

// Tempo massimo di attesa di una richiesta, in millisecondi:
// oltre questo limite la considero fallita invece di restare in attesa all'infinito
export const REQUEST_TIMEOUT_MS = 8000;

// Numero di news che mostro all'avvio e a ogni clic su "Load more"
export const PAGE_SIZE = 10;

// Indirizzo della discussione su Hacker News: lo uso quando una news non ha un link esterno
export const HN_DISCUSSION_URL = 'https://news.ycombinator.com/item?id=';

// Lingua e formato regionale con cui mostro le date
export const DATE_LOCALE = 'it-IT';
