import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { JSDOM, VirtualConsole } from 'jsdom';
const A = new URL('../../android/app/src/main/assets/', import.meta.url), lee = f => readFileSync(new URL(f, A), 'utf8');
function abre(nativo) {
  const errores = [], vc = new VirtualConsole(); vc.on('jsdomError', e => { if (!/not implemented/i.test(e.message)) errores.push(e.message); });
  const d = new JSDOM(lee('index.html').replace('<script src="app.js"></script>', ''), { runScripts: 'outside-only', url: 'https://x.test/', virtualConsole: vc, pretendToBeVisual: true });
  d.window.scrollTo = () => {}; d.window.matchMedia = () => ({ matches: false }); if (nativo) d.window.Nativo = nativo; d.window.eval(lee('app.js'));
  const w = d.window, q = s => w.document.querySelector(s), clic = s => { assert.ok(q(s), s); q(s).click(); }; return { w, q, clic, errores, txt: () => q('#vista').textContent };
}
const espera = ms => new Promise(r => setTimeout(r, ms));
test('recorre todas las guías hasta el final', () => {
  const { q, clic, errores } = abre();
  for (const id of ['grupo', 'musica', 'celular', 'volver', 'borrar']) { clic(`[data-ir=${id}]`); let n = 0; while (!q('[data-ir]') && n++ < 20) clic('#sig'); assert.ok(q('[data-ir]'), id); }
  assert.deepEqual(errores, []);
});
test('práctica: avisa el error y acepta el gesto correcto', async () => {
  const { w, q, clic, txt } = abre(); clic('[data-ir=musica]'); for (let i = 0; i < 5; i++) clic('#sig'); assert.match(txt(), /Dale play/); clic('#practica');
  const pulsa = b => ['pointerdown', 'pointerup'].forEach(t => q(`[data-boton=${b}]`).dispatchEvent(new w.Event(t)));
  pulsa('intercom'); await espera(600); assert.match(q('.aviso').textContent, /Busca Multifunción/); pulsa('multi'); await espera(600); assert.equal(q('.aviso').textContent, 'Eso es.');
});
test('6 pilotos quita el paso del último', () => {
  const { q, clic, txt } = abre(); clic('[data-ir=grupo]'); assert.match(txt(), /de 7/); [...q('.pilotos').children].at(-1).click(); assert.match(txt(), /de 6/);
});
test('laboratorio y botón atrás', () => {
  const ll = []; const N = Object.fromEntries(['equipos', 'inspeccionar', 'botones', 'guardar', 'detener'].map(k => [k, (...a) => ll.push([k, ...a])]));
  const { w, clic, q, txt, errores } = abre(N); assert.equal(w.motocallAtras(), false); clic('[data-ir=lab]'); clic('.principal');
  w.motocallNativo({ tipo: 'equipos', lista: [{ id: 0, nombre: 'Hero', conectado: true, bateria: 70 }] }); assert.match(txt(), /batería 70/); q('.lista .opcion').click();
  w.motocallNativo({ tipo: 'dato', texto: 'uno' }); w.motocallNativo({ tipo: 'fin', gaia: true }); assert.match(txt(), /Encontré GAIA/);
  assert.equal(w.motocallAtras(), true); assert.deepEqual(ll.map(x => x[0]), ['equipos', 'inspeccionar', 'detener']); assert.deepEqual(errores, []);
});
test('el color elegido se guarda', () => {
  const { w, q, clic } = abre(); clic('[data-ir=explorar]'); clic('[data-color=grafito]'); assert.equal(q('[data-color=grafito]').getAttribute('aria-pressed'), 'true'); assert.equal(w.localStorage.getItem('color'), 'grafito');
});
test('la fila dibuja a los pilotos y deja elegir el corte', () => {
  const { w, q, clic, txt } = abre(); clic('[data-ir=fila]'); q('.pilotos').children[3].click(); assert.equal(w.document.querySelectorAll('.nodo').length, 5);
  w.document.querySelectorAll('.enlace')[2].click(); assert.match(txt(), /Entre el 3 y el 4/); assert.doesNotMatch(txt(), /object|undefined|false/);
});
test('ninguna pantalla muestra restos de código', () => {
  for (const id of ['grupo', 'musica', 'celular', 'volver', 'borrar', 'fila', 'explorar', 'lab']) { const { clic, txt } = abre(); assert.doesNotMatch(txt(), /\[object|undefined|NaN/); clic(`[data-ir=${id}]`); assert.doesNotMatch(txt(), /\[object|undefined|NaN/); }
});
test('los botones del casco se reflejan y se dejan de escuchar al salir', () => {
  const ll = []; const N = Object.fromEntries(['equipos', 'inspeccionar', 'botones', 'guardar', 'detener'].map(k => [k, (...a) => ll.push([k, ...a])]));
  const { w, clic, txt, errores } = abre(N); clic('[data-ir=explorar]'); clic('#real'); w.motocallNativo({ tipo: 'tecla', tecla: 'anterior' }); assert.match(txt(), /canción anterior/);
  assert.equal(w.motocallAtras(), true); assert.deepEqual(ll, [['botones', true], ['botones', false]]); assert.deepEqual(errores, []);
});
const falso = () => { const ll = []; return { ll, N: Object.fromEntries(['equipos', 'inspeccionar', 'botones', 'guardar', 'detener'].map(k => [k, (...a) => ll.push([k, ...a])])) }; };
test('guardar y escuchar se confirman a la vista y no dejan repetir', () => {
  const { ll, N } = falso(), { w, q, clic, errores } = abre(N); clic('[data-ir=lab]'); clic('#oir'); assert.equal(q('#oir').disabled, true);
  w.motocallNativo({ tipo: 'escucha', activo: true }); assert.match(q('#oir').textContent, /Escuchando/); assert.match(q('#confirma.sale').textContent, /Escuchando/);
  clic('#guardar'); clic('#guardar'); clic('#guardar'); assert.equal(ll.filter(x => x[0] === 'guardar').length, 1); w.motocallNativo({ tipo: 'guardado', texto: 'x' });
  assert.match(q('#guardar').textContent, /✓ Guardado/); assert.match(q('#confirma.sale').textContent, /Informe guardado/); clic('#guardar'); assert.equal(ll.filter(x => x[0] === 'guardar').length, 1);
  w.motocallNativo({ tipo: 'dato', texto: 'nuevo' }); assert.equal(q('#guardar').disabled, false); assert.deepEqual(errores, []);
});
test('la prueba guiada exige el sentido del volumen, pregunta por el botón de adelante y aprende qué botón adelanta', async () => {
  const { ll, N } = falso(), { w, q, clic, txt, errores } = abre(N), ev = async e => { w.motocallNativo(e); await espera(1600); };
  clic('[data-ir=lab]'); clic('#guiada'); assert.match(txt(), /1 de 7/);
  await ev({ tipo: 'tecla', tecla: 'siguiente' }); assert.match(txt(), /Bajar, un toque/); await ev({ tipo: 'tecla', tecla: 'anterior' }); await ev({ tipo: 'volumen', sube: true }); await ev({ tipo: 'volumen', sube: true }); assert.match(txt(), /Bajar, sostenido/); clic('#nada'); await espera(30);
  await ev({ tipo: 'tecla', tecla: 'multi' }); await ev({ tipo: 'foco', tiene: false, t: 1 }); assert.match(txt(), /Botón de adelante/); clic('#reloj'); assert.match(q('#reloj').textContent, /^0 s/); q('.opciones button').click(); await espera(1000);
  assert.match(txt(), /Prueba terminada/); assert.equal(w.localStorage.getItem('arriba'), 'siguiente'); await espera(800);
  const inf = JSON.parse(ll.find(x => x[0] === 'guardar')[1]); assert.equal(inf.pruebas.intercom, 'Tonos y luego uno largo'); assert.equal(inf.pruebas.bajarSostenido, 'sin respuesta');
  w.motocallAtras(); assert.match(txt(), /Probar los botones/); w.motocallAtras(); clic('[data-ir=explorar]'); clic('#real'); w.motocallNativo({ tipo: 'tecla', tecla: 'siguiente' }); assert.match(txt(), /Subir \/ siguiente/); assert.deepEqual(errores, []);
});
test('la entrada termina y el inicio muestra la versión del paquete', async () => {
  const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url))); const a = abre(); assert.equal(a.q('#intro'), null); assert.equal(a.q('.pie').textContent, `Versión ${version}`); assert.equal(a.q('#titulo').textContent, 'MotoCall');
  a.clic('[data-ir=grupo]'); assert.equal(a.q('#titulo').textContent, 'Hablar en grupo'); assert.deepEqual(a.errores, []);
});
for (const id of ['tmaxspro', 'tmaxpro', 'sc', 'vb', 'v6']) test(`${id}: se elige, se recuerda y todas sus guías llegan al final`, () => {
  const { w, q, clic, txt, errores } = abre(); clic(`[data-modelo=${id}]`); assert.equal(q(`[data-modelo=${id}]`).getAttribute('aria-pressed'), 'true'); assert.equal(w.localStorage.getItem('modelo'), id);
  for (const g of ['grupo', 'musica', 'celular', 'otra', 'volver', 'borrar']) { clic(`[data-ir=${g}]`); let n = 0; while (!q('[data-ir]') && n++ < 30) { assert.doesNotMatch(txt(), /\[object|undefined|NaN|Hero en/); clic('#sig'); } assert.ok(q('[data-ir]'), g); }
  clic('[data-ir=fila]'); assert.equal(q('.pilotos').children.length, ['sc', 'vb'].includes(id) ? 2 : 5); w.motocallAtras(); clic('[data-ir=explorar]'); assert.equal(q('[data-color]'), null); assert.match(txt(), /rueda/); assert.ok(q('[data-boton=derecha]')); assert.deepEqual(errores, []);
});
test('la rueda del casco real se refleja como giro', () => { const { N } = falso(), { w, clic, txt } = abre(N); clic('[data-modelo=tmaxspro]'); clic('[data-ir=explorar]'); clic('#real'); w.motocallNativo({ tipo: 'volumen', sube: true }); assert.match(txt(), /Rueda a la derecha, girar y sostener/); assert.match(txt(), /subir el volumen/); });
