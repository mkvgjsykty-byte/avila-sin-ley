const { test } = require('node:test'), a = require('node:assert'), L = require('../logica.js');
const t = (d, h) => +new Date(2026, 2, d, h);
const S = r => ({ inicio: '2026-03-01', local: { cierre: [1] }, equipos: [{ id: 'n', min: 0, max: 4, veces: 2, alta: '2026-03-01' }], tareas: [{ id: 's', cada: 7, alta: '2026-03-01' }], reg: r });
const T = (d, h, x) => ({ k: 'temp', ref: 'n', t: t(d, h), ok: true, ...x }), C = d => ({ k: 'limp', ref: 's', t: t(d, 12) });
test('la noche cuenta para el día anterior', () => { a.equal(L.dia(t(4, 2)), '2026-03-03'); a.equal(L.dia(t(4, 6)), '2026-03-04'); });
test('límites', () => { a.ok(L.dentro({ min: null, max: -18 }, -18)); a.ok(!L.dentro({ min: null, max: -18 }, -17.9)); a.ok(!L.dentro({ min: 63, max: null }, 60)); });
test('números', () => { a.equal(L.numero('-18,5'), -18.5); a.equal(L.numero(''), null); a.equal(L.numero('3-'), null); });
test('día completo e incompleto', () => {
  a.equal(L.estado(S([T(3, 9), T(3, 20), C(3)]), '2026-03-03', '2026-03-10'), 'bien');
  a.equal(L.estado(S([T(3, 9), C(3)]), '2026-03-03', '2026-03-10'), 'falta');
  a.equal(L.estado(S([T(3, 9)]), '2026-03-03', '2026-03-03'), 'curso');
});
test('anulado no cuenta', () => a.equal(L.resumen(S([T(3, 9, { anul: { t: 1 } }), T(3, 20), C(3)]), '2026-03-03').faltan, 1));
test('fuera de límite se avisa', () => a.equal(L.estado(S([T(3, 9, { ok: false }), T(3, 20), C(3)]), '2026-03-03', '2026-03-10'), 'aviso'));
test('día de cierre', () => a.equal(L.estado(S([]), '2026-03-02', '2026-03-10'), 'cerrado'));
test('semanal: descansa y vuelve a tocar', () => {
  a.equal(L.limpiezas(S([C(3)]), '2026-03-09')[0].toca, false); a.equal(L.limpiezas(S([C(3)]), '2026-03-10')[0].toca, true); a.equal(L.limpiezas(S([C(3)]), '2026-03-14')[0].toca, true);
});
test('cambio de hora', () => { a.equal(L.mas('2026-03-28', 2), '2026-03-30'); a.equal(L.entre('2026-03-28', '2026-03-30'), 2); });
