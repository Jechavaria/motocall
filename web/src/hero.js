import { I, M, sostener, toque, doble } from './pasos.js';
// Datos del FreedConn Hero (primera generación).
// certeza: 'manual' = lo dice el manual | 'conflicto' = las copias se contradicen
//          'hipotesis' = deducción nuestra | 'probado' = visto en un Hero real (video del 22-12-2026)

// Luces medidas en ese video, en segundos desde que se presiona el botón: [desde, hasta, color].
// El instante de la pulsación es aproximado (±0,3 s) porque el dedo se apoya antes de presionar.
const LUCES = {
  encendido: [[0, .13, 'azul'], [3, 4, 'rojo']],
  apagado: [[1.3, 1.4, 'azul'], [1.55, 1.65, 'azul'], [2.05, 3.05, 'azul'], [3.4, 3.5, 'azul'], [3.6, 3.7, 'azul']],
};
export const EMPAREJA = 7.3; // desde aquí alterna rojo y azul, y sigue así al soltar
// Tramos de luz para dibujar la línea de tiempo de un gesto sostenido.
export function tramos(estado, hasta) {
  const r = LUCES[estado].filter(([a]) => a < hasta).map(([a, b, c]) => [a, Math.min(b, hasta), c]);
  if (estado === 'apagado') for (let t = EMPAREJA; t < hasta; t += .37) r.push([t, Math.min(t + .2, hasta), 'azul'], [t + .2, Math.min(t + .37, hasta), 'rojo']);
  return r.filter(([a, b]) => b > a);
}
export function luz(estado, seg) {
  if (estado === 'apagado' && seg >= EMPAREJA) return (seg - EMPAREJA) % .37 < .2 ? 'azul' : 'rojo';
  const x = LUCES[estado].find(([a, b]) => seg >= a && seg < b); return x ? x[2] : null;
}
export const hero = {
  id: 'hero', nombre: 'Hero', teclas: { siguiente: 'arriba', anterior: 'abajo', multi: 'multi' }, volumen: { sube: 'arriba', baja: 'abajo' }, maxPilotos: 6, empareja: EMPAREJA, espalda: true, colores: true, probado: true, medidas: [90, 48, 21],
  botones: {
    intercom: { nombre: 'Encendido / intercom', corto: 'Intercom', donde: 'extremo izquierdo del panel' },
    multi: { nombre: 'Multifunción', corto: 'Multifunción', donde: 'extremo derecho del panel' },
    // Medido en un Hero real el 22-12-2026; el manual dice lo contrario.
    arriba: { nombre: 'Subir / siguiente', corto: 'Subir', donde: 'esquina superior derecha' },
    abajo: { nombre: 'Bajar / anterior', corto: 'Bajar', donde: 'esquina inferior derecha' },
  },
  // Qué hace cada gesto según cómo esté el equipo. Sirve para explicar los errores en la práctica.
  // Los de sostener van de mayor a menor duración.
  gestos: [
    { estado: 'apagado', boton: 'intercom', tipo: 'sostener', seg: 8, hace: 'entrar en modo emparejamiento' },
    { estado: 'apagado', boton: 'intercom', tipo: 'sostener', seg: 2, hace: 'solo encender el equipo' },
    { estado: 'encendido', boton: 'intercom', tipo: 'sostener', seg: 8, hace: 'BORRAR todos los emparejamientos' },
    { estado: 'encendido', boton: 'intercom', tipo: 'sostener', seg: 3, hace: 'apagar el equipo' },
    { estado: 'encendido', boton: 'intercom', tipo: 'toque', hace: 'buscar a tu compañero de intercom. En un Hero real sin nadie cerca, dio tonos cortos y a los 40 segundos uno largo. En grupo, según el manual, te saca o te une al siguiente' },
    { estado: 'encendido', boton: 'intercom', tipo: 'doble', hace: 'conectar con el anterior o, si están en pareja, entrar o salir de compartir música' },
    { estado: 'encendido', boton: 'multi', tipo: 'toque', hace: 'reproducir o pausar, contestar o colgar' },
    { estado: 'encendido', boton: 'multi', tipo: 'sostener', seg: 2, hace: 'llamar al asistente de voz del celular' }, // lámina oficial del producto
    { estado: 'encendido', boton: 'arriba', tipo: 'toque', hace: 'pasar a la canción siguiente' },
    { estado: 'encendido', boton: 'arriba', tipo: 'sostener', seg: 1, hace: 'subir el volumen' },
    { estado: 'encendido', boton: 'abajo', tipo: 'toque', hace: 'volver a la canción anterior' },
    { estado: 'encendido', boton: 'abajo', tipo: 'sostener', seg: 1, hace: 'bajar el volumen' },
  ],
};

