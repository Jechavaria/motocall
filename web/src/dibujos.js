import { GLOBO, HUECO } from './entrada.js';
// Ilustraciones animadas en SVG. El movimiento vive en estilo.css.
const svg = (clase, caja, d) => { const t = document.createElement('template'); t.innerHTML = `<svg class="dib ${clase}" viewBox="${caja}" aria-hidden="true">${d}</svg>`; return t.content.firstChild; };
const nodos = (xs, y = 24, r = 9) => xs.map((x, i) => `<circle class="nd" style="--i:${i}" cx="${x}" cy="${y}" r="${r}"/>`).join('');
export const dibujos = {
  grupo: () => svg('d-grupo', '0 0 220 48', `<path class="hilo" d="M20 24H200"/><path class="pulso" d="M20 24H200" pathLength="100"/>${nodos([20, 65, 110, 155, 200])}`),
  musica: () => svg('d-musica', '0 0 64 48', [6, 18, 30, 42, 54].map((x, i) => `<rect class="barra" style="--i:${i}" x="${x}" y="6" width="7" height="36" rx="3.5"/>`).join('')),
  celular: () => svg('d-celular', '0 0 64 48', '<rect class="linea" x="6" y="5" width="22" height="38" rx="5"/><path class="linea" d="M14 37h6"/>' + [10, 17, 24].map((r, i) => `<path class="onda" style="--i:${i}" d="M${34 + i * 7} ${24 - r * .62}q${r * .45} ${r * .62} 0 ${r * 1.24}"/>`).join('')),
  volver: () => svg('d-volver', '0 0 64 48', '<path class="hilo" d="M10 24H36"/><circle class="nd" cx="10" cy="24" r="7"/><circle class="nd" cx="32" cy="24" r="7"/><circle class="nd llega" cx="54" cy="24" r="7"/>'),
  borrar: () => svg('d-borrar', '0 0 64 48', '<path class="linea gira" d="M46 15A17 17 0 1 0 49 27"/><path class="linea gira" d="M48 6v10H38"/>'),
  otra: () => svg('d-otra', '0 0 220 48', `<path class="hilo" d="M52 24H168"/><path class="pulso" d="M52 24H168" pathLength="100"/><rect class="nd" x="14" y="13" width="38" height="22" rx="11"/><circle class="nd" cx="186" cy="24" r="15"/>`),
  fila: () => svg('d-fila', '0 0 220 48', `<path class="hilo" d="M20 24H88M132 24H200"/><path class="corte" d="M102 16l16 16M118 16l-16 16"/>${nodos([20, 76, 144, 200])}`),
  explorar: () => svg('d-explorar', '0 0 64 48', '<circle class="toque" cx="32" cy="24" r="8"/><circle class="toque" style="--i:1" cx="32" cy="24" r="8"/><circle class="nd" cx="32" cy="24" r="8"/>'),
  lab: () => svg('d-lab', '0 0 64 48', '<path class="linea" d="M4 24h12l6-14 9 28 8-20 5 6h16"/><path class="pulso" d="M4 24h12l6-14 9 28 8-20 5 6h16" pathLength="100"/>'),
  // Globo de chat que también es un casco. La visera se recorta con máscara para que se vea el fondo.
  marca: () => svg('d-marca', '24 25 60 60', `<mask id="visera" maskUnits="userSpaceOnUse" x="14" y="14" width="80" height="80"><path fill="#fff" d="M14 14h80v80H14z"/><path fill="#000" d="${HUECO}"/></mask><g class="globo"><path mask="url(#visera)" d="${GLOBO}"/><path class="visera" d="M53 48H76a3.5 3.5 0 0 1 0 7H53a3.5 3.5 0 0 1 0-7Z"/></g>`),
  listo: () => svg('d-listo', '0 0 120 120', '<circle class="aro" cx="60" cy="60" r="50" pathLength="100"/><circle class="aro eco" cx="60" cy="60" r="50"/><path class="visto" d="M38 62l15 15 30-33" pathLength="100"/>'),
};

// Fila de pilotos. activos: números que actúan en este paso; unida: ya están conectados.
// unida: true si ya están todos conectados, o el número de tramos conectados desde el 1.
export function cadena(n, activos, unida) {
  const x = i => n === 1 ? 160 : 24 + i * 272 / (n - 1);
  return svg(`cadena${unida === true ? ' unida' : ''}`, '0 0 320 56', `<path class="hilo" d="M24 28H296"/>${typeof unida === 'number' && unida ? `<path class="ya" d="M24 28H${x(unida)}"/>` : ''}${unida === true ? '<path class="pulso" d="M24 28H296" pathLength="100"/>' : ''}` +
    Array.from({ length: n }, (_, i) => `<g class="pil${activos.includes(i + 1) ? ' activo' : ''}" style="--i:${i}"><circle class="halo" cx="${x(i)}" cy="28" r="17"/><circle class="cuerpo" cx="${x(i)}" cy="28" r="17"/><text x="${x(i)}" y="34">${i + 1}</text></g>`).join(''));
}
