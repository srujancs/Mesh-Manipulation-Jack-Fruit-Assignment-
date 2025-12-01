// src/utils/RaycasterHelper.js
// Small wrapper around THREE.Raycaster to get intersections using normalized
// device coordinates.

import { Raycaster } from 'three';

export default class RaycasterHelper {
  constructor() {
    this._ray = new Raycaster();
    // Tunable raycaster precision
    this._ray.firstHitOnly = false;
  }

  // pointer: {x,y} in NDC [-1,1]
  intersectMesh(pointer, camera, mesh) {
    this._ray.setFromCamera(pointer, camera);
    const intersects = this._ray.intersectObject(mesh, false);
    return intersects;
  }
}
