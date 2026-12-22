import test from 'node:test'; import assert from 'node:assert/strict'; import { JSDOM } from 'jsdom'; import { build } from 'esbuild'; import { fileURLToPath } from 'node:url';
const ruta = f => fileURLToPath(new URL(f, import.meta.url));
test('la escena presiona, se queda inclinada, suelta sin rebote y enciende las luces', async () => {
  const { outputFiles } = await build({ entryPoints: [ruta('../src/escena.js')], bundle: true, write: false, format: 'iife', globalName: 'E', loader: { '.png': 'dataurl' }, plugins: [{ name: 'falso', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: ruta('three-falso.js') })); } }] });
  const w = new JSDOM('<div id="c"></div>', { runScripts: 'outside-only', pretendToBeVisual: true }).window; let t = 0, cola = [];
  w.matchMedia = () => ({ matches: false }); w.ResizeObserver = class { observe() {} }; Object.defineProperty(w.performance, 'now', { value: () => t }); w.requestAnimationFrame = f => cola.push(f);
  const c = w.document.querySelector('#c'); Object.defineProperty(c, 'clientWidth', { value: 400 }); Object.defineProperty(c, 'clientHeight', { value: 300 });
  w.eval(outputFiles[0].text + ';window.E=E'); const ev = [], luces = [], e = w.E.crearEscena(c, { baja: b => ev.push('baja ' + b), sube: () => ev.push('sube'), cancela() {}, alLuz: l => luces.push(l) });
  const corre = ms => { const r = []; for (const fin = t + ms; t < fin;) { t += 16; const q = cola; cola = []; q.forEach(f => f(t)); r.push(w.vista.s.children.find(x => x.isGroup).rotation.y); } return r; };
  e.entra(); corre(1500); const reposo = corre(32).at(-1); assert.ok(Math.abs(reposo + .2) < .01, String(reposo));
  // La demostración sostiene 8 s y luego suelta
  e.muestra({ boton: 'intercom', gesto: { tipo: 'sostener', seg: 8 }, estado: 'apagado' }); const h = corre(7900); assert.ok(h.slice(60).every(y => Math.abs(y - (reposo - .3)) < .01), 'se queda inclinado');
  const s = corre(1500); assert.ok(Math.abs(s.at(-1) - reposo) < .01, 'vuelve'); assert.ok(s.every(y => y <= reposo + .001), 'sin pasarse'); assert.ok(luces.includes('azul') && luces.includes('rojo'));
  for (const b of ['multi', 'arriba', 'abajo']) { e.muestra({ boton: b, gesto: { tipo: 'toque' } }); assert.ok(corre(1800).some(y => y > reposo + .08), b); }
  // Toque real sobre el modelo
  e.muestra({ estado: 'encendido' }); corre(2500); const lienzo = c.querySelector('canvas'), M = (n, x, y) => lienzo.dispatchEvent(Object.assign(new w.Event(n), { clientX: x, clientY: y, pointerId: 1 }));
  const tocados = new Set(); for (let x = 20; x < 400; x += 12) for (let y = 40; y < 260; y += 12) { M('pointerdown', x, y); if (ev.length && ev.at(-1).startsWith('baja')) tocados.add(ev.at(-1).slice(5)); M('pointerup', x, y); }
  assert.deepEqual([...tocados].sort(), ['abajo', 'arriba', 'intercom', 'multi']); assert.equal(ev.filter(x => x === 'sube').length, ev.length / 2);
  w.setTimeout = f => { cola.push(() => f()); }; e.toca('multi'); assert.ok(corre(200).some(y => y > reposo), 'refleja el casco'); corre(1500);
  e.flota(true); corre(3000); e.gira(); corre(1000); e.color('plata'); corre(100); assert.equal(cola.length > 0, true); corre(26000); e.flota(false); corre(3000); assert.equal(cola.length, 0, 'en reposo deja de dibujar');
});
