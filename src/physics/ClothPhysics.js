// src/physics/ClothPhysics.js
// =============================================================================
// CLOTH PHYSICS ENGINE
// =============================================================================
// This is the main physics simulation for the hanging cloth.
// 
// HOW IT WORKS:
// 1. The cloth is a grid of points connected by springs (constraints)
// 2. Each frame: apply gravity/wind → solve springs → update mesh
// 3. Top row is "pinned" (doesn't move) - cloth hangs from it
// 4. Cut vertices are marked "removed" and skipped in simulation
// =============================================================================

import VerletPoint from './VerletPoint.js';
import Constraint from './Constraint.js';
import { Vector3 } from 'three';

const GRAVITY = new Vector3(0, -9.81, 0);

export default class ClothPhysics {
  constructor(clothMesh, options = {}) {
    this._mesh = clothMesh;
    this.iterations = options.iterations ?? 10;
    this.gravity = GRAVITY.clone();
    this.wind = new Vector3();
    this.windScale = options.windScale ?? 0.05;

    this.points = [];
    this.constraints = [];

    this._createPoints();
    this._createConstraints();
  }

  // =========================================================================
  // INITIALIZATION
  // =========================================================================

  _createPoints() {
    const positions = this._mesh.geometry.getAttribute('position').array;
    const vertexCount = this._mesh._vertexCount;

    // Find top edge Y to pin those vertices
    let maxY = -Infinity;
    for (let i = 0; i < vertexCount; i++) {
      maxY = Math.max(maxY, positions[i * 3 + 1]);
    }

    // Create a VerletPoint for each vertex
    for (let i = 0; i < vertexCount; i++) {
      const x = positions[i * 3];
      const y = positions[i * 3 + 1];
      const z = positions[i * 3 + 2];
      const pinned = y >= maxY - 0.001; // Pin top row
      this.points[i] = new VerletPoint(x, y, z, pinned);
    }
  }

