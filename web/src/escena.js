import { Scene, PerspectiveCamera, WebGLRenderer, HemisphereLight, DirectionalLight, Raycaster, Vector2, Vector3, TextureLoader, CanvasTexture, NearestFilter, SRGBColorSpace, PMREMGenerator } from 'three';
import { creaMano } from './mano.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { crearHero, COLORES } from './modelo.js';
import { crearTmax } from './tmax.3d.js';
import { crearTcom } from './tcom.3d.js';
import { presion, acerca, GIRO } from './presion.js';
import azul from './img/panel-azul.png';
import turquesa from './img/panel-turquesa.png';
import trasera from './img/trasera.png';
import logo from './img/logo.png';
import logoVerde from './img/logo-verde.png';
import sector from './img/sector.png';
import aro from './img/aro.png';
const LUZ = { azul: 0x1fa8ff, rojo: 0xff1a26 };
export const ZOOM = .95; // cuánto se acerca la cámara al botón del paso

// Distancia de la cámara para que el equipo quepa siempre, también inclinado y con el acercamiento.
export const distancia = ([ancho, alto], aspecto) => Math.max((ancho * 1.26) / (2 * Math.tan(12 * Math.PI / 180) * aspecto) + 14, alto * 1.35 / (2 * Math.tan(12 * Math.PI / 180)) + 14);

// Pantalla del SC: se dibuja en baja resolución para que se vean los píxeles, como en la real.
function pantalla(alCambiar) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 63; const x = c.getContext && c.getContext('2d'); if (!x) return { map: null, pon() {} };
  const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.magFilter = NearestFilter; map.generateMipmaps = false; map.minFilter = NearestFilter; let antes = null;
  const letrero = (t, y, px) => { x.font = `600 ${px}px monospace`; x.textAlign = 'center'; x.fillText(t, 64, y); };
  return { map, pon(t) {
    if (t === antes) return; antes = t; x.fillStyle = t ? '#262b4a' : '#07080c'; x.fillRect(0, 0, 128, 63); x.fillStyle = '#6fd8ff';
    if (t) { x.fillRect(5, 6, 13, 7); x.fillRect(18, 8, 2, 3); x.fillRect(37, 9, 3, 5); x.fillRect(46, 9, 3, 5); x.fillRect(38, 6, 10, 2); letrero(t, t === 'FreedConn' ? 38 : 42, t.length > 8 ? 18 : 22);
      const d = x.getImageData(0, 0, 128, 63), p = d.data; for (let i = 0; i < p.length; i += 4) { const si = p[i + 1] > 125; p[i] = si ? 111 : 38; p[i + 1] = si ? 216 : 43; p[i + 2] = si ? 255 : 74; } x.putImageData(d, 0, 0); }
    map.needsUpdate = true; alCambiar();
  } };
}

