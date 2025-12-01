// src/physics/Collision.js
// =============================================================================
// COLLISION - Floor collision for the main cloth
// =============================================================================
// Prevents cloth from falling through the floor.
// When a point hits the floor, we stop its movement completely.
// =============================================================================

export default class Collision {
  constructor({ planeY = -1.0 } = {}) {
    this.planeY = planeY; // Y position of the floor
  }

  resolve(points) {
    for (const p of points) {
      if (p.pinned || p.removed) continue;

      if (p.position.y < this.planeY) {
        // Push point up to floor level
        p.position.y = this.planeY;

        // Stop all velocity by setting previous = current
        p.previous.x = p.position.x;
        p.previous.y = this.planeY;
        p.previous.z = p.position.z;
      }
    }
  }
}
