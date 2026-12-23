import { dice } from './hero.js';
import { EQUIPOS, DETALLE } from './equipos.js';
import { reconocedor, evaluar, queHace, nombreGesto } from './gestos.js';
import { crearEscena } from './escena.js';
import { COLORES } from './modelo.js';
import { dibujos, cadena } from './dibujos.js';
import { entrada } from './entrada.js';

const $ = s => document.querySelector(s), raiz = document.documentElement;
function h(tag, attrs = {}, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  e.append(...hijos.flat(Infinity).filter(x => x != null && x !== false)); return e;
}
const CERTEZA = { probado: 'Visto en un equipo real', manual: 'Según el manual, sin probar', conflicto: 'Los manuales se contradicen', hipotesis: 'Deducción nuestra' };
const guarda = (k, v) => { try { localStorage.setItem(k, v); } catch {} }, lee = k => { try { return localStorage.getItem(k); } catch { return null; } };
const vibra = p => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };
EQUIPOS.hero.aprende(lee('arriba'));
let mod = EQUIPOS[lee('modelo')] || EQUIPOS.hero; // equipo elegido
// Confirmación visible desde cualquier parte de la pantalla.
let quitaAviso = 0;
function avisa(texto, mal = false) {
  const v = $('#confirma') || document.body.appendChild(h('div', { id: 'confirma', role: 'status' })); v.replaceChildren(mal ? h('b', { class: 'mal' }, '!') : dibujos.listo(), h('span', {}, texto));
  v.classList.remove('sale'); void v.offsetWidth; v.classList.add('sale'); clearTimeout(quitaAviso); quitaAviso = setTimeout(() => v.classList.remove('sale'), 3200); vibra(mal ? [60, 50, 60] : [15, 50, 30]);
}
let oyente = () => {}, real = false; // real: los botones del casco mueven el modelo
let gusto = Math.min(6, Math.max(2, +lee('pilotos') || 2)), pilotos = Math.min(gusto, mod.maxPilotos), pantalla = 'inicio', guia = null, roto = 1, temporizador = 0;

// ---- modelo 3D compartido por el inicio, la guía y la exploración
const visor = $('#visor'), cuenta = $('#cuenta'), numero = $('#numero'); let alGesto = () => {}, meta = 0, estadoSim = 'encendido', luzPrevia = null;
const rec = reconocedor(g => alGesto(g));
const suelta = () => { clearInterval(temporizador); cuenta.classList.remove('activa'); };
const manos = {
  baja(b) {
    rec.baja(b); vibra(12); luzPrevia = null; clearInterval(temporizador);
    temporizador = setInterval(() => {
      const x = rec.sosteniendo(); if (!x || x.seg < .7) return;
      cuenta.classList.add('activa'); numero.textContent = x.seg.toFixed(1); cuenta.style.setProperty('--avance', Math.min(1, x.seg / (meta || mod.empareja)));
      const l = b === 'intercom' ? mod.luz(estadoSim, x.seg) : null; if (l && l !== luzPrevia) vibra(l === 'rojo' ? 25 : 10); luzPrevia = l;
    }, 60);
  },
  sube() { rec.sube(); suelta(); }, cancela() { rec.cancela(); suelta(); },
  alLuz(c) { if (c) visor.dataset.luz = c; else delete visor.dataset.luz; },
};
let escena;
try { escena = crearEscena($('#lienzo'), manos, mod); }
catch (e) { // sin WebGL la app sigue sirviendo con botones normales
  const planos = () => $('#lienzo').replaceChildren(h('div', { class: 'planos' }, h('p', {}, 'Este celular no pudo abrir el modelo 3D. Usa estos botones:'), Object.entries(mod.botones).map(([id, b]) =>
    h('button', { 'data-boton': id, onpointerdown: () => manos.baja(id), onpointerup: manos.sube, onpointercancel: manos.cancela }, b.corto))));
  escena = { modelo: planos, muestra() {}, color() {}, gira() {}, toca() {}, entra() {}, flota() {} }; planos();
}
const muestra = o => { estadoSim = o.estado || 'encendido'; meta = o.gesto && o.gesto.seg || 0; escena.muestra(o); };