// La prueba guiada descubre qué botón adelanta y cuál atrasa en el equipo real.
export function aprende(arriba) {
  const HACE = { anterior: 'volver a la canción anterior', siguiente: 'pasar a la canción siguiente' }, otra = arriba === 'siguiente' ? 'anterior' : 'siguiente';
  if (!HACE[arriba]) return;
  for (const [b, t, n] of [['arriba', arriba, 'Subir'], ['abajo', otra, 'Bajar']]) {
    hero.botones[b].nombre = `${n} / ${t}`; hero.gestos.find(g => g.boton === b && g.tipo === 'toque').hace = HACE[t];
  }
  hero.teclas = { [arriba]: 'arriba', [otra]: 'abajo', multi: 'multi' };
}

// Un botón a la vez. espera: qué evento del celular delata esa pulsación.
export const pruebas = [
  { id: 'subir', boton: 'arriba', gesto: { tipo: 'toque' }, espera: 'tecla', de: ['siguiente', 'anterior'], titulo: 'Subir, un toque', texto: 'Botón de subir volumen, en la esquina de arriba.' },
  { id: 'bajar', boton: 'abajo', gesto: { tipo: 'toque' }, espera: 'tecla', de: ['siguiente', 'anterior'], titulo: 'Bajar, un toque', texto: 'Botón de bajar volumen, en la esquina de abajo.' },
  { id: 'subirSostenido', boton: 'arriba', gesto: { tipo: 'sostener', seg: 2 }, espera: 'volumen', valor: true, titulo: 'Subir, sostenido', texto: 'Sostenlo hasta que cambie el volumen. Deja antes el volumen del celular a la mitad.' },
  { id: 'bajarSostenido', boton: 'abajo', gesto: { tipo: 'sostener', seg: 2 }, espera: 'volumen', valor: false, titulo: 'Bajar, sostenido', texto: 'Sostenlo hasta que cambie el volumen.' },
  { id: 'multi', boton: 'multi', gesto: { tipo: 'toque' }, espera: 'tecla', de: ['multi'], titulo: 'Multifunción, un toque', texto: 'El que pausa la música.' },
  { id: 'asistente', boton: 'multi', gesto: { tipo: 'sostener', seg: 2 }, espera: 'foco', titulo: 'Multifunción, sostenido', texto: 'Se abrirá el asistente encima de la app. Ciérralo y vuelve: la prueba te espera aquí.' },
  { id: 'intercom', boton: 'intercom', gesto: { tipo: 'toque' }, titulo: 'Botón de adelante, un toque', texto: 'Este no le avisa nada al celular. Escucha el casco hasta 45 segundos y elige qué pasó.', ojo: 'Toque corto: si lo sostienes unos 3 segundos, se apaga.',
    opciones: ['Tonos y luego uno largo', 'Me conectó con un compañero', 'Se desconectó el celular', 'Otra cosa'] },
];
export const dice = (e) => e.tipo === 'tecla' ? { siguiente: 'Canción siguiente', anterior: 'Canción anterior', multi: 'Pausa o reproducir' }[e.tecla]
  : e.tipo === 'volumen' ? (e.sube ? 'Subió el volumen' : 'Bajó el volumen') : e.tipo === 'foco' ? 'Se abrió otra pantalla encima' : e.conectado ? 'El celular se reconectó' : 'El celular se desconectó';


const borrar = (quien = 'Todos') => ({
  quien, estado: 'encendido', boton: I, gesto: sostener(8), certeza: 'manual',
  titulo: 'Borren lo anterior',
  texto: 'Con el equipo encendido, sostén 8 segundos.',
  ojo: 'Esto borra los emparejamientos. Puede que después tengas que volver a conectar el celular.',
});
const apagar = (quien = 'Todos') => ({
  quien, estado: 'encendido', boton: I, gesto: sostener(3), certeza: 'probado',
  titulo: 'Apaguen los equipos', texto: 'Sostén unos 3 segundos y suelta cuando se encienda la luz roja. Si ya quedó apagado, salta este paso.',
});

