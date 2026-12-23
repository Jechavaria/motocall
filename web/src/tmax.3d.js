// T-Max Pro y T-Max S Pro, medidos sobre sus fotos frontales oficiales: [x, y, radio] en píxeles del recorte de 1140x740.
// Fuera de escala conocida quedan el grosor de cada pieza y la espalda: no hay foto pública, así que la espalda va lisa.
import { Group, Mesh, ShapeGeometry } from 'three';
import { redondea, mete, piel, forma, mat, tapa, corta, circulo, matZona, calco, resplandor } from './piezas.js';
const FORMAS = {
  tmaxspro: { k: .0799, c: [566, 360], disco: [780, 360], r: 322,
    cuerpo: [[8, 340, 34], [292, 110, 80], [885, 183, 34], [952, 262, 22], [935, 446, 24], [806, 551, 46], [330, 697, 95], [58, 554, 40]],
    marco: [[338, 221, 20], [858, 241, 34], [908, 371, 16], [842, 470, 30], [733, 497, 34], [692, 463, 22], [300, 556, 16], [212, 497, 14], [236, 310, 16]],
    placa: [[284, 341, 6], [353, 273, 14], [588, 283, 28], [661, 416, 14], [378, 487, 5]],
    triangulo: [[275, 345, 10], [292, 345, 10], [380, 485, 14], [306, 504, 16], [260, 474, 16]] },
  tmaxpro: { k: .08, c: [570, 345], disco: [800, 340], r: 312,
    cuerpo: [[18, 328, 34], [300, 95, 90], [896, 180, 36], [970, 262, 22], [952, 440, 24], [806, 545, 46], [345, 682, 95], [60, 532, 40]],
    marco: [[362, 207, 20], [886, 233, 34], [930, 360, 16], [860, 456, 30], [752, 484, 34], [716, 449, 22], [320, 540, 16], [228, 490, 14], [255, 298, 16]],
    placa: [[304, 322, 6], [378, 257, 14], [614, 270, 28], [685, 403, 14], [400, 471, 5]],
    triangulo: [[295, 329, 10], [312, 329, 10], [402, 470, 14], [325, 494, 16], [275, 459, 16]],
    boton: [[698, 264, 26], [880, 264, 26], [900, 360, 18], [848, 434, 28], [776, 447, 26]] },
};
const TAU = Math.PI * 2, DISCO = 180;
const salto = (t, c) => { const d = Math.abs(((t - c) % TAU + TAU * 1.5) % TAU - Math.PI); return d < .2 ? 1 : d < .245 ? (.245 - d) / .045 : 0; };

