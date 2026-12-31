{
const $ = i => document.getElementById(i), CLAVE = 'tajo1';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const DIA = 864e5, ESPERA = 4, EST = { borrador: 'Borrador', enviado: 'Enviado', aceptado: 'Aceptado', rechazado: 'Rechazado' };
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const VACIO = { nombre: '', nif: '', dir: '', tel: '', mail: '', logo: '', imp: 'iva21', dias: 30, notas: '' };

function ejemplo() {
  const h = Date.now(), p = (n, f, est, cli, dir, lineas, x) => ({ id: id(), n: new Date(h).getFullYear() + '-00' + n, f: h - f * DIA, est, env: h - f * DIA, cli: { nombre: cli, dir, tel: '', nif: '' }, lineas, dto: 0, imp: 'iva10', dias: 30, notas: '50 % al empezar y 50 % al terminar.', firma: null, ej: 1, ...x });
  return [
    p(3, 0, 'borrador', 'Marta Ruiz', 'Calle Mayor 14, 2º B', [{ d: 'Quitar azulejo viejo', q: 18, u: 'm²', p: 12 }, { d: 'Alicatar baño', q: 18, u: 'm²', p: 28 }, { d: 'Colocar plato de ducha', q: 1, u: 'ud', p: 240 }]),
    p(2, 6, 'enviado', 'Bar La Plaza', 'Plaza Nueva 3', [{ d: 'Pintar salón', q: 120, u: 'm²', p: 9 }], { imp: 'iva21' }),
    p(1, 11, 'aceptado', 'Andrés Gil', 'Avenida del Río 40', [{ d: 'Cambiar caldera', q: 1, u: 'ud', p: 1650 }]),
  ];
}
let S, abierto = null, ajustes = false, filtro = '', avisado = false;
// Un archivo importado o viejo puede traer campos mal: se normalizan al entrar
function sanear(x) {
  const s = v => typeof v === 'string' ? v : '', n = (v, d = 0) => typeof v === 'number' && isFinite(v) ? v : d;
  const img = v => /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s(v)) ? v : '';
  const neg = { ...VACIO }; for (const k of ['nombre', 'nif', 'dir', 'tel', 'mail', 'notas']) neg[k] = s(x.neg?.[k]);
  neg.logo = img(x.neg?.logo); neg.imp = L.IMP[x.neg?.imp] ? x.neg.imp : 'iva21'; neg.dias = n(x.neg?.dias, 30);
  const u = v => L.UNIDADES.includes(v) ? v : 'ud';
  return {
    neg, tarifa: (x.tarifa || []).map(t => ({ d: s(t.d), u: u(t.u), p: n(t.p) })),
    pres: x.pres.map(p => ({
      id: /^\w+$/.test(p.id) ? p.id : id(), n: s(p.n), f: n(p.f, Date.now()), env: n(p.env) || null, est: EST[p.est] ? p.est : 'borrador',
      cli: { nombre: s(p.cli?.nombre), dir: s(p.cli?.dir), tel: s(p.cli?.tel), nif: s(p.cli?.nif) },
      lineas: (p.lineas || []).map(l => ({ d: s(l.d), q: n(l.q), u: u(l.u), p: n(l.p) })),
      dto: n(p.dto), imp: L.IMP[p.imp] ? p.imp : 'iva21', dias: n(p.dias, 30), notas: s(p.notas), ej: p.ej ? 1 : 0,
      firma: p.firma && img(p.firma.img) ? { img: p.firma.img, nombre: s(p.firma.nombre), f: n(p.firma.f) } : null,
    })),
  };
}
let roto = null;
try { roto = localStorage.getItem(CLAVE); S = roto && sanear(JSON.parse(roto)); }
catch (e) { try { if (roto) localStorage.setItem(CLAVE + '-roto', roto); } catch (_) {} }
S ||= { neg: { ...VACIO }, tarifa: [], pres: ejemplo() };
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(S)); avisado = false; return true; }
  catch (e) { if (!avisado) aviso('No se puede guardar en este dispositivo. Haz una copia desde Mis datos.'); avisado = true; return false; }
}
let reloj;
function aviso(t, boton, fn) {
  const a = $('aviso'); a.textContent = t; a.classList.add('si'); clearTimeout(reloj);
  if (boton) { const b = document.createElement('button'); b.textContent = boton; b.onclick = () => { a.classList.remove('si'); fn(); }; a.append(b); }
  reloj = setTimeout(() => a.classList.remove('si'), boton ? 8000 : 4500);
}
const P = () => S.pres.find(p => p.id === abierto);
const fecha = f => new Date(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const opciones = (o, v) => Object.entries(o).map(([k, t]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(t)}</option>`).join('');
const unidades = v => L.UNIDADES.map(u => `<option${u === v ? ' selected' : ''}>${u}</option>`).join('');
const sinRespuesta = p => p.est === 'enviado' && Date.now() - (p.env || p.f) > ESPERA * DIA;

// ---- Lista
function pintaLista() {
  const pend = S.pres.filter(p => p.est === 'enviado'), suma = pend.reduce((a, p) => a + L.totales(p).total, 0);
  $('lista').innerHTML = `<header><div class="fila"><h1>Tajo</h1><button class="liso" data-a="ajustes">Mis datos</button></div>
    <p class="pend">${L.euros(suma)}</p><p>${pend.length === 1 ? 'En 1 presupuesto sin respuesta' : `En ${pend.length} presupuestos sin respuesta`}</p>
    <button class="fuerte" id="nuevo" data-a="nuevo">Nuevo presupuesto</button>
    <input id="busca" type="search" placeholder="Buscar cliente, calle o trabajo" aria-label="Buscar" value="${esc(filtro)}"></header><ul id="filas"></ul>`;
  pintaFilas();
}
function pintaFilas() {
  const q = filtro.toLowerCase(), v = S.pres.filter(p => !q || [p.n, p.cli.nombre, p.cli.dir, ...p.lineas.map(l => l.d)].join(' ').toLowerCase().includes(q)).sort((a, b) => b.f - a.f);
  $('filas').innerHTML = v.map(p => `<li><button class="p" data-a="abrir" data-id="${p.id}" aria-current="${p.id === abierto && !ajustes}"><b>${esc(p.cli.nombre || 'Sin nombre')}</b><b>${L.euros(L.totales(p).total)}</b><span>${EST[p.est]}${p.ej ? ', de ejemplo' : ''}</span><span>${fecha(p.f)}</span></button>
    ${sinRespuesta(p) ? `<div class="toca"><button data-a="recordar" data-id="${p.id}">Preguntar por él</button></div>` : ''}</li>`).join('')
    || `<li class="vacio">${q ? 'Ningún presupuesto coincide.' : 'Aún no hay presupuestos. Toca «Nuevo presupuesto» y dicta el primero.'}</li>`;
}
// ---- Hoja
function pintaHoja() {
  document.body.dataset.ver = ajustes || P() ? 'hoja' : 'lista';
  if (ajustes) return pintaAjustes();
  const p = P(), h = $('hoja');
  if (!p) { h.innerHTML = '<div class="papel"><h2>Elige un presupuesto o crea uno nuevo</h2></div>'; return; }
  const f = p.firma, campo = (k, t, x = '') => `<div><label for="c-${k}">${t}</label><input id="c-${k}" data-c="${k}" value="${esc(p.cli[k])}" autocomplete="off" ${x}></div>`;
  h.innerHTML = `<div class="barra"><button class="liso volver" data-a="volver">Volver</button><div><button class="liso" data-a="duplicar">Duplicar</button><button class="liso" data-a="borrar">Borrar</button></div></div>
  <div class="papel"><div class="cab"><div><h2>Presupuesto ${esc(p.n)}</h2><p>${fecha(p.f)}${p.ej ? ', datos de ejemplo' : ''}</p></div><select id="est" aria-label="Estado">${opciones(EST, p.est)}</select></div>
  <fieldset ${f ? 'disabled' : ''}><div class="dos">${campo('nombre', 'Cliente')}${campo('tel', 'Teléfono', 'type="tel"')}${campo('dir', 'Dirección de la obra')}${campo('nif', 'NIF (opcional)')}</div>
  <div class="lineas" id="lineas"></div>
  ${f ? '' : `<div class="dicta"><label for="dicta">Dicta o escribe los trabajos</label><textarea id="dicta" rows="2" placeholder="alicatar 12 metros cuadrados a 28, cambiar grifo 85"></textarea><p>Para dictar, usa el micrófono del teclado. Separa los trabajos con comas.</p><button type="button" class="fuerte" data-a="anadir">Añadir trabajos</button></div>`}
  <div class="tot"><div><span>Suma</span><span id="t-suma"></span></div><div><label for="dto">Descuento %</label><input id="dto" inputmode="decimal" value="${L.cifra(p.dto)}"></div>
  <div><select id="imp" aria-label="Impuesto">${opciones(Object.fromEntries(Object.entries(L.IMP).map(([k, v]) => [k, v[0]])), p.imp)}</select><span id="t-imp"></span></div><div class="gran"><span>Total</span><span id="t-total"></span></div></div>
  <label for="notas">Condiciones</label><textarea id="notas" rows="3" placeholder="Forma de pago, plazos, qué no está incluido">${esc(p.notas)}</textarea>
  <div class="dos"><div><label for="dias">Válido durante (días)</label><input id="dias" inputmode="numeric" value="${p.dias}"></div></div></fieldset>
  ${f ? `<div class="firmado"><b>Aceptado por ${esc(f.nombre)}</b><p>${new Date(f.f).toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' })}</p><img src="${f.img}" alt="Firma de ${esc(f.nombre)}"><button data-a="desfirmar">Quitar la firma para modificar</button></div>` : ''}</div>
  <div class="pie">${f ? '' : '<button data-a="firmar">Firmar aquí</button>'}<button class="fuerte" data-a="pdf">Enviar PDF</button></div>`;
  pintaLineas(); PDF.cargar().catch(() => {});
}
function pintaLineas() {
  const p = P();
  $('lineas').innerHTML = p.lineas.map((l, i) => `<div class="l" data-i="${i}"><input class="d" data-l="d" aria-label="Trabajo" value="${esc(l.d)}"><input data-l="q" inputmode="decimal" aria-label="Cantidad" value="${L.cifra(l.q)}"><select data-l="u" aria-label="Unidad">${unidades(l.u)}</select><input data-l="p" inputmode="decimal" aria-label="Precio" placeholder="Precio" class="${l.p ? '' : 'falta'}" value="${l.p ? L.cifra(l.p) : ''}"><output></output><button type="button" class="quita" data-a="quitar" aria-label="Quitar ${esc(l.d)}">×</button></div>`).join('') || '<p class="vacio">Sin trabajos todavía.</p>';
  cuentas();
}
function cuentas() {
  const p = P(), t = L.totales(p);
  document.querySelectorAll('#lineas .l').forEach((e, i) => e.querySelector('output').textContent = L.euros(L.linea(p.lineas[i])));
  $('t-suma').textContent = L.euros(t.suma); $('t-imp').textContent = L.euros(t.imp); $('t-total').textContent = L.euros(t.total);
}
const tocado = () => { const p = P(); if (p) p.ej = 0; guardar(); };
// La app recuerda los precios que se van usando
function aprender(p) {
  for (const l of p.lineas) if (l.p && l.d) { const g = L.buscar(l.d, S.tarifa); if (g) { g.p = l.p; g.u = l.u; } else S.tarifa.push({ d: l.d, u: l.u, p: l.p }); }
}
// ---- Mis datos
function pintaAjustes() {
  const n = S.neg, c = (k, t, x = '') => `<div><label for="n-${k}">${t}</label><input id="n-${k}" data-n="${k}" value="${esc(n[k])}" ${x}></div>`;
  $('hoja').innerHTML = `<div class="barra"><button class="liso volver" data-a="volver">Volver</button></div><div class="papel ajustes"><h1>Mis datos</h1><p class="nota">Salen en la cabecera de cada PDF.</p>
  <div class="dos">${c('nombre', 'Tu nombre o empresa')}${c('nif', 'NIF')}${c('tel', 'Teléfono', 'type="tel"')}${c('mail', 'Correo', 'type="email"')}${c('dir', 'Dirección')}
  <div><label for="n-imp">Impuesto habitual</label><select id="n-imp" data-n="imp">${opciones(Object.fromEntries(Object.entries(L.IMP).map(([k, v]) => [k, v[0]])), n.imp)}</select></div></div>
  <label for="n-notas">Condiciones habituales</label><textarea id="n-notas" data-n="notas" rows="3">${esc(n.notas)}</textarea>
  <label for="logo">Logotipo</label>${n.logo ? `<img id="logo-v" src="${n.logo}" alt="Tu logotipo"><button data-a="sinlogo">Quitar logotipo</button>` : '<input id="logo" type="file" accept="image/*">'}
  <h2>Mis precios</h2><p class="nota">Se guardan solos al enviar o firmar. Si dictas un trabajo sin precio, se usa el de aquí.</p><div id="tarifa">${S.tarifa.map((t, i) => `<div class="tar" data-i="${i}"><input data-t="d" aria-label="Trabajo" value="${esc(t.d)}"><select data-t="u" aria-label="Unidad">${unidades(t.u)}</select><input data-t="p" inputmode="decimal" aria-label="Precio" value="${L.cifra(t.p)}"><button data-a="quitarprecio" aria-label="Quitar ${esc(t.d)}">×</button></div>`).join('')}</div>
  <p style="margin-top:10px"><button data-a="masprecio">Añadir precio</button></p>
  <h2>Copia de seguridad</h2><p class="nota">Todo se guarda solo en este dispositivo. Si pierdes el móvil o borras los datos del navegador, solo podrás recuperarlo con una copia.</p>
  <div class="fila" style="margin-top:10px"><button data-a="copia">Guardar copia</button></div><label for="importa">Recuperar una copia (sustituye lo que hay ahora)</label><input id="importa" type="file" accept=".json,application/json"><p style="height:30px"></p></div>`;
}
// ---- Archivos
async function entregar(blob, nombre, texto) {
  const file = new File([blob], nombre, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text: texto }); return 'compartido'; }
    catch (e) { if (e.name === 'AbortError') return 'cancelado'; }
  }
  if (window.claude?.use) {
    const d = await claude.use('downloads');
    if (!d) throw new Error('Aquí no se pueden descargar archivos');
    try { await d.save({ filename: nombre, data: blob }); return 'descargado'; } catch (e) { return 'cancelado'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000); return 'descargado';
}
function falta(p) {
  if (!p.cli.nombre.trim()) return ['Escribe el nombre del cliente', 'c-nombre'];
  if (!p.lineas.length) return ['Añade al menos un trabajo', 'dicta'];
  if (p.lineas.some(l => !l.p)) return ['Hay trabajos sin precio', null];
}
function completo(p) {
  const x = !p.firma && falta(p); if (!x) return true;
  aviso(x[0]); (x[1] ? $(x[1]) : document.querySelector('.falta'))?.focus(); return false;
}
async function enviar() {
  const p = P(); if (!completo(p)) return;
  if (!S.neg.nombre.trim()) return aviso('Falta tu nombre en la cabecera', 'Rellenar', () => { ajustes = true; todo(); $('n-nombre').focus(); });
  try {
    if (!window.jspdf) await PDF.cargar();
    const r = await entregar(PDF.hacer(p, S.neg), `Presupuesto ${p.n}.pdf`, `Presupuesto ${p.n}: ${L.euros(L.totales(p).total)}`);
    if (r === 'cancelado') return;
    aprender(p); if (p.est === 'borrador') { p.est = 'enviado'; p.env = Date.now(); }
    guardar(); todo(); aviso(r === 'compartido' ? 'Presupuesto marcado como enviado' : 'PDF guardado y marcado como enviado');
  } catch (e) { console.error(e); aviso(e.message || 'No se pudo crear el PDF'); }
}
// ---- Firma
const cv = $('firma-c'), cx = cv.getContext('2d'); let trazo = 0, lápiz = null;
function limpiar() { const r = cv.getBoundingClientRect(), k = 2; cv.width = r.width * k; cv.height = r.height * k; cx.scale(k, k); cx.lineWidth = 2.6; cx.lineCap = cx.lineJoin = 'round'; cx.strokeStyle = '#10204f'; trazo = 0; $('firma-e').textContent = ''; }
const punto = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left - cv.clientLeft, e.clientY - r.top - cv.clientTop]; };
cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); lápiz = punto(e); };
cv.onpointermove = e => { if (!lápiz) return; const q = punto(e); cx.beginPath(); cx.moveTo(...lápiz); cx.lineTo(...q); cx.stroke(); trazo += Math.hypot(q[0] - lápiz[0], q[1] - lápiz[1]); lápiz = q; };
cv.onpointerup = cv.onpointercancel = () => lápiz = null;
$('firma-b').onclick = limpiar; $('firma-x').onclick = () => $('firma').close();
$('firma-f').onsubmit = e => {
  e.preventDefault(); const n = $('firma-n').value.trim();
  if (!n) return $('firma-e').textContent = 'Escribe el nombre de quien firma.';
  if (trazo < 40) return $('firma-e').textContent = 'Falta la firma.';
  // Imagen con la misma proporción que en el PDF, sin deformar
  const c = document.createElement('canvas'); c.width = 600; c.height = 240;
  const k = Math.min(600 / cv.width, 240 / cv.height); c.getContext('2d').drawImage(cv, 0, (240 - cv.height * k) / 2, cv.width * k, cv.height * k);
  const p = P(); p.firma = { img: c.toDataURL('image/png'), nombre: n, f: Date.now() }; p.est = 'aceptado';
  aprender(p); tocado(); $('firma').close(); todo(); aviso('Presupuesto aceptado');
};
// ---- Acciones
const A = {
  nuevo() {
    const n = S.neg, p = { id: id(), n: L.siguiente(S.pres.filter(x => !x.ej), new Date().getFullYear()), f: Date.now(), env: null, est: 'borrador', cli: { nombre: '', dir: '', tel: '', nif: '' }, lineas: [], dto: 0, imp: n.imp, dias: n.dias, notas: n.notas, firma: null, ej: 0 };
    S.pres = S.pres.filter(x => !x.ej); S.pres.push(p); abierto = p.id; ajustes = false; filtro = ''; guardar(); todo(); $('hoja').scrollTop = 0; $('c-nombre').focus();
    navigator.storage?.persist?.().catch(() => {});
  },
  abrir(b) { abierto = b.dataset.id; ajustes = false; todo(); $('hoja').scrollTop = 0; },
  volver() { abierto = null; ajustes = false; todo(); },
  ajustes() { ajustes = true; todo(); $('hoja').scrollTop = 0; },
  anadir() {
    const p = P(), t = $('dicta'), n = L.leer(t.value, S.tarifa); if (!n.length) return t.focus();
    p.lineas.push(...n); t.value = ''; tocado(); pintaLineas(); pintaLista();
    const s = n.filter(l => !l.p).length; if (s) { aviso(s === 1 ? 'Falta un precio' : `Faltan ${s} precios`); document.querySelector('.falta')?.focus(); }
  },
  quitar(b) {
    const p = P(), i = +b.closest('.l').dataset.i, [l] = p.lineas.splice(i, 1); tocado(); pintaLineas(); pintaLista();
    aviso('Trabajo quitado', 'Deshacer', () => { p.lineas.splice(i, 0, l); guardar(); todo(); });
  },
  duplicar() {
    const o = P(), p = { ...structuredClone(o), id: id(), n: L.siguiente(S.pres, new Date().getFullYear()), f: Date.now(), env: null, est: 'borrador', firma: null, ej: 0 };
    S.pres.push(p); abierto = p.id; guardar(); todo(); aviso('Copia creada: ' + p.n);
  },
  borrar() { const p = P(); S.pres = S.pres.filter(x => x !== p); abierto = null; guardar(); todo(); aviso('Presupuesto borrado', 'Deshacer', () => { S.pres.push(p); guardar(); todo(); }); },
  firmar() { const p = P(); if (!completo(p)) return; $('firma-r').textContent = `Presupuesto ${p.n}, total ${L.euros(L.totales(p).total)}`; $('firma-n').value = p.cli.nombre; $('firma').showModal(); limpiar(); },
  desfirmar() { const p = P(), f = p.firma, e = p.est; p.firma = null; p.est = 'borrador'; guardar(); todo(); aviso('Firma quitada', 'Deshacer', () => { p.firma = f; p.est = e; guardar(); todo(); }); },
  pdf: enviar,
  recordar(b) {
    const p = S.pres.find(x => x.id === b.dataset.id);
    if (!p.cli.tel) { A.abrir(b); $('c-tel').focus(); return aviso('Añade el teléfono para escribirle'); }
    const t = `Hola, ${p.cli.nombre}. ¿Pudiste ver el presupuesto ${p.n} de ${L.euros(L.totales(p).total)}? Si tienes alguna duda, dime.`;
    const a = document.createElement('a'); a.href = `https://wa.me/${L.telefono(p.cli.tel)}?text=${encodeURIComponent(t)}`; a.target = '_blank'; a.rel = 'noopener'; a.click();
    p.env = Date.now(); guardar(); pintaLista();
  },
  sinlogo() { S.neg.logo = ''; guardar(); pintaAjustes(); },
  masprecio() { S.tarifa.push({ d: '', u: 'ud', p: 0 }); pintaAjustes(); [...document.querySelectorAll('[data-t=d]')].pop().focus(); },
  quitarprecio(b) { S.tarifa.splice(+b.closest('.tar').dataset.i, 1); guardar(); pintaAjustes(); },
  async copia() { try { await entregar(new Blob([JSON.stringify(S)], { type: 'application/json' }), 'tajo-copia.json'); } catch (e) { aviso(e.message); } },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a](b); });
