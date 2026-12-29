import { GAME_CONFIG } from '../config.js';

export class GameLoop {
  constructor({ update, render, maxDeltaSeconds = GAME_CONFIG.maxDeltaSeconds } = {}) {
    this.update = typeof update === 'function' ? update : () => {};
    this.render = typeof render === 'function' ? render : () => {};
    this.maxDeltaSeconds = maxDeltaSeconds;

    this.isRunning = false;
    this.isPaused = false;
    this.elapsedTime = 0;
    this.fps = 60;

    this._rafId = null;
    this._lastTimestamp = 0;
    this._tick = this._tick.bind(this);
    this._handleVisibilityChange = this._handleVisibilityChange.bind(this);
  }

  start() {
    if (this.isRunning) {
      return;
    }
    this.isRunning = true;
    this._lastTimestamp = performance.now();
    document.addEventListener('visibilitychange', this._handleVisibilityChange);
    this._rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    if (!this.isRunning) {
      return;
    }
    this.isRunning = false;
    document.removeEventListener('visibilitychange', this._handleVisibilityChange);
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  setPaused(paused) {
    this.isPaused = Boolean(paused);
    if (!this.isPaused) {
      this._lastTimestamp = performance.now();
    }
  }

  _handleVisibilityChange() {
    if (!document.hidden) {
      this._lastTimestamp = performance.now();
    }
  }

  _tick(timestamp) {
    if (!this.isRunning) {
      return;
    }

    const rawDelta = Math.max(0, (timestamp - this._lastTimestamp) / 1000);
    this._lastTimestamp = timestamp;

    if (rawDelta > 0) {
      const instantFps = 1 / rawDelta;
      this.fps = this.fps * 0.9 + Math.min(instantFps, 240) * 0.1;
    }

    const dt = Math.min(rawDelta, this.maxDeltaSeconds);

    if (!this.isPaused) {
      this.elapsedTime += dt;
      this.update(dt, this.elapsedTime);
    }

    this.render(dt, this.elapsedTime, this.fps);
    this._rafId = requestAnimationFrame(this._tick);
  }
}
