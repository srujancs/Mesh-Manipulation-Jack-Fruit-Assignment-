// src/cloth/ClothCutting.js
// =============================================================================
// CLOTH CUTTING SYSTEM
// =============================================================================
// How it works:
// 1. User drags mouse across cloth (left-click + drag)
// 2. Raycast finds which triangles the mouse touches
// 3. On mouse release, those triangles are:
//    - Removed from the main cloth mesh
//    - Created as a new separate mesh (the cut piece)
// 4. The cut piece gets its own physics and falls to the ground
// =============================================================================

import { Vector3, Float32BufferAttribute, Uint32BufferAttribute, BufferGeometry, Mesh } from 'three';

export default class ClothCutting {
  constructor(clothMesh, clothPhysics, raycasterHelper, camera, input, scene) {
    this.mesh = clothMesh;
    this.physics = clothPhysics;
    this.ray = raycasterHelper;
    this.camera = camera;
    this.input = input;
    this.scene = scene;
    
    // Track cut path points for creating straight lines
    this._cutPath = [];
    this._cutVertices = new Set();
    
    // Bind mouse events
    this.input.on('down', () => this._onMouseDown());
    this.input.on('move', () => this._onMouseMove());
    this.input.on('up', () => this._onMouseUp());
  }

  // Called when mouse button pressed
  _onMouseDown() {
    this._cutPath = [];
    this._cutVertices.clear();
  }

  // Called when mouse moves
  _onMouseMove() {
    // Only cut when left-click dragging
    if (!this.input.isCuttingMode || !this.input.isDown) return;

    // Raycast to find intersection point on cloth
    const hits = this.ray.intersectMesh(this.input.pointer, this.camera, this.mesh);
    if (!hits || !hits.length) return;

    // Add world position to cut path (only if it's different enough from last point)
    const worldPos = hits[0].point;
    const lastPoint = this._cutPath[this._cutPath.length - 1];
    
    if (!lastPoint || worldPos.distanceTo(lastPoint) > 0.05) {
      this._cutPath.push(worldPos.clone());
      
      // Find vertices along the cut line
      this._addVerticesAlongCutLine(worldPos);
    }
  }

  // Called when mouse button released
  _onMouseUp() {
    // If we have a cut path, create the cut
    if (this._cutPath.length > 1) {
      this._createLinearCut();
    }
    this._cutPath = [];
    this._cutVertices.clear();
  }

  // Find edges that intersect with the cut line
  _addVerticesAlongCutLine(worldPos) {
    if (this._cutPath.length < 2) return;
    
    // Get the latest cut segment
    const start = this._cutPath[this._cutPath.length - 2];
    const end = this._cutPath[this._cutPath.length - 1];
    
    // Convert to local coordinates
    const localStart = start.clone();
    const localEnd = end.clone();
    this.mesh.worldToLocal(localStart);
    this.mesh.worldToLocal(localEnd);
    
    // Find edges that intersect with this cut line segment
    this._findIntersectingEdges(localStart, localEnd);
  }

