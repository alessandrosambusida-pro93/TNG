import { createHnService } from './services/hnService.js';
import { createNewsController } from './controllers/newsController.js';
import { createNewsView } from './views/newsView.js';
import { createApp } from './app.js';

// Questo è il punto di ingresso della mia applicazione:
// creo i moduli, li collego tra loro e avvio il caricamento delle news.

// Creo la view passandole gli elementi di index.html che deve gestire
const view = createNewsView({
  list: document.querySelector('#news-list'),
  status: document.querySelector('#news-status'),
  button: document.querySelector('#load-more'),
});

// Creo il service che parla con l'API di Hacker News
const service = createHnService();

// Creo il controller che gestisce la paginazione, passandogli il service
const controller = createNewsController({ service });

// Creo l'applicazione che collega controller e view, poi la avvio
const app = createApp({ controller, view });
app.start();
