// Lógica sin pantalla: números, lectura de frases dictadas y totales.
(function (g) {
  const PAL = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 };
  const NUM = '\\d+(?:[.,]\\d+)*';
  const UNI = [
    ['m²', 'm2|m²|metros?\\s+cuadrados?'],
    ['m³', 'm3|m³|metros?\\s+c[uú]bicos?'],
    ['ml', 'ml|metros?\\s+lineales?|metros?|m'],
    ['h', 'horas?|h'],
    ['día', 'd[ií]as?'],
    ['kg', 'kilos?|kg'],
    ['ud', 'unidades|unidad|uds?|piezas?'],
  ];
  const TODAS = UNI.map(u => u[1]).join('|');
  const FIN = '(?![\\wáéíóúñ²³])';

  // "1.200,50" → 1200.5 · "28,5" → 28.5 · "1.200" → 1200 · "28.50" → 28.5
  function num(s) {
    s = String(s == null ? '' : s).replace(/[^\d.,-]/g, '');
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    const n = parseFloat(s);
    return isFinite(n) ? n : 0;
  }
  const unidad = t => (UNI.find(u => new RegExp('^(?:' + u[1] + ')$', 'i').test(t.trim())) || ['ud'])[0];
  const llano = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const RUIDO = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'en', 'para', 'con', 'y', 'a']);
  const claves = s => llano(s).split(/[^a-z0-9]+/).filter(p => p && !RUIDO.has(p)).map(p => p.replace(/(es|s)$/, ''));

  // Precio guardado cuyo nombre tiene las mismas palabras
  function buscar(nombre, tarifa) {
    const c = claves(nombre).sort().join(' ');
    return c ? (tarifa || []).find(t => claves(t.d).sort().join(' ') === c) : null;
  }

  function leerFrase(frase, tarifa) {
    let t = ' ' + frase.trim().replace(/[.\s]+$/, '') + ' ', p = null, q = null, u = null, m;
    t = t.replace(/^ (un|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez) /i, (_, w) => ' ' + PAL[w.toLowerCase()] + ' ');
    // precio: "a 28", "por 300", "85 euros", y al final "el metro" o "cada uno"
    const cola = '\\s*(?:€|euros?)?(?:\\s*\\/?\\s*(?:(?:el|la|cada|por)\\s+)?(?:' + TODAS + '|un[oa]))?\\s*$';
    if ((m = t.match(new RegExp('\\s(?:a|por|@)\\s+(' + NUM + ')' + cola, 'i')))) { p = num(m[1]); t = t.slice(0, m.index) + ' '; }
    else if ((m = t.match(new RegExp('\\s(' + NUM + ')\\s*(?:€|euros?)(?:\\s+(?:cada\\s+)?un[oa])?\\s*$', 'i')))) { p = num(m[1]); t = t.slice(0, m.index) + ' '; }
    // cantidad con unidad en cualquier sitio
    if ((m = t.match(new RegExp('\\s(' + NUM + ')\\s*(' + TODAS + ')' + FIN + '(?:\\s+de(?=\\s))?', 'i')))) {
      q = num(m[1]); u = unidad(m[2]); t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length);
    } else if ((m = t.match(new RegExp('^\\s(' + NUM + ')\\s+(?=\\S)')))) {
      q = num(m[1]); t = ' ' + t.slice(m[0].length);
    } else if (p !== null && (m = t.match(new RegExp('(\\S+)\\s(' + NUM + ')\\s*$'))) && !/^de$/i.test(m[1])) {
      q = num(m[2]); t = t.slice(0, m.index) + m[1] + ' ';
    }
    // "cambiar grifo 85": número suelto al final, sin más pistas
    if (p === null && (m = t.match(new RegExp('(\\S+)\\s(' + NUM + ')\\s*$'))) && !/^de$/i.test(m[1])) {
      p = num(m[2]); t = t.slice(0, m.index) + m[1] + ' ';
    }
    let d = t.replace(/\s+/g, ' ').trim().replace(/^de\s+/i, '');
    d = d ? d[0].toUpperCase() + d.slice(1) : 'Trabajo';
    const g = buscar(d, tarifa);
    if (g) { if (p === null) p = g.p; if (u === null) u = g.u; }
    return { d, q: q === null ? 1 : q, u: u || 'ud', p: p === null ? 0 : p };
  }
  const leer = (texto, tarifa) => texto.split(/\n|;|,(?=\s)|\s+y\s+(?:luego|despu[eé]s)\s+/i)
    .map(s => s.trim()).filter(s => /[\wáéíóúñ]/i.test(s)).map(s => leerFrase(s, tarifa));

  const IMP = {
    iva21: ['IVA 21 %', 21], iva10: ['IVA 10 %', 10], igic7: ['IGIC 7 %', 7], no: ['Impuestos no incluidos', 0],
  };
  const cent = x => Math.round((x + Number.EPSILON * Math.sign(x)) * 100 + 1e-7);
  const linea = l => cent(num2(l.q) * num2(l.p));
  function num2(x) { return typeof x === 'number' && isFinite(x) ? x : 0; }
  // Todo en céntimos enteros
  function totales(p) {
    const suma = p.lineas.reduce((a, l) => a + linea(l), 0);
    const dto = Math.round(suma * num2(p.dto) / 100), base = suma - dto;
    const imp = Math.round(base * (IMP[p.imp] || IMP.iva21)[1] / 100);
    return { suma, dto, base, imp, total: base + imp };
  }
  const euros = c => {
    const n = Math.abs(c), e = String(Math.floor(n / 100)).replace(/\B(?=(\d{3})+$)/g, '.');
    return (c < 0 ? '-' : '') + e + ',' + String(n % 100).padStart(2, '0') + ' €';
  };
  const cifra = n => String(Math.round(num2(n) * 1000) / 1000).replace('.', ',');
  function telefono(s) {
    s = String(s || '').replace(/[^\d+]/g, '');
    if (s.startsWith('+')) return s.slice(1);
    if (s.startsWith('00')) return s.slice(2);
    return s.length === 9 ? '34' + s : s;
  }
  function siguiente(lista, ano) {
    const n = lista.map(p => p.n.match(/^(\d{4})-(\d+)$/)).filter(m => m && +m[1] === ano).map(m => +m[2]);
    return ano + '-' + String(Math.max(0, ...n) + 1).padStart(3, '0');
  }
  const L = { num, leer, leerFrase, buscar, linea, totales, euros, cifra, telefono, siguiente, IMP, UNIDADES: ['ud', 'm²', 'ml', 'm³', 'h', 'día', 'kg'] };
  if (typeof module !== 'undefined') module.exports = L; else g.L = L;
})(typeof self !== 'undefined' ? self : this);
