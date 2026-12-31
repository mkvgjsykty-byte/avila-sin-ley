{
const $ = i => document.getElementById(i), CLAVE = 'fogon1';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const id = () => 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const hoy = () => L.dia(Date.now()), hora = t => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
const CADA = { 1: 'Cada día', 7: 'Cada semana', 15: 'Cada 15 días', 30: 'Cada mes' };
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const ARREGLOS = ['He ajustado el termostato y vuelvo a medir en una hora', 'He pasado el género a otra cámara', 'He tirado el género afectado', 'He avisado al técnico', 'La puerta estaba abierta; vuelvo a medir en 30 minutos'];
const ELAB = 'Elaborado', op = (o, v) => Object.entries(o).map(([k, t]) => `<option value="${esc(k)}"${String(v) === k ? ' selected' : ''}>${esc(t)}</option>`).join('');

function base(d) {
  return {
    demo: 0, inicio: d, quien: '', gente: [], local: { nombre: '', dir: '', resp: '', cierre: [] },
    equipos: [['Nevera de cocina', 0, 4, 2], ['Botellero de barra', 0, 8, 1], ['Congelador', null, -18, 2]].map(([n, min, max, veces]) => ({ id: id(), n, min, max, veces, alta: d })),
    tareas: [['Encimeras y tablas de corte', 1], ['Suelo de cocina', 1], ['Plancha y freidora', 1], ['Interior de neveras', 7], ['Campana y filtros', 15]].map(([n, cada]) => ({ id: id(), n, cada, alta: d })), reg: [],
  };
}
function ejemplo() {
  const h = hoy(), d0 = L.mas(h, -40), S = base(d0); S.demo = 1; S.local = { nombre: 'Bar La Esquina', dir: 'Calle del Pez 7', resp: 'Carmen Soto', cierre: [1] }; S.gente = ['Carmen', 'Iván']; S.quien = 'Carmen';
  const en = (d, hh, mm) => { const x = L.fecha(d); x.setHours(hh, mm); return +x; }, pon = (t, k, x) => { if (t <= Date.now()) S.reg.push({ id: id(), t, k, quien: S.gente[S.reg.length % 2], ...x }); };
  for (let i = 0; i <= 40; i++) {
    const d = L.mas(d0, i); if (L.cerrado(S, d)) continue;
    S.equipos.forEach((e, j) => { for (let v = 0; v < e.veces; v++) { if (d === h && (v || j)) continue; if (i === 33 && v) continue; const mal = i === 36 && !j && !v, x = mal ? 7.4 : [2.6, 5.1, -19.8][j] + ((i * 7 + v * 3) % 9) / 10; pon(en(d, v ? 22 : 9, 5 + j * 2), 'temp', { ref: e.id, n: e.n, v: Math.round(x * 10) / 10, lim: L.limite(e), ok: !mal, acc: mal ? ARREGLOS[4] : '' }); } });
    if (d !== h) for (const t of S.tareas) if (i % t.cada === 0 || (t.cada > 1 && L.limpiezas(S, d).find(x => x.t === t).toca)) pon(en(d, 23, 10), 'limp', { ref: t.id, n: t.n });
    if (i % 4 === 2) pon(en(d, 10, 30), 'merc', { n: 'Pechuga de pollo', prov: 'Cárnicas Gil', lote: 'P' + (310 + i), v: 3.1, ok: true, acc: '' });
    if (i % 9 === 4) pon(en(d, 17, 0), 'aceite', { n: 'Freidora', acc: 'Aceite cambiado' });
  }
  const a = L.mas(h, -2); pon(en(a, 12, 0), 'elab', { n: 'Croquetas de jamón', cad: h, fin: null }); pon(en(L.mas(h, -1), 12, 30), 'elab', { n: 'Ensaladilla', cad: L.mas(h, 1), fin: null });
  return S;
}
// Lo que viene de un archivo o de una versión vieja se normaliza antes de usarlo
function sanear(x) {
  const s = v => typeof v === 'string' ? v : '', n = (v, d = null) => typeof v === 'number' && isFinite(v) ? v : d, I = v => /^\w+$/.test(v) ? v : id(), F = v => /^\d{4}-\d\d-\d\d$/.test(v) ? v : hoy();
  if (!Array.isArray(x.reg)) throw new Error('Copia no válida');
  return {
    demo: x.demo ? 1 : 0, inicio: F(x.inicio), quien: s(x.quien), gente: (x.gente || []).map(s).filter(Boolean),
    local: { nombre: s(x.local?.nombre), dir: s(x.local?.dir), resp: s(x.local?.resp), cierre: (x.local?.cierre || []).filter(d => d >= 0 && d < 7) },
    equipos: (x.equipos || []).map(e => ({ id: I(e.id), n: s(e.n), min: n(e.min), max: n(e.max), veces: e.veces === 2 ? 2 : 1, alta: F(e.alta) })),
    tareas: (x.tareas || []).map(t => ({ id: I(t.id), n: s(t.n), cada: CADA[t.cada] ? +t.cada : 1, alta: F(t.alta) })),
    reg: x.reg.filter(r => ['temp', 'limp', 'merc', 'aceite', 'elab', 'inci'].includes(r.k) && n(r.t)).map(r => ({
      id: I(r.id), t: r.t, k: r.k, quien: s(r.quien), n: s(r.n), acc: s(r.acc),
      ...(r.ref ? { ref: I(r.ref) } : {}), ...(n(r.v) != null ? { v: r.v } : {}), ...(typeof r.ok === 'boolean' ? { ok: r.ok } : {}),
      ...(r.k === 'temp' ? { lim: s(r.lim) } : {}), ...(r.k === 'merc' ? { prov: s(r.prov), lote: s(r.lote) } : {}),
      ...(r.k === 'elab' ? { cad: F(r.cad), fin: r.fin ? { t: n(r.fin.t, r.t), como: s(r.fin.como), quien: s(r.fin.quien) } : null } : {}),
      ...(r.anul ? { anul: { t: n(r.anul.t, r.t), quien: s(r.anul.quien) } } : {}),
    })),
  };
}
let S, crudo = null;
try { crudo = localStorage.getItem(CLAVE); S = crudo && sanear(JSON.parse(crudo)); } catch (e) { try { if (crudo) localStorage.setItem(CLAVE + '-roto', crudo); } catch (_) {} }
S ||= ejemplo();
let ver = 'hoy', mes = hoy().slice(0, 7), sel = null, visto = hoy(), reloj; const borr = {}, neg = {}, otra = new Set();
function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(S)); return true; } catch (e) { aviso('No se puede guardar en este dispositivo. Haz una copia desde Mi local.'); return false; } }
function aviso(t) { const a = $('aviso'); a.textContent = t; a.classList.add('si'); clearTimeout(reloj); reloj = setTimeout(() => a.classList.remove('si'), 4500); }
function apuntar(k, x, msg) {
  const r = { id: id(), t: Date.now(), k, quien: S.quien, ...x }; S.reg.push(r);
  if (!guardar()) { S.reg.pop(); return false; }
  pinta(); aviso(msg); return true;
}
function hayQuien() { if (S.quien) return true; if (S.gente.length) { aviso('Elige primero quién anota'); $('quien')?.focus(); } else { ver = 'local'; pinta(); aviso('Añade primero a las personas que anotan'); $('persona').focus(); } return false; }

