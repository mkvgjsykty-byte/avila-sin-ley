// PDF mensual con todos los registros, pensado para enseñar en una inspección.
const PDF = (() => {
  let carga;
  const cargar = () => carga ||= new Promise((ok, mal) => {
    const s = document.createElement('script'); s.src = 'lib/jspdf.umd.min.js'; s.onload = ok;
    s.onerror = () => { carga = null; mal(new Error('No se pudo cargar el generador de PDF')); }; document.head.append(s);
  });
  const lim = s => String(s ?? '').normalize('NFC').replace(/[−]/g, '-').replace(/[^\n\x20-\x7e\xa0-\xff€–—‘’“”•…]/g, '');
  const corta = t => new Date(t).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

  function hacer(S, mes, hoy) {
    const doc = new jspdf.jsPDF({ unit: 'mm', format: 'a4' }), I = 14, A = 182, R = S.reg.filter(r => L.dia(r.t).startsWith(mes)).sort((a, b) => a.t - b.t);
    const nombre = L.fecha(mes + '-01').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
    let y = 18;
    const f = (t, g, c) => { doc.setFont('helvetica', g ? 'bold' : 'normal'); doc.setFontSize(t); doc.setTextColor(...(c || [23, 24, 20])); };
    const titulo = t => { if (y > 245) { doc.addPage(); y = 18; } y += 6; f(13, 1); doc.text(t, I, y); y += 4; };
    // filas: [[celda|{t, mal, tacha}]]; anchos en proporción
    function tabla(cab, anchos, filas) {
      const s = anchos.reduce((a, b) => a + b, 0), w = anchos.map(x => x / s * A), xs = w.map((_, i) => I + w.slice(0, i).reduce((a, b) => a + b, 0));
      const cabecera = () => { f(8.5, 1); const q = cab.map((c, i) => doc.splitTextToSize(lim(c), w[i] - 3)), h = Math.max(...q.map(a => a.length)) * 3.8 + 3; doc.setFillColor(247, 197, 30); doc.rect(I, y, A, h, 'F'); q.forEach((t, i) => doc.text(t, xs[i] + 1.5, y + 4.4)); y += h; };
      cabecera();
      if (!filas.length) filas = [['Sin registros este mes', ...cab.slice(1).map(() => '')]];
      for (const r of filas) {
        f(8.5); const q = r.map((c, i) => doc.splitTextToSize(lim(c.t ?? c), w[i] - 3)), h = Math.max(...q.map(a => a.length)) * 3.8 + 2;
        if (y + h > 280) { doc.addPage(); y = 18; cabecera(); }
        r.forEach((c, i) => { f(8.5, c.mal, c.mal ? [184, 31, 18] : c.tenue ? [120, 124, 116] : null); doc.text(q[i], xs[i] + 1.5, y + 3.9); });
        y += h; doc.setDrawColor(201, 204, 200); doc.line(I, y, I + A, y);
      }
      y += 4;
    }
    doc.setFillColor(247, 197, 30); doc.rect(0, 0, 210, 7, 'F');
    f(18, 1); const n = doc.splitTextToSize(lim(S.local.nombre || 'Local sin nombre'), A); doc.text(n, I, y); y += n.length * 7;
    f(10.5); doc.text('Registros de autocontrol, ' + nombre, I, y); y += 5;
    f(9, 0, [87, 91, 84]); for (const s of [S.local.dir, S.local.resp && 'Responsable: ' + S.local.resp, 'Generado el ' + new Date().toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }) + '. La jornada termina a las 5:00.'].filter(Boolean)) { const q = doc.splitTextToSize(lim(s), A); doc.text(q, I, y); y += q.length * 4.2; }

    const dias = L.diasMes(mes).filter(d => d <= hoy && d >= S.inicio), num = d => { const x = L.fecha(d); return x.toLocaleDateString('es-ES', { weekday: 'short' }) + ' ' + x.getDate(); };
    // Se incluyen también los equipos que ya se quitaron pero tienen lecturas este mes
    const eq = new Map(S.equipos.map(e => [e.id, e]));
    for (const r of R) if (r.k === 'temp' && !eq.has(r.ref)) eq.set(r.ref, { id: r.ref, n: r.n, limT: r.lim, alta: dias[0], fuera: 1 });
    titulo('Temperaturas (°C)');
    const E = [...eq.values()];
    if (!E.length) tabla(['Día'], [1], []);
    for (let i = 0; i < E.length; i += 6) {
      const g = E.slice(i, i + 6);
      tabla(['Día', ...g.map(e => `${e.n} (${(e.limT || L.limite(e)).toLowerCase().replace(' °c', '')})`)], [1.1, ...g.map(() => 1.6)], dias.map(d => [num(d), ...g.map(e => {
        const l = R.filter(r => r.k === 'temp' && !r.anul && r.ref === e.id && L.dia(r.t) === d);
        if (l.length) return { t: l.map(r => L.c(r.v) + (r.ok ? '' : ' *')).concat(l.length < e.veces && d !== hoy ? 'falta' : []).join('  /  '), mal: l.some(r => !r.ok) };
        return { t: L.cerrado(S, d) ? 'Cerrado' : e.fuera || e.alta > d ? '-' : d === hoy ? 'Pendiente' : 'Sin registro', tenue: 1 };
      })]));
    }
    f(8.5, 0, [87, 91, 84]); doc.text('* Fuera de límite. La medida tomada está en la tabla de incidencias.', I, y); y += 3;
    const quien = r => r.quien || '-', v = k => R.filter(r => r.k === k && !r.anul);
    titulo('Incidencias y medidas tomadas');
    tabla(['Fecha', 'Qué pasó', 'Qué se hizo', 'Quién'], [1.2, 3, 3, 1.2], R.filter(r => !r.anul && L.problema(r)).map(r => [corta(r.t), r.k === 'temp' ? `${r.n}: ${L.c(r.v)} °C (${r.lim[0].toLowerCase() + r.lim.slice(1)})` : r.k === 'merc' ? `${r.n}${r.prov ? ', ' + r.prov : ''}: rechazado` : r.n, r.acc || '-', quien(r)]));
    titulo('Limpieza'); tabla(['Fecha', 'Tarea', 'Quién'], [1.2, 5, 1.6], v('limp').map(r => [corta(r.t), r.n, quien(r)]));
    titulo('Mercancía recibida'); tabla(['Fecha', 'Producto', 'Proveedor', 'Lote', 'Temp.', 'Resultado', 'Quién'], [1.3, 2.2, 1.8, 1.2, .9, 1.3, 1.1], v('merc').map(r => [corta(r.t), r.n, r.prov || '-', r.lote || '-', r.v == null ? '-' : L.c(r.v) + ' °C', { t: r.ok ? 'Aceptado' : 'Rechazado', mal: !r.ok }, quien(r)]));
    titulo('Elaborados'); tabla(['Fecha', 'Producto', 'Último día', 'Final', 'Quién'], [1.2, 3, 1.4, 1.8, 1.1], v('elab').map(r => [corta(r.t), r.n, L.fecha(r.cad).toLocaleDateString('es-ES'), r.fin ? `${r.fin.como} ${corta(r.fin.t)}` : '-', quien(r)]));
    titulo('Aceite de freidora'); tabla(['Fecha', 'Freidora', 'Qué se hizo', 'Quién'], [1.2, 2, 3, 1.2], v('aceite').map(r => [corta(r.t), r.n, r.acc, quien(r)]));
    const an = R.filter(r => r.anul);
    if (an.length) { titulo('Registros anulados'); tabla(['Anotado', 'Registro', 'Anulado', 'Por'], [1.2, 4, 1.2, 1.2], an.map(r => [corta(r.t), r.n + (r.v != null ? ' ' + L.c(r.v) + ' °C' : ''), corta(r.anul.t), r.anul.quien || '-'])); }
    const N = doc.getNumberOfPages();
    for (let i = 1; i <= N; i++) { doc.setPage(i); f(8, 0, [87, 91, 84]); doc.text(`${lim(S.local.nombre)}  ·  ${nombre}  ·  ${i} de ${N}`, 196, 290, { align: 'right' }); if (S.demo) { f(11, 1, [184, 31, 18]); doc.text('Datos de ejemplo, no válido como registro', I, 290); } }
    return doc.output('blob');
  }
  return { cargar, hacer };
})();
