// Hero reconstruido a partir de fotos públicas. Las coordenadas [x, y, radio] son píxeles de la foto
// de referencia; mm() las pasa a milímetros. La cara trasera, el grosor y las luces salen del video de un Hero real.
import { Shape, Path, ShapeGeometry, ExtrudeGeometry, BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial, Group } from 'three';
const K = .0812, G = -.1068, C = Math.cos(G), S = Math.sin(G);
export const mm = (x, y) => { const a = (x - 588) * K, b = (352 - y) * K; return [a * C - b * S, a * S + b * C]; };
export const TEXTURA = { x0: 100, y0: 140, x1: 1020, y1: 600 };
const CORRE = [-8, -24]; // corrige la perspectiva: el panel está más cerca de la cámara que el borde
const MARCO = [[38, 490, 26], [140, 300, 50], [480, 160, 170], [862, 48, 55], [1042, 150, 26], [1010, 262, 75], [1138, 412, 45], [1078, 552, 48], [195, 648, 55]];
const PANEL = [[118, 472, 20], [190, 358, 24], [480, 246, 140], [800, 160, 42], [930, 208, 24], [880, 305, 52], [1006, 440, 20], [985, 462, 12], [212, 580, 24]];
const ESQ = 10, LADO = 8, N = 9 * (ESQ + 1 + LADO);

// Mismo número de puntos por esquina y por lado, para poder unir dos contornos entre sí.
function curva(v, corre = [0, 0]) {
  const p = v.map(([x, y]) => mm(x + corre[0], y + corre[1])), r = [], n = p.length, L = [];
  p.forEach((q, i) => { const a = p[(i + n - 1) % n], b = p[(i + 1) % n], da = Math.hypot(a[0] - q[0], a[1] - q[1]), db = Math.hypot(b[0] - q[0], b[1] - q[1]), rad = v[i][2] * K;
    const ka = Math.min(rad / da, .48), kb = Math.min(rad / db, .48); L.push([[q[0] + (a[0] - q[0]) * ka, q[1] + (a[1] - q[1]) * ka], q, [q[0] + (b[0] - q[0]) * kb, q[1] + (b[1] - q[1]) * kb]]); });
  L.forEach(([a, q, b], i) => {
    for (let k = 0; k <= ESQ; k++) { const t = k / ESQ, u = 1 - t; r.push([0, 1].map(j => u * u * a[j] + 2 * u * t * q[j] + t * t * b[j])); }
    const s = L[(i + 1) % n][0]; for (let k = 1; k <= LADO; k++) { const t = k / (LADO + 1); r.push([0, 1].map(j => b[j] + (s[j] - b[j]) * t)); }
  });
  return r;
}
const mezcla = (a, b, t) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t]);
// Mueve el contorno hacia dentro (d > 0) siguiendo su normal.
function mete(c, d) { return c.map((p, i) => { const a = c[(i + c.length - 1) % c.length], b = c[(i + 1) % c.length], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [p[0] + y / l * d, p[1] - x / l * d]; }); }

// Une anillos [contorno, z]. Suaviza dentro de cada tramo; un anillo repetido deja arista viva.
function piel(anillos, material, desde = 0, hasta = N) {
  const pos = [], idx = [], cerrada = hasta - desde === N, m = cerrada ? N : hasta - desde + 1;
  for (const [c, z] of anillos) for (let i = 0; i < m; i++) pos.push(...c[(desde + i) % N], z);
  anillos.forEach((a, k) => { if (!k || (a[0] === anillos[k - 1][0] && a[1] === anillos[k - 1][1])) return;
    for (let i = 0; i < (cerrada ? N : m - 1); i++) { const j = (i + 1) % m, p = (k - 1) * m, q = k * m; idx.push(p + i, q + i, p + j, p + j, q + i, q + j); } });
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return new Mesh(g, material);
}
const forma = c => { const s = new Shape(); c.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
const mat = (color, roughness, metalness = 0, mas = {}) => new MeshStandardMaterial({ color, roughness, metalness, ...mas });
function tapa(c, z, m) { const g = new ShapeGeometry(forma(c)); if (z < 0) { const i = g.index.array; for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]]; g.computeVertexNormals(); } const x = new Mesh(g, m); x.position.z = z; return x; }