// ---- navegación con transición; sin soporte, cambia de una vez
function cambia(dir, f) {
  raiz.dataset.dir = dir;
  if (document.startViewTransition && !document.hidden) { const v = document.startViewTransition(f); v.ready.catch(() => {}); v.finished.catch(() => {}); } else f();
}
const TONO = { grupo: 'azul', musica: 'violeta', celular: 'verde', volver: 'ambar', borrar: 'rojo', otra: 'cian', fila: 'naranja', explorar: 'azul', lab: 'cian', prueba: 'cian' };
function ir(p, dir = p === 'inicio' ? 'atras' : 'adelante') { cambia(dir, () => pinta(p)); }
function pinta(p) {
  const antes = visor.hidden; if (real) { real = false; N.botones(false); } oyente = () => {}; pantalla = p; manos.cancela(); alGesto = () => {};
  visor.hidden = !['inicio', 'guia', 'explorar', 'prueba'].includes(p); document.body.dataset.pantalla = p;
  document.body.dataset.tono = p === 'inicio' ? 'azul' : p === 'guia' || p === 'fin' ? TONO[guia.p.id] : TONO[p];
  $('#volver').hidden = p === 'inicio'; $('#marca').hidden = p !== 'inicio';
  escena.flota(p === 'inicio'); if (p === 'inicio') { muestra({}); escena.entra(); } else if (antes) escena.entra();
  ({ inicio, guia: pintaGuia, fin, explorar, fila, lab, prueba })[p](); window.scrollTo(0, 0);
}
function pon(titulo, ...x) { $('#titulo').textContent = titulo; const l = x.flat(Infinity).filter(Boolean); l.forEach((e, i) => e.style.setProperty('--n', i)); $('#vista').replaceChildren(...l); }
const contador = alCambiar => h('div', { class: 'pilotos', role: 'group', 'aria-label': 'Número de pilotos' }, [2, 3, 4, 5, 6].filter(n => n <= mod.maxPilotos).map(n =>
  h('button', { 'aria-pressed': String(n === pilotos), onclick: () => { pilotos = gusto = n; guarda('pilotos', n); vibra(10); alCambiar(); } }, String(n))));

const flecha = () => { const t = document.createElement('template'); t.innerHTML = '<svg class="flecha" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'; return t.content.firstChild; };
function inicio() {
  const tarjeta = (id, titulo, sub, forma, onclick) => h('button', { class: `tarjeta ${forma}`, 'data-ir': id, 'data-tono': TONO[id], onclick }, dibujos[id](), h('b', {}, titulo), h('span', {}, sub));
  const p = Object.fromEntries(mod.procedimientos.map(x => [x.id, x])), guiar = (id, forma) => tarjeta(id, p[id].titulo, p[id].sub, forma, () => { guia = { p: p[id], i: 0, practica: false }; ir('guia'); });
  const pan = (id, t, s, forma) => tarjeta(id, t, s, forma, () => ir(id));
  const renglon = (id, t, s, f) => h('button', { class: 'renglon', 'data-ir': id, 'data-tono': TONO[id], onclick: f }, dibujos[id](), h('span', {}, h('b', {}, t), s), flecha());
  const elegir = h('div', { class: 'modelos', role: 'group', 'aria-label': 'Tu intercomunicador' }, Object.values(EQUIPOS).map(e => h('button', { 'data-modelo': e.id, 'aria-pressed': String(e === mod), onclick: x => { if (e !== mod) cambiaModelo(e); } }, e.nombre)));
  pon('MotoCall', elegir, h('p', { class: 'detalle' }, DETALLE[mod.id]), h('h2', { class: 'lema' }, '¿Qué quieren hacer?'),
    guiar('grupo', 'ancha estrella'), h('div', { class: 'par' }, guiar('musica', ''), guiar('celular', '')),
    p.otra && guiar('otra', 'ancha'), pan('fila', 'Alguien no oye', 'Encuentren dónde se cortó la fila', 'ancha'),
    h('div', { class: 'renglones' }, ['volver', 'borrar'].map(id => renglon(id, p[id].titulo, p[id].sub, () => { guia = { p: p[id], i: 0, practica: false }; ir('guia'); })),
      renglon('explorar', 'Explorar los botones', 'Qué hace cada gesto', () => ir('explorar')), renglon('lab', 'Laboratorio Bluetooth', 'Qué responde tu equipo', () => ir('lab'))),
    h('p', { class: 'nota' }, `${mod.id === 'hero' ? 'Pasos para el Hero original. El HERO V2 lleva su nombre en el borde y puede funcionar distinto.' : `Pasos del manual oficial del ${mod.nombre}. Todavía no los hemos probado en uno real.`} App no oficial. Úsala con la moto detenida.`),
    h('footer', { class: 'pie' }, dibujos.marca(), h('span', {}, `Versión ${VERSION}`)));
  $('#titulo').replaceChildren('Moto', h('em', {}, 'Call'));
  const c = $('.modelos [aria-pressed=true]'); if (c) elegir.scrollLeft = c.offsetLeft - (elegir.clientWidth - c.offsetWidth) / 2;
}
function cambiaModelo(e) {
  mod = e; guarda('modelo', e.id); pilotos = Math.min(gusto, e.maxPilotos); vibra(12); manos.cancela(); const x = $('.modelos').scrollLeft;
  escena.modelo(e); escena.flota(true); muestra({}); escena.entra(); inicio(); const m = $('.modelos'), fin = m.scrollLeft; m.scrollLeft = x; if (m.scrollTo) m.scrollTo({ left: fin, behavior: 'smooth' });
}

