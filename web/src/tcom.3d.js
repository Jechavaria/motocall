// T-COM SC (pantalla), VB (sin pantalla) y V6 / VB gris (6 pilotos). Comparten carcasa de 81 x 31 x 25 mm.
// Proporciones tomadas de la foto oficial del SC; la espalda va lisa porque no hay foto pública.
import { Group, Mesh, ShapeGeometry } from 'three';
import { mete, piel, forma, mat, tapa, circulo, matZona, calco, resplandor } from './piezas.js';
const capsula = (largo, alto, cx = 0) => { const r = alto / 2, l = largo / 2 - r, p = []; for (let i = 0; i <= 40; i++) { const t = -Math.PI / 2 + i * Math.PI / 40; p.push([cx + l + r * Math.cos(t), r * Math.sin(t)]); } for (let i = 1; i < 20; i++) p.push([cx + l - 2 * l * i / 20, r]); for (let i = 0; i <= 40; i++) { const t = Math.PI / 2 + i * Math.PI / 40; p.push([cx - l + r * Math.cos(t), r * Math.sin(t)]); } for (let i = 1; i < 20; i++) p.push([cx - l + 2 * l * i / 20, -r]); return p.reverse(); };

export function crearTcom(id, tex = {}) {
  const V6 = id === 'v6', SC = id === 'sc', g = new Group(), botones = {}, leds = [], halos = [], T = 7, N = 160;
  const negro = mat(0x141517, .42), canto = mat(V6 ? 0x74787c : 0x2a2d30, .3, V6 ? .6 : .35), cara = mat(0x0c0d0f, .2), junta = mat(0x010202, .7), perilla = V6 ? mat(0x8b9094, .24, .45) : mat(0x17191b, .36), tapaP = V6 ? mat(0x777c80, .3, .3) : mat(0x26282b, .46);
  const O = capsula(81, 31), A = capsula(77.5, 29.6, .9), B = mete(A, .55), C = mete(A, 1);
  g.add(tapa(mete(O, 1.4), -10, negro), piel([[mete(O, 1.4), -10], [mete(O, .3), -9.3], [O, -8], [O, -1], [A, T - .9]], negro), piel([[A, T - .9], [mete(A, .2), T - .25], [B, T], [C, T - .1]], canto), piel([[C, T - .1], [C, T - .35], [mete(C, .25), T - .35], [mete(C, .25), T - .12]], junta), tapa(mete(C, .25), T - .12, cara));
  const Z = T - .12;
  // Botón de encendido: lengüeta del extremo izquierdo, separada por una junta fina en forma de U
  const u = r => { const p = [], x = -28.2; for (let i = 0; i <= 24; i++) { const t = -Math.PI / 2 + i * Math.PI / 24; p.push([x + r * Math.cos(t), r * Math.sin(t)]); } return p; }, u1 = u(5.45), u2 = u(5.2), izq = A => { const r = 13.4, cx = .9 - (77.5 / 2 - 29.6 / 2); return A.map(p => p).concat([[cx - Math.sqrt(r * r - 5.2 ** 2), 5.2], [cx - r + .02, 0], [cx - Math.sqrt(r * r - 5.2 ** 2), -5.2]]); };
  g.add(tapa(izq(u1), Z + .02, junta)); const boton = tapa(izq(u2), Z + .05, mat(0x101113, .24)); g.add(boton);
  const zona = (ident, m, a = g) => { m.material = matZona(); m.userData = { boton: ident }; m.renderOrder = 2; botones[ident] = m; a.add(m); return m; };
  const zi = tapa(izq(u2), Z + .12, null); zona('intercom', zi);
  // Pantalla del SC o las dos luces del VB y del V6
  let lcd = null;
  if (SC) { lcd = calco(21.3, 10.5, tex.lcd, -7.3, -.35, Z + .06, 0, { transparent: false, emissive: 0xffffff, emissiveMap: tex.lcd || null, emissiveIntensity: tex.lcd ? .75 : 0 }); g.add(lcd); }
  else for (const [x, solo] of [[-12.5, 'azul'], [-2.4, 'rojo']]) { g.add(tapa(circulo(.72, 24, [x, 0]), Z + .03, junta)); const o = tapa(circulo(.52, 24, [x, 0]), Z + .06, mat(0x3a4046, .4, 0, { emissive: solo === 'azul' ? 0x1fa8ff : 0xff1a26, emissiveIntensity: 0 })); o.userData.solo = solo; leds.push(o); g.add(o); const h = resplandor([circulo(.52, 24, [x, 0])], Z + .1, 5); h.userData.solo = solo; halos.push(h); g.add(h); }
  g.add(calco(21.7, 6.46, V6 ? tex.logo : tex.logoVerde, -7.3, SC ? -9.4 : -8.8, Z + .06));
  // Perilla: aro estriado, bisel y tapa con el teléfono. La tapa es el botón multifunción.
  const eje = [22.6, 0], rueda = new Group(); rueda.position.set(...eje, 0); g.add(rueda); const suma = o => { o.userData.rueda = true; rueda.add(o); return o; };
  const muesca = t => { const k = ((t / (Math.PI * 2) * 12) % 1 + 1) % 1, d = Math.abs(k - .5); return d < .1 ? 1 : d < .16 ? (.16 - d) / .06 : 0; }, aro = (r, f = 1) => circulo(t => r - .55 * f * muesca(t), N);
  suma(piel([[circulo(13.7, N), Z - .1], [circulo(13.7, N), Z + .9], [aro(14.6, .5), Z + 1.2], [aro(14.9), Z + 2], [aro(14.9), Z + 5.2], [aro(14.6), Z + 6.2], [aro(13.8, .4), Z + 7], [circulo(12.9, N), Z + 7.2], [circulo(12.2, N), Z + 6.9]], perilla));
  suma(piel([[circulo(12.2, N), Z + 6.9], [circulo(11.7, N), Z + 6.2], [circulo(11.3, N), Z + 6.2]], V6 ? canto : negro)); suma(piel([[circulo(11.3, N), Z + 6.2], [circulo(11.3, N), Z + 5.7], [circulo(11, N), Z + 5.7]], junta));
  const tapon = [piel([[circulo(11, N), Z + 5.7], [circulo(11, N), Z + 6.5], [circulo(10.7, N), Z + 6.8]], tapaP), tapa(circulo(10.7, N), Z + 6.8, tapaP)]; for (const o of tapon) { o.userData.boton = 'multi'; rueda.add(o); }
  // Teléfono colgado
  const tel = [[-3.6, -.95], [-3.6, .2], [-3.2, .75], [-2, 1.05], [0, 1.2], [2, 1.05], [3.2, .75], [3.6, .2], [3.6, -.95], [3.3, -1.2], [2.1, -1.2], [1.8, -.95], [1.8, -.1], [-1.8, -.1], [-1.8, -.95], [-2.1, -1.2], [-3.3, -1.2]], ic = tapa(tel.reverse(), Z + 6.86, mat(0x1fd2e6, .35)); ic.userData.boton = 'multi'; rueda.add(ic);
  zona('multi', tapa(circulo(10.9, N), Z + 6.92, null), rueda); zona('rueda', piel([[aro(15), Z + 2], [aro(15), Z + 5.2], [aro(14.7), Z + 6.25], [aro(13.85, .4), Z + 7.05], [circulo(12.9, N), Z + 7.25], [circulo(12.2, N), Z + 6.95]], null), rueda).userData = { rueda: true };
  // Puerto de carga y audífonos, en el canto inferior junto a la perilla
  const pu = tapa([[-4.6, -1.7], [4.6, -1.7], [4.6, 1.7], [-4.6, 1.7]], 0, junta); pu.rotation.x = Math.PI / 2; pu.position.set(4, -15.56, -4); g.add(pu);
  return { grupo: g, botones, leds, halos, rueda, eje, radio: 14.9, lcd };
}