  // Find edges that the cut line intersects
  _findIntersectingEdges(lineStart, lineEnd) {
    const positions = this.mesh.geometry.getAttribute('position').array;
    const cols = this.mesh._cols;
    const rows = this.mesh._rows;
    
    // Check all grid edges for intersection with cut line
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const vi = y * cols + x;
        
        // Check horizontal edge (to the right)
        if (x < cols - 1) {
          const vi2 = y * cols + (x + 1);
          if (this._lineIntersectsEdge(lineStart, lineEnd, vi, vi2, positions)) {
            this._cutVertices.add(vi);
            this._cutVertices.add(vi2);
          }
        }
        
        // Check vertical edge (downward)
        if (y < rows - 1) {
          const vi2 = (y + 1) * cols + x;
          if (this._lineIntersectsEdge(lineStart, lineEnd, vi, vi2, positions)) {
            this._cutVertices.add(vi);
            this._cutVertices.add(vi2);
          }
        }
        
        // Check diagonal edges
        if (x < cols - 1 && y < rows - 1) {
          const vi2 = (y + 1) * cols + (x + 1);
          if (this._lineIntersectsEdge(lineStart, lineEnd, vi, vi2, positions)) {
            this._cutVertices.add(vi);
            this._cutVertices.add(vi2);
          }
        }
        
        if (x < cols - 1 && y > 0) {
          const vi2 = (y - 1) * cols + (x + 1);
          if (this._lineIntersectsEdge(lineStart, lineEnd, vi, vi2, positions)) {
            this._cutVertices.add(vi);
            this._cutVertices.add(vi2);
          }
        }
      }
    }
  }

  // Check if a line segment intersects with an edge
  _lineIntersectsEdge(lineStart, lineEnd, vi1, vi2, positions) {
    const p1x = positions[vi1 * 3];
    const p1y = positions[vi1 * 3 + 1];
    const p2x = positions[vi2 * 3];
    const p2y = positions[vi2 * 3 + 1];
    
    // Use 2D intersection (ignore Z for simplicity)
    return this._linesIntersect(
      lineStart.x, lineStart.y, lineEnd.x, lineEnd.y,
      p1x, p1y, p2x, p2y
    );
  }

  // Check if two line segments intersect (2D)
  _linesIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
    const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(denom) < 0.0001) return false; // Lines are parallel
    
    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
    const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / denom;
    
    return t >= 0 && t <= 1 && u >= 0 && u <= 1;
  }

  // Create a linear cut through the cloth
  _createLinearCut() {
    if (this._cutVertices.size === 0) return;
    
    // Find and remove triangles along the cut line
    this._removeTrianglesAlongCut();
    
    // Mark vertices as removed for physics
    this._markVerticesAsRemoved();
    
    // Break constraints that are cut
    this._breakConstraintsAlongCut();
    
    // Mark vertices near cuts for enhanced smooth behavior
    this._markVerticesNearCuts();
    
    // Force mesh geometry update to show cuts visually
    this.mesh.updateGeometry();
    
    // Update UI
    const cutsEl = document.getElementById('cuts');
    if (cutsEl) cutsEl.textContent = parseInt(cutsEl.textContent || '0') + 1;
  }

  // Remove triangles that lie along the cut line to create visible gaps
  _removeTrianglesAlongCut() {
    const srcGeom = this.mesh.geometry;
    const srcIdx = srcGeom.index.array;
    const remainingIndices = [];
    const positions = this.mesh.geometry.getAttribute('position').array;
    
    // Find triangles that should be removed (those that cross the cut line)
    for (let f = 0; f < srcIdx.length / 3; f++) {
      const offset = f * 3;
      const vA = srcIdx[offset];
      const vB = srcIdx[offset + 1];
      const vC = srcIdx[offset + 2];
      
      // Check if triangle intersects with cut line
      const shouldRemove = this._triangleIntersectsCut(vA, vB, vC, positions);
      
      if (!shouldRemove) {
        // Keep this triangle
        remainingIndices.push(vA, vB, vC);
      }
    }
    
    // Update mesh with remaining triangles
    srcGeom.setIndex(new Uint32BufferAttribute(new Uint32Array(remainingIndices), 1));
    srcGeom.index.needsUpdate = true;
    
    // Force complete geometry update
    srcGeom.computeVertexNormals();
    srcGeom.computeBoundingSphere();
    srcGeom.computeBoundingBox();
    
    console.log(`Mesh updated: ${remainingIndices.length / 3} triangles remaining`);
  }

  // Check if a triangle should be removed based on cut line intersection
  _triangleIntersectsCut(vA, vB, vC, positions) {
    // Get triangle vertices in 2D (ignoring Z for cut detection)
    const ax = positions[vA * 3], ay = positions[vA * 3 + 1];
    const bx = positions[vB * 3], by = positions[vB * 3 + 1];
    const cx = positions[vC * 3], cy = positions[vC * 3 + 1];
    
    // Check if any vertices are marked for removal
    if (this._cutVertices.has(vA) || this._cutVertices.has(vB) || this._cutVertices.has(vC)) {
      return true;
    }
    
    // Check if triangle intersects with any segment of the cut path
    for (let i = 0; i < this._cutPath.length - 1; i++) {
      const start = this._cutPath[i];
      const end = this._cutPath[i + 1];
      
      // Convert to local coordinates
      const localStart = start.clone();
      const localEnd = end.clone();
      this.mesh.worldToLocal(localStart);
      this.mesh.worldToLocal(localEnd);
      
      // Check if cut line segment intersects triangle
      if (this._lineIntersectsTriangle(localStart.x, localStart.y, localEnd.x, localEnd.y, ax, ay, bx, by, cx, cy)) {
        return true;
      }
    }
    
    return false;
  }

  // Check if a line intersects with a triangle
  _lineIntersectsTriangle(lx1, ly1, lx2, ly2, ax, ay, bx, by, cx, cy) {
    // Check if line intersects any of the triangle's edges
    return this._linesIntersect(lx1, ly1, lx2, ly2, ax, ay, bx, by) ||
           this._linesIntersect(lx1, ly1, lx2, ly2, bx, by, cx, cy) ||
           this._linesIntersect(lx1, ly1, lx2, ly2, cx, cy, ax, ay) ||
           this._pointInTriangle(lx1, ly1, ax, ay, bx, by, cx, cy) ||
           this._pointInTriangle(lx2, ly2, ax, ay, bx, by, cx, cy);
  }

  // Check if a point is inside a triangle
  _pointInTriangle(px, py, ax, ay, bx, by, cx, cy) {
    const denom = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(denom) < 0.0001) return false;
    
    const a = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / denom;
    const b = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / denom;
    const c = 1 - a - b;
    
    return a >= 0 && b >= 0 && c >= 0;
  }

  // Mark cut vertices as removed in physics
  _markVerticesAsRemoved() {
    for (const vi of this._cutVertices) {
      if (this.physics.points[vi]) {
        this.physics.points[vi].removed = true;
      }
    }
  }

  // Break constraints that are exactly on the cut line
  _breakConstraintsAlongCut() {
    for (const constraint of this.physics.constraints) {
      if (constraint.broken) continue;
      
      const aIdx = this.physics.points.indexOf(constraint.a);
      const bIdx = this.physics.points.indexOf(constraint.b);
      
      // Break constraint if both endpoints are cut vertices (edge is severed)
      if (this._cutVertices.has(aIdx) && this._cutVertices.has(bIdx)) {
        constraint.broken = true;
      }
    }
  }

  // Mark vertices near cuts for enhanced smooth behavior
  _markVerticesNearCuts() {
    const cols = this.mesh._cols;
    const rows = this.mesh._rows;
    
    // Reset all nearCut flags first
    for (const point of this.physics.points) {
      point.nearCut = false;
    }
    
    // Mark vertices near removed ones for smoother reactions
    for (const cutIndex of this._cutVertices) {
      const x = cutIndex % cols;
      const y = Math.floor(cutIndex / cols);
      
      // Mark only immediate neighbors for subtle effect
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          
          if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
            const neighborIndex = ny * cols + nx;
            if (this.physics.points[neighborIndex] && !this.physics.points[neighborIndex].removed) {
              this.physics.points[neighborIndex].nearCut = true;
            }
          }
        }
      }
    }
  }
}