export const procedimientos = [
  {
    id: 'grupo', titulo: 'Hablar en grupo', sub: 'De 2 a 6 Hero', pidePilotos: true,
    pasos: n => [
      borrar(), apagar(),
      { quien: 'Todos', estado: 'apagado', boton: I, gesto: sostener(8), certeza: 'probado',
        titulo: 'Modo emparejamiento', texto: 'Con el equipo apagado, sostén unos 8 segundos. No sueltes con las luces azules: espera a que alternen rojo y azul.',
        ojo: 'Una copia del manual dice que basta con que lo haga uno. Háganlo todos.' },
      { quien: 'Solo uno', estado: 'encendido', boton: I, gesto: toque, certeza: 'manual',
        titulo: 'Uno inicia la búsqueda', texto: 'Una sola persona da un toque. Los demás no tocan nada.',
        ojo: 'Mientras busca suenan tonos cortos. Si a los 40 segundos suena uno largo, parece que no encontró a nadie: acérquense y repitan.' },
      { quien: 'Todos', certeza: 'manual', titulo: 'Esperen su número',
        texto: `Los equipos se unen solos y cada uno anuncia su número, del 1 al ${n}. Memoriza el tuyo.` },
      ...(n < 6 ? [{ quien: `Solo el número ${n}`, estado: 'encendido', boton: I, gesto: doble, certeza: 'manual',
        titulo: 'El último abre la charla', texto: `Como son menos de 6, el número ${n} da doble toque.`,
        ojo: 'Es el paso que más se olvida: sin él, pueden quedar unidos pero en silencio.' }] : []),
      { quien: 'Todos', certeza: 'hipotesis', titulo: 'Prueben de punta a punta',
        texto: n > 2 ? `Cada uno dice su número en orden. Lo importante es que el 1 y el ${n} se oigan.` : 'Hablen los dos y confirmen que se oyen.' },
    ],
  },
  {
    id: 'musica', titulo: 'Compartir música', sub: 'Solo entre dos Hero', pilotos: 2,
    pasos: () => [
      { quien: 'Los dos', certeza: 'manual', titulo: 'Primero, en pareja',
        texto: 'Los dos equipos deben estar emparejados entre ellos como intercom de dos.',
        ojo: 'Si vienen de un grupo más grande, hagan antes «Hablar en grupo» con 2 pilotos.' },
      apagar('Los dos'),
      { quien: 'Los dos', estado: 'apagado', boton: I, gesto: sostener(2), certeza: 'hipotesis',
        titulo: 'Enciendan y conecten el celular', texto: 'Sostén 2 segundos para encender. Cada equipo debe quedar conectado a su celular.',
        ojo: 'El manual no explica bien este paso. No sostengas 8 segundos o entrarás a emparejar.' },
      { quien: 'Los dos', certeza: 'manual', titulo: 'Música en pausa', texto: 'Abran la app de música en los dos celulares y déjenla en pausa.' },
      { quien: 'Cualquiera de los dos', estado: 'encendido', boton: I, gesto: doble, certeza: 'manual',
        titulo: 'Entrar al modo compartir', texto: 'Uno solo da doble toque.' },
      { quien: 'Quien pone la música', estado: 'encendido', boton: M, gesto: toque, certeza: 'manual',
        titulo: 'Dale play', texto: 'Da un toque. Solo esta persona controla la música.',
        ojo: 'Quien escucha no debe tocar multifunción: según una copia del manual, eso termina el modo.' },
      { quien: 'Cualquiera de los dos', estado: 'encendido', boton: I, gesto: doble, certeza: 'manual',
        titulo: 'Para salir', texto: 'Cuando quieran terminar, doble toque otra vez.' },
    ],
  },
  {
    id: 'celular', titulo: 'Conectar el celular', sub: 'Música, llamadas y mapas',
    pasos: () => [
      { ...apagar('Tú'), titulo: 'Apaga el equipo' },
      { quien: 'Tú', estado: 'apagado', boton: I, gesto: sostener(8), certeza: 'probado',
        titulo: 'Modo emparejamiento', texto: 'Con el equipo apagado, sostén unos 8 segundos. No sueltes con las luces azules: espera a que alternen rojo y azul.',
        ojo: 'Debe estar apagado. Encendido, este mismo gesto borra todo.' },
      { quien: 'Tú', certeza: 'manual', titulo: 'Elígelo en el celular', texto: 'Abre el Bluetooth del celular y toca Hero en la lista.' },
    ],
  },
  {
    id: 'volver', titulo: 'Volver al grupo', sub: 'Si te saliste o te caíste',
    pasos: () => [
      { quien: 'Tú', estado: 'encendido', boton: I, gesto: toque, certeza: 'manual',
        titulo: 'Conecta con el siguiente', texto: 'Si estás fuera del grupo, un toque te une al siguiente de la fila. Oirás tonos cortos mientras busca.',
        ojo: 'Si todavía estás dentro, ese toque te saca. Un tono largo a los 40 segundos parece indicar que no encontró a nadie.' },
      { quien: 'Tú', estado: 'encendido', boton: I, gesto: doble, certeza: 'manual',
        titulo: 'Conecta con el anterior', texto: 'Doble toque te une al anterior de la fila.' },
    ],
  },
  {
    id: 'borrar', titulo: 'Empezar de cero', sub: 'Borra los emparejamientos',
    pasos: () => [{ ...borrar('Tú'), titulo: 'Borra todo' }],
  },
];

// Dónde mirar cuando el eslabón entre a y a+1 falla.
export function diagnostico(n, a) {
  const b = a + 1, r = [];
  if (b === n && n < 6) r.push({ texto: `El ${n} da doble toque en intercom. Con menos de 6, el último abre la charla.`, certeza: 'manual' });
  r.push({ texto: `El ${a} da un toque en intercom para unirse al ${b}.`, certeza: 'manual' });
  if (!(b === n && n < 6)) r.push({ texto: `Si sigue igual, el ${b} da doble toque para unirse al ${a}.`, certeza: 'manual' });
  r.push({ texto: `Acerquen al ${a} y al ${b}, y revisen que ninguno esté en llamada o sin batería.`, certeza: 'hipotesis' });
  r.push({ texto: 'Si nada funciona, armen el grupo de nuevo desde cero.', certeza: 'manual' });
  return r;
}
Object.assign(hero, { procedimientos, diagnostico, pruebas, luz, tramos, aprende });
