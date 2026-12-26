import { formatUnixTime, DATE_NOT_AVAILABLE } from '../utils/formatDate.js';

// Questo modulo è l'unico che modifica la pagina:
// riceve news già pulite dal controller e si occupa solo di mostrarle.

// Testi del pulsante, raccolti in un solo punto per modificarli facilmente
export const BUTTON_LABELS = Object.freeze({
  loadMore: 'Load more',
  loading: 'Caricamento…',
  retry: 'Riprova',
});

// Messaggi di stato che mostro all'utente
export const STATUS_MESSAGES = Object.freeze({
  loading: 'Caricamento delle news in corso…',
  noMoreNews: 'Hai visto tutte le news disponibili.',
  partialFailure: (count) =>
    count === 1 ? '1 news non è stata caricata.' : `${count} news non sono state caricate.`,
});

// Avviso letto solo dai lettori di schermo: segnala che il link apre una nuova scheda
export const NEW_TAB_HINT = ' (si apre in una nuova scheda)';

// Classe CSS che applico al messaggio di stato quando è un errore
const ERROR_CLASS = 'news__status--error';

// Creo una singola voce della lista partendo da una news.
// Uso solo textContent e proprietà del DOM, mai innerHTML: il testo arriva da utenti esterni.
function createStoryItem(story) {
  const item = document.createElement('li');
  item.className = 'news__item';

  // Creo il link al titolo e lo apro in una nuova scheda
  const link = document.createElement('a');
  link.className = 'news__link';
  link.href = story.url;
  link.target = '_blank';
  // Impedisco alla pagina aperta di controllare la mia tramite window.opener
  link.rel = 'noopener noreferrer';

  // Metto il titolo in un elemento dedicato, separato dall'avviso per i lettori di schermo
  const title = document.createElement('span');
  title.className = 'news__title';
  title.textContent = story.title;

  // Aggiungo l'avviso invisibile alla vista: chi usa un lettore di schermo sa che cambierà scheda
  const hint = document.createElement('span');
  hint.className = 'visually-hidden';
  hint.textContent = NEW_TAB_HINT;

  link.append(title, hint);

  // Mostro la data in formato leggibile dentro un tag time
  const time = document.createElement('time');
  time.className = 'news__date';
  const formattedDate = formatUnixTime(story.time);
  time.textContent = formattedDate;

  // Aggiungo la data in formato standard solo se è valida: la leggono browser e motori di ricerca
  if (formattedDate !== DATE_NOT_AVAILABLE) {
    time.dateTime = new Date(story.time * 1000).toISOString();
  }

  item.append(link, time);
  return item;
}

// Creo la view ricevendo dall'esterno gli elementi della pagina che deve gestire
export function createNewsView({ list, status, button } = {}) {
  // Controllo subito di aver ricevuto tutti gli elementi: se ne manca uno, lo scopro all'avvio
  if (
    !(list instanceof HTMLElement) ||
    !(status instanceof HTMLElement) ||
    !(button instanceof HTMLButtonElement)
  ) {
    throw new TypeError('La view richiede gli elementi lista, stato e pulsante');
  }

  // Aggiungo le news in fondo alla lista e restituisco quante ne ho aggiunte
  function appendStories(stories) {
    // Preparo tutte le voci in un frammento fuori dalla pagina:
    // così il browser aggiorna la lista una sola volta invece che per ogni news
    const fragment = document.createDocumentFragment();

    for (const story of stories) {
      fragment.append(createStoryItem(story));
    }

    list.append(fragment);
    return stories.length;
  }

  // Aggiorno pulsante e messaggio di stato in base alla situazione attuale.
  // Ricevo tutto lo stato in un unico oggetto, così la pagina è sempre coerente.
  function renderState({ isLoading = false, hasMore = true, errorMessage = '', failedCount = 0 }) {
    // Mostro il pulsante se ci sono altre news oppure se serve per riprovare dopo un errore
    button.hidden = !hasMore && !errorMessage;
    // Disabilito il pulsante durante il caricamento: è la prima barriera contro i clic ripetuti
    button.disabled = isLoading;

    if (isLoading) {
      button.textContent = BUTTON_LABELS.loading;
    } else if (errorMessage) {
      button.textContent = BUTTON_LABELS.retry;
    } else {
      button.textContent = BUTTON_LABELS.loadMore;
    }

    // Segnalo ai lettori di schermo che la lista si sta aggiornando
    list.setAttribute('aria-busy', String(isLoading));

    // Scelgo il messaggio di stato più importante da mostrare
    let message = '';

    if (isLoading) {
      message = STATUS_MESSAGES.loading;
    } else if (errorMessage) {
      message = errorMessage;
    } else if (failedCount > 0) {
      message = STATUS_MESSAGES.partialFailure(failedCount);
    } else if (!hasMore) {
      message = STATUS_MESSAGES.noMoreNews;
    }

    status.textContent = message;
    status.classList.toggle(ERROR_CLASS, Boolean(errorMessage) && !isLoading);
  }

  // Collego una funzione al clic sul pulsante e restituisco quella per scollegarla
  function onLoadMore(handler) {
    if (typeof handler !== 'function') {
      throw new TypeError('Il gestore del clic deve essere una funzione');
    }

    button.addEventListener('click', handler);
    return () => button.removeEventListener('click', handler);
  }

  // Espongo solo le funzioni pubbliche e congelo l'oggetto per evitare modifiche accidentali
  return Object.freeze({ appendStories, renderState, onLoadMore });
}
