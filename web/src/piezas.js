// Piezas para construir los modelos: contornos redondeados, superficies y tapas. Todo en milímetros.
import { Shape, ShapeGeometry, PlaneGeometry, BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial, MeshBasicMaterial, DataTexture, LinearFilter, AdditiveBlending } from 'three';
export const ESQ = 10, LADO = 8;

// Polígono [[x, y]] con un radio por esquina. Mismo número de puntos por esquina y por lado, para poder unir dos contornos entre sí.
export function redondea(p, radios) {
  const r = [], n = p.length, L = [];
  p.forEach((q, i) => { const a = p[(i + n - 1) % n], b = p[(i + 1) % n], da = Math.hypot(a[0] - q[0], a[1] - q[1]), db = Math.hypot(b[0] - q[0], b[1] - q[1]), rad = radios[i];
    const ka = Math.min(rad / da, .48), kb = Math.min(rad / db, .48); L.push([[q[0] + (a[0] - q[0]) * ka, q[1] + (a[1] - q[1]) * ka], q, [q[0] + (b[0] - q[0]) * kb, q[1] + (b[1] - q[1]) * kb]]); });
  L.forEach(([a, q, b], i) => {
    for (let k = 0; k <= ESQ; k++) { const t = k / ESQ, u = 1 - t; r.push([0, 1].map(j => u * u * a[j] + 2 * u * t * q[j] + t * t * b[j])); }
    const s = L[(i + 1) % n][0]; for (let k = 1; k <= LADO; k++) { const t = k / (LADO + 1); r.push([0, 1].map(j => b[j] + (s[j] - b[j]) * t)); }
  });
  return r;
}
export const mezcla = (a, b, t) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t]);
// Mueve el contorno hacia dentro (d > 0) siguiendo su normal.
export function mete(c, d) { return c.map((p, i) => { const a = c[(i + c.length - 1) % c.length], b = c[(i + 1) % c.length], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [p[0] + y / l * d, p[1] - x / l * d]; }); }

// Une anillos [contorno, z]. Suaviza dentro de cada tramo; un anillo repetido deja arista viva.
export function piel(anillos, material, desde = 0, hasta = anillos[0][0].length) {
  const N = anillos[0][0].length, pos = [], idx = [], cerrada = hasta - desde === N, m = cerrada ? N : hasta - desde + 1;
  for (const [c, z] of anillos) for (let i = 0; i < m; i++) pos.push(...c[(desde + i) % N], z);
  anillos.forEach((a, k) => { if (!k || (a[0] === anillos[k - 1][0] && a[1] === anillos[k - 1][1])) return;
    for (let i = 0; i < (cerrada ? N : m - 1); i++) { const j = (i + 1) % m, p = (k - 1) * m, q = k * m; idx.push(p + i, q + i, p + j, p + j, q + i, q + j); } });
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return new Mesh(g, material);
}
export const forma = c => { const s = new Shape(); c.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
export const mat = (color, roughness, metalness = 0, mas = {}) => new MeshStandardMaterial({ color, roughness, metalness, ...mas });
export function tapa(c, z, m) { const g = new ShapeGeometry(forma(c)); if (z < 0) { const i = g.index.array; for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]]; g.computeVertexNormals(); } const x = new Mesh(g, m); x.position.z = z; return x; }

// Los contornos van en sentido horario; al revés, las superficies quedan mirando hacia adentro.
export const circulo = (r, n = 144, c = [0, 0]) => Array.from({ length: n }, (_, i) => { const t = -i / n * Math.PI * 2, R = typeof r === 'function' ? r(t) : r; return [c[0] + R * Math.cos(t), c[1] + R * Math.sin(t)]; });
// Recorta un contorno por una vertical y deja el lado izquierdo o el derecho.
export const corta = (q, x, izq) => { const r = []; q.forEach((u, i) => { const v = q[(i + 1) % q.length], du = izq ? u[0] <= x : u[0] >= x, dv = izq ? v[0] <= x : v[0] >= x; if (du) r.push(u); if (du !== dv) r.push([x, u[1] + (v[1] - u[1]) * (x - u[0]) / (v[0] - u[0])]); }); return r; };
// Zona de botón: invisible hasta que se resalta.
export const matZona = () => new MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: .25, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
// Rectángulo con textura centrado en (x, y) y girado.
export function calco(w, h, map, x, y, z, giro = 0, mas = {}) {
  const g = new ShapeGeometry(forma([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]])), p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
  const m = new Mesh(g, mat(0xffffff, .55, 0, { map, transparent: true, visible: !!map, polygonOffset: true, polygonOffsetFactor: -1, ...mas })); m.position.set(x, y, z); m.rotation.z = giro; m.userData.calco = true; m.raycast = () => {}; return m;
}

// Distancia de un punto a un contorno; cero por dentro.
export function lejos(c, x, y) {
  let d = Infinity, dentro = false;
  for (let i = 0, j = c.length - 1; i < c.length; j = i++) {
    const [ax, ay] = c[j], [bx, by] = c[i], ux = bx - ax, uy = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1)));
    d = Math.min(d, Math.hypot(x - ax - ux * k, y - ay - uy * k)); if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) dentro = !dentro;
  }
  return dentro ? 0 : d;
}
// Resplandor que nace del contorno de cada LED y se apaga a «alcance» milímetros: una barra alumbra como barra, no como punto.
export function resplandor(contornos, z, alcance) {
  const X = contornos.flat().map(p => p[0]), Y = contornos.flat().map(p => p[1]), x0 = Math.min(...X) - alcance, x1 = Math.max(...X) + alcance, y0 = Math.min(...Y) - alcance, y1 = Math.max(...Y) + alcance;
  const w = x1 - x0, h = y1 - y0, F = 128 / Math.max(w, h), W = Math.ceil(w * F), H = Math.ceil(h * F), px = new Uint8Array(W * H * 4).fill(255);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let falta = 1; for (const c of contornos) { const d = lejos(c, x0 + (i + .5) / W * w, y0 + (j + .5) / H * h) / alcance, borde = Math.max(0, 1 - d); falta *= 1 - (.62 * Math.exp(-d * 13) + .2 * Math.exp(-d * 3.6)) * borde; }
    px[(j * W + i) * 4 + 3] = Math.round(255 * (1 - falta));
  }
  const map = new DataTexture(px, W, H); map.magFilter = map.minFilter = LinearFilter; map.needsUpdate = true;
  const g = new PlaneGeometry(w, h, 24, 24); g.translate((x0 + x1) / 2, (y0 + y1) / 2, z);
  const m = new Mesh(g, new MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending })); m.renderOrder = 1; m.raycast = () => {}; m.userData.resplandor = true; return m;
}
