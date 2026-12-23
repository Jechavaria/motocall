import test from 'node:test'; import assert from 'node:assert/strict'; import { JSDOM } from 'jsdom'; import { build } from 'esbuild'; import { fileURLToPath } from 'node:url'; import { Vector3 } from 'three';
const ruta = f => fileURLToPath(new URL(f, import.meta.url));
const { outputFiles } = await build({ entryPoints: [ruta('../src/escena.js')], bundle: true, write: false, format: 'iife', globalName: 'E', loader: { '.png': 'dataurl' }, plugins: [{ name: 'falso', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: ruta('three-falso.js') })); } }] });
import { EQUIPOS } from '../src/equipos.js';
function monta(id) {
  const w = new JSDOM('<div id="c"></div>', { runScripts: 'outside-only', pretendToBeVisual: true }).window; let t = 0, cola = [];
  w.HTMLCanvasElement.prototype.getContext = () => null;
  w.matchMedia = () => ({ matches: false }); w.ResizeObserver = class { observe() {} }; Object.defineProperty(w.performance, 'now', { value: () => t }); w.requestAnimationFrame = f => cola.push(f);
  const c = w.document.querySelector('#c'); Object.defineProperty(c, 'clientWidth', { value: 400 }); Object.defineProperty(c, 'clientHeight', { value: 290 });
  w.eval(outputFiles[0].text + ';window.E=E'); const ev = [], luces = [], e = w.E.crearEscena(c, { baja: b => ev.push('baja ' + b), sube: () => ev.push('sube'), cancela() {}, alLuz: l => luces.push(l) }, EQUIPOS[id]);
  const grupo = () => w.vista.s.children.find(x => x.isGroup);
  const corre = (ms, f) => { const r = []; for (const fin = t + ms; t < fin;) { t += 16; const q = cola; cola = []; q.forEach(f => f(t)); r.push(grupo().rotation.y); f && f(); } return r; };
  const M = (n, x, y) => c.querySelector('canvas').dispatchEvent(Object.assign(new w.Event(n), { clientX: x, clientY: y, pointerId: 1 }));
  return { w, e, ev, luces, corre, grupo, M, quedan: () => cola.length, encola: f => cola.push(f) };
}
// Esquina más salida de la imagen, en fracción de la pantalla (1 = borde).
function borde({ w, grupo }) { let m = 0; const v = new Vector3(); grupo().traverse(o => { if (!o.isMesh ) return; const p = o.geometry.attributes.position, k = Math.max(1, Math.floor(p.count / 150)); for (let i = 0; i < p.count; i += k) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).project(w.vista.c); m = Math.max(m, Math.abs(v.x), Math.abs(v.y)); } }); return m; }
for (const id of Object.keys(EQUIPOS)) test(`${id}: cabe completo en pantalla en todos los botones`, () => {
  const a = monta(id); a.e.entra(); a.corre(1300); assert.ok(borde(a) < .97 && borde(a) > .6, `inicio ${borde(a)}`);
  for (const b of Object.keys(EQUIPOS[id].botones)) { a.e.muestra({ boton: b, gesto: { tipo: 'sostener', seg: 2 } }); a.corre(1500); let m = 0, i = 0; a.corre(1500, () => { if (++i % 12 === 0) m = Math.max(m, borde(a)); }); assert.ok(m < .99, `${b} ${m}`); }
});
for (const id of ['tmaxspro', 'tmaxpro', 'sc', 'v6']) test(`${id}: se tocan sus botones y la rueda gira en los dos sentidos`, () => {
  const a = monta(id); a.e.entra(); a.corre(1500); const T = new Set(), rueda = []; for (let x = 10; x < 400; x += 9) for (let y = 30; y < 270; y += 9) { const n = a.ev.length; a.M('pointerdown', x, y); if (a.ev.length > n) T.add(a.ev.at(-1).slice(5)); a.M('pointerup', x, y); }
  assert.deepEqual([...T].sort(), ['intercom', 'multi']);
  // Busca un punto de la rueda: arrastrar en vertical por su lado derecho la gira
  for (const [dy, b] of [[45, 'derecha'], [-45, 'izquierda']]) { let ok = false; for (let x = 385; x > 250 && !ok; x -= 6) { a.ev.length = 0; a.e.entra(); a.corre(1200); a.M('pointerdown', x, 165); a.M('pointermove', x, 165 + dy); ok = a.ev[0] === 'baja ' + b; if (ok) { a.corre(200); const g = a.grupo().children.find(o => o.isGroup && Math.abs(o.rotation.z) > .1); assert.ok(g && Math.sign(g.rotation.z) === (b === 'derecha' ? -1 : 1)); } a.M('pointerup', x, 165 + dy); } assert.ok(ok, b); assert.equal(a.ev.at(-1), 'sube'); a.corre(800); }
  assert.equal(a.quedan(), 0, 'en reposo deja de dibujar');
});
test('cambiar de modelo cambia el equipo en pantalla', () => { const a = monta('hero'); a.corre(100); const g = a.grupo(); a.e.modelo(EQUIPOS.sc); a.corre(100); assert.notEqual(a.grupo(), g); a.e.modelo(EQUIPOS.hero); a.corre(100); assert.equal(a.grupo(), g); });
test('la escena presiona, se queda inclinada, suelta sin rebote y enciende las luces', async () => {
  const { w, e, ev, luces, corre, M, quedan, encola } = monta('hero');
  e.entra(); corre(1500); const reposo = corre(32).at(-1); assert.ok(Math.abs(reposo + .2) < .01, String(reposo));
  // La demostración sostiene 8 s y luego suelta
  e.muestra({ boton: 'intercom', gesto: { tipo: 'sostener', seg: 8 }, estado: 'apagado' }); const h = corre(7900); assert.ok(h.slice(60).every(y => Math.abs(y - (reposo - .3)) < .01), 'se queda inclinado');
  const s = corre(1500); assert.ok(Math.abs(s.at(-1) - reposo) < .01, 'vuelve'); assert.ok(s.every(y => y <= reposo + .001), 'sin pasarse'); assert.ok(luces.includes('azul') && luces.includes('rojo'));
  for (const b of ['multi', 'arriba', 'abajo']) { e.muestra({ boton: b, gesto: { tipo: 'toque' } }); assert.ok(corre(1800).some(y => y > reposo + .08), b); }
  // Toque real sobre el modelo
  e.muestra({ estado: 'encendido' }); corre(2500); 
  const tocados = new Set(); for (let x = 20; x < 400; x += 12) for (let y = 40; y < 260; y += 12) { M('pointerdown', x, y); if (ev.length && ev.at(-1).startsWith('baja')) tocados.add(ev.at(-1).slice(5)); M('pointerup', x, y); }
  assert.deepEqual([...tocados].sort(), ['abajo', 'arriba', 'intercom', 'multi']); assert.equal(ev.filter(x => x === 'sube').length, ev.length / 2);
  w.setTimeout = f => { encola(() => f()); }; e.toca('multi'); assert.ok(corre(200).some(y => y > reposo), 'refleja el casco'); corre(1500);
  e.flota(true); corre(3000); e.gira(); corre(1000); e.color('plata'); corre(100); assert.equal(quedan() > 0, true); corre(26000); e.flota(false); corre(3000); assert.equal(quedan(), 0, 'en reposo deja de dibujar');
});

