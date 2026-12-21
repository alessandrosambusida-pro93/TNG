// Importo le regole consigliate da ESLint
import js from '@eslint/js';
// Importo l'elenco delle variabili globali di browser e Node
import globals from 'globals';
// Importo la configurazione che spegne le regole di stile gestite da Prettier
import eslintConfigPrettier from 'eslint-config-prettier/flat';

export default [
  // Escludo le cartelle generate in automatico
  { ignores: ['dist/', 'coverage/', 'node_modules/'] },

  // Parto dalle regole consigliate da ESLint
  js.configs.recommended,

  // Configuro il codice dell'applicazione: gira nel browser e usa gli ES Modules
  {
    files: ['js/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      // Dichiaro le variabili del browser, come document e window
      globals: { ...globals.browser },
    },
  },

  // Configuro test e file di configurazione: girano in Node
  {
    files: ['tests/**/*.js', '*.config.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      // Dichiaro le variabili di Node, come process
      globals: { ...globals.node },
    },
  },

  // Configuro i test delle view: girano in jsdom, quindi usano anche le variabili del browser
  {
    files: ['tests/**/*View.test.js'],
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
    },
  },

  // Aggiungo le mie regole, valide per tutto il progetto
  {
    rules: {
      // Obbligo l'uso di === per evitare conversioni di tipo inattese
      eqeqeq: 'error',
      // Vieto var: uso solo let e const
      'no-var': 'error',
      // Uso const quando una variabile non viene riassegnata
      'prefer-const': 'error',
      // Segnalo le variabili dichiarate ma mai usate
      'no-unused-vars': 'warn',
      // Segnalo i console.log dimenticati, ma permetto console.warn e console.error
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },

  // Metto questa configurazione per ultima, così spegne le regole in conflitto con Prettier
  eslintConfigPrettier,
];
