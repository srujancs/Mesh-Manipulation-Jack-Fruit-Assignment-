// src/core/Camera.js
// Creates a PerspectiveCamera and helper for resizing.

import { PerspectiveCamera } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export default class AppCamera {
  constructor({ fov = 60, aspect = 1, near = 0.1, far = 1000 } = {}) {
    this._camera = new PerspectiveCamera(fov, aspect, near, far);
    this._camera.position.set(0, 1.5, 5);
    this._camera.lookAt(0, 1, 0);
    this.controls = null;
  }

  attachControls(domElement) {
    this.controls = new OrbitControls(this._camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.enablePan = true;
    this.controls.panSpeed = 0.8;
    this.controls.rotateSpeed = 0.5;
    this.controls.zoomSpeed = 1.2;
    // Only allow right mouse button for rotation
    this.controls.mouseButtons = {
      LEFT: null,  // Disable left button for orbit (used for cutting)
      MIDDLE: 2,   // Middle for pan
      RIGHT: 0     // Right for rotate
    };
  }

  get camera() {
    return this._camera;
  }

  resize(width, height) {
    this._camera.aspect = width / height;
    this._camera.updateProjectionMatrix();
  }
}
