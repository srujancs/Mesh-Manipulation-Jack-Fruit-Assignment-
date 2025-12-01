# Real-Time Cloth Cutting Simulation

**Interactive 3D cloth simulation with realistic physics and dynamic cutting in the browser**

![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=three.js&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![WebGL](https://img.shields.io/badge/WebGL-990000?style=for-the-badge&logo=webgl&logoColor=white)

## 👥 Team Members

| Name | SRN |
|------|-----|
| **DEEPAK S N** | PES1UG23CS178 |
| **DHANUSH M HEGDE** | PES1UG23CS181 |
| **SRUJAN C S** | PES1UG23CS601 |

---

## 🎯 Project Concept

This project demonstrates a **real-time cloth simulation** with interactive cutting capabilities. The core challenge is to create a physically accurate cloth that can be cut dynamically while maintaining realistic physics simulation at 60 FPS.

### Key Concepts:
- **Cloth Representation**: Mesh-based fabric using interconnected particles
- **Physics Simulation**: Verlet integration with position-based dynamics
- **Dynamic Cutting**: Real-time mesh topology modification
- **Constraint Systems**: Distance constraints maintaining fabric structure

## 🔬 Technical Approach

### 1. **Cloth Physics System**
- **Verlet Integration**: Particle-based physics without explicit velocity calculations
- **Position-Based Dynamics (PBD)**: Iterative constraint solving for stability
- **Constraint Network**: Structural, shear, and bending constraints for realistic fabric behavior

### 2. **Cutting Methodology**
```
Cutting Process:
1. Mouse Raycast → Detect intersection with cloth mesh
2. Edge Detection → Find constraints along cut line
3. Constraint Breaking → Remove physics connections
4. Vertex Duplication → Create separate vertices for cut edges
5. Mesh Splitting → Reassign triangles to new vertex indices
6. Physics Update → Independent movement of cut pieces
```

### 3. **Real-Time Performance**
- **Fixed Timestep**: Consistent 60 FPS simulation loop
- **Spatial Optimization**: Efficient constraint solving (15 iterations/frame)
- **Dynamic Memory Management**: Runtime buffer reallocation for cut pieces

---

## 📖 Overview

This project is a **real-time cloth simulation** that allows users to interactively **cut fabric** using their mouse. Cut pieces physically separate and fall with realistic physics including gravity, air resistance, and stress-based tearing.







## 📁 Project Structure

```
ARVR_JACK/
├── src/
│   ├── main.js                    # Application entry point
│   ├── core/                      # Core systems
│   │   ├── Renderer.js           # WebGL renderer
│   │   ├── Scene.js              # 3D scene setup
│   │   ├── Camera.js             # Camera & controls
│   │   └── Input.js              # Mouse/pointer input
│   ├── physics/                   # Physics simulation
│   │   ├── VerletPoint.js        # Individual particle
│   │   ├── Constraint.js         # Distance constraint
│   │   ├── ClothPhysics.js       # Main physics manager
│   │   ├── Collision.js          # Ground collision
│   │   └── FallingPiecePhysics.js # Physics for cut pieces
│   ├── cloth/                     # Cloth systems
│   │   ├── ClothMesh.js          # Geometry generation
│   │   └── ClothCutting.js       # Cutting logic
│   ├── shaders/                   # Materials
│   │   └── ClothMaterial.js      # Fabric shader
│   ├── objects/                   # 3D objects
│   │   └── Hanger.js             # Clothes hanger
│   └── utils/                     # Utilities
│       ├── RaycasterHelper.js    # Ray intersection
│       └── MathUtils.js          # Mathematical utilities
├── index.html                     # HTML entry
├── package.json                   # Dependencies
├── vite.config.js                # Build config
└── start.bat                     # Windows start script
```



## 🧠 How It Works

### Physics Simulation

Uses **Verlet Integration** and **Position-Based Dynamics (PBD)**:

1. **Verlet Integration** - Calculates particle motion without explicit velocity
2. **Constraints** - Maintain distance between connected points (like fabric fibers)
3. **Iterative Solving** - Enforces constraints 15 times per frame for stiffness
4. **Collision Detection** - Prevents cloth from falling through floor

### Cutting System

When you cut:

1. **Raycasting** detects where mouse hits cloth
2. **Edge Tearing** breaks physics constraints along cut line
3. **Vertex Duplication** creates separate vertices for each side
4. **Flood Fill** determines which triangles belong to each piece
5. **Index Reassignment** connects triangles to correct vertices
6. **Physics Update** - Separated pieces now move independently

### Dynamic Topology

Unlike most simulations, this system **modifies the mesh during runtime**:
- Vertices are duplicated at cut edges
- Triangle indices are reassigned
- Physics points are created for new vertices
- **Result:** True physical separation (not just visual)

---

## 🔬 Technical Stack & Algorithms

### Core Technologies
- **Three.js v0.160.1** - 3D graphics rendering and WebGL abstraction
- **Vite 5.0** - Fast build tool and development server
- **JavaScript ES6+** - Modern modular architecture
- **WebGL** - Hardware-accelerated 3D graphics

### Key Algorithms Implemented

#### **Physics Simulation**
- **Verlet Integration**: `x_new = 2*x_current - x_previous + acceleration*dt²`
- **Position-Based Dynamics**: Iterative constraint satisfaction
- **Collision Detection**: Ground plane intersection testing

#### **Cutting Algorithm**
- **Ray-Triangle Intersection**: Möller-Trumbore algorithm for precise hit detection
- **Graph Traversal**: Flood-fill (BFS) to identify connected mesh components
- **Topology Modification**: Dynamic vertex duplication and index reassignment

#### **Performance Optimization**
- **Constraint Solving**: Gauss-Seidel iteration (15 iterations/frame)
- **Spatial Coherence**: Localized updates for cut regions
- **Memory Management**: Efficient BufferGeometry attribute updates

### Performance

- **60 FPS** target with fixed timestep
- **2,601 vertices** (50×50 mesh)
- **~10,000 constraints** (structural, shear, bending)
- **~9 million operations/second** (physics + rendering)

---

## 🎨 Customization

### Physics Parameters

```javascript
// In src/main.js
const iterations = 15        // Constraint solver iterations (5-30)
const gravity = -9.81        // Gravitational acceleration
const damping = 0.998        // Velocity damping (0.95-0.999)
const airResistance = 0.02   // Air drag coefficient (0.0-0.1)
```

### Mesh Configuration

```javascript
// In src/main.js
const width = 2.4            // Cloth width (meters)
const height = 2.0           // Cloth height (meters)
const segmentsX = 50         // Horizontal divisions
const segmentsY = 50         // Vertical divisions
```

### Material Appearance

```javascript
// In src/shaders/ClothMaterial.js
color: 0xf5f5f5             // Light gray
roughness: 0.9              // Fabric-like surface
metalness: 0.0              // Non-metallic
```

---

## 🔧 Development

### Build Commands

```bash
npm run dev        # Start development server (hot reload)
npm run build      # Build for production
npm run preview    # Preview production build
```



