// Pasos que comparten varios modelos.
export const I = 'intercom', M = 'multi';
export const sostener = seg => ({ tipo: 'sostener', seg }), toque = { tipo: 'toque' }, doble = { tipo: 'doble' };
// Prueba guiada de los modelos con rueda. El sentido de giro sale del manual; la prueba lo confirma.
export const pruebasRueda = donde => [
  { id: 'subir', boton: 'derecha', gesto: toque, espera: 'tecla', de: ['siguiente', 'anterior'], titulo: 'Rueda a la derecha, corto', texto: 'Gírala un poco hacia la derecha y suelta.' },
  { id: 'bajar', boton: 'izquierda', gesto: toque, espera: 'tecla', de: ['siguiente', 'anterior'], titulo: 'Rueda a la izquierda, corto', texto: 'Gírala un poco hacia la izquierda y suelta.' },
  { id: 'subirSostenido', boton: 'derecha', gesto: sostener(2), espera: 'volumen', valor: true, titulo: 'Rueda a la derecha, sostenida', texto: 'Mantenla girada hasta que cambie el volumen. Deja antes el volumen del celular a la mitad.' },
  { id: 'bajarSostenido', boton: 'izquierda', gesto: sostener(2), espera: 'volumen', valor: false, titulo: 'Rueda a la izquierda, sostenida', texto: 'Mantenla girada hasta que cambie el volumen.' },
  { id: 'multi', boton: M, gesto: toque, espera: 'tecla', de: ['multi'], titulo: 'Multifunción, un toque', texto: 'El que pausa la música.' },
  { id: 'asistente', boton: M, gesto: sostener(2), espera: 'foco', titulo: 'Multifunción, sostenido', texto: 'Se abrirá el asistente encima de la app. Ciérralo y vuelve: la prueba te espera aquí.' },
  { id: 'intercom', boton: I, gesto: toque, titulo: 'Encendido / intercom, un toque', texto: `${donde} Este no le avisa nada al celular. Escucha el casco hasta 45 segundos y elige qué pasó.`, ojo: 'Toque corto: si lo sostienes 3 segundos, se apaga.',
    opciones: ['Tonos y nada más', 'Me conectó con un compañero', 'Se desconectó el celular', 'Otra cosa'] },
];
// Gestos que el manual describe igual para T-Max y T-COM.
export const gestosRueda = (empareja, otros = {}) => [
  { estado: 'apagado', boton: I, tipo: 'sostener', seg: empareja, hace: 'entrar en modo emparejamiento' },
  { estado: 'apagado', boton: I, tipo: 'sostener', seg: 2, hace: 'solo encender el equipo' },
  { estado: 'encendido', boton: I, tipo: 'sostener', seg: 8, hace: 'BORRAR todos los emparejamientos' },
  { estado: 'encendido', boton: I, tipo: 'sostener', seg: 3, hace: 'apagar el equipo' },
  { estado: 'encendido', boton: I, tipo: 'toque', hace: otros.toque }, { estado: 'encendido', boton: I, tipo: 'doble', hace: otros.doble },
  { estado: 'encendido', boton: M, tipo: 'toque', hace: 'reproducir o pausar, contestar o colgar' },
  { estado: 'encendido', boton: M, tipo: 'doble', hace: 'cambiar entre la música y la radio FM' },
  { estado: 'encendido', boton: M, tipo: 'sostener', seg: 8, hace: 'buscar un intercomunicador de otra marca' },
  { estado: 'encendido', boton: M, tipo: 'sostener', seg: 2, hace: 'llamar al asistente de voz, o rechazar una llamada que está entrando' },
  { estado: 'encendido', boton: 'derecha', tipo: 'toque', hace: 'pasar a la canción o emisora siguiente' },
  { estado: 'encendido', boton: 'derecha', tipo: 'sostener', seg: 1, hace: 'subir el volumen' },
  { estado: 'encendido', boton: 'izquierda', tipo: 'toque', hace: 'volver a la canción o emisora anterior' },
  { estado: 'encendido', boton: 'izquierda', tipo: 'sostener', seg: 1, hace: 'bajar el volumen' },
];
export const rueda = donde => ({ derecha: { nombre: 'Rueda a la derecha', corto: 'Girar a la derecha', donde, rueda: true }, izquierda: { nombre: 'Rueda a la izquierda', corto: 'Girar a la izquierda', donde, rueda: true } });
export const conRueda = { siguiente: 'derecha', anterior: 'izquierda', multi: M }, volumenRueda = { sube: 'derecha', baja: 'izquierda' };
export const extras = [
  'Encendido y multifunción a la vez, un toque: cambia el idioma de la voz.',
  'Encendido mientras giras la rueda a la derecha: activa o quita que conteste solo.',
  'Si nadie toca nada, contesta la llamada solo a los 15 segundos. Se apaga solo a los 15 minutos sin uso.',
];
// Pasos sueltos, iguales salvo los segundos y las señales.
export const borrar = (quien, senal) => ({ quien, estado: 'encendido', boton: I, gesto: sostener(8), certeza: 'manual', titulo: quien === 'Tú' ? 'Borra todo' : 'Borren lo anterior',
  texto: `Con el equipo encendido, sostén 8 segundos. ${senal}`, ojo: 'Pasa por el aviso de apagado: no sueltes ahí, o solo se apaga. También se borra el celular.' });
export const otraMarca = ({ nombre, senal, unida }) => ({
  id: 'otra', titulo: 'Unir con otro modelo', sub: 'Hero, T-Max, T-COM u otra marca', nota: 'El sonido puede bajar de calidad y no todas las combinaciones funcionan.',
  pasos: () => [
    { quien: 'El otro equipo', certeza: 'manual', activos: [2], titulo: 'Ponlo a emparejar', texto: 'El otro intercomunicador debe estar en su modo de emparejar, como si fuera a conectarse a un celular.' },
    { quien: `Tú, con el ${nombre}`, estado: 'encendido', boton: M, gesto: sostener(8), certeza: 'manual', activos: [1], titulo: 'Busca otra marca', texto: `Sostén multifunción 8 segundos. ${senal}`,
      ojo: 'El manual no aclara si debe estar encendido. Lo mostramos encendido.' },
    { quien: `Tú, con el ${nombre}`, estado: 'encendido', boton: I, gesto: toque, certeza: 'manual', activos: [1], titulo: 'Conecta', texto: 'Con las señales de emparejar activas, da un toque en encendido.', ojo: 'Si no se encuentran, inicien la búsqueda desde el otro equipo.', ...unida },
    { quien: 'Los dos', certeza: 'hipotesis', activos: [1, 2], unida: true, titulo: 'Prueben', texto: 'Hablen los dos y confirmen que se oyen.' },
  ],
});
