// Entrada: una sola luz. La visera se enciende, su luz revela el casco y la trama de puntos, y después viaja
// hasta quedar como halo del intercomunicador. Todo se dibuja en un lienzo a la resolución real de la pantalla,
// cuadro a cuadro según el tiempo `t`, para que se vea nítido a cualquier tamaño.
export const GLOBO = 'M54 26C71 26 83 37 83 52C83 67 71 77 54 77C50 77 46 76.5 43 75.5L28 84L31 69C27 64 25 58 25 52C25 37 37 26 54 26Z';
export const HUECO = 'M50 43H82.5C84 49 83.5 55 82 60H50a8.5 8.5 0 0 1 0-17Z';
export const DURA = 2150, PARTE = 1150; // PARTE: cuándo la luz sale hacia su sitio
const lim = x => Math.max(0, Math.min(1, x)), entre = (t, a, b) => lim((t - a) / (b - a));
const sale = x => 1 - (1 - x) ** 3, viaje = x => x < .5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2, mezcla = (a, b, k) => a + (b - a) * k;

// Estado de cada parte en el instante t. Separado del dibujo para poder probarlo.
export function estado(t) {
  const k = viaje(entre(t, PARTE, PARTE + 850));
  return {
    barra: sale(entre(t, 120, 520)), // la visera crece desde adentro
    luz: sale(entre(t, 120, 700)) * (t < 330 ? .55 + .45 * Math.abs(Math.cos(t / 34)) : 1), // titila al encender, como un LED
    revela: sale(entre(t, 260, 980)), // el casco aparece donde le va llegando la luz
    viaja: k, inicio: entre(t, PARTE + 120, PARTE + 420), fin: entre(t, DURA - 260, DURA),
  };
}

export function entrada({ caja, logo, visor, alPartir, alTerminar }) {
  const c = caja.querySelector('canvas'), x = c.getContext && c.getContext('2d'); if (!x || matchMedia('(prefers-reduced-motion: reduce)').matches) { alTerminar(); return; }
  const D = Math.min(3, devicePixelRatio || 1), W = innerWidth, H = innerHeight; c.width = W * D; c.height = H * D;
  const globo = new Path2D(GLOBO), hueco = new Path2D(HUECO), casco = document.createElement('canvas'), y = casco.getContext('2d');
  const trama = document.createElement('canvas'), z = trama.getContext('2d'); trama.width = trama.height = 13 * D; z.scale(D, D); z.fillStyle = '#1fa8ff';
  for (const [a, b] of [[6.5, 6.5], [0, 0], [13, 0], [0, 13], [13, 13]]) { z.beginPath(); z.arc(a, b, 1.7, 0, 7); z.fill(); }
  const puntos = x.createPattern(trama, 'repeat'), capa = document.createElement('canvas'), w = capa.getContext('2d'), Q = 2; capa.width = c.width / Q; capa.height = c.height / Q;
  let t = 0, antes = 0, partio = false, a = null, b = null;

  function pinta(t) {
    const e = estado(t), tam = Math.min(168, W * .42), k = e.viaja;
    a ||= { x: W / 2 - tam / 2, y: H * .46 - tam / 2, l: tam };
    const L = b ? { x: mezcla(a.x, b.logo.x, k), y: mezcla(a.y, b.logo.y, k), l: mezcla(a.l, b.logo.l, k) } : a, u = L.l / 60;
    const vx = L.x + (64.5 - 24) * u, vy = L.y + (51.5 - 25) * u; // centro de la visera
    // La luz se separa del logo y va hacia el intercomunicador
    const hx = b ? mezcla(a.x + (64.5 - 24) * a.l / 60, b.halo.x, k) : vx, hy = b ? mezcla(a.y + (51.5 - 25) * a.l / 60, b.halo.y, k) : vy, R = mezcla(W * .62, b ? b.halo.r : W * .62, k) * (.45 + .55 * e.luz);
    const apaga = 1 - e.fin; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
    // Trama de puntos: solo existe donde la luz la toca
    w.setTransform(1, 0, 0, 1, 0, 0); w.globalCompositeOperation = 'source-over'; w.clearRect(0, 0, capa.width, capa.height);
    let g = w.createRadialGradient(hx * D / Q, hy * D / Q, 0, hx * D / Q, hy * D / Q, R * 1.15 * D / Q); g.addColorStop(0, `rgba(0,0,0,${.5 * e.luz * apaga})`); g.addColorStop(1, 'rgba(0,0,0,0)'); w.fillStyle = g; w.fillRect(0, 0, capa.width, capa.height);
    x.save(); x.fillStyle = puntos; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.imageSmoothingEnabled = true; x.drawImage(capa, 0, 0, c.width, c.height); x.restore();
    x.setTransform(D, 0, 0, D, 0, 0);
    g = x.createRadialGradient(hx, hy, 0, hx, hy, R); g.addColorStop(0, `rgba(31,168,255,${.4 * e.luz * apaga})`); g.addColorStop(.45, `rgba(31,168,255,${.15 * e.luz * apaga})`); g.addColorStop(1, 'rgba(31,168,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // Casco: blanco donde ya llegó la luz, con borde suave
    const lado = Math.ceil(L.l * D); casco.width = casco.height = lado; y.setTransform(lado / 60, 0, 0, lado / 60, -24 * lado / 60, -25 * lado / 60);
    const r = Math.max(.01, 74 * e.revela); g = y.createRadialGradient(64.5, 51.5, 0, 64.5, 51.5, r); g.addColorStop(0, '#f2f6fb'); g.addColorStop(e.revela < 1 ? .62 : .999, '#f2f6fb'); g.addColorStop(1, e.revela < 1 ? 'rgba(120,190,255,0)' : '#f2f6fb');
    y.fillStyle = g; y.fill(globo); y.globalCompositeOperation = 'destination-out'; y.fillStyle = '#000'; y.fill(hueco); y.globalCompositeOperation = 'source-over';
    const largo = 7 + 23 * e.barra; y.globalAlpha = Math.min(1, e.luz * 1.2); y.fillStyle = '#1fa8ff'; y.beginPath(); y.roundRect(49.5, 48, largo, 7, 3.5); y.fill(); y.globalAlpha = 1;
    x.drawImage(casco, L.x, L.y, L.l, L.l);
  }
  const parte = () => {
    if (partio) return; partio = true; const l = logo.getBoundingClientRect(), v = visor.getBoundingClientRect();
    b = { logo: { x: l.left, y: l.top, l: l.width }, halo: { x: v.left + v.width / 2, y: v.top + v.height / 2, r: v.width * .47 } }; alPartir();
  };
  function cuadro(ahora) {
    // Un tirón del celular retrasa la animación, pero no se salta pedazos.
    t += Math.min(34, antes ? ahora - antes : 16); antes = ahora; if (t >= PARTE) parte(); pinta(t);
    if (t < DURA) requestAnimationFrame(cuadro); else alTerminar();
  }
  caja.addEventListener('pointerdown', () => { if (t < PARTE) t = Math.max(t, PARTE); });
  if (window.__entrada) { window.__entrada({ pinta, parte }); return; } // para capturas
  requestAnimationFrame(cuadro);
}
