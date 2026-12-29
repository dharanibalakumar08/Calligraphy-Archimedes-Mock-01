const PREVENT_DEFAULT_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
  ' ',
]);

export class InputManager {
  constructor(canvasEngine) {
    this.canvasEngine = canvasEngine;
    this.canvas = canvasEngine.canvas;

    this.keysDown = new Set();
    this.keysPressed = new Set();
    this.keysReleased = new Set();

    this.pointer = {
      x: canvasEngine.logicalWidth / 2,
      y: canvasEngine.logicalHeight / 2,
      dx: 0,
      dy: 0,
      isDown: false,
      justPressed: false,
      justReleased: false,
      wheelDelta: 0,
      inside: false,
    };

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onPointerLeave = this._onPointerLeave.bind(this);
    this._onWheel = this._onWheel.bind(this);
    this._onBlur = this._onBlur.bind(this);

    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    this.canvas.addEventListener('pointerleave', this._onPointerLeave);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: false });
  }

  _normalizeKey(event) {
    return event.code || event.key;
  }

  _onKeyDown(event) {
    if (PREVENT_DEFAULT_KEYS.has(event.code) || PREVENT_DEFAULT_KEYS.has(event.key)) {
      event.preventDefault();
    }
    const code = this._normalizeKey(event);
    if (!this.keysDown.has(code)) {
      this.keysPressed.add(code);
    }
    this.keysDown.add(code);
  }

  _onKeyUp(event) {
    const code = this._normalizeKey(event);
    this.keysDown.delete(code);
    this.keysReleased.add(code);
  }

  _updatePointerCoords(event) {
    const next = this.canvasEngine.clientToLogical(event.clientX, event.clientY);
    this.pointer.dx += next.x - this.pointer.x;
    this.pointer.dy += next.y - this.pointer.y;
    this.pointer.x = next.x;
    this.pointer.y = next.y;
  }

  _onPointerDown(event) {
    if (event.button !== 0 && event.pointerType === 'mouse') {
      return;
    }
    this.pointer.inside = true;
    this._updatePointerCoords(event);
    this.pointer.isDown = true;
    this.pointer.justPressed = true;
  }

  _onPointerMove(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.inside =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;
    this._updatePointerCoords(event);
  }

  _onPointerUp(event) {
    if (!this.pointer.isDown) {
      return;
    }
    this._updatePointerCoords(event);
    this.pointer.isDown = false;
    this.pointer.justReleased = true;
  }

  _onPointerLeave() {
    this.pointer.inside = false;
  }

  _onWheel(event) {
    event.preventDefault();
    this.pointer.wheelDelta += Math.sign(event.deltaY);
  }

  _onBlur() {
    this.keysDown.clear();
    this.pointer.isDown = false;
  }

  isKeyDown(code) {
    return this.keysDown.has(code);
  }

  wasKeyPressed(code) {
    return this.keysPressed.has(code);
  }

  wasKeyReleased(code) {
    return this.keysReleased.has(code);
  }

  isPointInRect(rect, x = this.pointer.x, y = this.pointer.y) {
    return (
      x >= rect.x &&
      x <= rect.x + rect.w &&
      y >= rect.y &&
      y <= rect.y + rect.h
    );
  }

  consumeFrame() {
    this.keysPressed.clear();
    this.keysReleased.clear();
    this.pointer.dx = 0;
    this.pointer.dy = 0;
    this.pointer.justPressed = false;
    this.pointer.justReleased = false;
    this.pointer.wheelDelta = 0;
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);

    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    this.canvas.removeEventListener('pointerleave', this._onPointerLeave);
    this.canvas.removeEventListener('wheel', this._onWheel);
  }
}
