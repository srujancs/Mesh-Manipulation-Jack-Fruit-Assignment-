// src/physics/FallingPiecePhysics.js
// =============================================================================
// FALLING PIECE PHYSICS
// =============================================================================
// Simulates a cut piece of cloth falling to the ground.
// Uses Verlet integration with constraints to maintain cloth shape.
// =============================================================================

import { Vector3 } from 'three';
import VerletPoint from './VerletPoint.js';
import Constraint from './Constraint.js';

const GRAVITY = new Vector3(0, -9.81, 0);
const FLOOR_Y = -1.2;

export default class FallingPiecePhysics {
  constructor(mesh) {
    this.mesh = mesh;
    this.points = [];
    this.constraints = [];
    this.iterations = 8;
    this.wind = new Vector3();

    const posAttr = mesh.geometry.getAttribute('position');
    const positions = posAttr.array;
    const vertCount = positions.length / 3;

    // Create physics points for each vertex
    for (let i = 0; i < vertCount; i++) {
      const x = positions[i * 3];
      const y = positions[i * 3 + 1];
      const z = positions[i * 3 + 2];
      const point = new VerletPoint(x, y, z, false);
      // Give slight initial downward velocity
      point.previous.y = y + 0.01;
      this.points.push(point);
    }

    // Build constraints from triangle edges
    const index = mesh.geometry.index.array;
    const edgeSet = new Set();
    
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i], b = index[i + 1], c = index[i + 2];
      this._addEdge(a, b, edgeSet);
      this._addEdge(b, c, edgeSet);
      this._addEdge(c, a, edgeSet);
    }
  }

  _addEdge(a, b, edgeSet) {
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (edgeSet.has(key)) return;
    edgeSet.add(key);
    
    const pA = this.points[a];
    const pB = this.points[b];
    if (!pA || !pB) return;
    
    const dx = pB.position.x - pA.position.x;
    const dy = pB.position.y - pA.position.y;
    const dz = pB.position.z - pA.position.z;
    const restLength = Math.sqrt(dx*dx + dy*dy + dz*dz);
    
    if (restLength > 0.0001) {
      this.constraints.push(new Constraint(pA, pB, restLength, 1.0));
    }
  }

  setWind(vec) {
    this.wind.copy(vec);
  }

  integrate(dt) {
    const dt2 = dt * dt;

    // Step 1: Apply forces and integrate positions
    for (const p of this.points) {
      p.applyForce(GRAVITY);
      if (this.wind.lengthSq() > 0) {
        p.applyForce(this.wind.clone().multiplyScalar(0.3));
      }
      p.integrate(dt2);
    }

    // Step 2: Solve constraints (keep cloth together)
    for (let i = 0; i < this.iterations; i++) {
      for (const c of this.constraints) {
        if (!c.broken) c.solve();
      }
    }

    // Step 3: Floor collision (AFTER constraints so cloth lays flat)
    for (const p of this.points) {
      if (p.position.y < FLOOR_Y) {
        p.position.y = FLOOR_Y;
        p.previous.y = FLOOR_Y; // Stop vertical movement
        // Friction - stop horizontal sliding
        p.previous.x = p.position.x;
        p.previous.z = p.position.z;
      }
    }

    // Step 4: Write positions back to mesh
    this._updateMesh();
  }

  _updateMesh() {
    const posAttr = this.mesh.geometry.getAttribute('position');
    const arr = posAttr.array;
    
    for (let i = 0; i < this.points.length; i++) {
      arr[i * 3] = this.points[i].position.x;
      arr[i * 3 + 1] = this.points[i].position.y;
      arr[i * 3 + 2] = this.points[i].position.z;
    }
    
    posAttr.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}
