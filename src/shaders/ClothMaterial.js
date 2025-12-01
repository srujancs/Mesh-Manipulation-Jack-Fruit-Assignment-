// src/shaders/ClothMaterial.js
// Provides a simple cloth material. Uses MeshStandardMaterial under the hood
// to take advantage of Three.js lights while exposing a simple API for
// translucency and subtle rim/diffuse tuning.

import { MeshStandardMaterial, Color, DoubleSide } from 'three';

export default class ClothMaterial {
  constructor({ color = 0xffffff, opacity = 0.98, side = DoubleSide } = {}) {
    this.material = new MeshStandardMaterial({
      color: new Color(color),
      metalness: 0.0,
      roughness: 1.0,  // Maximum roughness for thick rug texture
      transparent: false,
      opacity: 1.0,
      side: DoubleSide,
      emissive: new Color(0x000000), // No glow for natural rug
      emissiveIntensity: 0.0,
      flatShading: false,
      depthWrite: true,
      depthTest: true,
      envMapIntensity: 0.0, // No reflections for fabric
      // Rug-specific appearance - make it look thick and matte
      shadowSide: DoubleSide
    });
  }

  get mat() {
    return this.material;
  }
}
