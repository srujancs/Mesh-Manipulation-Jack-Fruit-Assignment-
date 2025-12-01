// src/core/Scene.js
// Scene wrapper: creates THREE.Scene, sets background and lights.

import { Scene, Color, AmbientLight, DirectionalLight } from 'three';

export default class AppScene {
  constructor({ background = 0xf6f6f6 } = {}) {
    this._scene = new Scene();
    this._scene.background = new Color(background);

    // Ambient light gives soft base illumination
    const ambient = new AmbientLight(0xffffff, 0.6);

    // Directional light to create crisp shading and slight specular
    const dir = new DirectionalLight(0xffffff, 0.9);
    dir.position.set(5, 10, 7);
    dir.castShadow = true;
    dir.shadow.mapSize.width = 2048;
    dir.shadow.mapSize.height = 2048;
    dir.shadow.camera.near = 0.5;
    dir.shadow.camera.far = 500;
    dir.shadow.camera.left = -10;
    dir.shadow.camera.right = 10;
    dir.shadow.camera.top = 10;
    dir.shadow.camera.bottom = -10;

    this._scene.add(ambient, dir);
  }

  // Expose underlying THREE.Scene
  get scene() {
    return this._scene;
  }

  add(obj) {
    this._scene.add(obj);
  }

  remove(obj) {
    this._scene.remove(obj);
  }
}