// Dibujo del gesto. En los sostenidos, la barra muestra a qué segundo se enciende cada luz.
function gesto(s) {
  const g = s.gesto, b = mod.botones[s.boton], nombre = h('p', { class: 'gesto' }, h('b', {}, nombreGesto(g, b.rueda)), h('span', {}, b.nombre));
  if (g.tipo !== 'sostener') return h('div', { class: 'gestos' }, h('div', { class: `dedo ${g.tipo}` }, h('i'), h('i')), nombre);
  const total = g.seg + 3, luces = s.boton === 'intercom' ? mod.tramos(s.estado, s.estado === 'apagado' ? total : g.seg + 1) : [];
  return h('div', { class: 'gestos sostenido' }, nombre, h('div', { class: 'tiempo', style: `--total:${total}s` },
    h('div', { class: 'pista' }, h('div', { class: 'presion', style: `width:${g.seg / total * 100}%` }), luces.map(([a, b, c]) => h('i', { class: c, style: `left:${a / total * 100}%;width:${(b - a) / total * 100}%` })), h('div', { class: 'aguja' })),
    h('div', { class: 'marcas' }, h('span', {}, 'Presiona'), h('span', { style: `left:${g.seg / total * 100}%` }, `Suelta, ${g.seg} s`))));
}
function quienes(s, n) { if (s.activos) return s.activos === 'todos' ? Array.from({ length: n }, (_, i) => i + 1) : s.activos; return /^(Todos|Los dos)/.test(s.quien) ? Array.from({ length: n }, (_, i) => i + 1) : /^Solo el número/.test(s.quien) ? [n] : [1]; }

function pintaGuia() {
  const { p, practica } = guia, pasos = p.pasos(pilotos); guia.i = Math.min(guia.i, pasos.length - 1);
  const s = pasos[guia.i], ultimo = guia.i === pasos.length - 1, aviso = h('p', { class: 'aviso', role: 'status' }), n = p.pidePilotos ? pilotos : p.pilotos || (p.id === 'otra' ? 2 : 0);
  const mover = d => cambia(d > 0 ? 'adelante' : 'atras', () => { guia.i += d; manos.cancela(); pintaGuia(); });
  const sig = h('button', { class: 'principal', id: 'sig', onclick: () => ultimo ? ir('fin') : mover(1) }, ultimo ? 'Terminar' : 'Siguiente');
  const unida = s.activos ? s.unida || s.unidos : p.id === 'musica' ? guia.i !== 1 : guia.i > 3;
  muestra({ boton: practica ? null : s.boton, gesto: s.gesto, estado: s.estado || 'encendido', letrero: s.pantalla });
  const tarjeta = h('article', { class: 'paso' }, h('span', { class: 'quien' }, s.quien), h('h2', {}, s.titulo), s.boton && !practica && gesto(s),
    h('p', {}, s.texto), s.ojo && h('p', { class: 'ojo' }, s.ojo), aviso, h('small', { class: `sello ${s.certeza}` }, CERTEZA[s.certeza]));
  alGesto = g => {
    if (!s.boton) return; const r = evaluar(mod, s, g); aviso.textContent = r.texto; aviso.dataset.bien = r.bien;
    tarjeta.classList.remove('bien', 'mal'); void tarjeta.offsetWidth; tarjeta.classList.add(r.bien ? 'bien' : 'mal'); vibra(r.bien ? [20, 60, 45] : 70);
    sig.classList.toggle('late', r.bien);
  };
  if (practica && s.boton) aviso.textContent = 'Haz el gesto en el modelo.';
  pon(p.titulo,
    h('div', { class: 'avance' }, h('div', { class: 'tramos' }, pasos.map((_, i) => h('i', { class: i < guia.i ? 'hecho' : i === guia.i ? 'ahora' : '' }))), h('span', {}, `Paso ${guia.i + 1} de ${pasos.length}`)),
    p.nota && guia.i === 0 && h('p', { class: 'nota arriba' }, p.nota), p.pidePilotos && guia.i === 0 && h('div', {}, h('p', { class: 'rotulo' }, '¿Cuántos son?'), contador(pintaGuia)),
    n > 0 && cadena(n, quienes(s, n), unida), tarjeta,
    h('div', { class: 'mandos fijos' }, h('button', { disabled: guia.i === 0, onclick: () => mover(-1) }, 'Anterior'), sig),
    h('label', { class: 'interruptor' }, h('input', { type: 'checkbox', role: 'switch', id: 'practica', checked: practica, onchange: e => { guia.practica = e.target.checked; manos.cancela(); pintaGuia(); } }), h('span', {}, 'Practicar sin ver el botón')));
}