// ---- Hoy
function pinta() {
  document.querySelectorAll('nav button').forEach(b => b.dataset.v === ver ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  ({ hoy: pintaHoy, historial: pintaHist, local: pintaLocal })[ver]();
}
const demo = () => S.demo ? `<div class="demo fila"><span>Estás viendo un bar de ejemplo.</span><button class="fuerte" data-a="empezar">Empezar con mi local</button></div>` : '';
function pintaHoy() {
  const d = visto = hoy(), r = L.resumen(S, d), T = L.temps(S, d), C = L.limpiezas(S, d), tocan = C.filter(c => c.toca), luego = C.filter(c => !c.toca);
  $('cab').innerHTML = `<div class="fila"><h1>${L.fecha(d).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</h1>
    <div class="fila"><label for="quien">Anota</label><select id="quien">${S.quien ? '' : '<option value="">Elegir</option>'}${S.gente.map(g => `<option${g === S.quien ? ' selected' : ''}>${esc(g)}</option>`).join('')}</select></div></div>
    <p class="cuenta">${r.total ? r.faltan ? `${r.hechas} de ${r.total} registros hechos` : 'Todo anotado por hoy' : 'No hay nada programado para hoy'}</p><div class="barra"><i style="width:${r.total ? r.hechas / r.total * 100 : 0}%"></i></div>`;
  const elab = L.vivos(S, 'elab').filter(x => !x.fin).sort((a, b) => a.cad < b.cad ? -1 : 1);
  $('vista').innerHTML = `${demo()}<h2>Temperaturas</h2><div class="camaras">${T.map(camara).join('') || '<p class="nota">Añade tus neveras en Mi local.</p>'}</div>
    <h2>Limpieza</h2><ul class="lista">${tocan.map(c => `<li><div><b>${esc(c.t.n)}</b><span>${c.hecha ? `Hecho a las ${hora(c.reg.t)}, ${esc(c.reg.quien)}` : CADA[c.t.cada]}</span></div>${c.hecha ? '' : `<button class="fuerte" data-a="limpio" data-id="${c.t.id}" aria-label="Marcar hecho: ${esc(c.t.n)}">Hecho</button>`}</li>`).join('') || '<li>Hoy no toca ninguna limpieza.</li>'}</ul>
    ${luego.length ? `<p class="nota" style="margin-top:8px">Más adelante: ${luego.map(c => `${esc(c.t.n)} (${L.fecha(c.proxima).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })})`).join(', ')}</p>` : ''}
    <h2>Elaborados en cámara</h2><ul class="lista">${elab.map(x => { const q = L.entre(d, x.cad); return `<li><div><b>${esc(x.n)}</b><span class="${q <= 0 ? 'mal' : ''}">${q < 0 ? 'Pasado de fecha' : q === 0 ? 'Usar hoy' : q === 1 ? 'Usar hoy o mañana' : `Quedan ${q} días`}</span></div><div><button data-a="fin" data-id="${x.id}" data-como="Gastado">Gastado</button> <button data-a="fin" data-id="${x.id}" data-como="Tirado">Tirado</button></div></li>`; }).join('') || '<li>Sin elaborados guardados.</li>'}</ul>
    <h2>Anotar algo más</h2><div class="otros"><button data-a="forma" data-f="merc">Mercancía recibida</button><button data-a="forma" data-f="elab">Nuevo elaborado</button><button data-a="forma" data-f="aceite">Aceite</button><button data-a="forma" data-f="inci">Incidencia</button></div>`;
}
function camara({ e, l, falta }) {
  const u = l[l.length - 1], leer = falta > 0 || otra.has(e.id), n = neg[e.id] ??= e.max != null && e.max < 0;
  return `<div class="cam" data-e="${e.id}"><h3>${esc(e.n)}</h3><p class="lim">${L.limite(e)}</p>
  <div class="lcd${!leer && u && !u.ok ? ' ko' : ''}">${leer ? `<button data-a="signo" aria-pressed="${n}" aria-label="Bajo cero">-</button><input id="t-${e.id}" inputmode="decimal" autocomplete="off" maxlength="5" placeholder="88.8" aria-label="Temperatura de ${esc(e.n)}" value="${esc(borr[e.id] || '')}">` : `<output>${u.v.toFixed(1)}</output>`}<small>°C</small></div>
  <div class="fila">${u ? `<span>${l.map(r => `${L.c(r.v)} °C a las ${hora(r.t)}`).join(', ')}</span>` : ''}${leer ? `<button class="fuerte" data-a="medir">${u && falta ? 'Guardar segunda lectura' : 'Guardar'}</button>` : '<button class="liso" data-a="otra">Medir otra vez</button>'}</div></div>`;
}
// ---- Historial
function texto(r) {
  const v = r.v != null ? ` ${L.c(r.v)} °C` : '';
  return { temp: r.n + v, limp: 'Limpieza: ' + r.n, merc: `${r.ok ? 'Recibido' : 'Rechazado'}: ${[r.n + v, r.prov, r.lote && 'lote ' + r.lote].filter(Boolean).join(', ')}`, aceite: `${r.n}: ${r.acc}`, elab: `${ELAB}: ${r.n}`, inci: 'Incidencia: ' + r.n }[r.k];
}
const EST = { bien: 'Bien', falta: 'Faltan', aviso: 'Aviso', curso: 'Hoy', cerrado: 'Cerrado', fuera: '' };
function pintaHist() {
  const h = hoy(), ds = L.diasMes(mes); if (!sel || !sel.startsWith(mes)) sel = h.startsWith(mes) ? h : ds[ds.length - 1];
  const est = ds.map(d => L.estado(S, d, h)), k = x => est.filter(e => e === x).length, R = S.reg.filter(r => L.dia(r.t) === sel).sort((a, b) => a.t - b.t), hueco = (L.fecha(ds[0]).getDay() + 6) % 7;
  $('cab').innerHTML = `<div class="fila"><h1>${L.fecha(ds[0]).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}</h1><div class="fila"><button data-a="mes" data-n="-1" aria-label="Mes anterior" ${mes <= S.inicio.slice(0, 7) ? 'disabled' : ''} style="color:#171814;background:#fff">Anterior</button><button data-a="mes" data-n="1" aria-label="Mes siguiente" ${mes >= h.slice(0, 7) ? 'disabled' : ''} style="color:#171814;background:#fff">Siguiente</button></div></div>
    <p class="cuenta">${k('bien')} ${k('bien') === 1 ? 'día completo' : 'días completos'}, ${k('falta')} con registros sin hacer, ${k('aviso')} con avisos</p>`;
  $('vista').innerHTML = `${demo()}<div class="hist"><div><h2>Días del mes</h2><div class="cal">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}${'<i></i>'.repeat(hueco)}${ds.map((d, i) => `<button class="${est[i]}${d === sel ? ' sel' : ''}" data-a="dia" data-d="${d}" ${est[i] === 'fuera' ? 'disabled' : ''} aria-pressed="${d === sel}">${i + 1}<small>${EST[est[i]]}</small></button>`).join('')}</div>
    <p style="margin-top:16px"><button class="fuerte" data-a="pdf">Sacar PDF del mes</button></p></div>
    <div><h2>${esc(L.fecha(sel).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }))}</h2><ul class="lista">${R.map(r => `<li><div class="${r.anul ? 'an' : ''}"><b class="${!r.anul && L.problema(r) ? 'mal' : ''}">${esc(texto(r))}</b><span>${hora(r.t)}, ${esc(r.quien)}${r.acc && r.k !== 'aceite' ? `. ${esc(r.acc)}` : ''}${r.anul ? `. Anulado por ${esc(r.anul.quien)}` : ''}</span></div>${r.anul ? '' : `<button class="liso" data-a="anular" data-id="${r.id}" aria-label="Anular ${esc(texto(r))}">Anular</button>`}</li>`).join('') || '<li>No hay registros este día.</li>'}</ul>
    <p class="nota" style="margin-top:8px">Un registro no se cambia ni se pone con otra fecha. Si te equivocas, anúlalo y anota otro: el anulado sigue saliendo en el PDF.</p></div></div>`;
  PDF.cargar().catch(() => {});
}
// ---- Mi local
function pintaLocal() {
  const l = S.local, c = (k, t) => `<div><label for="l-${k}">${t}</label><input id="l-${k}" data-l="${k}" value="${esc(l[k])}"></div>`, nn = v => v == null ? '' : L.c(v);
  $('cab').innerHTML = `<h1>Mi local</h1><p class="cuenta">Lo que controlas y quién lo anota</p>`;
  $('vista').innerHTML = `${demo()}<h2>Datos para el PDF</h2><div class="dos">${c('nombre', 'Nombre del local')}${c('dir', 'Dirección')}${c('resp', 'Responsable')}</div>
  <label>Días de cierre</label><div class="semana">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label><input type="checkbox" data-cierre="${d}" ${l.cierre.includes(d) ? 'checked' : ''}>${DIAS[d]}</label>`).join('')}</div>
  <h2>Quién anota</h2>${S.gente.length ? `<ul class="lista">${S.gente.map((g, i) => `<li><b>${esc(g)}</b><button class="x" data-a="sinpersona" data-i="${i}" aria-label="Quitar a ${esc(g)}">×</button></li>`).join('')}</ul>` : ''}
  <label for="persona">Añadir persona</label><div style="display:flex;gap:8px"><input id="persona" autocomplete="off"><button data-a="persona">Añadir</button></div>
  <h2>Neveras y congeladores</h2><p class="nota" style="margin-bottom:8px">Pon los límites de tu plan de autocontrol. Como referencia, el RD 1021/2022 pide para comidas preparadas 4 °C como máximo, u 8 °C si duran menos de 24 horas, −18 °C en congelación y 63 °C como mínimo en caliente.</p>
  <div class="dos">${S.equipos.map((e, i) => `<div class="eq" data-i="${i}"><div><input data-q="n" aria-label="Nombre del equipo" value="${esc(e.n)}"><button class="x" data-a="sinequipo" aria-label="Quitar ${esc(e.n)}">×</button></div><div><label for="q${i}a">Mínimo</label><input id="q${i}a" data-q="min" value="${nn(e.min)}"></div><div><label for="q${i}b">Máximo</label><input id="q${i}b" data-q="max" value="${nn(e.max)}"></div><div class="v"><label for="q${i}c">Lecturas</label><select id="q${i}c" data-q="veces">${op({ 1: '1 al día', 2: '2 al día' }, e.veces)}</select></div></div>`).join('')}</div><button data-a="masequipo">Añadir equipo</button>
  <h2>Tareas de limpieza</h2><div class="dos">${S.tareas.map((t, i) => `<div class="eq t" data-i="${i}"><div><input data-w="n" aria-label="Tarea" value="${esc(t.n)}"><button class="x" data-a="sintarea" aria-label="Quitar ${esc(t.n)}">×</button></div><select data-w="cada" aria-label="Frecuencia">${op(CADA, t.cada)}</select></div>`).join('')}</div><button data-a="mastarea">Añadir tarea</button>
  <h2>Copia de seguridad</h2><p class="nota">Los registros se guardan solo en este dispositivo. Haz una copia cada semana y guárdala fuera de él.</p><p style="margin-top:10px"><button data-a="copia">Guardar copia</button></p><label for="importa">Recuperar una copia (sustituye lo que hay ahora)</label><input id="importa" type="file" accept=".json,application/json">`;
}
// ---- Cuadro de diálogo
let alEnviar;
function caja(t, html, boton, fn) {
  $('caja-f').innerHTML = `<h2 id="caja-t">${t}</h2>${html}<p id="caja-e" class="mal" role="alert"></p><div class="fila"><button type="button" data-a="cerrar">Cancelar</button><button class="fuerte">${boton}</button></div>`;
  alEnviar = fn; $('caja').showModal();
}
$('caja-f').onsubmit = e => { e.preventDefault(); const x = alEnviar(Object.fromEntries(new FormData(e.target))); if (typeof x === 'string') $('caja-e').textContent = x; else $('caja').close(); };
const I = (n, t, x = '') => `<label for="f-${n}">${t}</label><input id="f-${n}" name="${n}" autocomplete="off" ${x}>`, SEL = (n, t, o) => `<label for="f-${n}">${t}</label><select id="f-${n}" name="${n}">${o.map(x => `<option>${esc(x)}</option>`).join('')}</select>`;
const FORMAS = {
  merc: ['Mercancía recibida', () => I('n', 'Producto') + I('prov', 'Proveedor') + I('lote', 'Lote (opcional)') + I('v', 'Temperatura en °C (si va en frío)') + SEL('ok', 'Resultado', ['Aceptado', 'Rechazado']) + I('acc', 'Si lo rechazas, por qué'), f => {
    if (!f.n.trim()) return 'Escribe el producto.'; const v = f.v.trim() ? L.numero(f.v) : undefined; if (v === null) return 'La temperatura no es un número.';
    const ok = f.ok === 'Aceptado'; if (!ok && !f.acc.trim()) return 'Escribe por qué lo rechazas.';
    apuntar('merc', { n: f.n.trim(), prov: f.prov.trim(), lote: f.lote.trim(), ...(v === undefined ? {} : { v }), ok, acc: f.acc.trim() }, 'Mercancía anotada'); }],
  elab: ['Nuevo elaborado', () => I('n', 'Qué has preparado') + I('dias', 'Días que aguanta en cámara', 'inputmode="numeric" value="2"'), f => {
    const q = L.numero(f.dias); if (!f.n.trim()) return 'Escribe qué has preparado.'; if (q === null || q < 0 || q > 365 || q % 1) return 'Pon los días con un número entero.';
    apuntar('elab', { n: f.n.trim(), cad: L.mas(hoy(), q), fin: null, acc: '' }, 'Elaborado anotado'); }],
  aceite: ['Aceite', () => I('n', 'Freidora', 'value="Freidora"') + SEL('acc', 'Qué has hecho', ['Aceite cambiado', 'Aceite filtrado', 'Revisado, sigue bien']), f => { apuntar('aceite', { n: f.n.trim() || 'Freidora', acc: f.acc }, 'Aceite anotado'); }],
  inci: ['Incidencia', () => I('n', 'Qué ha pasado') + I('acc', 'Qué has hecho para arreglarlo'), f => { if (!f.n.trim() || !f.acc.trim()) return 'Rellena los dos campos.'; apuntar('inci', { n: f.n.trim(), acc: f.acc.trim() }, 'Incidencia anotada'); }],
};
async function entregar(blob, nombre) {
  const file = new File([blob], nombre, { type: blob.type });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  if (window.claude?.use) { const d = await claude.use('downloads'); if (!d) throw new Error('Aquí no se pueden descargar archivos'); try { await d.save({ filename: nombre, data: blob }); return true; } catch (e) { return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return true;
}
const eqDe = b => S.equipos.find(e => e.id === b.closest('.cam').dataset.e);
const A = {
  signo(b) { const e = eqDe(b); neg[e.id] = !neg[e.id]; b.setAttribute('aria-pressed', neg[e.id]); },
  otra(b) { const e = eqDe(b); otra.add(e.id); pinta(); $('t-' + e.id).focus(); },
  medir(b) {
    if (!hayQuien()) return; const e = eqDe(b), i = $('t-' + e.id), n = L.numero(i.value); if (n === null) { aviso('Escribe la temperatura que marca'); return i.focus(); }
    const v = n < 0 ? n : neg[e.id] ? -n || 0 : n; if (v < -60 || v > 120) return aviso('Esa temperatura no parece correcta');
    const ok = L.dentro(e, v), fin = acc => { if (apuntar('temp', { ref: e.id, n: e.n, v, lim: L.limite(e), ok, acc }, 'Temperatura guardada')) { delete borr[e.id]; otra.delete(e.id); pinta(); } };
    if (ok) return fin('');
    caja('Temperatura fuera de límite', `<p>${esc(e.n)} marca <b class="mal">${L.c(v)} °C</b>. ${L.limite(e)}.</p>` + SEL('acc', 'Qué has hecho', [...ARREGLOS, 'Otra cosa']) + I('otro', 'Detalles (obligatorio si es otra cosa)'), 'Guardar con aviso', f => {
      const o = f.otro.trim(); if (f.acc === 'Otra cosa' && !o) return 'Explica qué has hecho.'; fin(f.acc === 'Otra cosa' ? o : f.acc + (o ? '. ' + o : '')); });
  },
  limpio(b) { if (!hayQuien()) return; const t = S.tareas.find(x => x.id === b.dataset.id); apuntar('limp', { ref: t.id, n: t.n, acc: '' }, 'Limpieza anotada'); },
  fin(b) { if (!hayQuien()) return; S.reg.find(x => x.id === b.dataset.id).fin = { t: Date.now(), como: b.dataset.como, quien: S.quien }; guardar(); pinta(); aviso('Anotado: ' + b.dataset.como.toLowerCase()); },
  forma(b) { if (!hayQuien()) return; const [t, h, f] = FORMAS[b.dataset.f]; caja(t, h(), 'Guardar', f); },
  cerrar() { $('caja').close(); },
  dia(b) { sel = b.dataset.d; pinta(); },
  mes(b) { const [a, m] = mes.split('-').map(Number), d = new Date(a, m - 1 + +b.dataset.n, 1); mes = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; pinta(); },
  anular(b) { if (!hayQuien()) return; const r = S.reg.find(x => x.id === b.dataset.id); caja('Anular registro', `<p>${esc(texto(r))}. Quedará tachado, con el nombre de ${esc(S.quien)}.</p>`, 'Anular registro', () => { r.anul = { t: Date.now(), quien: S.quien }; guardar(); pinta(); }); },
  async pdf() { try { if (!window.jspdf) await PDF.cargar(); if (await entregar(PDF.hacer(S, mes, hoy()), `Registros ${mes}.pdf`)) aviso('PDF listo'); } catch (e) { console.error(e); aviso(e.message || 'No se pudo crear el PDF'); } },
  empezar() { caja('Empezar con mi local', '<p>Se borran los datos de ejemplo. Te dejo unas neveras y tareas habituales para que las cambies.</p>' + I('nombre', 'Nombre del local') + I('yo', 'Tu nombre'), 'Empezar', f => { if (!f.nombre.trim() || !f.yo.trim()) return 'Rellena los dos campos.'; S = base(hoy()); S.local.nombre = f.nombre.trim(); S.gente = [S.quien = f.yo.trim()]; ver = 'local'; mes = hoy().slice(0, 7); sel = null; guardar(); pinta(); scrollTo(0, 0); navigator.storage?.persist?.().catch(() => {}); }); },
  persona() { const i = $('persona'), n = i.value.trim(); if (!n) return i.focus(); if (S.gente.includes(n)) return aviso('Esa persona ya está'); S.gente.push(n); S.quien ||= n; guardar(); pinta(); $('persona').focus(); },
  sinpersona(b) { const [n] = S.gente.splice(+b.dataset.i, 1); if (S.quien === n) S.quien = S.gente[0] || ''; guardar(); pinta(); },
  masequipo() { S.equipos.push({ id: id(), n: 'Nevera nueva', min: 0, max: 4, veces: 1, alta: hoy() }); guardar(); pinta(); [...document.querySelectorAll('[data-q=n]')].pop().select(); },
  sinequipo(b) { const i = +b.closest('.eq').dataset.i; caja('Quitar equipo', `<p>${esc(S.equipos[i].n)} dejará de pedirse. Sus registros se conservan.</p>`, 'Quitar', () => { S.equipos.splice(i, 1); guardar(); pinta(); }); },
  mastarea() { S.tareas.push({ id: id(), n: 'Tarea nueva', cada: 1, alta: hoy() }); guardar(); pinta(); [...document.querySelectorAll('[data-w=n]')].pop().select(); },
  sintarea(b) { const i = +b.closest('.eq').dataset.i; caja('Quitar tarea', `<p>${esc(S.tareas[i].n)} dejará de pedirse. Sus registros se conservan.</p>`, 'Quitar', () => { S.tareas.splice(i, 1); guardar(); pinta(); }); },
  async copia() { try { if (await entregar(new Blob([JSON.stringify(S)], { type: 'application/json' }), `fogon-copia-${hoy()}.json`)) aviso('Copia guardada'); } catch (e) { aviso(e.message); } },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) return A[b.dataset.a](b); const v = e.target.closest('[data-v]'); if (v) { ver = v.dataset.v; pinta(); scrollTo(0, 0); } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('.lcd') && e.target.matches('input')) A.medir(e.target); if (e.key === 'Enter' && e.target.id === 'persona') A.persona(); });
document.addEventListener('input', e => {
  const x = e.target, d = x.dataset, i = +x.closest('.eq')?.dataset.i;
  if (x.closest('.lcd')) { x.value = x.value.replace(/,/g, '.').replace(/[^\d.-]/g, ''); if (x.value.startsWith('-')) { const b = x.previousElementSibling; if (b.getAttribute('aria-pressed') !== 'true') A.signo(b); x.value = x.value.slice(1); } borr[x.closest('.cam').dataset.e] = x.value; }
  else if (d.l) { S.local[d.l] = x.value; guardar(); }
  else if (d.q) { S.equipos[i][d.q] = d.q === 'n' ? x.value : d.q === 'veces' ? +x.value : L.numero(x.value); if (d.q === 'max') delete neg[S.equipos[i].id]; guardar(); }
  else if (d.w) { S.tareas[i][d.w] = d.w === 'n' ? x.value : +x.value; guardar(); }
});
document.addEventListener('change', async e => {
  const x = e.target;
  if (x.id === 'quien') { S.quien = x.value; guardar(); }
  if (x.dataset.cierre) { const n = +x.dataset.cierre; S.local.cierre = S.local.cierre.filter(c => c !== n); if (x.checked) S.local.cierre.push(n); guardar(); }
  if ((x.dataset.q === 'min' || x.dataset.q === 'max') && x.value.trim() && L.numero(x.value) === null) aviso('Ese límite no es un número');
  if (x.id === 'importa' && x.files[0]) try { const n = sanear(JSON.parse(await x.files[0].text())); caja('Recuperar copia', `<p>Tiene ${n.reg.length} registros de ${esc(n.local.nombre || 'un local sin nombre')}. Sustituirá los ${S.reg.length} que hay ahora.</p>`, 'Recuperar', () => { S = n; sel = null; guardar(); pinta(); aviso('Copia recuperada'); }); } catch (_) { aviso('Ese archivo no es una copia de Fogón.'); }
});
// Si la tableta se queda encendida, la jornada cambia sola
const cambio = () => { if (hoy() !== visto && ver === 'hoy' && !$('caja').open) pinta(); };
setInterval(cambio, 60000); document.addEventListener('visibilitychange', cambio);
pinta();
if ('serviceWorker' in navigator && !window.claude) navigator.serviceWorker.register('sw.js').catch(() => {});
}
