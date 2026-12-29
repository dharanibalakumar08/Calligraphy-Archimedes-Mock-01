import { PALETTE } from '../config.js';

export function drawThermalGauge(ctx, thermalSystem, x = 1045, y = 48) {
  if (!thermalSystem.enabled) {
    return;
  }

  const w = 180;
  const h = 16;
  const ratio =
    (thermalSystem.temperature - thermalSystem.minTemp) /
    Math.max(1, thermalSystem.maxTemp - thermalSystem.minTemp);

  ctx.save();

  // Label
  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = 'italic 15px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`Thermal: ${Math.round(thermalSystem.temperature)}°C`, x, y - 4);

  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '12px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'right';
  ctx.fillText('Q Cool · E Warm', x + w, y - 4);

  // Bar background
  ctx.fillStyle = 'rgba(234, 218, 185, 0.85)';
  ctx.fillRect(x, y, w, h);

  // Thermal gradient fill
  const fillW = Math.max(4, w * ratio);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#24587a');
  grad.addColorStop(0.25, PALETTE.waterWarm);
  grad.addColorStop(0.65, '#c97832');
  grad.addColorStop(1, PALETTE.vermilion);

  ctx.fillStyle = grad;
  ctx.fillRect(x + 2, y + 2, Math.max(0, fillW - 4), h - 4);

  // Neutral 20°C tick mark
  const neutralRatio =
    (thermalSystem.neutralTemp - thermalSystem.minTemp) /
    Math.max(1, thermalSystem.maxTemp - thermalSystem.minTemp);
  const tickX = x + w * neutralRatio;
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(tickX, y - 2);
  ctx.lineTo(tickX, y + h + 2);
  ctx.stroke();

  // Outer ink border
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x, y, w, h);

  ctx.restore();
}
