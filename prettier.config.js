// Definisco le regole di formattazione del mio progetto.
// Uso un file JavaScript invece del JSON per poter commentare ogni scelta.
export default {
  // Chiudo ogni istruzione con il punto e virgola per evitare ambiguità
  semi: true,
  // Uso gli apici singoli per le stringhe, così il codice è uniforme
  singleQuote: true,
  // Lascio la virgola anche dopo l'ultimo elemento: le diff su GitHub restano pulite
  trailingComma: 'all',
  // Indento con 2 spazi
  tabWidth: 2,
  // Vado a capo dopo 100 caratteri per mantenere il codice leggibile
  printWidth: 100,
};