function fin() {
  vibra([20, 60, 45]);
  pon(guia.p.titulo, h('div', { class: 'final' }, dibujos.listo(), h('h2', {}, 'Esos son todos los pasos'), h('p', {}, 'Si algo no quedó bien, repítanlos con calma o revisen dónde se cortó la fila.')),
    h('button', { class: 'principal', id: 'sig', onclick: () => ir('inicio') }, 'Volver al inicio'),
    h('div', { class: 'mandos' }, h('button', { onclick: () => { guia.i = 0; ir('guia', 'atras'); } }, 'Repetir'), h('button', { onclick: () => ir('fila') }, 'Alguien no oye')));
}

let color = COLORES[lee('color')] ? lee('color') : 'gris'; escena.color(color);
function explorar() {
  let estado = 'encendido'; const salida = h('p', { class: 'aviso', role: 'status' }), placa = h('article', { class: 'paso' }, salida);
  const boton = h('button', { id: 'estado', onclick: () => { estado = estado === 'encendido' ? 'apagado' : 'encendido'; ajusta(); } });
  const ajusta = () => { boton.textContent = estado === 'encendido' ? 'Simular apagado' : 'Simular encendido'; muestra({ estado }); };
  alGesto = g => { const x = queHace(mod, estado, g); salida.replaceChildren(h('b', {}, `${mod.botones[g.boton].nombre}, ${nombreGesto(g, mod.botones[g.boton].rueda)}`), x ? `Sirve para ${x}.` : 'No tenemos ese dato.'); placa.classList.remove('late'); void placa.offsetWidth; placa.classList.add('late'); };
  const casco = N && h('label', { class: 'interruptor' }, h('input', { type: 'checkbox', role: 'switch', id: 'real', onchange: e => {
    real = e.target.checked; N.botones(real); oyente = x => {
      if (x.tipo === 'escucha') { if (x.activo) avisa('Escuchando tu casco'); else { real = false; const c = $('#real'); if (c) c.checked = false; } }
      if (x.tipo === 'error') { real = false; $('#real').checked = false; avisa(x.texto, true); }
      const g = x.tipo === 'tecla' ? { boton: mod.teclas[x.tecla], tipo: 'toque' } : x.tipo === 'volumen' ? { boton: mod.volumen[x.sube ? 'sube' : 'baja'], tipo: 'sostener', seg: 1 } : null;
      if (x.tipo === 'enlace') salida.replaceChildren(h('b', {}, dice(x)), x.conectado ? 'Tu casco ya está de vuelta.' : 'El equipo se apagó, se alejó o cambió de modo.');
      if (!g) return; escena.toca(g.boton); vibra(12); alGesto(g);
    };
    salida.textContent = real ? 'Presiona cualquier botón de tu casco.' : quieta;
  } }), h('span', {}, 'Usar los botones de mi casco (pausa tu música)'));
  const quieta = Object.values(mod.botones).some(b => b.rueda) ? 'Toca los botones, sostenlos o gira la rueda con el dedo.' : 'Toca, da doble toque o sostén cualquier botón.'; salida.textContent = quieta;
  const colores = mod.colores && h('div', { class: 'colores', role: 'group', 'aria-label': 'Color' }, Object.entries(COLORES).map(([id, [n, c]]) =>
    h('button', { 'data-color': id, 'aria-pressed': String(id === color), onclick: e => { color = id; guarda('color', id); escena.color(id); for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); } }, h('i', { style: `background:#${c.toString(16)}` }), n)));
  pon('Explorar los botones', placa, h('div', { class: 'mandos' }, boton, mod.espalda && h('button', { onclick: () => escena.gira() }, 'Ver el otro lado')), casco, mod.extras && h('div', {}, h('h2', {}, 'También'), h('ul', { class: 'extras' }, mod.extras.map(x => h('li', {}, x)))), colores && h('p', { class: 'rotulo' }, 'Color de tu Hero'), colores); ajusta();
}

