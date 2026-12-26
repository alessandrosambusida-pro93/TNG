# Tech News

[![CI](https://github.com/alessandrosambusida-pro93/TNG/actions/workflows/ci.yml/badge.svg)](https://github.com/alessandrosambusida-pro93/TNG/actions/workflows/ci.yml)

Un'applicazione web per leggere le ultime notizie dal mondo tech, prese in tempo reale da [Hacker News](https://news.ycombinator.com/). All'avvio mostra le 10 news più recenti con titolo, link e data di pubblicazione; con il pulsante **Load more** carica le 10 successive.

## 🔗 [Prova l'app online](https://tng-tech-news.netlify.app/)

![L'applicazione su desktop](img/screenshot-desktop.png)

<img src="img/screenshot-mobile.png" alt="L'applicazione su smartphone" width="280" />

## Funzionalità

- **Ultime news da Hacker News**: titolo cliccabile, link e data di pubblicazione in formato italiano.
- **Caricamento progressivo**: 10 news all'avvio e 10 in più a ogni clic su "Load more", senza scaricare in anticipo tutte le circa 500 disponibili.
- **Gestione degli errori**: se la rete o l'API non rispondono, compare un messaggio chiaro con il pulsante "Riprova", che ricarica esattamente le news mancanti.
- **Protezione dai clic ripetuti**: durante un caricamento il pulsante è disabilitato e le richieste doppie vengono ignorate.
- **Responsive**: si adatta a smartphone, tablet e desktop, senza scorrimento orizzontale.
- **Tema chiaro e scuro**: segue in automatico l'impostazione del dispositivo.
- **Accessibile**: navigabile da tastiera, messaggi di stato letti dai lettori di schermo, avviso per i link che si aprono in una nuova scheda.

## Tecnologie

| Strumento                                                        | Uso                                                |
| ---------------------------------------------------------------- | -------------------------------------------------- |
| JavaScript (ES6+)                                                | Tutta la logica dell'applicazione, con moduli ES   |
| [Vite](https://vite.dev/)                                        | Server di sviluppo e build di produzione           |
| [Axios](https://axios-http.com/)                                 | Chiamate HTTP all'API di Hacker News               |
| [Vitest](https://vitest.dev/) + jsdom                            | Test automatici e misura della copertura           |
| [ESLint](https://eslint.org/) e [Prettier](https://prettier.io/) | Controllo della qualità e formattazione del codice |
| GitHub Actions                                                   | Controlli automatici a ogni push                   |
| [Netlify](https://www.netlify.com/)                              | Pubblicazione online                               |

## Architettura

Ho separato le responsabilità con il pattern **Service + Controller**: ogni modulo fa una sola cosa e riceve dall'esterno i moduli di cui ha bisogno (dependency injection). In questo modo posso testare ogni parte da sola, sostituendo le altre con versioni finte, senza bisogno di internet.

```
main.js ──crea──► service ──► controller ──┐
   │                                       ├──► app.js (coordina)
   └─────crea──► view ─────────────────────┘
```

| Modulo                             | Responsabilità                                                                                  |
| ---------------------------------- | ----------------------------------------------------------------------------------------------- |
| `js/services/hnService.js`         | Unico punto che parla con l'API: scarica gli ID e i dettagli, pulisce i dati, gestisce la cache |
| `js/controllers/newsController.js` | Stato e paginazione: decide quali 10 ID caricare e protegge dai caricamenti doppi               |
| `js/views/newsView.js`             | Unico punto che modifica la pagina: mostra news, pulsante e messaggi                            |
| `js/app.js`                        | Coordina controller e view: caricamento, errori e "Riprova"                                     |
| `js/main.js`                       | Crea i moduli, li collega e avvia l'applicazione                                                |
| `js/utils/`                        | Funzioni riutilizzabili: formattazione delle date e controllo dei link                          |
| `js/config.js`                     | Costanti dell'applicazione in un unico punto                                                    |

### Struttura del progetto

```
TNG/
├── index.html
├── css/style.css
├── img/
├── js/
│   ├── main.js
│   ├── app.js
│   ├── config.js
│   ├── controllers/newsController.js
│   ├── services/hnService.js
│   ├── utils/
│   └── views/newsView.js
├── tests/
└── .github/workflows/ci.yml
```

## Avvio in locale

**Requisiti:** [Node.js](https://nodejs.org/) 22.12 o superiore (versioni pari: 22, 24 o 26) e Git.

```bash
git clone https://github.com/alessandrosambusida-pro93/TNG.git
cd TNG
npm install
npm run dev
```

Poi apro l'indirizzo che compare nel terminale (di solito `http://localhost:5173`).

> ⚠️ L'app va avviata con `npm run dev`. Aprendo `index.html` con un doppio clic o con estensioni come Live Server, il browser non riesce a caricare i pacchetti npm e le news non compaiono.

### Script disponibili

| Comando                | Cosa fa                                                |
| ---------------------- | ------------------------------------------------------ |
| `npm run dev`          | Avvia il server di sviluppo                            |
| `npm run build`        | Genera la versione di produzione nella cartella `dist` |
| `npm run preview`      | Mostra in locale la versione di produzione             |
| `npm test`             | Esegue i test e li ripete a ogni salvataggio           |
| `npm run test:run`     | Esegue i test una sola volta                           |
| `npm run coverage`     | Esegue i test e misura la copertura del codice         |
| `npm run lint`         | Controlla il codice con ESLint                         |
| `npm run format`       | Formatta tutti i file con Prettier                     |
| `npm run format:check` | Verifica la formattazione senza modificare i file      |

## Test e qualità

- **Test automatici con Vitest** per ogni modulo: utility, service, controller, view e coordinamento. I test della view girano in jsdom, un browser simulato.
- **Copertura del codice al 100%**, con una soglia minima dell'80% che fa fallire il controllo se in futuro il codice risultasse poco testato.
- **ESLint e Prettier** per un codice uniforme e senza errori comuni.
- **GitHub Actions** ripete tutti questi controlli e la build a ogni push: lo stato è visibile nel badge in cima a questa pagina.

## Note di sviluppo

- **Sicurezza**: i titoli arrivano da utenti esterni, quindi li inserisco nella pagina sempre come testo (`textContent`) e mai come HTML, per evitare attacchi XSS. I link vengono accettati solo se usano `http` o `https`, e si aprono con `rel="noopener noreferrer"`.
- **Performance**: la lista degli ID viene scaricata una sola volta; le 10 richieste di dettaglio partono in parallelo e le news entrano nella pagina in un'unica operazione. Una cache evita di scaricare due volte la stessa news, anche con richieste contemporanee.
- **Affidabilità**: uso `Promise.allSettled`, così se una news su dieci non arriva mostro comunque le altre nove e avviso l'utente. Ogni richiesta ha un timeout di 8 secondi.
- **Date**: le formatto con `Intl.DateTimeFormat`, già presente nel browser, senza librerie esterne.

## Autore

Alessandro Sambusida, progetto JavaScript Avanzato per [Start2Impact](https://www.start2impact.it/).
