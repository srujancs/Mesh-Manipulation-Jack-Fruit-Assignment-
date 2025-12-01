// src/core/Renderer.js
// WebGL renderer wrapper. Creates and manages the THREE.WebGLRenderer instance,
// handles resize, pixel ratio and provides a simple render(entry) method.
// Exports default class Renderer.

import {
  WebGLRenderer,
  SRGBColorSpace,
  ACESFilmicToneMapping,
  PCFSoftShadowMap
} from 'three';

export default class Renderer {
  /**
   * @param {Object} options
   * @param {HTMLElement} [options.container=document.body] - DOM container to attach renderer DOM element
   * @param {HTMLCanvasElement} [options.canvas] - optional canvas to use
   * @param {boolean} [options.antialias=true]
   * @param {boolean} [options.alpha=true]
   */
  constructor({ container = document.body, canvas = null, antialias = true, alpha = false } = {}) {
    // Private properties
    this._container = container;
    this._canvas = canvas || document.createElement('canvas');

    // Create renderer with sensible defaults for PBR-like shading
    this._renderer = new WebGLRenderer({ 
      canvas: this._canvas, 
      antialias, 
      alpha
    });
    this._renderer.outputColorSpace = SRGBColorSpace;
    this._renderer.toneMapping = ACESFilmicToneMapping;
    this._renderer.toneMappingExposure = 1.0;
    this._renderer.shadowMap.enabled = true;
    this._renderer.shadowMap.type = PCFSoftShadowMap;

    // Keep a reasonable cap on pixel ratio for performance
    this._setPixelRatio();

    // Initial size to container rect
    this._resize();

    // Attach DOM element to container if not already present
    if (!this._container.contains(this._renderer.domElement)) {
      this._container.appendChild(this._renderer.domElement);
    }

    // Bind resize handler for convenience (can be turned off by caller)
    this._onWindowResize = this.handleResize.bind(this);
    window.addEventListener('resize', this._onWindowResize, { passive: true });
  }

  // Internal helper to set pixel ratio with an upper limit for performance
  _setPixelRatio() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this._renderer.setPixelRatio(dpr);
  }

  // Resize renderer to match container size
  _resize() {
    const rect = this._container.getBoundingClientRect();
    const width = Math.max(1, Math.floor(rect.width));
    const height = Math.max(1, Math.floor(rect.height));
    this._renderer.setSize(width, height, false);
  }

  // Public method to be called on window resize
  handleResize() {
    this._setPixelRatio();
    this._resize();
  }

  // Render the provided scene and camera
  render(scene, camera) {
    this._renderer.render(scene, camera);
  }

  // Expose underlying renderer for advanced use if needed
  get renderer() {
    return this._renderer;
  }

  // Provide DOM element reference
  get domElement() {
    return this._renderer.domElement;
  }

  // Clean up event listeners and dispose renderer resources
  dispose() {
    window.removeEventListener('resize', this._onWindowResize);
    if (this._container && this._container.contains(this._renderer.domElement)) {
      this._container.removeChild(this._renderer.domElement);
    }
    this._renderer.dispose();
  }
}
