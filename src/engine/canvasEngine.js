import { GAME_CONFIG } from '../config.js';

export class CanvasEngine {
  constructor(canvas, options = {}) {
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error('CanvasEngine requires a valid HTMLCanvasElement.');
    }

    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    if (!this.ctx) {
      throw new Error('2D rendering context is unavailable.');
    }

    this.logicalWidth = options.logicalWidth ?? GAME_CONFIG.logicalWidth;
    this.logicalHeight = options.logicalHeight ?? GAME_CONFIG.logicalHeight;
    this.maxDpr = options.maxDpr ?? 2;

    this.dpr = 1;
    this.displayWidth = this.logicalWidth;
    this.displayHeight = this.logicalHeight;
    this.scaleX = 1;
    this.scaleY = 1;

    this._handleResize = this.resize.bind(this);
    this._resizeObserver = null;

    this.resize();
    this._bindResizeListeners();
  }

  _bindResizeListeners() {
    window.addEventListener('resize', this._handleResize);
    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this._resizeObserver = new ResizeObserver(this._handleResize);
      this._resizeObserver.observe(this.canvas.parentElement);
    }
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const cssWidth = Math.max(1, rect.width || this.logicalWidth);
    const cssHeight = Math.max(1, rect.height || this.logicalHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);

    const backingWidth = Math.round(cssWidth * dpr);
    const backingHeight = Math.round(cssHeight * dpr);

    if (this.canvas.width !== backingWidth || this.canvas.height !== backingHeight) {
      this.canvas.width = backingWidth;
      this.canvas.height = backingHeight;
    }

    this.dpr = dpr;
    this.displayWidth = cssWidth;
    this.displayHeight = cssHeight;
    this.scaleX = backingWidth / this.logicalWidth;
    this.scaleY = backingHeight / this.logicalHeight;
  }

  beginFrame(clearColor = null) {
    const { ctx } = this;
    ctx.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);
    ctx.imageSmoothingEnabled = true;

    if (clearColor) {
      ctx.fillStyle = clearColor;
      ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
    } else {
      ctx.clearRect(0, 0, this.logicalWidth, this.logicalHeight);
    }
  }

  clientToLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return { x: 0, y: 0 };
    }
    return {
      x: ((clientX - rect.left) / rect.width) * this.logicalWidth,
      y: ((clientY - rect.top) / rect.height) * this.logicalHeight,
    };
  }

  destroy() {
    window.removeEventListener('resize', this._handleResize);
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
  }
}
