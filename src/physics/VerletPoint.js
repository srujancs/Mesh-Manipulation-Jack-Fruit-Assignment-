// src/physics/VerletPoint.js
// =============================================================================
// VERLET POINT - A single particle in the cloth simulation
// =============================================================================
// Verlet integration is used because:
// 1. It's very stable (doesn't explode like Euler)
// 2. Velocity is implicit (current - previous position)
// 3. Constraints are easy to apply
// =============================================================================

import { Vector3 } from 'three';

export default class VerletPoint {
  constructor(x = 0, y = 0, z = 0, pinned = false) {
    this.position = new Vector3(x, y, z);    // Current position
    this.previous = new Vector3(x, y, z);    // Last frame's position
    this.acceleration = new Vector3(0, 0, 0); // Forces accumulated this frame
    this.pinned = !!pinned;                   // If true, doesn't move
    this.removed = false;                     // If true, has been cut out
    this.nearCut = false;                     // If true, is adjacent to cut area
    this.connectedToTop = !!pinned;           // If true, connected to pinned points
    this.disconnected = false;                // If true, is part of disconnected piece
    this.invMass = pinned ? 0 : 1.0;          // Inverse mass (0 = infinite mass)
  }

  applyForce(force) {
    // F = ma, so a = F/m = F * invMass
    this.acceleration.addScaledVector(force, this.invMass);
  }

  integrate(dt2) {
    if (this.pinned) {
      this.previous.copy(this.position);
      this.acceleration.set(0, 0, 0);
      return;
    }

    // Store current position
    const tempX = this.position.x;
    const tempY = this.position.y;
    const tempZ = this.position.z;

    // Adaptive damping based on connectivity
    let damping = 0.992;
    
    // Less damping for disconnected pieces to fall more naturally
    if (this.disconnected) {
      damping = 0.98; // More responsive movement for falling pieces
    }

    // Calculate velocity
    const velX = this.position.x - this.previous.x;
    const velY = this.position.y - this.previous.y;
    const velZ = this.position.z - this.previous.z;

    // Gentle velocity limiting only for extreme cases
    let velocityScale = 1.0;
    const velMag = Math.sqrt(velX*velX + velY*velY + velZ*velZ);
    
    // Higher velocity limit for disconnected pieces
    const maxVel = this.disconnected ? 5.0 : 3.0;
    if (velMag > maxVel) {
      velocityScale = maxVel / velMag;
    }

    // Standard Verlet integration with consistent behavior
    this.position.x = this.position.x * (2 - damping) - this.previous.x * (1 - damping) * velocityScale + this.acceleration.x * dt2;
    this.position.y = this.position.y * (2 - damping) - this.previous.y * (1 - damping) * velocityScale + this.acceleration.y * dt2;
    this.position.z = this.position.z * (2 - damping) - this.previous.z * (1 - damping) * velocityScale + this.acceleration.z * dt2;

    // Store old position for next frame
    this.previous.x = tempX;
    this.previous.y = tempY;
    this.previous.z = tempZ;

    // Clear forces for next frame
    this.acceleration.set(0, 0, 0);
  }
}
