import test from 'node:test'; import assert from 'node:assert/strict';
import { hero, procedimientos, diagnostico, luz } from '../src/hero.js';
import { presion, acerca } from '../src/presion.js';
import { reconocedor, evaluar, queHace } from '../src/gestos.js';
function banco() {
  let t = 0, id = 0; const cola = new Map(), out = [];
  const r = reconocedor(g => out.push(g), { ahora: () => t, luego: (f, ms) => (cola.set(++id, { f, en: t + ms }), id), cancelar: i => cola.delete(i) });
  const pasa = ms => { t += ms; for (const [i, c] of [...cola]) if (c.en <= t) { cola.delete(i); c.f(); } };
  return { r, out, pasa, pulsa(b, ms) { r.baja(b); pasa(ms); r.sube(); } };
}
test('toque, doble y sostener', () => {
  let b = banco(); b.pulsa('multi', 100); assert.equal(b.out.length, 0); b.pasa(500); assert.deepEqual(b.out, [{ boton: 'multi', tipo: 'toque' }]);
  b = banco(); b.pulsa('intercom', 100); b.pasa(200); b.pulsa('intercom', 100); b.pasa(900); assert.deepEqual(b.out, [{ boton: 'intercom', tipo: 'doble' }]);
  b = banco(); b.pulsa('intercom', 8000); assert.deepEqual(b.out, [{ boton: 'intercom', tipo: 'sostener', seg: 8 }]);
  b = banco(); b.pulsa('multi', 100); b.pasa(100); b.pulsa('intercom', 100); b.pasa(500); assert.deepEqual(b.out.map(x => x.boton + x.tipo), ['multitoque', 'intercomtoque']);
  b = banco(); b.pulsa('multi', 100); b.r.cancela(); b.pasa(900); assert.equal(b.out.length, 0);
});
test('un mismo gesto cambia según el estado', () => {
  const g = { boton: 'intercom', tipo: 'sostener', seg: 8 };
  assert.match(queHace(hero, 'apagado', g), /emparejamiento/); assert.match(queHace(hero, 'encendido', g), /BORRAR/);
  assert.match(queHace(hero, 'apagado', { ...g, seg: 4 }), /encender/); assert.match(queHace(hero, 'encendido', { ...g, seg: 4 }), /apagar/);
});
test('soltar antes de tiempo no cuenta y se explica', () => {
  const paso = procedimientos[0].pasos(4)[2]; const e = evaluar(hero, paso, { boton: 'intercom', tipo: 'sostener', seg: 4 });
  assert.equal(e.bien, false); assert.match(e.texto, /solo encender/); assert.equal(evaluar(hero, paso, { boton: 'intercom', tipo: 'sostener', seg: 8.2 }).bien, true);
});
test('el paso del último solo existe con menos de 6', () => {
  const p = procedimientos.find(x => x.id === 'grupo');
  for (let n = 2; n <= 5; n++) assert.ok(p.pasos(n).some(s => s.quien === `Solo el número ${n}`)); assert.ok(!p.pasos(6).some(s => /^Solo el número/.test(s.quien)));
});
test('datos coherentes', () => {
  for (const p of procedimientos) for (const s of p.pasos(4)) {
    assert.ok(['manual', 'conflicto', 'hipotesis', 'probado'].includes(s.certeza), p.id); assert.ok(s.titulo && s.texto && s.quien);
    if (s.boton) { assert.ok(hero.botones[s.boton]); assert.ok(s.gesto && s.estado); assert.ok(queHace(hero, s.estado, { boton: s.boton, ...s.gesto }), p.id + s.titulo); }
  }
  for (let n = 2; n <= 6; n++) for (let a = 1; a < n; a++) assert.ok(diagnostico(n, a).length >= 3);
});
test('las luces siguen lo medido en el video', () => {
  assert.equal(luz('encendido', .05), 'azul'); assert.equal(luz('encendido', 2), null); assert.equal(luz('encendido', 3.5), 'rojo');
  assert.equal(luz('apagado', 1), null); assert.equal(luz('apagado', 2.5), 'azul'); assert.equal(luz('apagado', 6), null);
  assert.equal(luz('apagado', 7.4), 'azul'); assert.equal(luz('apagado', 7.55), 'rojo'); assert.equal(luz('apagado', 7.7), 'azul');
});
test('al sostener se queda inclinado y al soltar vuelve sin pasarse', () => {
  const m = presion('intercom').y; let v = 0; for (let i = 0; i < 30; i++) v = acerca(v, m, 16, 45); assert.ok(Math.abs(v - m) < .001);
  let antes = v; for (let i = 0; i < 40; i++) { v = acerca(v, 0, 16, 80); assert.ok(v <= 0 && v >= antes); antes = v; } assert.ok(Math.abs(v) < .001);
  assert.ok(presion('intercom').y < 0 && presion('multi').y > 0 && presion('arriba').x < 0 && presion('abajo').x > 0);
});