test('la mano que señala cabe en pantalla en todos los botones', () => {
  for (const id of Object.keys(EQUIPOS)) { const a = monta(id); a.e.entra(); a.corre(1300);
    for (const b of Object.keys(EQUIPOS[id].botones)) { a.e.muestra({ boton: b, gesto: { tipo: 'sostener', seg: 2 } }); a.corre(1500);
      a.corre(5000, () => { const m = a.grupo().children.find(x => x.isSprite); assert.ok(m.visible, `${id} ${b}`); a.grupo().updateMatrixWorld(true);
        const c = new Vector3().setFromMatrixPosition(m.matrixWorld), r = m.material.rotation, w = m.scale.x, h = m.scale.y;
        // Silueta de la mano dentro de la imagen: de 0,1 a 0,87 de ancho y hasta 0,87 de alto
        for (const [u, v] of [[.12, .5], [.87, .5], [.35, .87], [.8, .87], [.39, .04]]) { const x = (u - m.center.x) * w, y = (1 - v - m.center.y) * h, q = c.clone().add(new Vector3(x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r), 0)).project(a.w.vista.c); assert.ok(Math.abs(q.x) < 1 && Math.abs(q.y) < 1, `${id} ${b} ${q.x.toFixed(2)} ${q.y.toFixed(2)}`); } }); }
  }
});
test('la luz sale de los LED: sin focos sueltos y solo mientras hay luz', () => {
  for (const [id, n] of [['hero', 1], ['tmaxspro', 1], ['tmaxpro', 1], ['vb', 2], ['v6', 2], ['sc', 0]]) { const a = monta(id), H = () => { const r = []; a.w.vista.s.traverse(o => { assert.ok(!o.isPointLight); if (o.userData.resplandor) r.push(o); }); return r; }; a.e.entra(); a.corre(1500);
    assert.equal(H().length, n, id); assert.ok(H().every(h => !h.visible), id); a.e.muestra({ estado: 'encendido', boton: 'intercom', gesto: { tipo: 'sostener', seg: 9 } }); let vio = 0; a.corre(9200, () => { vio = Math.max(vio, H().filter(h => h.visible).length); }); assert.equal(vio, n ? 1 : 0, id); }
});
