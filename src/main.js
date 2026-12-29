import { GAME_CONFIG, PALETTE } from './config.js';

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('Could not find #game-canvas element.');
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D rendering context is unavailable.');
  }

  canvas.width = GAME_CONFIG.logicalWidth;
  canvas.height = GAME_CONFIG.logicalHeight;

  ctx.fillStyle = PALETTE.parchmentLight;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = PALETTE.inkSoft;
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

  ctx.fillStyle = PALETTE.inkDark;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'italic 48px Georgia, "Times New Roman", serif';
  ctx.fillText(GAME_CONFIG.title, canvas.width / 2, canvas.height / 2 - 18);

  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '20px Georgia, "Times New Roman", serif';
  ctx.fillText(GAME_CONFIG.subtitle, canvas.width / 2, canvas.height / 2 + 28);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
