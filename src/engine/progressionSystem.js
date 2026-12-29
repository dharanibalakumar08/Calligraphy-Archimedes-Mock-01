import { LEVELS_MANIFEST } from '../config.js';

const STORAGE_KEY = 'calligraphy_archimedes_progress_v1';

const LEVEL_PAR_TIMES = {
  1: 25,
  2: 45,
  3: 45,
  4: 55,
  5: 75,
};

export class ProgressionSystem {
  constructor() {
    this.unlockedCount = 1;
    this.records = {}; // { [levelId]: { score, seals, bestTime, blotted } }
    this.lastSummary = null;
    this.load();
  }

  isUnlocked(levelIndex) {
    return levelIndex < this.unlockedCount;
  }

  getRecord(levelId) {
    return this.records[levelId] ?? null;
  }

  getTotalScore() {
    return Object.values(this.records).reduce((sum, r) => sum + (r.score || 0), 0);
  }

  getTotalSeals() {
    return Object.values(this.records).reduce((sum, r) => sum + (r.seals || 0), 0);
  }

  recordCompletion(levelId, { timeSeconds = 30, blotted = 0 } = {}) {
    const par = LEVEL_PAR_TIMES[levelId] ?? 45;
    const baseScore = 1000;
    const speedBonus = Math.max(0, Math.round((par - timeSeconds) * 18));
    const purityBonus = Math.max(0, 500 - blotted * 75);
    const score = baseScore + speedBonus + purityBonus;

    let seals = 1;
    if (score >= 1650 && blotted === 0) {
      seals = 3;
    } else if (score >= 1300) {
      seals = 2;
    }

    const prev = this.records[levelId];
    if (!prev || score > prev.score) {
      this.records[levelId] = {
        score,
        seals,
        bestTime: Number(timeSeconds.toFixed(1)),
        blotted,
      };
    }

    if (levelId >= this.unlockedCount && this.unlockedCount < LEVELS_MANIFEST.length) {
      this.unlockedCount = Math.min(LEVELS_MANIFEST.length, levelId + 1);
    }

    this.lastSummary = {
      levelId,
      score,
      seals,
      timeSeconds: Number(timeSeconds.toFixed(1)),
      blotted,
      totalScore: this.getTotalScore(),
    };

    this.save();
    return this.lastSummary;
  }

  resetProgress() {
    this.unlockedCount = 1;
    this.records = {};
    this.lastSummary = null;
    this.save();
  }

  save() {
    try {
      const payload = {
        unlockedCount: this.unlockedCount,
        records: this.records,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw);
      if (typeof parsed.unlockedCount === 'number') {
        this.unlockedCount = Math.max(
          1,
          Math.min(LEVELS_MANIFEST.length, parsed.unlockedCount)
        );
      }
      if (parsed.records && typeof parsed.records === 'object') {
        this.records = parsed.records;
      }
    } catch {
      // Ignore malformed storage
    }
  }
}
