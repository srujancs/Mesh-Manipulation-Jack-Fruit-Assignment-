// src/main.js
// =============================================================================
// CLOTH CUTTING SIMULATION - MAIN ENTRY POINT
// =============================================================================
// This file sets up the entire simulation:
// 1. Creates the 3D scene with a cloth hanging from a rod
// 2. Sets up physics for realistic cloth movement
// 3. Enables mouse-based cutting
// 4. Provides UI controls for wind/wireframe
// =============================================================================

import Renderer from './core/Renderer.js';
import AppScene from './core/Scene.js';
import AppCamera from './core/Camera.js';
import Input from './core/Input.js';
import ClothMesh from './cloth/ClothMesh.js';
import ClothPhysics from './physics/ClothPhysics.js';
import ClothCutting from './cloth/ClothCutting.js';
import RaycasterHelper from './utils/RaycasterHelper.js';
import Hanger from './objects/Hanger.js';
import Collision from './physics/Collision.js';
import ClothMaterial from './shaders/ClothMaterial.js';
import { Mesh, PlaneGeometry, MeshStandardMaterial, Vector3 } from 'three';

// =============================================================================
// SCENE SETUP
// =============================================================================

const renderer = new Renderer({ container: document.body });
const scene = new AppScene({ background: 0xf0f4f9 }).scene;
const cameraWrapper = new AppCamera({ aspect: window.innerWidth / window.innerHeight });
const camera = cameraWrapper.camera;
cameraWrapper.attachControls(renderer.domElement);

const input = new Input(renderer.domElement);
const rayHelper = new RaycasterHelper();
const windVector = new Vector3();

// =============================================================================
// CLOTH + HANGER
// =============================================================================

// Create cloth (40x40 segments = 1600 squares = 3200 triangles)
const cloth = new ClothMesh(2.4, 2.0, 40, 40);
cloth.material = new ClothMaterial({ color: 0x8B4513, opacity: 1.0 }).mat;
cloth.castShadow = true;
cloth.receiveShadow = true;
scene.add(cloth);

// Create physics engine for the cloth
const physics = new ClothPhysics(cloth, { iterations: 20, windScale: 0.05 });

// Hanger rod that cloth hangs from
const hanger = new Hanger(2.6, 0.045);
hanger.position.set(0, 1.9, -0.05);
scene.add(hanger);

// Floor for cloth to fall onto
const floor = new Mesh(
  new PlaneGeometry(14, 14),
  new MeshStandardMaterial({ color: 0xf5f5dc, roughness: 0.85 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -1.2;
floor.receiveShadow = true;
scene.add(floor);

// Floor collision for main cloth
const collider = new Collision({ planeY: -1.2 });

// =============================================================================
// CUTTING SYSTEM
// =============================================================================

// Create cutting handler for creating openings/holes
const cutter = new ClothCutting(cloth, physics, rayHelper, camera, input, scene);

// =============================================================================
// UI CONTROLS
// =============================================================================

// Hide loading screen
const loadingScreen = document.getElementById('loading');
if (loadingScreen) {
  setTimeout(() => {
    loadingScreen.classList.add('fade-out');
    setTimeout(() => loadingScreen.style.display = 'none', 500);
  }, 100);
}

// Create control panel
const ui = document.createElement('div');
ui.style.cssText = `
  position: fixed; top: 10px; left: 10px;
  background: rgba(40, 40, 40, 0.9);
  color: #fff; padding: 8px; border-radius: 8px;
  font-family: Arial, sans-serif; font-size: 9px;
  width: 150px; height: 150px;
  display: flex; flex-direction: column; justify-content: space-between;
`;
ui.innerHTML = `
  <div style="font-weight:bold; text-align:center; border-bottom:1px solid #555; padding-bottom:4px;">⚙️ Controls</div>
  <button id="reset" style="padding:4px; background:#e74c3c; color:#fff; border:none; border-radius:3px; cursor:pointer;">↻ Reset</button>
  <label style="display:flex; align-items:center; gap:4px; cursor:pointer;">
    <input type="checkbox" id="wire"> Wireframe
  </label>
  <label style="display:flex; align-items:center; gap:4px; cursor:pointer;">
    <input type="checkbox" id="wind"> Wind
  </label>
  <div style="display:flex; align-items:center; gap:3px;">
    <span style="color:#aaa;">Q:</span>
    <input id="iters" type="range" min="5" max="30" value="20" style="flex:1;">
    <span id="iters-value">20</span>
  </div>
`;
document.body.appendChild(ui);

// Control event handlers
document.getElementById('reset').onclick = () => window.location.reload();

document.getElementById('wire').onchange = (e) => {
  cloth.material.wireframe = e.target.checked;
};

document.getElementById('wind').onchange = (e) => {
  if (e.target.checked) {
    windVector.set(0.8, 0, 0.1);
  } else {
    windVector.set(0, 0, 0);
  }
  physics.setWind(windVector);
};

document.getElementById('iters').oninput = (e) => {
  physics.iterations = parseInt(e.target.value);
  document.getElementById('iters-value').textContent = e.target.value;
};

// =============================================================================
// ANIMATION LOOP
// =============================================================================

const FIXED_STEP = 1 / 60;
let previousTime = performance.now();
let accumulator = 0;

function stepSimulation(dt) {
  physics.integrate(dt);
  collider.resolve(physics.points);
}

function animate(now) {
  let frameTime = (now - previousTime) / 1000;
  previousTime = now;

  // Clamp frame time to prevent instability
  frameTime = Math.min(Math.max(frameTime, 0.001), 0.05);
  accumulator = Math.min(accumulator + frameTime, 0.12);

  // Fixed timestep simulation
  while (accumulator >= FIXED_STEP) {
    stepSimulation(FIXED_STEP);
    accumulator -= FIXED_STEP;
  }

  if (cameraWrapper.controls) cameraWrapper.controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);

// =============================================================================
// RESIZE HANDLING
// =============================================================================

window.addEventListener('resize', () => {
  renderer.handleResize();
  cameraWrapper.resize(window.innerWidth, window.innerHeight);
});

