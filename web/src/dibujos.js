// Ilustraciones animadas en SVG. El movimiento vive en estilo.css.
const svg = (clase, caja, d) => { const t = document.createElement('template'); t.innerHTML = `<svg class="dib ${clase}" viewBox="${caja}" aria-hidden="true">${d}</svg>`; return t.content.firstChild; };
const nodos = (xs, y = 24, r = 9) => xs.map((x, i) => `<circle class="nd" style="--i:${i}" cx="${x}" cy="${y}" r="${r}"/>`).join('');
export const dibujos = {
  grupo: () => svg('d-grupo', '0 0 220 48', `<path class="hilo" d="M20 24H200"/><path class="pulso" d="M20 24H200" pathLength="100"/>${nodos([20, 65, 110, 155, 200])}`),
  musica: () => svg('d-musica', '0 0 64 48', [6, 18, 30, 42, 54].map((x, i) => `<rect class="barra" style="--i:${i}" x="${x}" y="6" width="7" height="36" rx="3.5"/>`).join('')),
  celular: () => svg('d-celular', '0 0 64 48', '<rect class="linea" x="6" y="5" width="22" height="38" rx="5"/><path class="linea" d="M14 37h6"/>' + [10, 17, 24].map((r, i) => `<path class="onda" style="--i:${i}" d="M${34 + i * 7} ${24 - r * .62}q${r * .45} ${r * .62} 0 ${r * 1.24}"/>`).join('')),
  volver: () => svg('d-volver', '0 0 64 48', '<path class="hilo" d="M10 24H36"/><circle class="nd" cx="10" cy="24" r="7"/><circle class="nd" cx="32" cy="24" r="7"/><circle class="nd llega" cx="54" cy="24" r="7"/>'),
  borrar: () => svg('d-borrar', '0 0 64 48', '<path class="linea gira" d="M46 15A17 17 0 1 0 49 27"/><path class="linea gira" d="M48 6v10H38"/>'),
  fila: () => svg('d-fila', '0 0 220 48', `<path class="hilo" d="M20 24H88M132 24H200"/><path class="corte" d="M102 16l16 16M118 16l-16 16"/>${nodos([20, 76, 144, 200])}`),
  explorar: () => svg('d-explorar', '0 0 64 48', '<circle class="toque" cx="32" cy="24" r="8"/><circle class="toque" style="--i:1" cx="32" cy="24" r="8"/><circle class="nd" cx="32" cy="24" r="8"/>'),
  lab: () => svg('d-lab', '0 0 64 48', '<path class="linea" d="M4 24h12l6-14 9 28 8-20 5 6h16"/><path class="pulso" d="M4 24h12l6-14 9 28 8-20 5 6h16" pathLength="100"/>'),
  marca: () => svg('d-marca', '0 0 48 28', '<path class="linea" d="M25 24H11a5 5 0 0 1-5-5v-4a11 11 0 0 1 22 0"/><path class="une" d="M18 15h10"/><path class="onda" d="M35 10a8 8 0 0 1 0 10"/><path class="onda" d="M41 6a14 14 0 0 1 0 18"/>'),
  listo: () => svg('d-listo', '0 0 120 120', '<circle class="aro" cx="60" cy="60" r="50" pathLength="100"/><circle class="aro eco" cx="60" cy="60" r="50"/><path class="visto" d="M38 62l15 15 30-33" pathLength="100"/>'),
};

// Fila de pilotos. activos: números que actúan en este paso; unida: ya están conectados.
export function cadena(n, activos, unida) {
  const x = i => n === 1 ? 160 : 24 + i * 272 / (n - 1);
  return svg(`cadena${unida ? ' unida' : ''}`, '0 0 320 56', `<path class="hilo" d="M24 28H296"/>${unida ? '<path class="pulso" d="M24 28H296" pathLength="100"/>' : ''}` +
    Array.from({ length: n }, (_, i) => `<g class="pil${activos.includes(i + 1) ? ' activo' : ''}" style="--i:${i}"><circle class="halo" cx="${x(i)}" cy="28" r="17"/><circle class="cuerpo" cx="${x(i)}" cy="28" r="17"/><text x="${x(i)}" y="34">${i + 1}</text></g>`).join(''));
}
