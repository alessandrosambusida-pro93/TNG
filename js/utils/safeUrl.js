// Protocolli che considero sicuri per un link cliccabile
const ALLOWED_PROTOCOLS = ['http:', 'https:'];

// Verifico che un indirizzo sia un link web valido e sicuro.
// Restituisco l'indirizzo normalizzato se è valido, altrimenti null.
export function getSafeUrl(url) {
  // Scarto subito i valori che non sono testo o che sono vuoti
  if (typeof url !== 'string' || url.trim() === '') {
    return null;
  }

  try {
    // Lascio al costruttore URL il controllo della sintassi: se non è valida, lancia un errore
    const parsedUrl = new URL(url);

    // Accetto solo http e https: blocco javascript:, data: e altri protocolli pericolosi
    return ALLOWED_PROTOCOLS.includes(parsedUrl.protocol) ? parsedUrl.href : null;
  } catch {
    // L'indirizzo non è valido: restituisco null invece di far fallire l'applicazione
    return null;
  }
}