function fila() {
  roto = Math.min(roto, pilotos - 1);
  pon('¿Dónde se cortó?', h('div', {}, h('p', { class: 'rotulo' }, '¿Cuántos son?'), contador(fila)),
    h('p', {}, 'Pregunten en orden: ¿el 1 oye al 2?, ¿el 2 oye al 3? Toquen la primera pareja que falle.'),
    h('div', { class: 'fila' }, Array.from({ length: pilotos }, (_, i) => [h('span', { class: `nodo${i < roto ? ' oye' : ''}` }, String(i + 1)),
      i < pilotos - 1 && h('button', { class: `enlace${i + 1 < roto ? ' vivo' : ''}`, 'aria-pressed': String(roto === i + 1), 'aria-label': `Entre el ${i + 1} y el ${i + 2}`, onclick: () => { roto = i + 1; vibra(15); fila(); } }, h('i'))])),
    h('article', { class: 'paso' }, h('h2', {}, `Entre el ${roto} y el ${roto + 1}`), h('ol', { class: 'arreglos' }, mod.diagnostico(pilotos, roto).map((x, i) => h('li', { style: `--i:${i}` }, x.texto, h('small', {}, CERTEZA[x.certeza]))))));
}

// ---- laboratorio: todo lo nativo llega por window.motocallNativo(evento)
const N = window.Nativo; let informe = null;
window.motocallNativo = e => oyente(e);
window.motocallAtras = () => { if (pantalla === 'inicio') return false; if (pantalla === 'prueba') { N.botones(false); ir('lab', 'atras'); return true; } if (pantalla === 'lab' && N) { N.detener(); informe = null; } ir('inicio'); return true; };
$('#volver').addEventListener('click', () => window.motocallAtras());

