// Mano que muestra dónde y cómo se toca. Es una sola silueta: primero el borde de todas las piezas y encima el relleno.
import { CanvasTexture, SRGBColorSpace, Sprite, SpriteMaterial } from 'three';
const W = 384, H = 512, ALTO = 24; // ALTO: tamaño de la mano sobre el modelo, en mm
export const YEMA = [150, 52]; // punto de la imagen que apoya en el botón
// [x, y, ancho, alto, radio, giro, eje x, eje y]
const PIEZAS = [[118, 24, 64, 290, 32], [176, 186, 60, 150, 30], [230, 200, 56, 140, 28], [280, 220, 50, 120, 25], [118, 250, 212, 190, 74], [122, 222, 60, 170, 30, -.62, 152, 372]];
export function pintaMano(x) {
  const pieza = ([a, b, w, h, r, giro = 0, ex = 0, ey = 0], f) => { x.save(); x.translate(ex, ey); x.rotate(giro); x.translate(-ex, -ey); x.beginPath(); x.roundRect(a, b, w, h, r); f(); x.restore(); };
  x.clearRect(0, 0, W, H); x.lineJoin = x.lineCap = 'round';
  x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 20; x.shadowOffsetY = 8; x.strokeStyle = x.fillStyle = '#0b1220'; x.lineWidth = 18; for (const p of PIEZAS) pieza(p, () => { x.stroke(); x.fill(); }); x.restore();
  x.strokeStyle = '#0b1220'; x.lineWidth = 18; for (const p of PIEZAS) pieza(p, () => x.stroke());
  const g = x.createLinearGradient(0, 20, 0, 440); g.addColorStop(0, '#ffffff'); g.addColorStop(.55, '#f3f6fa'); g.addColorStop(1, '#cfd9e5'); x.fillStyle = g; for (const p of PIEZAS) pieza(p, () => x.fill());
  // Pliegues entre los dedos recogidos y uña del índice
  x.strokeStyle = '#0b1220'; x.lineWidth = 8; for (const [a, b, c] of [[179, 218, 306], [233, 222, 304], [283, 240, 304]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(a, c); x.stroke(); }
  x.fillStyle = '#b9c8da'; x.beginPath(); x.roundRect(133, 36, 34, 40, [17, 17, 12, 12]); x.fill();
}
export function creaMano() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext && c.getContext('2d'); if (x) pintaMano(x);
  const map = x ? new CanvasTexture(c) : null; if (map) { map.colorSpace = SRGBColorSpace; map.anisotropy = 4; }
  const m = new Sprite(new SpriteMaterial({ map, transparent: true, opacity: 0, depthTest: false, depthWrite: false })); m.center.set(YEMA[0] / W, 1 - YEMA[1] / H); m.renderOrder = 5; m.visible = false; m.raycast = () => {}; // no debe tapar los toques reales
  // aire: 1 = levantada, 0 = apoyada. A la izquierda la palma sale hacia afuera, para no tapar las luces; cerca del borde derecho va casi vertical, para caber.
  m.pon = (p, aire, frente) => {
    m.visible = !!p && frente > .15; if (!m.visible) return; const lado = p[0] < 0 ? -1 : 1, a = p[0] > 28 ? .1 : lado * .5, k = ALTO * (1 + .1 * aire);
    m.material.rotation = a; m.material.opacity = Math.min(1, (frente - .15) * 4); m.scale.set(k * W / H, k, 1); m.position.set(p[0] + lado * 2.4 * aire, p[1] - 2.4 * aire, p[2] + .6 + 3 * aire);
  };
  return m;
}
