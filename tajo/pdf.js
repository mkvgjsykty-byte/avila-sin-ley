// Genera el PDF del presupuesto. jsPDF se carga solo al hacer falta.
const PDF = (() => {
  let carga;
  const cargar = () => carga ||= new Promise((ok, mal) => {
    const s = document.createElement('script'); s.src = 'lib/jspdf.umd.min.js';
    s.onload = ok; s.onerror = () => { carga = null; mal(new Error('No se pudo cargar el generador de PDF')); };
    document.head.append(s);
  });
  // Las fuentes básicas del PDF solo tienen letras latinas
  const lim = s => String(s || '').normalize('NFC').replace(/[^\n\x20-\x7e\xa0-\xff€–—‘’“”•…]/g, '');
  const fecha = d => new Date(d).toLocaleDateString('es-ES');

  function hacer(p, neg) {
    const doc = new jspdf.jsPDF({ unit: 'mm', format: 'a4' }), I = 18, D = 192, t = L.totales(p);
    let y = 20;
    const f = (tam, g, c) => { doc.setFont('helvetica', g ? 'bold' : 'normal'); doc.setFontSize(tam); doc.setTextColor(...(c || [22, 24, 29])); };
    const gris = [90, 96, 108], azul = [28, 63, 168];
    const sitio = h => { if (y + h > 276) { doc.addPage(); y = 20; return true; } };
    doc.setFillColor(...azul); doc.rect(0, 0, 210, 6, 'F');
    let xt = I;
    if (neg.logo) try {
      const g = doc.getImageProperties(neg.logo), k = Math.min(38 / g.width, 22 / g.height);
      doc.addImage(neg.logo, 'PNG', I, 14, g.width * k, g.height * k); xt = I + g.width * k + 5;
    } catch (e) { console.warn('Logo no válido', e); }
    f(14, 1); const nom = doc.splitTextToSize(lim(neg.nombre || 'Presupuesto'), 122 - xt); doc.text(nom, xt, y); y += nom.length * 6;
    f(9, 0, gris);
    for (const s of [neg.nif && 'NIF ' + neg.nif, neg.dir, [neg.tel, neg.mail].filter(Boolean).join(' · ')].filter(Boolean)) {
      const q = doc.splitTextToSize(lim(s), 122 - xt); doc.text(q, xt, y); y += q.length * 4.4;
    }
    f(18, 1, azul); doc.text('Presupuesto', D, 20, { align: 'right' });
    f(10, 0); doc.text(['Nº ' + p.n, 'Fecha: ' + fecha(p.f), 'Válido hasta: ' + fecha(p.f + p.dias * 864e5)], D, 27, { align: 'right' });
    y = Math.max(y, 42) + 6;
    f(9, 0, gris); doc.text('Cliente', I, y); y += 5;
    f(11, 1); const cn = doc.splitTextToSize(lim(p.cli.nombre || '-'), 170); doc.text(cn, I, y); y += cn.length * 5;
    f(10); for (const s of [p.cli.nif && 'NIF ' + p.cli.nif, p.cli.dir, p.cli.tel].filter(Boolean)) { const q = doc.splitTextToSize(lim(s), 170); doc.text(q, I, y); y += q.length * 4.6; }
    y += 6;
    const cab = () => {
      doc.setFillColor(...azul); doc.rect(I, y, D - I, 8, 'F'); f(9, 1, [255, 255, 255]);
      doc.text('Trabajo', I + 2, y + 5.4); doc.text('Cantidad', 130, y + 5.4, { align: 'right' }); doc.text('Precio', 160, y + 5.4, { align: 'right' }); doc.text('Importe', D - 2, y + 5.4, { align: 'right' }); y += 8;
    };
    cab();
    for (const l of p.lineas) {
      f(10); const q = doc.splitTextToSize(lim(l.d), 90), h = q.length * 4.8 + 4;
      if (sitio(h)) { cab(); f(10); }
      doc.text(q, I + 2, y + 5.4); doc.text(L.cifra(l.q) + ' ' + l.u, 130, y + 5.4, { align: 'right' });
      doc.text(L.euros(Math.round(l.p * 100)), 160, y + 5.4, { align: 'right' }); doc.text(L.euros(L.linea(l)), D - 2, y + 5.4, { align: 'right' });
      y += h; doc.setDrawColor(207, 211, 219); doc.line(I, y, D, y);
    }
    sitio(36); y += 7;
    const fila = (a, b) => { f(10); doc.text(a, 125, y); doc.text(b, D - 2, y, { align: 'right' }); y += 6; };
    if (t.dto) { fila('Suma', L.euros(t.suma)); fila('Descuento ' + L.cifra(p.dto) + ' %', L.euros(-t.dto)); }
    if (p.imp !== 'no') { fila('Base imponible', L.euros(t.base)); fila(L.IMP[p.imp][0], L.euros(t.imp)); }
    doc.setDrawColor(22, 24, 29); doc.setLineWidth(.5); doc.line(125, y - 2, D, y - 2); doc.setLineWidth(.2); y += 5;
    f(15, 1); doc.text('Total', 125, y); doc.text(L.euros(t.total), D - 2, y, { align: 'right' }); y += 5;
    if (p.imp === 'no') { f(9, 0, gris); doc.text('Impuestos no incluidos', D - 2, y, { align: 'right' }); }
    y += 9;
    if (p.notas) {
      sitio(14); f(10, 1); doc.text('Condiciones', I, y); y += 5; f(9.5);
      for (const s of doc.splitTextToSize(lim(p.notas), D - I)) { sitio(5); f(9.5); doc.text(s, I, y); y += 4.6; }
      y += 6;
    }
    sitio(42); f(10, 1); doc.text('Aceptado por el cliente', I, y);
    if (p.firma) {
      doc.addImage(p.firma.img, 'PNG', I, y + 2, 60, 24); f(9.5);
      doc.text(doc.splitTextToSize(lim(p.firma.nombre + ', ' + new Date(p.firma.f).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })), 170), I, y + 31);
    } else { doc.line(I, y + 24, I + 70, y + 24); f(9, 0, gris); doc.text('Nombre, fecha y firma', I, y + 29); }
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) { doc.setPage(i); f(8, 0, gris); doc.text(p.n + '  ·  ' + i + ' de ' + n, D, 289, { align: 'right' }); }
    return doc.output('blob');
  }
  return { cargar, hacer };
})();
