// Todos los modelos de la app. Para agregar otro: sus datos (como tmax.js), su 3D (como tmax.3d.js) y una línea aquí y en escena.js.
import { hero } from './hero.js'; import { tmaxspro, tmaxpro } from './tmax.js'; import { sc, vb, v6 } from './tcom.js';
export const EQUIPOS = { hero, tmaxspro, tmaxpro, sc, vb, v6 };
export const DETALLE = { hero: 'Marco metálico con cuatro barras de luz', tmaxspro: 'Negro, con arco claro y tres rayas celestes', tmaxpro: 'Marco y aro celestes', sc: 'Con pantalla', vb: 'Negro y sin pantalla, hasta 3 pilotos', v6: 'Perilla gris y sin pantalla, hasta 6 pilotos. El manual lo llama VB gris' };
