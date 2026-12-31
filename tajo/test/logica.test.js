const { test } = require('node:test'), a = require('node:assert'), L = require('../logica.js');
const casos = [
  ['alicatar baño 12 m2 a 28', 'Alicatar baño', 12, 'm²', 28],
  ['12 metros cuadrados de alicatado a 28,50 euros', 'Alicatado', 12, 'm²', 28.5],
  ['Cambiar grifo 85', 'Cambiar grifo', 1, 'ud', 85],
  ['cambiar grifo 85 euros.', 'Cambiar grifo', 1, 'ud', 85],
  ['tres enchufes a 18,50', 'Enchufes', 3, 'ud', 18.5],
  ['enchufes 3 a 18 euros cada uno', 'Enchufes', 3, 'ud', 18],
  ['pintar salón por 1.200', 'Pintar salón', 1, 'ud', 1200],
  ['radiador de 8 elementos a 120', 'Radiador de 8 elementos', 1, 'ud', 120],
  ['termo de 80 a 210', 'Termo de 80', 1, 'ud', 210],
  ['plato de ducha 120x80 a 240', 'Plato de ducha 120x80', 1, 'ud', 240],
  ['6 horas de oficial a 25 € la hora', 'Oficial', 6, 'h', 25],
  ['rodapié 22,5 metros a 7', 'Rodapié', 22.5, 'ml', 7],
  ['retirar escombro', 'Retirar escombro', 1, 'ud', 0],
];
for (const [f, d, q, u, p] of casos) test(f, () => a.deepStrictEqual(L.leerFrase(f), { d, q, u, p }));
test('varias partidas seguidas', () => a.equal(L.leer('alicatar 12 m2 a 28,5, cambiar grifo 85 y luego pintar 40 m2 a 9').length, 3));
test('usa el precio guardado', () => a.deepStrictEqual(L.leerFrase('9 m2 de alicatado', [{ d: 'Alicatado', u: 'm²', p: 30 }]), { d: 'Alicatado', q: 9, u: 'm²', p: 30 }));
test('totales al céntimo', () => {
  const t = L.totales({ lineas: [{ q: 3, p: 18.5 }, { q: 1.005, p: 1 }, { q: 12, p: 28 }], dto: 10, imp: 'iva10' });
  a.deepStrictEqual(t, { suma: 39251, dto: 3925, base: 35326, imp: 3533, total: 38859 });
});
test('formato', () => { a.equal(L.euros(123456789), '1.234.567,89 €'); a.equal(L.telefono('612 34 56 78'), '34612345678'); });
test('numeración', () => a.equal(L.siguiente([{ n: '2026-009' }, { n: '2025-040' }], 2026), '2026-010'));
