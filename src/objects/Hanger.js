// src/objects/Hanger.js
// Simple hanger object built from primitives. Exposes pin positions along the
// bar so the cloth top row can be pinned to it.

import { Group, Mesh, CylinderGeometry, MeshStandardMaterial, BoxGeometry } from 'three';

export default class Hanger extends Group {
  /**
   * @param {number} width - total width of hanger bar
   * @param {number} thickness - bar thickness
   */
  constructor(width = 2.2, thickness = 0.06) {
    super();
    this._width = width;
    this._thickness = thickness;

    const material = new MeshStandardMaterial({ color: 0x333333, metalness: 0.2, roughness: 0.6 });

    // Bar
    const barGeo = new BoxGeometry(width, thickness, thickness);
    const bar = new Mesh(barGeo, material);
    bar.position.set(0, 0, 0);
    this.add(bar);

    // Small hook in middle
    const hookGeo = new CylinderGeometry(thickness * 0.6, thickness * 0.6, thickness * 4, 12);
    const hook = new Mesh(hookGeo, material);
    hook.rotation.z = Math.PI / 2;
    hook.position.set(0, -thickness * 2.5, 0);
    this.add(hook);
  }

  // Return pin world positions for a given count distributed along the bar
  getPinPositions(count = 31) {
    const pins = [];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const x = (t - 0.5) * this._width;
      const y = 0; // bar local y
      const z = 0;
      pins.push({ x, y, z });
    }
    return pins;
  }
}
