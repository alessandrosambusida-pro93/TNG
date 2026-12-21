// Importo defineConfig da Vitest: così posso configurare sia Vite sia i test
import { defineConfig } from 'vitest/config';

// Tengo la configurazione di Vite e di Vitest in un unico file,
// così ho un solo punto da modificare quando il progetto cresce.
export default defineConfig({
  build: {
    // Genero la build nella cartella dist, che pubblicherò su Netlify
    outDir: 'dist',
  },
  test: {
    // Eseguo i test in ambiente Node: per ora testo solo logica pura, senza DOM
    environment: 'node',
    // Cerco i test solo nella cartella tests, con estensione .test.js
    include: ['tests/**/*.test.js'],
    coverage: {
      // Uso il motore di copertura integrato in Node
      provider: 'v8',
      // Misuro la copertura solo sul codice dell'applicazione
      include: ['js/**/*.js'],
      // Escludo main.js perché collega soltanto i moduli: lo verifico con il debug nel browser
      exclude: ['js/main.js'],
      // Stampo la tabella nel terminale e genero anche un report HTML navigabile
      reporter: ['text', 'html'],
      // Faccio fallire il controllo se i test coprono meno dell'80% del codice
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
      },
    },
  },
});
