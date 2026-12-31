// Reglas sin pantalla: qué día es, qué falta por anotar y cómo quedó cada día.
(function (g) {
  const CORTE = 5; // La jornada acaba a las 5:00: lo anotado al cierre cuenta para la noche anterior
  const p2 = n => String(n).padStart(2, '0');
  function dia(t) { const d = new Date(t); d.setHours(d.getHours() - CORTE); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; }
  const fecha = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); };
  const mas = (s, n) => { const d = fecha(s); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
  const entre = (a, b) => Math.round((fecha(b) - fecha(a)) / 864e5);
  const dentro = (e, v) => (e.min == null || v >= e.min) && (e.max == null || v <= e.max);
  const c = v => String(v).replace('.', ',');
  const limite = e => e.min != null && e.max != null ? `Entre ${c(e.min)} y ${c(e.max)} °C` : e.max != null ? `Máximo ${c(e.max)} °C` : e.min != null ? `Mínimo ${c(e.min)} °C` : 'Sin límite';
  const vivos = (S, k, d) => S.reg.filter(r => !r.anul && (!k || r.k === k) && (!d || dia(r.t) === d));
  const cerrado = (S, d) => S.local.cierre.includes(fecha(d).getDay());

  function temps(S, d) {
    const r = vivos(S, 'temp', d);
    return S.equipos.filter(e => e.alta <= d).map(e => { const l = r.filter(x => x.ref === e.id); return { e, l, falta: Math.max(0, e.veces - l.length) }; });
  }
  // Una limpieza semanal toca a los 7 días de la última vez, y sigue pendiente hasta que se hace
  function limpiezas(S, d) {
    return S.tareas.filter(t => t.alta <= d).map(t => {
      const l = vivos(S, 'limp').filter(r => r.ref === t.id && dia(r.t) <= d).sort((a, b) => b.t - a.t)[0], u = l && dia(l.t);
      const hecha = u === d, toca = hecha || !u || entre(u, d) >= t.cada;
      return { t, hecha, toca, reg: hecha ? l : null, proxima: u ? mas(u, t.cada) : d };
    });
  }
  function resumen(S, d) {
    const a = temps(S, d), b = limpiezas(S, d).filter(x => x.toca);
    const total = a.reduce((n, x) => n + x.e.veces, 0) + b.length;
    const faltan = a.reduce((n, x) => n + x.falta, 0) + b.filter(x => !x.hecha).length;
    return { total, hechas: total - faltan, faltan };
  }
  const problema = r => r.ok === false || r.k === 'inci';
  function estado(S, d, hoy) {
    if (d > hoy || d < S.inicio) return 'fuera';
    const r = vivos(S, null, d);
    if (!r.length && cerrado(S, d)) return 'cerrado';
    if (r.some(problema)) return 'aviso';
    if (d === hoy && resumen(S, d).faltan) return 'curso';
    return resumen(S, d).faltan ? 'falta' : 'bien';
  }
  function numero(s) { const m = String(s).trim().replace(',', '.'); return /^-?\d+(\.\d+)?$/.test(m) ? Math.round(+m * 10) / 10 : null; }
  const diasMes = m => { const [a, b] = m.split('-').map(Number); return Array.from({ length: new Date(a, b, 0).getDate() }, (_, i) => `${m}-${p2(i + 1)}`); };
  const L = { dia, fecha, mas, entre, dentro, limite, vivos, cerrado, temps, limpiezas, resumen, problema, estado, numero, diasMes, c };
  if (typeof module !== 'undefined') module.exports = L; else g.L = L;
})(typeof self !== 'undefined' ? self : this);
