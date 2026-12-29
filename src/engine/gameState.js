import { LEVELS_MANIFEST } from '../config.js';

export const GAME_STATES = Object.freeze({
  TITLE: 'TITLE',
  LEVEL_SELECT: 'LEVEL_SELECT',
  TUTORIAL: 'TUTORIAL',
  SETTINGS: 'SETTINGS',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_FAILED: 'LEVEL_FAILED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_COMPLETE: 'GAME_COMPLETE',
});

export class GameStateManager {
  constructor() {
    this.currentState = GAME_STATES.TITLE;
    this.previousState = null;
    this.currentLevelIndex = 0;
    this.completedLevels = new Set();
    this.failReason = '';
    this._listeners = new Set();
  }

  get currentLevel() {
    return LEVELS_MANIFEST[this.currentLevelIndex] ?? LEVELS_MANIFEST[0];
  }

  onChange(listener) {
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }

  transitionTo(nextState) {
    if (this.currentState === nextState) {
      return;
    }
    this.previousState = this.currentState;
    this.currentState = nextState;
    for (const listener of this._listeners) {
      listener(this.currentState, this.previousState, this.currentLevel);
    }
  }

  startLevel(levelIndex) {
    const clamped = Math.max(0, Math.min(LEVELS_MANIFEST.length - 1, levelIndex));
    this.currentLevelIndex = clamped;
    this.transitionTo(GAME_STATES.PLAYING);
  }

  restartLevel() {
    this.transitionTo(GAME_STATES.PLAYING);
  }

  togglePause() {
    if (this.currentState === GAME_STATES.PLAYING) {
      this.transitionTo(GAME_STATES.PAUSED);
    } else if (this.currentState === GAME_STATES.PAUSED) {
      this.transitionTo(GAME_STATES.PLAYING);
    }
  }

  failLevel(reason = 'Too many water parcels were blotted by ink.') {
    this.failReason = reason;
    this.transitionTo(GAME_STATES.LEVEL_FAILED);
  }

  completeLevel() {
    this.completedLevels.add(this.currentLevel.id);
    if (this.currentLevelIndex >= LEVELS_MANIFEST.length - 1) {
      this.transitionTo(GAME_STATES.GAME_COMPLETE);
    } else {
      this.transitionTo(GAME_STATES.LEVEL_COMPLETE);
    }
  }

  nextLevel() {
    if (this.currentLevelIndex < LEVELS_MANIFEST.length - 1) {
      this.startLevel(this.currentLevelIndex + 1);
    } else {
      this.transitionTo(GAME_STATES.TITLE);
    }
  }
}
