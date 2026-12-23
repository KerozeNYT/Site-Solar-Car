import { THREE } from './engine.js';

/* What the car reflects: the real room (one panorama per light circuit, dosed like the lights),
   taken into a cube then softened (PMREM). Redone only when the lights change. */
export class Env {
  constructor(renderer, size) {
    this.r = renderer;
    this.pm = new THREE.PMREMGenerator(renderer);
    this.scene = new THREE.Scene();
    this.cubeRT = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.cube = new THREE.CubeCamera(0.1, 200, this.cubeRT);
    this.cube.position.set(0, 0.9, 0);
    this.scene.add(this.cube);
    this.rt = null;
  }
  update() {
    this.cube.update(this.r, this.scene);
    this.rt = this.pm.fromCubemap(this.cubeRT.texture, this.rt);
    return this.rt.texture;
  }
}
