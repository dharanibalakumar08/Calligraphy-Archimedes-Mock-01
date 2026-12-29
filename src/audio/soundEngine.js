const SETTINGS_KEY = 'calligraphy_archimedes_settings_v1';

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = 0.35;
    this._loadSettings();
  }

  _ensureContext() {
    if (this.muted) {
      return null;
    }
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    this._saveSettings();
    return this.muted;
  }

  _tone(freq, duration, type = 'sine', gainScale = 0.4, endFreq = null) {
    const ctx = this._ensureContext();
    if (!ctx) {
      return;
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(this.volume * gainScale, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this._tone(520, 0.06, 'triangle', 0.25, 380);
  }

  playWaterDrop() {
    this._tone(420, 0.09, 'sine', 0.22, 680);
  }

  playBlot() {
    this._tone(160, 0.16, 'sawtooth', 0.22, 75);
  }

  playVictory() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => {
      setTimeout(() => this._tone(n, 0.28, 'sine', 0.3), i * 85);
    });
  }

  playFail() {
    this._tone(310, 0.24, 'triangle', 0.3, 185);
  }

  _saveSettings() {
    try {
      window.localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ muted: this.muted, volume: this.volume })
      );
    } catch {
      // Ignore storage errors
    }
  }

  _loadSettings() {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw);
      if (typeof parsed.muted === 'boolean') {
        this.muted = parsed.muted;
      }
      if (typeof parsed.volume === 'number') {
        this.volume = Math.max(0, Math.min(1, parsed.volume));
      }
    } catch {
      // Ignore malformed settings
    }
  }
}