function ovalo(largo, alto) { const s = new Shape(), r = alto / 2, l = largo / 2 - r; s.moveTo(-l, -r); s.lineTo(l, -r); s.absarc(l, 0, r, -Math.PI / 2, Math.PI / 2); s.lineTo(-l, r); s.absarc(-l, 0, r, Math.PI / 2, Math.PI * 1.5); return s; }

// [nombre, color del marco, color de los puntos]
export const COLORES = { gris: ['Gris', 0xa3aba8, 'azul'], plata: ['Plata', 0xd8dcdf, 'turquesa'], grafito: ['Grafito', 0x5c6165, 'turquesa'], turquesa: ['Turquesa', 0x8fc4c9, 'turquesa'] };

export function crearHero(textura = null, letras = null) {
  const g = new Group(), O = curva(MARCO), P = curva(PANEL, CORRE), botones = {}, leds = [];
  const plata = mat(COLORES.gris[1], .36, .8), negro = mat(0x17191a, .5), gris = mat(0x1c1e20, .68), brillo = mat(0x050606, .3);
  // Carcasa trasera negra con una ranura antes del marco
  const B = mete(O, .45), B2 = mete(O, 3.4), J = mete(O, .75), R = mete(O, 1);
  g.add(tapa(B2, -11, gris), piel([[B2, -11], [mete(O, 2.9), -10.9], [mete(O, 1), -8.6], [B, -7.8], [B, -3.9], [B, -3.9], [J, -3.8], [J, -3.6], [J, -3.6], [B, -3.5], [B, .7], [B, .7], [R, .8], [R, 1.3]], negro));
  // Marco metálico: pared corta, canto redondeado y bisel ancho hasta el panel
  const a = mezcla(O, P, .03), b = mezcla(O, P, .1), c = mezcla(O, P, .93), P1 = mete(P, .35), P2 = mete(P, .75);
  g.add(piel([[R, 1.3], [O, 1.3], [O, 1.3], [O, 2], [a, 2.7], [b, 3.3], [mezcla(O, P, .5), 6], [c, 8.3], [P, 8.5], [P1, 8.3]], plata));
  g.add(piel([[P1, 8.3], [P1, 7.5], [P2, 7.5], [P2, 8.1]], brillo));
  // Panel de una sola pieza, con el grabado encima
  const pg = new ShapeGeometry(forma(P2)), p = pg.attributes.position, uv = pg.attributes.uv, T = TEXTURA;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), px = (x * C + y * S) / K + 588 - CORRE[0], py = 352 - (-x * S + y * C) / K - CORRE[1]; uv.setXY(i, (px - T.x0) / (T.x1 - T.x0), 1 - (py - T.y0) / (T.y1 - T.y0)); }
  const panel = new Mesh(pg, mat(textura ? 0xffffff : 0x151617, .16, 0, { map: textura })); panel.position.z = 8.1; panel.userData.panel = true; g.add(panel);
  // Barras LED
  const led = q => q.map(([x, y]) => mm(x + CORRE[0], y + CORRE[1]));
  for (const q of [[[298, 420], [318, 413], [333, 470], [314, 477]], [[340, 405], [360, 399], [375, 456], [356, 463]], [[381, 391], [401, 385], [416, 442], [397, 449]], [[422, 378], [442, 372], [456, 429], [438, 436]]]) {
    const m = new Mesh(new ShapeGeometry(forma(led(q))), mat(0x85898b, .5, 0, { emissive: 0x19e0e6, emissiveIntensity: 0 })); m.position.z = 8.16; leds.push(m); g.add(m);
  }
  // Collar ovalado del puerto USB-C / audífonos, bajo el borde inferior
  const co = ovalo(14.5, 6.4), hueco = new Path(ovalo(11, 3.3).getPoints(10)); co.holes.push(hueco);
  const collar = new Mesh(new ExtrudeGeometry(co, { depth: 4.4, bevelEnabled: true, bevelSize: .4, bevelThickness: .4, bevelSegments: 2, curveSegments: 10 }), negro);
  const fondo = new Mesh(new ShapeGeometry(ovalo(11, 3.3)), brillo), puerto = new Group(); fondo.position.z = 1.2; puerto.add(collar, fondo);
  const [ux, uy] = mm(875, 575); puerto.rotation.x = Math.PI / 2; puerto.position.set(ux, uy + 1.2, -4.6); g.add(puerto);
  // El marco metálico baja un poco más en un tramo del canto superior y del inferior
  const barra = (x0, y0, x1, y1) => { const [ax, ay] = mm(x0, y0), [bx, by] = mm(x1, y1), l = Math.hypot(bx - ax, by - ay), s = new Shape(); s.moveTo(0, -.6); s.lineTo(l, -.6); s.lineTo(l, .1); s.lineTo(0, .1); s.closePath();
    const o = new Mesh(new ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: false }), plata); o.position.set(ax, ay, .3); o.rotation.z = Math.atan2(by - ay, bx - ax); g.add(o); };
  barra(1010, 560, 650, 599);
  // Cara trasera: guías del soporte, ventana del seguro y textos. X se da vista desde atrás.
  const caja = (x, y, w, h, z0, z1, m) => { const s = new Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.closePath();
    const o = new Mesh(new ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: true, bevelSize: .15, bevelThickness: .15, bevelSegments: 1 }), m); o.position.set(-x - 1.1, y + .7, z0); g.add(o); };
  for (const [x, d] of [[-18.7, 1], [16.4, -1]]) { caja(x, -11.2, 1.6, 13, -13.2, -11, negro); caja(x + d * 1.2, -11.2, 3.4, 13, -13.4, -12.7, negro); caja(x + d * 5.2, -11.8, 7, 11.5, -11.08, -11, brillo); }
  caja(.4, 11.2, 5.2, 4.6, -11.1, -11, brillo); caja(.4, 13, 5.2, 1, -11.6, -11, negro);
  const lg = new ShapeGeometry(forma([[-22, -13], [22, -13], [22, 13], [-22, 13]])), lp = lg.attributes.position; for (let i = 0; i < lp.count; i++) lg.attributes.uv.setXY(i, (lp.getX(i) + 22) / 44, (lp.getY(i) + 13) / 26);
  const textos = new Mesh(lg, mat(0xffffff, .6, 0, { map: letras, transparent: true, visible: !!letras })); textos.rotation.y = Math.PI; textos.position.set(2 - 1.1, 1 - 2.1, -11.25); textos.userData.textos = true; g.add(textos);
  // Zonas de botón: invisibles hasta que se resaltan
  const zona = (id, m) => { m.material = new MeshStandardMaterial({ color: 0xffc42e, emissive: 0xffc42e, emissiveIntensity: .35, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); m.userData = { boton: id }; m.renderOrder = 2; botones[id] = m; g.add(m); };
  const corta = (q, x, izq) => { const r = []; q.forEach((u, i) => { const v = q[(i + 1) % q.length], du = izq ? u[0] <= x : u[0] >= x, dv = izq ? v[0] <= x : v[0] >= x; if (du) r.push(u); if (du !== dv) r.push([x, u[1] + (v[1] - u[1]) * (x - u[0]) / (v[0] - u[0])]); }); return r; };
  const enPanel = (id, x, izq) => { const m = new Mesh(new ShapeGeometry(forma(corta(P2, x, izq)))); m.position.z = 8.2; zona(id, m); };
  enPanel('intercom', mm(285, 440)[0], true); enPanel('multi', mm(770, 300)[0], false);
  const T1 = ESQ + 1 + LADO, enMarco = (id, i0, i1) => zona(id, piel([[a, 2.75], [b, 3.35], [mezcla(O, P, .5), 6.05], [c, 8.35]], null, i0, i1));
  enMarco('arriba', 3 * T1 - 1, 5 * T1 + 2); enMarco('abajo', 5 * T1 + ESQ - 1, 7 * T1 + ESQ + 1);
  return { grupo: g, botones, leds, plata, panel };
}
