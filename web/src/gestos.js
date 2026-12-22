// Reconoce toque, doble toque y sostener. El reloj se inyecta para poder probarlo.
export const LARGO = 700, ENTRE_TOQUES = 450;

export function reconocedor(emitir, reloj = { ahora: () => performance.now(), luego: (f, ms) => setTimeout(f, ms), cancelar: id => clearTimeout(id) }) {
  let activo = null, previo = null;
  const soltarPrevio = () => { if (previo) { reloj.cancelar(previo.id); const p = previo; previo = null; emitir({ boton: p.boton, tipo: 'toque' }); } };
  return {
    baja(boton) {
      if (activo) return;
      if (previo && previo.boton !== boton) soltarPrevio();
      if (previo) reloj.cancelar(previo.id);
      activo = { boton, t: reloj.ahora() };
    },
    sube() {
      if (!activo) return;
      const { boton, t } = activo, ms = reloj.ahora() - t; activo = null;
      if (ms >= LARGO) { soltarPrevio(); emitir({ boton, tipo: 'sostener', seg: ms / 1000 }); return; }
      if (previo) { previo = null; emitir({ boton, tipo: 'doble' }); return; }
      previo = { boton, id: reloj.luego(soltarPrevio, ENTRE_TOQUES) };
    },
    cancela() { if (previo) reloj.cancelar(previo.id); activo = previo = null; },
    sosteniendo: () => activo && { boton: activo.boton, seg: (reloj.ahora() - activo.t) / 1000 },
  };
}

export function queHace(modelo, estado, g) {
  const x = modelo.gestos.find(r => r.estado === estado && r.boton === g.boton && r.tipo === g.tipo && (g.tipo !== 'sostener' || g.seg >= r.seg - 0.3));
  return x ? x.hace : null;
}

const nombre = g => g.tipo === 'toque' ? 'un toque' : g.tipo === 'doble' ? 'doble toque' : `sostener ${Math.round(g.seg)} s`;

export function evaluar(modelo, paso, g) {
  const q = paso.gesto, bien = g.boton === paso.boton && g.tipo === q.tipo && (q.tipo !== 'sostener' || g.seg >= q.seg - 0.3);
  if (bien) return { bien: true, texto: 'Eso es.' };
  const efecto = queHace(modelo, paso.estado, g);
  let texto = g.boton !== paso.boton ? `Ese es ${modelo.botones[g.boton].nombre}. Busca ${modelo.botones[paso.boton].nombre}, en el ${modelo.botones[paso.boton].donde}.`.replace('en el esquina', 'en la esquina')
    : `Hiciste ${nombre(g)} y toca ${nombre(q)}.`;
  if (g.boton === paso.boton && q.seg === 8 && paso.estado === 'apagado' && g.tipo === 'sostener') texto += ' Soltaste antes de que alternaran rojo y azul.';
  if (efecto) texto += ` En el equipo real sirve para ${efecto}.`;
  return { bien: false, texto };
}
export { nombre as nombreGesto };
