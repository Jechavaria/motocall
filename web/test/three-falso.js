// three real, salvo lo que necesita una tarjeta gráfica.
export * from '../node_modules/three/build/three.module.js';
export class WebGLRenderer { constructor() { this.domElement = document.createElement('canvas'); this.domElement.setPointerCapture = () => {}; this.domElement.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 300 }); this.capabilities = { getMaxAnisotropy: () => 4 }; } setPixelRatio() {} setSize() {} render(s, c) { s.updateMatrixWorld(); c.updateMatrixWorld(); globalThis.vista = { s, c }; } }
export class PMREMGenerator { fromScene() { return { texture: null }; } dispose() {} }
