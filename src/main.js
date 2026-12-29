import { GAME_CONFIG, PALETTE } from './config.js';
import { CanvasEngine } from './engine/canvasEngine.js';
import { GameLoop } from './engine/gameLoop.js';

function drawArchimedesWatermark(ctx, cx, cy, angle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.strokeStyle = 'rgba(74, 63, 53, 0.14)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();

  const turns = 3.2;
  const steps = 160;
  for (let i = 0; i <= steps; i += 1) {
    const t = (i / steps) * Math.PI * 2 * turns;
    const r = 6 + 9.5 * t;
    const x = Math.cos(t) * r;
    const y = Math.sin(t) * r;
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }

  ctx.stroke();
  ctx.restore();
}

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const engine = new CanvasEngine(canvas);

  const state = {
    spiralAngle: 0,
  };

  const loop = new GameLoop({
    update(dt) {
      state.spiralAngle += dt * 0.35;
    },
    render(_dt, elapsed, fps) {
      engine.beginFrame(PALETTE.parchmentLight);
      const { ctx, logicalWidth: w, logicalHeight: h } = engine;

      // Subtle animated watermark demonstrating live 60fps loop
      drawArchimedesWatermark(ctx, w / 2, h / 2, state.spiralAngle);

      // Manuscript border
      ctx.strokeStyle = PALETTE.inkSoft;
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 24, w - 48, h - 48);

      // Title
      ctx.fillStyle = PALETTE.inkDark;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'italic 52px Georgia, "Times New Roman", serif';
      ctx.fillText(GAME_CONFIG.title, w / 2, h / 2 - 20);

      ctx.fillStyle = PALETTE.inkSoft;
      ctx.font = '20px Georgia, "Times New Roman", serif';
      ctx.fillText(GAME_CONFIG.subtitle, w / 2, h / 2 + 28);

      // Engine status footer
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.font = '13px Georgia, "Times New Roman", serif';
      ctx.fillStyle = 'rgba(74, 63, 53, 0.7)';
      ctx.fillText(
        `${w}×${h} · ${Math.round(fps)} FPS · ${elapsed.toFixed(1)}s`,
        w - 36,
        h - 34
      );
    },
  });

  loop.start();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
