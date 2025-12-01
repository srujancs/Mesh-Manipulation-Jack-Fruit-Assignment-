// src/core/Input.js
// Input manager tracking pointer state. Left button drag triggers cutting,
// right button is reserved for camera orbit (handled by OrbitControls).

export default class Input {
  constructor(domElement) {
    this._el = domElement || window.document;
    this._pointer = { x: 0, y: 0 };
    this._isDown = false;
    this._button = -1;
    this._callbacks = { down: [], move: [], up: [] };

    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);

    this._el.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);

    // Set initial cursor
    this._el.style.cursor = 'default';
  }

  // Normalized device coords [-1,1]
  get pointer() {
    return this._pointer;
  }

  get isDown() {
    return this._isDown;
  }

  get button() {
    return this._button;
  }

  // Cutting is active when left mouse button is held on the canvas
  get isCuttingMode() {
    return this._button === 0;
  }

  on(event, fn) {
    if (this._callbacks[event]) this._callbacks[event].push(fn);
  }

  _emit(event, e) {
    (this._callbacks[event] || []).forEach((fn) => fn(e));
  }

  _onPointerDown(e) {
    this._isDown = true;
    this._button = e.button;
    this._updatePointer(e);
    
    // Update cursor
    if (this.isCuttingMode) {
      this._el.style.cursor = 'crosshair';
    }
    
    this._emit('down', e);
  }

  _onPointerMove(e) {
    this._updatePointer(e);
    this._emit('move', e);
  }

  _onPointerUp(e) {
    this._isDown = false;
    this._button = -1;
    this._updatePointer(e);
    
    // Reset cursor
    this._el.style.cursor = 'default';
    
    this._emit('up', e);
  }

  _updatePointer(e) {
    const rect = this._el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this._pointer.x = x;
    this._pointer.y = y;
  }

  dispose() {
    this._el.removeEventListener('pointerdown', this._onPointerDown);
  window.removeEventListener('pointermove', this._onPointerMove);
  window.removeEventListener('pointerup', this._onPointerUp);
    this._callbacks = { down: [], move: [], up: [] };
  }
}
