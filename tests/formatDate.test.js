import { describe, it, expect } from 'vitest';
import { formatUnixTime, getDateFormatter, DATE_NOT_AVAILABLE } from '../js/utils/formatDate.js';

describe('formatUnixTime', () => {
  // Fisso il fuso orario UTC così il test dà lo stesso risultato su qualsiasi computer
  const utc = { timeZone: 'UTC' };

  it('converte un timestamp Unix in una data italiana leggibile', () => {
    // 1627279200 corrisponde al 26 luglio 2021 alle 06:00 UTC
    expect(formatUnixTime(1627279200, utc)).toBe('26/07/2021, 06:00');
  });

  it('accetta il timestamp 0, cioè il primo gennaio 1970', () => {
    expect(formatUnixTime(0, utc)).toBe('01/01/1970, 00:00');
  });

  it('usa la lingua indicata quando gliela passo', () => {
    // Uso il tedesco perché ha un formato diverso dall'italiano: i punti al posto delle barre
    expect(formatUnixTime(1627279200, { locale: 'de-DE', timeZone: 'UTC' })).toBe(
      '26.07.2021, 06:00',
    );
  });

  // Controllo con un unico test tutti i valori non validi che potrebbero arrivare dall'API
  it.each([
    ['undefined', undefined],
    ['null', null],
    ['una stringa', '1627279200'],
    ['NaN', NaN],
    ['Infinity', Infinity],
    ['un numero negativo', -1],
    ['un numero troppo grande per una data', 1e20],
  ])('restituisce il testo di riserva se riceve %s', (_label, value) => {
    expect(formatUnixTime(value, utc)).toBe(DATE_NOT_AVAILABLE);
  });
});

describe('getDateFormatter', () => {
  it('riutilizza lo stesso formattatore per la stessa lingua e lo stesso fuso orario', () => {
    expect(getDateFormatter('it-IT', 'UTC')).toBe(getDateFormatter('it-IT', 'UTC'));
  });

  it('crea formattatori diversi per lingue o fusi orari diversi', () => {
    expect(getDateFormatter('it-IT', 'UTC')).not.toBe(getDateFormatter('de-DE', 'UTC'));
    expect(getDateFormatter('it-IT', 'UTC')).not.toBe(getDateFormatter('it-IT', 'Europe/Rome'));
  });

  it("usa la lingua dell'applicazione se non ne indico una", () => {
    expect(getDateFormatter().resolvedOptions().locale).toBe('it-IT');
  });
});