  _createConstraints() {
    const cols = this._mesh._cols;
    const rows = this._mesh._rows;
    const idx = (x, y) => x + cols * y;

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = idx(x, y);

        // Structural: horizontal and vertical neighbors
        if (x < cols - 1) this._addConstraint(i, idx(x + 1, y), 1.0);
        if (y < rows - 1) this._addConstraint(i, idx(x, y + 1), 1.0);

        // Shear: diagonal neighbors (prevents skewing)
        if (x < cols - 1 && y < rows - 1) this._addConstraint(i, idx(x + 1, y + 1), 1.0);
        if (x < cols - 1 && y > 0) this._addConstraint(i, idx(x + 1, y - 1), 1.0);

        // Bending: skip-one neighbors (prevents folding)
        if (x < cols - 2) this._addConstraint(i, idx(x + 2, y), 0.5);
        if (y < rows - 2) this._addConstraint(i, idx(x, y + 2), 0.5);
      }
    }
  }

  _addConstraint(i, j, stiffness) {
    const pA = this.points[i];
    const pB = this.points[j];
    const rest = pA.position.distanceTo(pB.position);
    this.constraints.push(new Constraint(pA, pB, rest, stiffness));
  }

  // =========================================================================
  // SIMULATION
  // =========================================================================

  setWind(vec3) {
    this.wind.copy(vec3);
  }

  integrate(dt) {
    if (!Number.isFinite(dt) || dt <= 0) return;

    const dt2 = dt * dt;
    const scaledWind = this.wind.clone().multiplyScalar(this.windScale);

    // Step 1: Apply forces and move points
    for (const p of this.points) {
      if (p.removed) continue; // Skip cut-out vertices
      
      p.applyForce(this.gravity);
      
      if (this.wind.lengthSq() > 0) {
        p.applyForce(scaledWind);
      }
      
      // Apply neighbor influence for smooth reactions around cuts
      this._applyNeighborInfluence(p);
      
      p.integrate(dt2);
    }

    // Step 2: Solve constraints with gentle adaptation near cuts
    for (let k = 0; k < this.iterations; k++) {
      for (const c of this.constraints) {
        if (!c.broken && c.a && c.b && !c.a.removed && !c.b.removed) {
          // Slightly more flexible near cuts but maintain stability
          const wasNearCut = this._isNearCutEdge(c);
          
          // Reduce constraint strength for disconnected pieces
          const bothDisconnected = c.a.disconnected && c.b.disconnected;
          
          if (wasNearCut || bothDisconnected) {
            const originalStiffness = c.stiffness;
            let stiffnessMultiplier = 0.85;
            
            // Even more flexible for disconnected pieces
            if (bothDisconnected) {
              stiffnessMultiplier = 0.7;
            }
            
            c.stiffness *= stiffnessMultiplier;
            c.solve();
            c.stiffness = originalStiffness;
          } else {
            c.solve();
          }
        }
      }
    }

    // Step 3: Check for disconnected pieces and apply gravity
    this._handleDisconnectedPieces();
    
    // Step 4: Update mesh geometry
    this._updateMesh();
  }

  _updateMesh() {
    const positions = new Float32Array(this._mesh._vertexCount * 3);
    const count = Math.min(this.points.length, this._mesh._vertexCount);

    for (let i = 0; i < count; i++) {
      const p = this.points[i];
      // Handle removed vertices by keeping them at their last position
      if (p.removed) {
        // Keep removed vertices at their current position
        positions[i * 3] = p.position.x;
        positions[i * 3 + 1] = p.position.y;
        positions[i * 3 + 2] = p.position.z;
      } else {
        positions[i * 3] = p.position.x;
        positions[i * 3 + 1] = p.position.y;
        positions[i * 3 + 2] = p.position.z;
      }
    }

    this._mesh.updatePositionsFromFloatArray(positions);
  }

  // =========================================================================
  // CUTTING SUPPORT
  // =========================================================================

  // Break all constraints connected to a specific point
  breakConstraintsForPoint(point) {
    for (const c of this.constraints) {
      if (c.a === point || c.b === point) {
        c.break();
      }
    }
  }

  // Break constraint between two vertex indices
  breakConstraintBetween(indexA, indexB) {
    const pA = this.points[indexA];
    const pB = this.points[indexB];
    for (const c of this.constraints) {
      if ((c.a === pA && c.b === pB) || (c.a === pB && c.b === pA)) {
        c.break();
      }
    }
  }

  // Apply gentle influence from neighboring points for natural reactions
  _applyNeighborInfluence(point) {
    const pointIndex = this.points.indexOf(point);
    if (pointIndex === -1 || point.pinned) return;

    const cols = this._mesh._cols;
    const x = pointIndex % cols;
    const y = Math.floor(pointIndex / cols);

    let influenceForce = new Vector3(0, 0, 0);
    let nearCutCount = 0;

    // Check only immediate neighbors (4-connected) to reduce complexity
    const neighbors = [
      [x-1, y], [x+1, y], [x, y-1], [x, y+1]
    ];

    for (const [nx, ny] of neighbors) {
      if (nx >= 0 && nx < cols && ny >= 0 && ny < this._mesh._rows) {
        const neighborIndex = ny * cols + nx;
        const neighbor = this.points[neighborIndex];
        
        if (neighbor && neighbor.removed) {
          nearCutCount++;
          // Very gentle downward pull near cuts
          influenceForce.add(new Vector3(0, -0.05, 0));
        }
      }
    }

    // Only apply gentle influence if near cuts
    if (nearCutCount > 0 && influenceForce.lengthSq() > 0) {
      point.applyForce(influenceForce);
    }
  }

  // Check if constraint is near a cut edge for adaptive behavior
  _isNearCutEdge(constraint) {
    if (!constraint.a || !constraint.b) return false;
    
    // Simple check: if either endpoint is removed or marked as near cut
    return constraint.a.removed || constraint.b.removed || 
           constraint.a.nearCut || constraint.b.nearCut;
  }

  // Handle disconnected pieces by checking connectivity to pinned points
  _handleDisconnectedPieces() {
    // Reset connectivity flags
    for (const point of this.points) {
      point.connectedToTop = point.pinned;
    }
    
    // Propagate connectivity from pinned points through active constraints
    let changed = true;
    let iterations = 0;
    const maxIterations = this._rows + this._cols; // Prevent infinite loops
    
    while (changed && iterations < maxIterations) {
      changed = false;
      iterations++;
      
      for (const constraint of this.constraints) {
        if (!constraint.broken && constraint.a && constraint.b && 
            !constraint.a.removed && !constraint.b.removed) {
          
          // If one point is connected and the other isn't, connect the other
          if (constraint.a.connectedToTop && !constraint.b.connectedToTop) {
            constraint.b.connectedToTop = true;
            changed = true;
          } else if (constraint.b.connectedToTop && !constraint.a.connectedToTop) {
            constraint.a.connectedToTop = true;
            changed = true;
          }
        }
      }
    }
    
    // Apply enhanced gravity to disconnected pieces
    for (const point of this.points) {
      if (!point.removed && !point.pinned && !point.connectedToTop) {
        // Disconnected pieces fall faster
        const enhancedGravity = this.gravity.clone().multiplyScalar(2.0);
        point.applyForce(enhancedGravity);
        
        // Mark as disconnected for visual debugging
        point.disconnected = true;
      } else {
        point.disconnected = false;
      }
    }
  }


}
