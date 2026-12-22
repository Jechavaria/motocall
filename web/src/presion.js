// Cómo cede el equipo al presionar cada botón. x, y: inclinación en radianes; z: hundimiento en mm;
// punto: dónde apoya el dedo sobre el modelo.
const REPOSO = { x: 0, y: 0, z: 0 };
const P = {
  intercom: { x: .02, y: -.3, z: -5, punto: [-30, -5.5, 8.2] },
  multi: { x: -.03, y: .27, z: -5, punto: [21, 4, 8.2] },
  arriba: { x: -.24, y: .22, z: -4.5, punto: [29, 13, 6] },
  abajo: { x: .24, y: .24, z: -4.5, punto: [35.5, -13, 5.5] },
};
export const presion = boton => P[boton] || REPOSO;
// Se acerca a la meta sin pasarse nunca: al soltar vuelve a su sitio sin inercia ni rebote.
export const acerca = (v, meta, ms, tau) => meta + (v - meta) * Math.exp(-ms / tau);
