import { GAME_CONFIG, PALETTE } from '../config.js';

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export class ParchmentRenderer {
  constructor(
    width = GAME_CONFIG.logicalWidth,
    height = GAME_CONFIG.logicalHeight
  ) {
    this.width = width;
    this.height = height;
    this._cache = this._buildParchmentCache();
  }

  _buildParchmentCache() {
    const offscreen = document.createElement('canvas');
    offscreen.width = this.width;
    offscreen.height = this.height;
    const ctx = offscreen.getContext('2d');
    const rand = seededRandom(48151623);

    // Warm vellum base gradient
    const baseGrad = ctx.createRadialGradient(
      this.width * 0.48,
      this.height * 0.44,
      80,
      this.width * 0.5,
      this.height * 0.5,
      this.width * 0.72
    );
    baseGrad.addColorStop(0, PALETTE.parchmentLight);
    baseGrad.addColorStop(0.68, PALETTE.parchmentMid);
    baseGrad.addColorStop(1, PALETTE.parchmentShadow);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle aged parchment blotches
    for (let i = 0; i < 28; i += 1) {
      const x = rand() * this.width;
      const y = rand() * this.height;
      const r = 45 + rand() * 140;
      const stain = ctx.createRadialGradient(x, y, 0, x, y, r);
      const warm = rand() > 0.5 ? '176, 140, 92' : '138, 108, 72';
      stain.addColorStop(0, `rgba(${warm}, ${0.03 + rand() * 0.04})`);
      stain.addColorStop(1, `rgba(${warm}, 0)`);
      ctx.fillStyle = stain;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine organic paper fibers
    ctx.lineCap = 'round';
    for (let i = 0; i < 420; i += 1) {
      const x = rand() * this.width;
      const y = rand() * this.height;
      const len = 6 + rand() * 22;
      const angle = (rand() - 0.5) * Math.PI;
      ctx.strokeStyle =
        rand() > 0.5
          ? `rgba(110, 86, 56, ${0.03 + rand() * 0.04})`
          : `rgba(255, 250, 238, ${0.05 + rand() * 0.05})`;
      ctx.lineWidth = 0.6 + rand() * 0.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
      ctx.stroke();
    }

    // Subtle ink-dust & grain speckles
    for (let i = 0; i < 1200; i += 1) {
      const x = rand() * this.width;
      const y = rand() * this.height;
      const size = 0.6 + rand() * 1.3;
      ctx.fillStyle = `rgba(68, 52, 36, ${0.02 + rand() * 0.045})`;
      ctx.fillRect(x, y, size, size);
    }

    // Faint manuscript ruling lines
    ctx.strokeStyle = 'rgba(122, 96, 66, 0.08)';
    ctx.lineWidth = 1;
    for (let y = 112; y <= this.height - 84; y += 36) {
      ctx.beginPath();
      ctx.moveTo(52, y);
      ctx.lineTo(this.width - 52, y);
      ctx.stroke();
    }

    // Aged edge vignette
    const vignette = ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      this.height * 0.42,
      this.width / 2,
      this.height / 2,
      this.width * 0.66
    );
    vignette.addColorStop(0, 'rgba(60, 40, 20, 0)');
    vignette.addColorStop(1, 'rgba(60, 40, 20, 0.22)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, this.width, this.height);

    return offscreen;
  }

  drawBackground(ctx) {
    ctx.drawImage(this._cache, 0, 0, this.width, this.height);
  }

  drawManuscriptFrame(ctx) {
    const w = this.width;
    const h = this.height;

    ctx.save();
    // Outer ink frame
    ctx.strokeStyle = 'rgba(34, 27, 22, 0.62)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, w - 40, h - 40);

    // Inner hairline frame
    ctx.strokeStyle = 'rgba(74, 63, 53, 0.38)';
    ctx.lineWidth = 1;
    ctx.strokeRect(28, 28, w - 56, h - 56);

    // Ornate corner flourishes
    const corners = [
      { x: 28, y: 28, sx: 1, sy: 1 },
      { x: w - 28, y: 28, sx: -1, sy: 1 },
      { x: 28, y: h - 28, sx: 1, sy: -1 },
      { x: w - 28, y: h - 28, sx: -1, sy: -1 },
    ];

    for (const c of corners) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.sx, c.sy);

      ctx.strokeStyle = PALETTE.inkDark;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, 22);
      ctx.quadraticCurveTo(0, 0, 22, 0);
      ctx.stroke();

      ctx.strokeStyle = PALETTE.vermilion;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(6, 16);
      ctx.quadraticCurveTo(6, 6, 16, 6);
      ctx.stroke();

      ctx.fillStyle = PALETTE.vermilion;
      ctx.beginPath();
      ctx.arc(10, 10, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}