// Dibuja solo cuando algo se mueve, para no gastar batería en la moto.
export function crearEscena(caja, { baja, sube, cancela, alLuz }, inicial) {
  const r = new WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); caja.appendChild(r.domElement);
  const lienzo = r.domElement, s = new Scene(), cam = new PerspectiveCamera(24, 1, 1, 1000);
  const carga = u => { const t = new TextureLoader().load(u, () => pide()); t.colorSpace = SRGBColorSpace; t.anisotropy = r.capabilities.getMaxAnisotropy(); return t; };
  const pm = new PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), .03).texture; s.environmentIntensity = .62; pm.dispose();
  s.add(new HemisphereLight(0xffffff, 0x2a3038, .3)); const d = new DirectionalLight(0xffffff, 1.5); d.position.set(-60, 110, 140); s.add(d);
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, lcd = pantalla(() => pide());
  const dedo = creaMano(); // muestra el gesto: baja, empuja y se queda mientras se sostiene
  // Cada modelo se construye la primera vez que se elige.
  const hechos = {}; let panel, m, eq;
  const FABRICA = {
    hero: () => { panel = { azul: carga(azul), turquesa: carga(turquesa) }; return crearHero(panel.azul, carga(trasera)); },
    tmaxspro: () => crearTmax('tmaxspro', { logo: carga(logo), sector: carga(sector) }), tmaxpro: () => crearTmax('tmaxpro', { logo: carga(logo), aro: carga(aro) }),
    sc: () => crearTcom('sc', { logoVerde: carga(logoVerde), lcd: lcd.map }), vb: () => crearTcom('vb', { logoVerde: carga(logoVerde) }), v6: () => crearTcom('v6', { logo: carga(logo) }),
  };
  let colorHero = 'gris';
  function pinta() { if (!hechos.hero) return; const x = COLORES[colorHero] || COLORES.gris; hechos.hero.plata.color.set(x[1]); hechos.hero.panel.material.map = panel[x[2]]; }
  let ix = 0, iy = 0, luzAntes = null, flota = 0, entra = 0, zoom = 1, cx0 = 0, base = 200, rx = .08, ry = -.2, foco = null, hundido = null, demo = null, estado = 'encendido', letrero = null, pulsado = 0, sigue = 0, pedido = 0, arrastre = null;
  let hunde = 0, dedoZ = 1, tPrevio = 0, giroR = 0, mano = null;
  function elige(equipo) {
    if (m) s.remove(m.grupo); eq = equipo; m = hechos[eq.id] ||= FABRICA[eq.id](); s.add(m.grupo); m.grupo.add(dedo); if (eq.id === 'hero') pinta();
    luzAntes = null; foco = hundido = demo = mano = null; sigue = giroR = 0; zoom = 1; cx0 = 0; mide();
  }
  function demoHunde(t) {
    if (!demo) return false; const x = (t - demo.t0) / 1000;
    if (demo.g.tipo === 'toque') return x % 2 < .22 + (demo.rueda ? .2 : 0);
    if (demo.g.tipo === 'doble') { const y = x % 2.2; return y < .18 || (y > .38 && y < .56); }
    return x % (demo.g.seg + 3) < demo.g.seg;
  }
  // Estado y segundos del botón de encendido ahora mismo, sea por el dedo, la demostración o lo que sigue al soltar.
  function sostenido(t) {
    if (hundido) return hundido === 'intercom' ? [estado, (t - pulsado) / 1000] : null;
    if (sigue) return ['apagado', (t - sigue) / 1000];
    if (!demo || demo.boton !== 'intercom' || demo.g.tipo !== 'sostener') return null;
    const x = (t - demo.t0) / 1000 % (demo.g.seg + 3); return x < demo.g.seg || estado === 'apagado' || x < 4 ? [estado, x] : null;
  }
  function cuadro(t) {
    pedido = 0; const flotando = flota && t - flota < 25000 && !arrastre && !quieto;
    let vivo = flotando || !!demo || !!hundido || !!sigue || (!!foco && !quieto);
    const abajo = hundido || (demoHunde(t) ? demo.boton : null), zonaDe = b => b && (m.botones[b] || m.botones.rueda), Zf = zonaDe(foco), Za = zonaDe(abajo);
    const q = sostenido(t), c = (q && eq.luz(...q)) || (flotando ? 'azul' : null), fuerza = flotando && !hundido ? .55 + .45 * Math.sin(t / 700) : 1;
    // Con la luz encendida, el resaltado del botón se aparta para no taparla.
    for (const b of Object.values(m.botones)) b.material.opacity = b === Za ? (c ? .1 : .62) : b === Zf ? (quieto ? .4 : .26 + .16 * Math.sin(t / 260)) : 0;
    const dt = Math.min(50, t - tPrevio || 16), P = presion(abajo, eq), rapidez = abajo ? 45 : 80; tPrevio = t;
    ix = acerca(ix, P.x, dt, rapidez); iy = acerca(iy, P.y, dt, rapidez); hunde = acerca(hunde, P.z, dt, rapidez); if (Math.abs(P.x - ix) + Math.abs(P.y - iy) + Math.abs(P.z - hunde) > .002) vivo = true;
    // La rueda sigue al dedo y vuelve sola a su sitio, sin rebote.
    if (m.rueda) { const g = mano ? mano.giro : P.giro || 0; giroR = mano ? g : acerca(giroR, g, dt, 60); if (Math.abs(g - giroR) > .002) vivo = true; m.rueda.rotation.z = giroR; }
    const D = demo && !hundido ? presion(demo.boton, eq).punto : null; dedoZ = acerca(dedoZ, abajo ? 0 : 1, dt, 60);
    let yema = D; if (D && demo.rueda) { const [ex, ey] = m.eje, c = Math.cos(giroR), n = Math.sin(giroR), a = D[0] - ex, b = D[1] - ey; yema = [ex + a * c - b * n, ey + a * n + b * c, D[2]]; }
    dedo.pon(yema, dedoZ, Math.cos(m.grupo.rotation.x) * Math.cos(m.grupo.rotation.y));
    if (m.lcd) lcd.pon(q ? eq.lcd(...q) : letrero || (estado === 'apagado' && !flotando ? '' : 'FreedConn'));
    if (c !== luzAntes) { luzAntes = c; alLuz(c); }
    for (const h of m.halos) { const si = c && (!h.userData.solo || h.userData.solo === c); h.visible = !!si; h.material.opacity = si ? fuerza * (h.userData.fuerza || 1) : 0; if (si) h.material.color.set(LUZ[c]); }
    m.leds.forEach(l => {
      const si = c && (!l.userData.solo || l.userData.solo === c); l.material.emissiveIntensity = si ? 1.8 * fuerza : 0; if (si) l.material.emissive.set(LUZ[c]);
      if (l.userData.base) l.material.color.set(l.userData.base).multiplyScalar(si ? 1 - .75 * fuerza : 1);
    });
    // La cámara se acerca un poco al botón del paso y el modelo entra girando.
    const B = foco && presion(foco, eq).punto, mz = B ? ZOOM : 1, mx = B ? B[0] * .14 : 0; zoom += (mz - zoom) * .09; cx0 += (mx - cx0) * .09; if (Math.abs(mz - zoom) > .002 || Math.abs(mx - cx0) > .05) vivo = true;
    cam.position.set(cx0, 0, base * zoom);
    const e = quieto ? 1 : Math.min(1, (t - entra) / 1100), giro = (1 - e) ** 3 * -2.4; if (e < 1) vivo = true;
    const vy = flotando ? Math.sin((t - flota) / 1500) * .28 : 0, vx = flotando ? Math.sin((t - flota) / 2100) * .09 : 0;
    m.grupo.position.z = hunde; m.grupo.position.y = flotando ? Math.sin((t - flota) / 1200) * 1.3 : 0;
    m.grupo.rotation.set(rx + ix + vx, ry + iy + vy + giro, eq.id === 'hero' ? .05 : 0); r.render(s, cam); if (vivo) pide();
  }
  const pide = () => { if (!pedido && !document.hidden && caja.isConnected) pedido = requestAnimationFrame(cuadro); };
  function mide() {
    const w = caja.clientWidth, h = caja.clientHeight; if (!w || !h) return;
    r.setSize(w, h, false); cam.aspect = w / h; base = distancia(eq.medidas, cam.aspect); cam.updateProjectionMatrix(); pide();
  }
  const ray = new Raycaster(), v = new Vector2(), ejeV = new Vector3();
  function toca(e) {
    const c = lienzo.getBoundingClientRect(); v.set((e.clientX - c.left) / c.width * 2 - 1, 1 - (e.clientY - c.top) / c.height * 2);
    ray.setFromCamera(v, cam); const x = ray.intersectObjects(m.grupo.children)[0]; return x && x.object.userData;
  }
  // Ángulo del dedo alrededor del eje de la rueda, en pantalla.
  function angulo(e) { const c = lienzo.getBoundingClientRect(); ejeV.set(...m.eje, 6).applyMatrix4(m.grupo.matrixWorld).project(cam); return Math.atan2((1 - ejeV.y) / 2 * c.height + c.top - e.clientY, e.clientX - ((ejeV.x + 1) / 2 * c.width + c.left)); }
  lienzo.addEventListener('pointerdown', e => {
    if (arrastre || hundido || mano) return; lienzo.setPointerCapture(e.pointerId); const u = toca(e);
    if (u && u.rueda) mano = { a: angulo(e), giro: 0 }; else if (u && u.boton) { hundido = u.boton; pulsado = performance.now(); sigue = 0; baja(u.boton); } else arrastre = { x: e.clientX, y: e.clientY, rx, ry }; pide();
  });
  lienzo.addEventListener('pointermove', e => {
    if (mano) {
      let k = angulo(e) - mano.a; k = Math.atan2(Math.sin(k), Math.cos(k)); mano.giro = Math.max(-GIRO, Math.min(GIRO, k));
      if (!hundido && Math.abs(k) > .14) { hundido = k < 0 ? 'derecha' : 'izquierda'; pulsado = performance.now(); sigue = 0; baja(hundido); } pide(); return;
    }
    if (!arrastre) return; ry = arrastre.ry + (e.clientX - arrastre.x) / 110; rx = Math.max(-1.1, Math.min(1.1, arrastre.rx + (e.clientY - arrastre.y) / 160)); pide();
  });
  const fin = ok => () => { mano = null; if (hundido) { if (ok && hundido === 'intercom' && estado === 'apagado' && performance.now() - pulsado >= eq.empareja * 1000) sigue = pulsado; hundido = null; ok ? sube() : cancela(); } arrastre = null; pide(); };
  lienzo.addEventListener('pointerup', fin(true)); lienzo.addEventListener('pointercancel', fin(false)); lienzo.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('visibilitychange', pide); elige(inicial); new ResizeObserver(mide).observe(caja);
  function giraA(meta) { const a = ry, t0 = performance.now(), f = () => { const k = quieto ? 1 : Math.min(1, (performance.now() - t0) / 700); ry = a + (meta - a) * (1 - (1 - k) ** 3); pide(); if (k < 1) requestAnimationFrame(f); }; f(); }
  return {
    modelo(equipo) { if (equipo.id !== eq.id) elige(equipo); },
    color(c) { colorHero = c; pinta(); pide(); },
    // Refleja un toque hecho en el casco real.
    toca(b) { if (hundido) return; hundido = b; pulsado = performance.now(); pide(); setTimeout(() => { if (hundido === b) { hundido = null; pide(); } }, 320); },
    gira() { giraA(ry + Math.PI); },
    entra() { entra = performance.now(); rx = .08; ry = -.2; pide(); },
    flota(si) { flota = si ? performance.now() : 0; pide(); },
    muestra({ boton = null, gesto = null, estado: e = 'encendido', letrero: l = null, animar = true }) {
      foco = boton; estado = e; letrero = l; sigue = 0; if (boton) { rx = .08; ry = -.2; } demo = boton && gesto && animar && !quieto ? { boton, g: gesto, t0: performance.now(), rueda: eq.botones[boton].rueda } : null; pide();
    },
  };
}
