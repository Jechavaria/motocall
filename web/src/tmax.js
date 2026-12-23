// T-Max S Pro y T-Max Pro. Fuente: manuales oficiales de freedconns.com/support (los dos dicen lo mismo).
// Nada está probado todavía en un equipo real; por eso la certeza es 'manual'.
import { I, M, sostener, toque, doble, pruebasRueda, gestosRueda, rueda, conRueda, volumenRueda, extras, borrar, otraMarca } from './pasos.js';
const EMPAREJA = 5;
// El manual dice qué luz aparece, pero no a qué segundo exacto: los parpadeos cortos son aproximados.
const LUCES = { encendido: [[3, 4, 'rojo'], [8, 8.15, 'rojo'], [8.3, 8.45, 'rojo']], apagado: [[2, 2.15, 'azul'], [2.3, 2.45, 'azul'], [2.6, 2.75, 'azul']] };
export function luz(estado, seg) { if (estado === 'apagado' && seg >= EMPAREJA) return (seg - EMPAREJA) % .5 < .25 ? 'azul' : 'rojo'; const x = LUCES[estado].find(([a, b]) => seg >= a && seg < b); return x ? x[2] : null; }
export function tramos(estado, hasta) {
  const r = LUCES[estado].filter(([a]) => a < hasta).map(([a, b, c]) => [a, Math.min(b, hasta), c]);
  if (estado === 'apagado') for (let t = EMPAREJA; t < hasta; t += .5) r.push([t, Math.min(t + .25, hasta), 'azul'], [t + .25, Math.min(t + .5, hasta), 'rojo']);
  return r.filter(([a, b]) => b > a);
}
const SENAL = 'Espera a oír «Pairing» y a que la luz alterne rojo y azul.', BORRADO = 'Se enciende rojo, se oye el aviso de apagado y dos tonos.';
const emparejar = (quien, activos, texto = 'Con el equipo apagado, sostén el triángulo 5 segundos.') => ({ quien, activos, estado: 'apagado', boton: I, gesto: sostener(EMPAREJA), certeza: 'manual', titulo: 'Modo emparejamiento', texto: `${texto} ${SENAL}` });

