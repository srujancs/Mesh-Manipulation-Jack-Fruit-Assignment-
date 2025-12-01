// src/cloth/ClothMesh.js
// =============================================================================
// CLOTH MESH - The visual representation of the cloth
// =============================================================================
// Creates a grid of vertices that form the cloth surface.
// The grid is made of triangles (2 per square).
// 
// Grid layout (4x3 example):
//   0---1---2---3---4    <- Row 0 (pinned at top)
//   | / | / | / | / |
//   5---6---7---8---9    <- Row 1
//   | / | / | / | / |
//   10--11--12--13--14   <- Row 2
//   | / | / | / | / |
//   15--16--17--18--19   <- Row 3
// =============================================================================

import { BufferGeometry, Float32BufferAttribute, Uint32BufferAttribute, Mesh, MeshStandardMaterial } from 'three';

export default class ClothMesh extends Mesh {
  constructor(width = 2, height = 2, segmentsX = 30, segmentsY = 30) {
    const geometry = new BufferGeometry();

    const cols = segmentsX + 1;  // Number of vertices per row
    const rows = segmentsY + 1;  // Number of rows
    const vertexCount = cols * rows;

    // Create vertex data
    const positions = new Float32Array(vertexCount * 3);
    const normals = new Float32Array(vertexCount * 3);
    const uvs = new Float32Array(vertexCount * 2);

    // Fill vertex positions
    let i = 0;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const u = x / segmentsX;  // 0 to 1 horizontally
        const v = y / segmentsY;  // 0 to 1 vertically

        // Position: centered horizontally, top at y=height, bottom at y=0
        positions[i * 3] = (u - 0.5) * width;     // X: -width/2 to +width/2
        positions[i * 3 + 1] = (1 - v) * height;  // Y: height to 0
        positions[i * 3 + 2] = 0;                  // Z: flat initially

        // Normal pointing forward
        normals[i * 3] = 0;
        normals[i * 3 + 1] = 0;
        normals[i * 3 + 2] = 1;

        // UV coordinates
        uvs[i * 2] = u;
        uvs[i * 2 + 1] = v;

        i++;
      }
    }

    // Build triangle indices (2 triangles per grid square)
    const indices = [];
    for (let y = 0; y < segmentsY; y++) {
      for (let x = 0; x < segmentsX; x++) {
        const a = x + cols * y;           // Top-left
        const b = x + cols * (y + 1);     // Bottom-left
        const c = x + 1 + cols * y;       // Top-right
        const d = x + 1 + cols * (y + 1); // Bottom-right

        // Two triangles per square
        indices.push(a, b, c);  // Triangle 1
        indices.push(c, b, d);  // Triangle 2
      }
    }

    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
    geometry.setIndex(new Uint32BufferAttribute(new Uint32Array(indices), 1));

    // Brown rug-like material
    const material = new MeshStandardMaterial({
      color: 0x8B4513,  // Saddle brown
      side: 2,          // DoubleSide
      roughness: 1.0,
      metalness: 0.0
    });

    super(geometry, material);

    // Store grid info for physics
    this._segmentsX = segmentsX;
    this._segmentsY = segmentsY;
    this._cols = cols;
    this._rows = rows;
    this._vertexCount = vertexCount;
  }

  // Get vertex index from grid coordinates
  indexAt(x, y) {
    return x + this._cols * y;
  }

  // Update mesh positions from physics
  updatePositionsFromFloatArray(positions) {
    const attr = this.geometry.getAttribute('position');
    attr.array.set(positions);
    attr.needsUpdate = true;
    this.geometry.computeVertexNormals();
  }

  // Update mesh geometry after cuts
  updateGeometry() {
    // Force geometry updates
    if (this.geometry.index) {
      this.geometry.index.needsUpdate = true;
    }
    
    // Recompute normals for proper lighting after cuts
    this.geometry.computeVertexNormals();
    
    // Update bounding volumes
    this.geometry.computeBoundingSphere();
    this.geometry.computeBoundingBox();
    
    // Mark for re-render
    this.material.needsUpdate = true;
  }

  // Get current triangle count (for debugging)
  getTriangleCount() {
    return this.geometry.index ? this.geometry.index.count / 3 : 0;
  }
}
