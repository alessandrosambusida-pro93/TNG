import { describe, it, expect } from 'vitest';
import { getSafeUrl } from '../js/utils/safeUrl.js';

describe('getSafeUrl', () => {
  it('accetta un link https e lo restituisce normalizzato', () => {
    expect(getSafeUrl('https://example.com')).toBe('https://example.com/');
  });

  it('accetta un link http con percorso e parametri', () => {
    expect(getSafeUrl('http://example.com/news?id=1')).toBe('http://example.com/news?id=1');
  });

  // Verifico che i protocolli pericolosi o non web vengano sempre bloccati
  it.each([
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'ftp://example.com/file',
  ])('blocca il protocollo non sicuro: %s', (url) => {
    expect(getSafeUrl(url)).toBeNull();
  });

  // Verifico che i valori non validi non facciano fallire l'applicazione
  it.each([
    ['una stringa vuota', ''],
    ['solo spazi', '   '],
    ['un testo che non è un link', 'non sono un link'],
    ['undefined', undefined],
    ['null', null],
    ['un numero', 123],
  ])('restituisce null se riceve %s', (_label, value) => {
    expect(getSafeUrl(value)).toBeNull();
  });
});