// Los T-Max se emparejan de dos en dos, formando una cadena: 1 con 2, 2 con 3...
function grupo(n) {
  const r = [{ ...borrar('Todos', BORRADO), activos: 'todos' }];
  for (let a = 1; a < n; a++) {
    const b = a + 1;
    r.push({ ...emparejar(`El ${a} y el ${b}`, [a, b]), titulo: `Empareja al ${a} con el ${b}`, unidos: a - 1 });
    r.push({ quien: `Solo el ${a}`, activos: [a], unidos: a - 1, estado: 'encendido', boton: I, gesto: toque, certeza: 'manual', titulo: `El ${a} busca al ${b}`, texto: `Un toque y esperen, sin tocar nada más, a oír «Intercom connected».` });
    if (b < n) r.push({ quien: `Solo el ${b}`, activos: [b], unidos: a, estado: 'encendido', boton: I, gesto: sostener(3), certeza: 'conflicto', titulo: `Apaguen el ${b}`, texto: `Ahora le toca unirse al ${b + 1}. Sostén hasta que se encienda la luz roja y suelta de inmediato.`,
      ojo: 'Si sigues sosteniendo, borra la pareja que acaban de hacer. El manual pide 3 segundos en una página y no pasar de 2 en otra: guíate por la luz.' });
  }
  if (n > 2) r.push({ quien: `Uno por uno, del 1 al ${n - 1}`, activos: Array.from({ length: n - 1 }, (_, i) => i + 1), unidos: n - 1, estado: 'encendido', boton: I, gesto: toque, certeza: 'manual', titulo: 'Abran la charla', texto: `En orden y sin afán, cada uno da un toque y espera a quedar conectado. El ${n} no toca nada.` });
  r.push({ quien: 'Todos', activos: 'todos', unida: true, certeza: 'hipotesis', titulo: 'Prueben de punta a punta', texto: n > 2 ? `Cada uno dice su número en orden. Lo importante es que el 1 y el ${n} se oigan.` : 'Hablen los dos y confirmen que se oyen.' });
  return r;
}
const procedimientos = nombre => [
  { id: 'grupo', titulo: 'Hablar en grupo', sub: `De 2 a 6 ${nombre}`, pidePilotos: true, pasos: grupo },
  { id: 'musica', titulo: 'Compartir música', sub: 'Solo entre dos', pilotos: 2, pasos: () => [
    { ...borrar('Los dos', BORRADO), activos: [1, 2], ojo: 'El manual lo exige: si queda guardado un tercer equipo, compartir no funciona. También se borra el celular.' },
    emparejar('Los dos', [1, 2]),
    { quien: 'Solo uno', activos: [1], estado: 'encendido', boton: I, gesto: toque, certeza: 'manual', titulo: 'Uno busca al otro', texto: 'Un toque y esperen a oír «Intercom connected».' },
    { quien: 'Quien pone la música', activos: [1], unida: true, estado: 'apagado', boton: I, gesto: sostener(EMPAREJA), certeza: 'hipotesis', titulo: 'Conecta tu celular', texto: 'Apaga el equipo, vuelve a sostener 5 segundos y elige T-MAX en el Bluetooth del celular. Luego enciende y vuelve a conectar el intercom con un toque.', ojo: 'El manual no explica cómo volver a unir el celular después de borrar. Este orden es deducción nuestra.' },
    { quien: 'Quien pone la música', activos: [1], unida: true, estado: 'encendido', boton: I, gesto: doble, certeza: 'manual', titulo: 'Comparte', texto: 'Con la música sonando, doble toque. Se oye «Turn on share».', ojo: 'Si los dos tienen música, quien escucha debe pausar la suya primero.' },
    { quien: 'Quien pone la música', activos: [1], unida: true, estado: 'encendido', boton: M, gesto: toque, certeza: 'manual', titulo: 'Pausa o play', texto: 'Un toque pausa o reanuda la música para los dos.' },
    { quien: 'Cualquiera de los dos', activos: [1, 2], unida: true, estado: 'encendido', boton: I, gesto: doble, certeza: 'manual', titulo: 'Para salir', texto: 'Doble toque otra vez. Se oye «Turn off share».' },
  ] },
  { id: 'celular', titulo: 'Conectar el celular', sub: 'Música, llamadas y mapas', pasos: () => [
    { quien: 'Tú', estado: 'encendido', boton: I, gesto: sostener(3), certeza: 'manual', titulo: 'Apaga el equipo', texto: 'Sostén 3 segundos y suelta cuando se encienda la luz roja. Si ya está apagado, salta este paso.' },
    emparejar('Tú'), { quien: 'Tú', certeza: 'manual', titulo: 'Elígelo en el celular', texto: 'Abre el Bluetooth del celular y toca T-MAX en la lista. Se oye «Connected» y la luz queda azul.' },
  ] },
  otraMarca({ nombre, senal: 'Espera a que la luz alterne rojo y azul.' }),
  { id: 'volver', titulo: 'Volver al grupo', sub: 'Si te saliste o te caíste', pasos: () => [
    { quien: 'Tú', estado: 'encendido', boton: I, gesto: toque, certeza: 'manual', titulo: 'Conecta con el último', texto: 'Un toque te une al último equipo que emparejaste: normalmente, el siguiente de la fila.', ojo: 'Si todavía estás conectado, ese toque te saca del grupo.' },
    { quien: 'Tú', estado: 'encendido', boton: I, gesto: doble, certeza: 'conflicto', titulo: 'Conecta con el anterior', texto: 'Doble toque te une al que emparejaste antes de ese.', ojo: 'El manual está mal redactado aquí: llama «último» a los dos. Prueben los dos gestos.' },
  ] },
  { id: 'borrar', titulo: 'Empezar de cero', sub: 'Borra los emparejamientos', pasos: () => [borrar('Tú', BORRADO)] },
];
export function diagnostico(n, a) {
  const b = a + 1; return [
    { texto: `El ${a} da un toque en el triángulo para unirse al ${b}.`, certeza: 'manual' },
    { texto: `Si sigue igual, el ${b} da doble toque para unirse al ${a}.`, certeza: 'conflicto' },
    { texto: `Acerquen al ${a} y al ${b}, y revisen que ninguno esté en llamada o sin batería.`, certeza: 'hipotesis' },
    { texto: `Vuelvan a emparejar solo al ${a} con el ${b}: apagados, 5 segundos los dos, y un toque el ${a}.`, certeza: 'hipotesis' },
    { texto: 'Si nada funciona, borren todo y armen la fila desde el 1.', certeza: 'manual' },
  ];
}
const comun = { certezaBase: 'manual', maxPilotos: 6, medidas: [88, 53, 31], empareja: EMPAREJA, luz, tramos, teclas: conRueda, volumen: volumenRueda, extras, diagnostico, pruebas: pruebasRueda('Es el triángulo blanco.'),
  gestos: gestosRueda(EMPAREJA, { toque: 'conectar o desconectar el intercom', doble: 'compartir música si son dos, o conectar con el equipo emparejado antes del último' }) };
export const tmaxspro = { ...comun, id: 'tmaxspro', nombre: 'T-Max S Pro', procedimientos: procedimientos('T-Max'), botones: {
  intercom: { nombre: 'Encendido / intercom', corto: 'Intercom', donde: 'triángulo blanco de la izquierda' }, multi: { nombre: 'Multifunción', corto: 'Multifunción', donde: 'arco claro que dice T-MAXS Pro' }, ...rueda('disco grande de la derecha') },
  toques: { intercom: [-20, -5, 13], multi: [31, 15, 5], derecha: [38, -5, 3.5], izquierda: [38, -5, 3.5] } };
export const tmaxpro = { ...comun, id: 'tmaxpro', nombre: 'T-Max Pro', procedimientos: procedimientos('T-Max'), botones: {
  intercom: { nombre: 'Encendido / intercom', corto: 'Intercom', donde: 'triángulo blanco de la izquierda' }, multi: { nombre: 'Multifunción', corto: 'Multifunción', donde: 'botón blanco de la derecha del panel' }, ...rueda('disco grande de la derecha') },
  toques: { intercom: [-19, -5, 13], multi: [18.5, 0, 13.5], derecha: [38, -5, 3.5], izquierda: [38, -5, 3.5] } };