export function crearTmax(id, tex = {}) {
  const F = FORMAS[id], S = id === 'tmaxspro', g = new Group(), botones = {}, leds = [], K = F.k;
  const mm = (x, y) => [(x - F.c[0]) * K, (F.c[1] - y) * K], curva = v => redondea(v.map(q => mm(q[0], q[1])), v.map(q => q[2] * K));
  const negro = mat(0x1b1c1d, .52), placa = mat(0x232425, .5), junta = mat(0x020303, .7), celeste = mat(0x4fd0f2, .38), blanco = mat(0xf1f3f5, .3), plata = mat(0xc4c8cc, .25, .85);
  const cuerpo = new Group(); g.add(cuerpo);
  // La cara delantera se quiebra: el tercio izquierdo cae hacia la punta.
  const xc = mm(350, 0)[0], cae = x => { const u = (xc - x) / 2.2; return -.15 * 2.2 * Math.log1p(Math.exp(Math.min(40, u))); };
  const cortes = [-14, -9, -6, -4, -2, 0, 2, 4, 7].map(d => xc + d);
  const lisa = (c, z, m, a = cuerpo) => { const r = []; let resto = c; for (const x of cortes) { const izq = corta(resto, x, true); if (izq.length > 2) r.push(izq); resto = corta(resto, x, false); if (resto.length < 3) break; } if (resto.length > 2) r.push(resto); return r.map(q => { const o = tapa(q, 0, m); o.geometry.translate(0, 0, z); a.add(o); return o; }); };
  const O = curva(F.cuerpo), T = 12;
  cuerpo.add(piel([[mete(O, 2.6), -8], [mete(O, .7), -7.4], [O, -5.6], [O, 7.4], [mete(O, .35), 9.2], [mete(O, 1.3), 10.9], [mete(O, 2.6), 11.8], [mete(O, 3.8), T]], negro)); cuerpo.add(tapa(mete(O, 2.6), -8, negro)); lisa(mete(O, 3.8), T, negro);
  // Placa: junta negra alrededor y canto redondeado que sobresale.
  const pon = (c, z, alto, m, aire = .32) => { lisa(c, z + .03, junta); const a = mete(c, aire), b = mete(c, aire + .3), d = mete(c, aire + .75); cuerpo.add(piel([[a, z], [a, z + alto * .5], [b, z + alto * .88], [d, z + alto]], m)); return lisa(d, z + alto, m); };
  pon(curva(F.marco), T, .55, S ? placa : celeste); const Z = T + .55; pon(curva(F.placa), Z, .6, S ? placa : negro, .28);
  const tri = curva(F.triangulo), luzM = mat(0xf4f6f8, .3, 0, { emissive: 0x1fa8ff, emissiveIntensity: 0 }); for (const o of pon(tri, Z, .75, luzM, .24)) { o.userData.base = 0xf4f6f8; leds.push(o); }
  const halo = resplandor([tri], Z + .95, 13); halo.userData.fuerza = S ? 1 : .55; cuerpo.add(halo); // sobre el marco celeste basta menos; el triángulo es el único LED: el manual no marca como luz las rayas del S Pro
  if (S) for (const [x0, y0, x1, y1] of [[706, 337, 761, 287], [724, 387, 807, 311], [769, 411, 826, 361]]) {
    const [ax, ay] = mm(x0, y0), [bx, by] = mm(x1, y1), t = Math.atan2(by - ay, bx - ax), r = .5, p = []; for (let i = 0; i <= 10; i++) p.push([bx + r * Math.cos(t - Math.PI / 2 + i * Math.PI / 10), by + r * Math.sin(t - Math.PI / 2 + i * Math.PI / 10)]); for (let i = 0; i <= 10; i++) p.push([ax + r * Math.cos(t + Math.PI / 2 + i * Math.PI / 10), ay + r * Math.sin(t + Math.PI / 2 + i * Math.PI / 10)]);
    lisa(p, Z + .05, mat(0x00e8f0, .4));
  } else { const B = curva(F.boton); lisa(B, Z + .03, junta); const a = mete(B, .4), b = mete(B, 1), c = mete(B, 1.25), d = mete(B, 1.7); cuerpo.add(piel([[a, Z], [a, Z + .5], [b, Z + .8], [c, Z + .7]], plata)); cuerpo.add(piel([[c, Z + .7], [d, Z + .95]], blanco)); lisa(d, Z + .95, blanco); }
  // Rueda: todo lo que gira va en su propio grupo, centrado en el eje.
  const rueda = new Group(), [dx, dy] = mm(...F.disco), R = F.r * K; rueda.position.set(dx, dy, 0); g.add(rueda);
  const topes = [60, -12, -84, -156, -228].map(a => (a + (S ? 0 : 6)) * Math.PI / 180), aro = (d, n = 1) => circulo(t => R - d + n * 1.35 * Math.max(...topes.map(c => salto(t, c))), DISCO);
  const suma = o => { o.userData.rueda = true; rueda.add(o); return o; };
  suma(tapa(circulo(R - 2.4, DISCO), -15, negro)); suma(piel([[circulo(R - 2.4, DISCO), -15], [aro(.5, .4), -14], [aro(0), -12.6], [aro(0), -1.5], [aro(.5), .8], [aro(1.9, .7), 2.7], [aro(4, .25), 3.7], [circulo(R - 6, DISCO), 4], [circulo(R - 9.6, DISCO), 4]], negro)); suma(tapa(circulo(R - 9.6, DISCO), 4, negro));
  const zona = (ident, m, z, a = cuerpo) => { m.material = matZona(); m.userData = { boton: ident }; m.renderOrder = 2; m.position.z += z; botones[ident] = m; a.add(m); return m; };
  const texto = (z, map) => { const o = calco(56, 56, map, 0, 0, z); o.userData.rueda = true; rueda.add(o); };
  if (S) { // Sector claro: es el botón multifunción
    const de = g => Math.round((360 - g) / 360 * DISCO), i0 = de(102), i1 = de(9), ri = 205 * K, L = [[aro(-.15), -1.6], [aro(-.3), -.6], [aro(.3), 1.4], [aro(1.8, .7), 3.4], [aro(4, .25), 4.5], [circulo(ri + .5, DISCO), 4.9], [circulo(ri, DISCO), 4.7], [circulo(ri, DISCO), 3.9]], claro = mat(0xe4e6e8, .34);
    const s = piel(L, claro, i0, i1); rueda.add(s); s.userData.boton = 'multi';
    for (const i of [i0, i1]) { const p = L.map(([c, z]) => [Math.hypot(...c[i]), z]), o = tapa([...p, [ri, -1.6]], 0, claro); claro.side = 2; const at = o.geometry.attributes.position, t = -i / DISCO * TAU; for (let j = 0; j < at.count; j++) { const rr = at.getX(j), z = at.getY(j); at.setXYZ(j, rr * Math.cos(t), rr * Math.sin(t), z); } o.geometry.computeVertexNormals(); rueda.add(o); }
    zona('multi', piel(L.slice(1, 6), null, i0, i1), .06, rueda); texto(5.02, tex.sector);
  } else {
    const a = circulo(240 * K, DISCO), b = circulo(183 * K, DISCO); suma(piel([[mete(a, -.25), 3.98], [a, 4.1], [b, 4.1]], celeste)); texto(4.2, tex.aro);
    zona('multi', new Mesh(new ShapeGeometry(forma(mete(curva(F.boton), 1.1)))), Z + 1.05);
  }
  zona('rueda', piel([[aro(-.1), -1.5], [aro(.4), .9], [aro(1.8, .7), 2.8], [aro(3.9, .25), 3.8]], null), .04, rueda).userData = { rueda: true };
  const zi = zona('intercom', new Mesh(new ShapeGeometry(forma(mete(tri, -.6)))), 0); zi.geometry.translate(0, 0, Z + .85);
  // Zona de toque más amplia que el triángulo, que es pequeño para el dedo
  const amplia = new Mesh(new ShapeGeometry(forma(mete(tri, -2.6))), mat(0, 1, 0, { transparent: true, opacity: 0, depthWrite: false })); amplia.geometry.translate(0, 0, Z + .8); amplia.userData.boton = 'intercom'; amplia.userData.oculto = true; cuerpo.add(amplia);
  // Quiebre de la cara y normales nuevas
  cuerpo.traverse(m => { if (!m.isMesh) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) + m.position.z; if (z > -5) p.setZ(i, p.getZ(i) + cae(p.getX(i)) * Math.min(1, (z + 5) / 14)); } m.geometry.computeVertexNormals(); });
  const [lx, ly] = S ? mm(530, 562) : mm(535, 546), logo = calco(24.6, 7.32, tex.logo, lx, ly, T + .06, S ? .185 : .185); cuerpo.add(logo);
  return { grupo: g, botones, leds, halos: [halo], rueda, eje: [dx, dy], radio: R };
}
