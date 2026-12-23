// T-COM SC (pantalla), T-COM VB (luces) y T-COM V6, que el manual llama «VB gris».
// Fuente: manual oficial V3 del 07-10-2026, freedconns.com/support. El orden de llamadas del equipo 2 con tres pilotos
// falta en ese manual y sale de una traducción japonesa de la edición anterior.
import { I, M, sostener, toque, doble, pruebasRueda, gestosRueda, rueda, conRueda, volumenRueda, extras, borrar as borra, otraMarca } from './pasos.js';
const EMPAREJA = 8;
const luces = estado => estado === 'encendido' ? [[8, 8.2, 'rojo'], [8.4, 8.6, 'rojo']] : [];
export function luz(estado, seg) { if (estado === 'apagado' && seg >= EMPAREJA) return (seg - EMPAREJA) % .5 < .25 ? 'azul' : 'rojo'; const x = luces(estado).find(([a, b]) => seg >= a && seg < b); return x ? x[2] : null; }
export function tramos(estado, hasta) { const r = luces(estado).filter(([a, b]) => b <= hasta); if (estado === 'apagado') for (let t = EMPAREJA; t < hasta; t += .5) r.push([t, Math.min(t + .25, hasta), 'azul'], [t + .25, Math.min(t + .5, hasta), 'rojo']); return r.filter(([a, b]) => b > a); }
// Lo que muestra la pantalla del SC mientras se sostiene el botón de encendido.
export const lcd = (estado, seg) => estado === 'apagado' ? (seg >= EMPAREJA ? 'PAIRING' : seg >= 2 ? 'FreedConn' : '') : seg >= 3 ? 'POWER OFF' : 'FreedConn';