function lab() {
  if (!N) { pon('Laboratorio Bluetooth', h('p', {}, 'Esta parte solo funciona en la app instalada en Android.')); return; }
  informe ||= { app: VERSION, modelo: mod.id, eventos: [], pruebas: {} };
  let escuchando = false, faltan = false;
  const lista = h('div', { class: 'lista' }), log = h('ol', { class: 'log' }, informe.eventos.map(t => h('li', {}, t.replace(/^\S+ (?:[ap]\.?\s?m\.? )?/i, '')))), estado = h('p', { class: 'aviso', role: 'status' }), radar = h('div', { class: 'radar', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
  const guardar = botonGuardar(), oir = h('button', { id: 'oir', 'aria-pressed': 'false', onclick: () => { oir.disabled = true; N.botones(!escuchando); } }), busca = si => radar.classList.toggle('activo', si);
  const pintaOir = () => { oir.disabled = false; oir.setAttribute('aria-pressed', String(escuchando)); oir.replaceChildren(h('i', { class: 'vivo' }), escuchando ? 'Escuchando. Toca para detener' : 'Escuchar botones'); }; pintaOir();
  oyente = e => {
    if (e.tipo === 'equipos') {
      lista.replaceChildren(...e.lista.map((d, i) => h('button', { class: 'opcion', style: `--i:${i}`, onclick: x => { informe.equipo = d; for (const b of lista.children) b.setAttribute('aria-pressed', String(b === x.currentTarget)); estado.textContent = `Revisando ${d.nombre}. Tarda hasta un minuto.`; busca(true); vibra(15); N.inspeccionar(d.id); } },
        h('b', {}, d.nombre), h('span', {}, [d.conectado ? 'Conectado' : 'Emparejado', d.bateria >= 0 && `batería ${d.bateria} %`].filter(Boolean).join(', ')))));
      estado.textContent = e.lista.length ? 'Toca tu intercomunicador.' : 'No hay equipos emparejados.';
    } else if (e.tipo === 'fin') { busca(false); informe.gaia = e.gaia; guardar.libera(); estado.textContent = e.gaia ? 'Encontré GAIA: hay un canal de control que podemos estudiar.' : 'Revisión terminada. No apareció GAIA en esta prueba.'; avisa('Revisión terminada'); }
    else if (e.tipo === 'escucha') { escuchando = e.activo; pintaOir(); avisa(e.activo ? 'Escuchando tu casco' : 'Dejé de escuchar'); }
    else if (e.tipo === 'guardado') guardar.listo();
    else if (e.tipo === 'error') { busca(false); pintaOir(); estado.textContent = e.texto; avisa(e.texto, true); anota(e); log.append(h('li', {}, e.texto)); }
    else if (e.tipo === 'dato') { anota(e); guardar.libera(); log.append(h('li', {}, e.texto)); }
  };
  pon('Laboratorio Bluetooth', radar, h('p', {}, 'Solo lee información. No envía órdenes al intercomunicador ni cambia su firmware.'),
    h('button', { class: 'principal', onclick: () => N.equipos() }, 'Ver mis equipos'), lista, estado,
    h('h2', {}, 'Probar los botones'), h('p', {}, 'Uno por uno, con el modelo mostrándote cuál presionar. Pausa tu música.'),
    h('button', { class: 'principal', id: 'guiada', onclick: () => ir('prueba') }, 'Empezar prueba guiada'), oir,
    h('h2', {}, 'Resultados'), log, guardar);
}
const anota = e => informe.eventos.push(`${new Date(e.t || Date.now()).toLocaleTimeString()} ${e.texto}`);
// Muestra guardando, guardado y vuelve a ofrecerse solo si hay algo nuevo que guardar.
function botonGuardar() {
  const b = h('button', { id: 'guardar', onclick: () => { b.disabled = true; b.textContent = 'Guardando…'; N.guardar(JSON.stringify(informe, null, 2)); setTimeout(() => { if (b.textContent === 'Guardando…') b.libera(); }, 4000); } }, 'Guardar informe');
  b.libera = () => { b.disabled = false; b.classList.remove('hecho'); b.textContent = 'Guardar informe'; };
  b.listo = () => { b.disabled = true; b.classList.add('hecho'); b.textContent = '✓ Guardado en Descargas/MotoCall'; avisa('Informe guardado'); };
  return b;
}

// ---- prueba guiada con el casco real
function prueba() {
  let i = 0, pausa = false; const res = informe.pruebas = {}; estadoSim = 'encendido';
  const pasa = (r, ms) => { const p = mod.pruebas[i]; res[p.id] = r; pausa = true; setTimeout(() => { if (pantalla !== 'prueba') return; i++; pausa = false; i < mod.pruebas.length ? pinta1() : cierre(); }, ms); };
  // Cronómetro para lo que solo se oye en el casco.
  let desde = 0, tic = 0;
  const arranca = () => { desde = Date.now(); anota({ texto: 'Botón de intercom: presionado' }); vibra(15); clearInterval(tic); const b = $('#reloj'); b.disabled = true; const pon1 = () => { if (!b.isConnected) { clearInterval(tic); return; } b.textContent = `${Math.round((Date.now() - desde) / 1000)} s`; }; pon1(); tic = setInterval(pon1, 500); };
  const elige = o => { if (pausa) return; clearInterval(tic); anota({ texto: `Prueba ${mod.pruebas[i].titulo}: ${o}${desde ? `, a los ${Math.round((Date.now() - desde) / 1000)} s` : ''}` }); avisa(o); pasa(o, 900); };
  const pinta1 = () => {
    const p = mod.pruebas[i]; muestra({ boton: p.boton, gesto: p.gesto, estado: 'encendido' });
    pon('Prueba guiada', h('div', { class: 'avance' }, h('div', { class: 'tramos', 'aria-hidden': 'true' }, mod.pruebas.map((_, k) => h('i', { class: k < i ? 'hecho' : k === i ? 'ahora' : '' }))), h('span', {}, `${i + 1} de ${mod.pruebas.length}`)),
      h('article', { class: 'paso' }, h('h2', {}, p.titulo), h('p', {}, p.texto), p.ojo && h('p', { class: 'ojo' }, p.ojo), p.opciones ? h('p', { class: 'oyendo' }, h('button', { id: 'reloj', onclick: arranca }, 'Lo acabo de presionar')) : h('p', { class: 'oyendo', id: 'oyendo' }, h('i', { class: 'vivo' }), 'Esperando tu casco…')),
      p.opciones ? h('div', { class: 'mandos opciones' }, p.opciones.map(o => h('button', { onclick: () => elige(o) }, o))) : h('button', { id: 'nada', onclick: () => { if (!pausa) { anota({ texto: `Prueba ${p.titulo}: sin respuesta` }); pasa('sin respuesta', 0); } } }, 'Lo presioné y no pasó nada'));
  };
  const cierre = () => {
    N.botones(false); if (res.subir !== res.bajar && [res.subir, res.bajar].every(x => /^Canción/.test(x))) { const t = res.subir === 'Canción siguiente' ? 'siguiente' : 'anterior'; res.sentido = t; if (mod.aprende) { guarda('arriba', t); mod.aprende(t); } }
    muestra({ estado: 'encendido' }); const g = botonGuardar();
    oyente = e => { if (e.tipo === 'guardado') g.listo(); else if (e.tipo === 'dato') anota(e); };
    pon('Prueba guiada', h('h2', {}, 'Prueba terminada'), h('ul', { class: 'saldo' }, mod.pruebas.map((p, k) => h('li', { class: res[p.id] === 'sin respuesta' ? 'no' : 'si', style: `--i:${k}` }, h('b', {}, p.titulo), h('span', {}, res[p.id] === 'sin respuesta' ? 'Sin respuesta' : res[p.id])))),
      g, h('button', { onclick: () => ir('lab', 'atras') }, 'Volver al laboratorio'));
    setTimeout(() => { if (g.isConnected) g.click(); }, 500);
  };
  oyente = e => {
    if (e.tipo === 'dato') anota(e);
    if (e.tipo === 'error') { avisa(e.texto, true); return; }
    if (e.tipo === 'escucha') { if (e.activo) avisa('Escuchando tu casco'); else N.botones(true); return; }
    const p = mod.pruebas[i]; if (pausa || !p || e.tipo !== p.espera || (p.de && !p.de.includes(e.tecla)) || (p.valor != null && p.valor !== e.sube)) return;
    escena.toca(p.boton); const o = $('#oyendo'); if (o) { o.classList.add('bien'); o.replaceChildren(dibujos.listo(), dice(e)); } vibra([15, 50, 30]);
    anota({ t: e.t, texto: `Prueba ${p.titulo}: ${dice(e)}` }); pasa(dice(e), 1500);
  };
  pinta1(); N.botones(true);
}
addEventListener('scroll', () => document.body.classList.toggle('pegado', scrollY > 58), { passive: true });
$('#marca').append(dibujos.marca()); pinta('inicio');

// ---- entrada animada (entrada.js). Se espera a la fuente y a que el 3D ya esté en pantalla para que no haya tirones.
const margen = () => { const [a, b] = (N && N.margenes ? N.margenes() : '0,0').split(','); raiz.style.setProperty('--arriba', `${a}px`); raiz.style.setProperty('--abajo', `${b}px`); };
window.motocallMargen = margen; margen();
{
  const fin = () => { document.body.classList.remove('intro', 'llega'); $('#intro').remove(); };
  const arranca = () => requestAnimationFrame(() => requestAnimationFrame(() => entrada({ caja: $('#intro'), logo: $('#marca svg'), visor, alTerminar: fin,
    alPartir() { document.body.classList.add('llega'); document.body.classList.remove('intro'); escena.entra(); } })));
  if (!window.Path2D || matchMedia('(prefers-reduced-motion: reduce)').matches) fin(); else Promise.race([document.fonts ? document.fonts.ready : 0, new Promise(r => setTimeout(r, 600))]).then(arranca);
}
