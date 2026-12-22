import { Scene, PerspectiveCamera, WebGLRenderer, HemisphereLight, DirectionalLight, PointLight, Raycaster, Vector2, TextureLoader, SRGBColorSpace, PMREMGenerator, Mesh, SphereGeometry, MeshBasicMaterial } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { crearHero, COLORES } from './modelo.js';
import { presion, acerca } from './presion.js';
import { luz, EMPAREJA } from './hero.js';
import azul from './img/panel-azul.png';
import turquesa from './img/panel-turquesa.png';
import trasera from './img/trasera.png';
const LUZ = { azul: 0x1fa8ff, rojo: 0xff2a35 };

// Dibuja solo cuando algo se mueve, para no gastar batería en la moto.
export function crearEscena(caja, { baja, sube, cancela, alLuz }) {
  const r = new WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); caja.appendChild(r.domElement);
  const lienzo = r.domElement, s = new Scene(), cam = new PerspectiveCamera(24, 1, 1, 1000);
  const carga = u => { const t = new TextureLoader().load(u, () => pide()); t.colorSpace = SRGBColorSpace; t.anisotropy = r.capabilities.getMaxAnisotropy(); return t; };
  const panel = { azul: carga(azul), turquesa: carga(turquesa) }, m = crearHero(panel.azul, carga(trasera)), pm = new PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), .03).texture; pm.dispose();
  s.add(new HemisphereLight(0xffffff, 0x39424a, .5)); const d = new DirectionalLight(0xffffff, 1.6); d.position.set(-60, 110, 140); s.add(d); s.add(m.grupo);
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const brillo = new PointLight(0x1fa8ff, 0, 60, 1.4); brillo.position.set(-14, -5, 17); m.grupo.add(brillo);
  let ix = 0, iy = 0, luzAntes = null, flota = 0, entra = 0, zoom = 1, cx0 = 0, base = 200, rx = .08, ry = -.2, foco = null, hundido = null, demo = null, estado = 'encendido', pulsado = 0, sigue = 0, pedido = 0, arrastre = null;
  // Yema del dedo que muestra la demostración: baja, empuja y se queda mientras se sostiene.
  const dedo = new Mesh(new SphereGeometry(5.5, 24, 16), new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); dedo.scale.z = .55; dedo.renderOrder = 3; dedo.raycast = () => {}; // no debe tapar los toques reales
  m.grupo.add(dedo);
  let hunde = 0, dedoZ = 1, tPrevio = 0;

  const FOCO = { intercom: -13, multi: 9, arriba: 12, abajo: 12 };

  function demoHunde(t) {
    if (!demo) return false; const x = (t - demo.t0) / 1000;
    if (demo.g.tipo === 'toque') return x % 2 < .22;
    if (demo.g.tipo === 'doble') { const y = x % 2.2; return y < .18 || (y > .38 && y < .56); }
    return x % (demo.g.seg + 3) < demo.g.seg;
  }
  // Color de los LED ahora mismo, con los tiempos medidos en un Hero real.
  function color(t) {
    if (hundido) return hundido === 'intercom' ? luz(estado, (t - pulsado) / 1000) : null;
    if (sigue) return luz('apagado', (t - sigue) / 1000);
    if (!demo || demo.boton !== 'intercom' || demo.g.tipo !== 'sostener') return null;
    const x = (t - demo.t0) / 1000 % (demo.g.seg + 3); return x < demo.g.seg || estado === 'apagado' || x < 4 ? luz(estado, x) : null;
  }
  function cuadro(t) {
    pedido = 0; const flotando = flota && t - flota < 25000 && !arrastre && !quieto;
    let vivo = flotando || !!demo || !!hundido || !!sigue || (!!foco && !quieto);
    const abajo = hundido || (demoHunde(t) ? demo.boton : null);
    for (const [id, b] of Object.entries(m.botones)) {
      b.material.opacity = id === abajo ? .95 : id === foco ? (quieto ? .6 : .42 + .22 * Math.sin(t / 260)) : 0;
    }
    const dt = Math.min(50, t - tPrevio || 16), P = presion(abajo), rapidez = abajo ? 45 : 80; tPrevio = t;
    ix = acerca(ix, P.x, dt, rapidez); iy = acerca(iy, P.y, dt, rapidez); hunde = acerca(hunde, P.z, dt, rapidez); if (Math.abs(P.x - ix) + Math.abs(P.y - iy) + Math.abs(P.z - hunde) > .002) vivo = true;
    const D = demo && !hundido ? presion(demo.boton).punto : null; dedoZ = acerca(dedoZ, abajo ? 0 : 1, dt, 60); dedo.material.opacity = D ? .62 - .34 * dedoZ : 0; if (D) dedo.position.set(D[0], D[1], D[2] + 2.6 + dedoZ * 11);
    const c = color(t) || (flotando ? 'azul' : null), fuerza = flotando && !hundido ? .55 + .45 * Math.sin(t / 700) : 1;
    if (c !== luzAntes) { luzAntes = c; alLuz(c); }
    brillo.intensity = c ? 260 * fuerza : 0; if (c) brillo.color.set(LUZ[c]);
    m.leds.forEach(l => { l.material.emissiveIntensity = c ? 1.8 * fuerza : 0; if (c) l.material.emissive.set(LUZ[c]); });
    // La cámara se acerca al botón del paso y el modelo entra girando.
    const B = foco && FOCO[foco], mz = B ? .8 : 1, mx = B ? B : 0; zoom += (mz - zoom) * .09; cx0 += (mx - cx0) * .09; if (Math.abs(mz - zoom) > .002 || Math.abs(mx - cx0) > .05) vivo = true;
    cam.position.set(cx0, 0, base * zoom);
    const e = quieto ? 1 : Math.min(1, (t - entra) / 1100), giro = (1 - e) ** 3 * -2.4; if (e < 1) vivo = true;
    const vy = flotando ? Math.sin((t - flota) / 1500) * .28 : 0, vx = flotando ? Math.sin((t - flota) / 2100) * .09 : 0;
    m.grupo.position.z = hunde; m.grupo.position.y = flotando ? Math.sin((t - flota) / 1200) * 1.3 : 0;
    m.grupo.rotation.set(rx + ix + vx, ry + iy + vy + giro, .05); r.render(s, cam); if (vivo) pide();
  }
  const pide = () => { if (!pedido && !document.hidden && caja.isConnected) pedido = requestAnimationFrame(cuadro); };
  function mide() {
    const w = caja.clientWidth, h = caja.clientHeight; if (!w || !h) return;
    r.setSize(w, h, false); cam.aspect = w / h; base = Math.max(142, 252 / cam.aspect); cam.updateProjectionMatrix(); pide();
  }
  const ray = new Raycaster(), v = new Vector2();
  function toca(e) {
    const c = lienzo.getBoundingClientRect(); v.set((e.clientX - c.left) / c.width * 2 - 1, 1 - (e.clientY - c.top) / c.height * 2);
    ray.setFromCamera(v, cam); const x = ray.intersectObjects(m.grupo.children)[0]; return x && x.object.userData.boton;
  }
  lienzo.addEventListener('pointerdown', e => {
    if (arrastre || hundido) return; lienzo.setPointerCapture(e.pointerId); const b = toca(e);
    if (b) { hundido = b; pulsado = performance.now(); sigue = 0; baja(b); } else arrastre = { x: e.clientX, y: e.clientY, rx, ry }; pide();
  });
  lienzo.addEventListener('pointermove', e => {
    if (!arrastre) return; ry = arrastre.ry + (e.clientX - arrastre.x) / 110; rx = Math.max(-1.1, Math.min(1.1, arrastre.rx + (e.clientY - arrastre.y) / 160)); pide();
  });
  const fin = ok => () => { if (hundido) { if (ok && hundido === 'intercom' && estado === 'apagado' && performance.now() - pulsado >= EMPAREJA * 1000) sigue = pulsado; hundido = null; ok ? sube() : cancela(); } arrastre = null; pide(); };
  lienzo.addEventListener('pointerup', fin(true)); lienzo.addEventListener('pointercancel', fin(false)); lienzo.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('visibilitychange', pide); new ResizeObserver(mide).observe(caja); mide();
  function giraA(meta) { const a = ry, t0 = performance.now(), f = () => { const k = quieto ? 1 : Math.min(1, (performance.now() - t0) / 700); ry = a + (meta - a) * (1 - (1 - k) ** 3); pide(); if (k < 1) requestAnimationFrame(f); }; f(); }
  return {
    color(c) { const x = COLORES[c] || COLORES.gris; m.plata.color.set(x[1]); m.panel.material.map = panel[x[2]]; pide(); },
    // Refleja un toque hecho en el casco real.
    toca(b) { if (hundido) return; hundido = b; pulsado = performance.now(); pide(); setTimeout(() => { if (hundido === b) { hundido = null; pide(); } }, 320); },
    gira() { giraA(ry + Math.PI); },
    entra() { entra = performance.now(); rx = .08; ry = -.2; pide(); },
    flota(si) { flota = si ? performance.now() : 0; pide(); },
    muestra({ boton = null, gesto = null, estado: e = 'encendido', animar = true }) {
      foco = boton; estado = e; sigue = 0; if (boton) ry = -.2; demo = boton && gesto && animar && !quieto ? { boton, g: gesto, t0: performance.now() } : null; pide();
    },
  };
}
