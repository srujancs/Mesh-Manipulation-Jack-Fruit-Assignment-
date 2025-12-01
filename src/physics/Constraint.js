// src/physics/Constraint.js
// =============================================================================
// CONSTRAINT - A spring connecting two points
// =============================================================================
// Constraints try to maintain a fixed distance between two points.
// They are the "springs" that hold the cloth together.
// When cloth is cut, we mark constraints as "broken" and they stop working.
// =============================================================================

export default class Constraint {
  constructor(a, b, restDistance, stiffness = 1.0) {
    this.a = a;                        // First VerletPoint
    this.b = b;                        // Second VerletPoint
    this.restDistance = restDistance;  // Target distance to maintain
    this.stiffness = stiffness;        // How strongly to enforce (0-1)
    this.broken = false;               // If true, constraint is disabled
  }

  solve() {
    if (this.broken || !this.a || !this.b) return;

    // Get current distance between points
    const dx = this.b.position.x - this.a.position.x;
    const dy = this.b.position.y - this.a.position.y;
    const dz = this.b.position.z - this.a.position.z;
    const distSq = dx * dx + dy * dy + dz * dz;

    if (distSq < 1e-12) return; // Points are too close

    const dist = Math.sqrt(distSq);
    if (dist === 0) return;

    // Calculate how much to correct
    const diff = (dist - this.restDistance) / dist;
    const correction = this.stiffness * diff;

    // Weight correction by inverse masses (pinned points don't move)
    const w = this.a.invMass + this.b.invMass;
    if (w === 0) return; // Both points are pinned

    const ca = (this.a.invMass / w) * correction;
    const cb = (this.b.invMass / w) * correction;

    // Move points toward/away from each other
    this.a.position.x += dx * ca;
    this.a.position.y += dy * ca;
    this.a.position.z += dz * ca;

    this.b.position.x -= dx * cb;
    this.b.position.y -= dy * cb;
    this.b.position.z -= dz * cb;
  }

  break() {
    this.broken = true;
  }
}
