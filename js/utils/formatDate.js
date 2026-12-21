import { DATE_LOCALE } from '../config.js';

// Testo che mostro quando la data non è valida o manca
export const DATE_NOT_AVAILABLE = 'Data non disponibile';

// Opzioni di formato comuni a tutte le date dell'applicazione
const DATE_FORMAT_OPTIONS = Object.freeze({
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

// Conservo i formattatori già creati: crearne uno nuovo per ogni data è un lavoro inutile
const formatters = new Map();

// Restituisco il formattatore per una lingua e un fuso orario, creandolo solo la prima volta
export function getDateFormatter(locale = DATE_LOCALE, timeZone) {
  // Uso lingua e fuso orario come chiave: combinazioni diverse hanno formattatori diversi
  const key = `${locale}|${timeZone ?? 'fuso-del-dispositivo'}`;

  if (!formatters.has(key)) {
    formatters.set(key, new Intl.DateTimeFormat(locale, { ...DATE_FORMAT_OPTIONS, timeZone }));
  }

  return formatters.get(key);
}

// Converto il timestamp Unix di Hacker News (in secondi) in una data leggibile.
// Accetto locale e fuso orario come opzioni: nell'app uso quelli predefiniti,
// nei test fisso il fuso orario per ottenere sempre lo stesso risultato.
export function formatUnixTime(unixSeconds, { locale = DATE_LOCALE, timeZone } = {}) {
  // Scarto subito tutto ciò che non è un numero valido e non negativo
  if (!Number.isFinite(unixSeconds) || unixSeconds < 0) {
    return DATE_NOT_AVAILABLE;
  }

  // Moltiplico per 1000 perché Date lavora in millisecondi
  const date = new Date(unixSeconds * 1000);

  // Controllo che la data sia rappresentabile: numeri enormi producono una data non valida
  if (Number.isNaN(date.getTime())) {
    return DATE_NOT_AVAILABLE;
  }

  // Riutilizzo il formattatore già pronto invece di crearne uno nuovo a ogni chiamata
  return getDateFormatter(locale, timeZone).format(date);
}