document.addEventListener('input', e => {
  const x = e.target, d = x.dataset;
  if (x.id === 'busca') { filtro = x.value; return pintaFilas(); }
  if (d.n) { S.neg[d.n] = x.value; return guardar(); }
  if (d.t) { const t = S.tarifa[+x.closest('.tar').dataset.i]; t[d.t] = d.t === 'p' ? L.num(x.value) : x.value; return guardar(); }
  const p = P(); if (!p || ajustes) return;
  if (d.c) p.cli[d.c] = x.value;
  else if (d.l) { const l = p.lineas[+x.closest('.l').dataset.i]; l[d.l] = 'qp'.includes(d.l) ? L.num(x.value) : x.value; if (d.l === 'p') x.classList.toggle('falta', !l.p); }
  else if (x.id === 'dto') p.dto = Math.min(100, Math.max(0, L.num(x.value)));
  else if (x.id === 'dias') p.dias = Math.max(1, Math.round(L.num(x.value)));
  else if (x.id === 'imp') p.imp = x.value;
  else if (x.id === 'notas') p.notas = x.value;
  else if (x.id === 'est') { p.est = x.value; if (p.est === 'enviado') p.env = Date.now(); }
  else return;
  tocado(); cuentas(); pintaLista();
});
document.addEventListener('change', async e => {
  const x = e.target, f = x.files?.[0]; if (!f) return;
  if (x.id === 'logo') try {
    const b = await createImageBitmap(f), k = Math.min(1, 500 / Math.max(b.width, b.height)), c = document.createElement('canvas');
    c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); S.neg.logo = c.toDataURL('image/png'); guardar(); pintaAjustes();
  } catch (_) { aviso('Esa imagen no se puede leer. Prueba con PNG o JPG.'); }
  if (x.id === 'importa') try {
    const v = S; S = sanear(JSON.parse(await f.text())); abierto = null; ajustes = false; guardar(); todo();
    aviso(`Copia recuperada: ${S.pres.length} presupuestos`, 'Deshacer', () => { S = v; guardar(); todo(); });
  } catch (_) { aviso('Ese archivo no es una copia de Tajo.'); }
});
function todo() { pintaLista(); pintaHoja(); }
if (matchMedia('(min-width:860px)').matches) abierto = [...S.pres].sort((a, b) => b.f - a.f)[0]?.id;
todo();
if ('serviceWorker' in navigator && !window.claude) navigator.serviceWorker.register('sw.js').catch(() => {});
}