function crea({ id, nombre, max }) {
  const SC = id === 'sc', V6 = id === 'v6', SENAL = SC ? 'Espera a que la pantalla diga PAIRING.' : 'Espera a que las luces alternen rojo y azul.', LISTO = SC ? 'La pantalla dice INTERCOM' : 'La luz queda azul';
  const borrar = quien => ({ ...borra(quien, V6 ? 'Se oye «Power off», luego «Clear pairing» y dos tonos.' : 'Suelta cuando oigas dos tonos.') });
  const emparejar = (quien, activos) => ({ quien, activos, estado: 'apagado', boton: I, gesto: sostener(EMPAREJA), certeza: 'manual', titulo: 'Modo emparejamiento', texto: `Con el equipo apagado, sostén 8 segundos. ${SENAL}` });
  const buscar = (a, b, unidos) => ({ quien: `Solo el ${a}`, activos: [a], unidos, estado: 'encendido', boton: I, gesto: toque, certeza: 'manual', pantalla: 'CONNECT', titulo: `El ${a} busca al ${b}`, texto: `Un toque y esperen. ${LISTO} y se oye «Intercom connected».` });
  const apagar = (q, texto, unidos) => ({ quien: `Solo el ${q}`, activos: [q], unidos, estado: 'encendido', boton: I, gesto: sostener(3), certeza: 'manual', titulo: `Apaguen el ${q}`, texto, ojo: 'Suelta apenas se apague. Si sigues sosteniendo, borra la pareja que acaban de hacer.' });
  const prueba = n => ({ quien: 'Todos', activos: 'todos', unida: true, certeza: 'hipotesis', pantalla: 'INTERCOM', titulo: 'Prueben', texto: n > 2 ? `Cada uno dice su número en orden. Lo importante es que el 1 y el ${n} se oigan.` : 'Hablen los dos y confirmen que se oyen.' });
  const grupo = V6 ? n => [
    { ...borrar('Todos'), activos: 'todos' }, { ...emparejar('Todos', 'todos'), texto: `Con el equipo apagado, sostén 8 segundos. Espera a oír «Pairing state» y a que las luces alternen rojo y azul.` },
    { quien: 'Solo uno', activos: [1], estado: 'encendido', boton: I, gesto: toque, certeza: 'manual', titulo: 'Uno inicia la búsqueda', texto: 'Una sola persona da un toque. Los demás no tocan nada.' },
    { quien: 'Todos', activos: 'todos', unida: true, certeza: 'manual', titulo: 'Esperen su número', texto: `Se unen solos y cada equipo anuncia su número, del 1 al ${n}. Memoriza el tuyo.` },
    ...(n < 6 ? [{ quien: `Solo el número ${n}`, activos: [n], unida: true, estado: 'encendido', boton: I, gesto: doble, certeza: 'manual', titulo: 'El último abre la charla', texto: `Como son menos de 6, el número ${n} da doble toque.`, ojo: 'Sin este paso siguen esperando a los que faltan y no se oyen.' }] : []), prueba(n),
  ] : n => [
    { ...borrar('Todos'), activos: 'todos' }, { ...emparejar('El 1 y el 2', [1, 2]), titulo: 'Empareja al 1 con el 2' }, buscar(1, 2, 0),
    ...(n === 3 ? [
      apagar(2, 'Ahora el 2 se une al 3.', 1), { ...emparejar('El 2 y el 3', [2, 3]), titulo: 'Empareja al 2 con el 3', unidos: 1 }, buscar(2, 3, 1),
      apagar(3, 'Falta cerrar el triángulo: el 3 se une al 1. Apaguen también el 1 si sigue encendido.', 2), { ...emparejar('El 3 y el 1', [1, 3]), titulo: 'Empareja al 3 con el 1', unidos: 2 }, buscar(3, 1, 2),
      { quien: 'El 1 y el 3', activos: [1, 3], unida: true, certeza: 'manual', pantalla: 'INTERCOM', titulo: 'Quedan hablando el 1 y el 3', texto: 'En este modelo se habla de a dos. Para cambiar de compañero, cuelga y llama al otro.', ojo: 'El 1: un toque llama al 3, doble al 2. El 3: un toque llama al 1, doble al 2. El 2: un toque llama al 3, doble al 1 (esto último sale de una edición anterior del manual).' },
    ] : [prueba(2)]),
  ];
  const procedimientos = [
    { id: 'grupo', titulo: max > 3 ? 'Hablar en grupo' : 'Hablar entre motos', sub: max > 3 ? `De 2 a 6 ${nombre}` : 'Hasta 3, hablando de a dos', pidePilotos: true, pasos: grupo },
    { id: 'musica', titulo: 'Compartir música', sub: 'Solo entre dos', pilotos: 2, pasos: () => [
      { ...borrar('Los dos'), activos: [1, 2] }, emparejar('Los dos', [1, 2]), { ...buscar(1, 2, 0), quien: 'Solo uno', titulo: 'Uno busca al otro' },
      { quien: 'Quien pone la música', activos: [1], unida: true, estado: 'encendido', boton: M, gesto: sostener(8), certeza: 'manual', pantalla: 'PAIRING', titulo: 'Conecta tu celular', texto: 'Sostén multifunción 8 segundos y elige T-COM en el Bluetooth del celular.', ojo: 'Si ya lo tenías guardado, bórralo primero de la lista del celular.' },
      { quien: 'Cualquiera de los dos', activos: [1, 2], unida: true, estado: 'encendido', boton: I, gesto: doble, certeza: 'manual', titulo: 'Comparte', texto: 'Con el celular conectado, doble toque en encendido.' },
      { quien: 'Quien pone la música', activos: [1], unida: true, estado: 'encendido', boton: M, gesto: toque, certeza: 'manual', titulo: 'Pausa o play', texto: 'Un toque pausa o reanuda la música para los dos.', ojo: 'Quien escucha no debe tocar multifunción: eso termina el modo.' },
      { quien: 'Cualquiera de los dos', activos: [1, 2], unida: true, estado: 'encendido', boton: I, gesto: doble, certeza: 'manual', titulo: 'Para salir', texto: 'Doble toque en encendido otra vez.' },
    ] },
    { id: 'celular', titulo: 'Conectar el celular', sub: 'Música, llamadas y mapas', pasos: () => [
      { quien: 'Tú', estado: 'encendido', boton: I, gesto: sostener(3), certeza: 'manual', titulo: 'Apaga el equipo', texto: 'Sostén 3 segundos y suelta al oír «Power off». Si ya está apagado, salta este paso.' },
      emparejar('Tú'), { quien: 'Tú', certeza: 'manual', titulo: 'Elígelo en el celular', texto: 'Abre el Bluetooth del celular y toca T-COM en la lista.' },
    ] },
    otraMarca({ nombre, senal: SC ? 'Espera a que entre en modo de emparejar.' : 'Espera a que las luces alternen rojo y azul.' }),
    { id: 'volver', titulo: max > 3 ? 'Volver al grupo' : 'Volver a llamar', sub: 'Si te saliste o te caíste', pasos: () => [
      { quien: 'Tú', estado: 'encendido', boton: I, gesto: toque, certeza: 'manual', pantalla: 'INTERCOM', titulo: max > 3 ? 'Conecta con el siguiente' : 'Llama de nuevo', texto: max > 3 ? 'Un toque te une al número siguiente.' : 'Un toque llama al último equipo que emparejaste.', ojo: 'Si todavía están conectados, ese toque corta.' },
      { quien: 'Tú', estado: 'encendido', boton: I, gesto: doble, certeza: 'manual', pantalla: 'INTERCOM', titulo: max > 3 ? 'Conecta con el anterior' : 'Llama al otro', texto: max > 3 ? 'Doble toque te une al número anterior.' : 'Si son tres, doble toque llama al otro compañero.' },
    ] },
    { id: 'borrar', titulo: 'Empezar de cero', sub: 'Borra los emparejamientos', pasos: () => [borrar('Tú')] },
  ];
  const diagnostico = (n, a) => { const b = a + 1; return V6 ? [
    ...(b === n && n < 6 ? [{ texto: `El ${n} da doble toque en encendido. Con menos de 6, el último abre la charla.`, certeza: 'manual' }] : []),
    { texto: `El ${a} da un toque para unirse al ${b}.`, certeza: 'manual' }, { texto: `Si sigue igual, el ${b} da doble toque para unirse al ${a}.`, certeza: 'manual' },
    { texto: `Acerquen al ${a} y al ${b}, y revisen que ninguno esté en llamada o sin batería.`, certeza: 'hipotesis' }, { texto: 'Si nada funciona, borren todo y empiecen de cero.', certeza: 'manual' },
  ] : [
    ...(n > 2 ? [{ texto: 'Este modelo habla de a dos. Si el tercero no oye, es normal: cuelguen y llámenlo.', certeza: 'manual' }] : []),
    { texto: n === 2 ? `Cualquiera de los dos da un toque para llamar.` : a === 1 ? 'El 1 da doble toque para llamar al 2.' : 'El 3 da doble toque para llamar al 2.', certeza: 'manual' },
    { texto: `Acerquen al ${a} y al ${b}, y revisen que ninguno esté en llamada o sin batería.`, certeza: 'hipotesis' }, { texto: 'Si nada funciona, borren todo y empiecen de cero.', certeza: 'manual' },
  ]; };
  return { id, nombre, maxPilotos: max, medidas: [81, 31, 25], empareja: EMPAREJA, luz: SC ? () => null : luz, tramos: SC ? (e, h) => e === 'apagado' && h > EMPAREJA ? [[EMPAREJA, h, 'azul']] : [] : tramos, lcd: SC ? lcd : null,
    teclas: conRueda, volumen: volumenRueda, extras, procedimientos, diagnostico, pruebas: pruebasRueda('Es la lengüeta del extremo izquierdo.'),
    gestos: gestosRueda(EMPAREJA, max > 3 ? { toque: 'salir del grupo, o unirte al número siguiente', doble: 'unirte al número anterior o, en pareja, compartir música' } : { toque: 'llamar o colgar al último equipo emparejado', doble: 'llamar al otro compañero o, en pareja, compartir música' }),
    botones: { intercom: { nombre: 'Encendido / intercom', corto: 'Intercom', donde: 'extremo izquierdo' }, multi: { nombre: 'Multifunción', corto: 'Multifunción', donde: 'centro de la perilla, con el teléfono' }, ...rueda('aro de la perilla') },
    toques: { intercom: [-27, 0, 7], multi: [22.6, -5, 13.7], derecha: [35, -4, 13], izquierda: [35, -4, 13] } };
}
export const sc = crea({ id: 'sc', nombre: 'T-COM SC', max: 3 }), vb = crea({ id: 'vb', nombre: 'T-COM VB', max: 3 }), v6 = crea({ id: 'v6', nombre: 'T-COM V6', max: 6 });
