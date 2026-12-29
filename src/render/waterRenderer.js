import { PALETTE } from '../config.js';

export function drawReservoir(ctx, reservoir) {
  const { x, y, w, h, wallThickness: wt, visualFill, wavePhase, type, label } =
    reservoir;

  ctx.save();

  // Subtle parchment recess inside basin
  ctx.fillStyle = 'rgba(138, 114, 82, 0.14)';
  ctx.fillRect(x + wt, y + 4, w - wt * 2, h - wt - 4);

  // Animated water body wash inside basin
  if (visualFill > 0.01) {
    const innerH = h - wt - 6;
    const fillH = Math.max(8, innerH * visualFill);
    const surfaceY = y + h - wt - fillH;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + wt, y + h - wt);
    ctx.lineTo(x + wt, surfaceY);

    const segments = 16;
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      const wx = x + wt + t * (w - wt * 2);
      const wy = surfaceY + Math.sin(wavePhase + t * Math.PI * 3) * 2.4;
      ctx.lineTo(wx, wy);
    }

    ctx.lineTo(x + w - wt, y + h - wt);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, surfaceY, 0, y + h - wt);
    grad.addColorStop(0, 'rgba(87, 160, 184, 0.42)');
    grad.addColorStop(1, 'rgba(46, 111, 142, 0.62)');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  }

  // Target fill line for upper cistern
  if (type === 'cistern') {
    const targetY = y + 20;
    ctx.strokeStyle = 'rgba(158, 42, 32, 0.55)';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + wt + 4, targetY);
    ctx.lineTo(x + w - wt - 4, targetY);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Hand-drawn open-top ink basin walls (U-shape)
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = wt;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x + wt / 2, y + 4);
  ctx.lineTo(x + wt / 2, y + h - wt / 2);
  ctx.lineTo(x + w - wt / 2, y + h - wt / 2);
  ctx.lineTo(x + w - wt / 2, y + 4);
  ctx.stroke();

  // Inner ink accent line
  ctx.strokeStyle = 'rgba(246, 237, 217, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + wt / 2, y + 8);
  ctx.lineTo(x + wt / 2, y + h - wt / 2);
  ctx.lineTo(x + w - wt / 2, y + h - wt / 2);
  ctx.lineTo(x + w - wt / 2, y + 8);
  ctx.stroke();

  // Label & cistern counter
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = 'italic 16px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const titleText =
    type === 'cistern'
      ? `${label || 'Upper Cistern'} (${reservoir.collectedCount}/${reservoir.targetCount})`
      : label || 'Lower Reservoir';
  ctx.fillText(titleText, x + w / 2, y + h + 8);

  ctx.restore();
}

export function drawWaterParcel(ctx, parcel) {
  if (parcel.state === 'contaminated') {
    return;
  }

  ctx.save();
  const { x, y, radius } = parcel;

  // Watercolor droplet body tinted by thermal state
  const temp = parcel.temperature ?? 20;
  const isWarm = temp > 26;
  const isCool = temp < 14;

  const grad = ctx.createRadialGradient(
    x - radius * 0.3,
    y - radius * 0.3,
    radius * 0.15,
    x,
    y,
    radius
  );
  if (isWarm) {
    grad.addColorStop(0, '#e8f4ef');
    grad.addColorStop(0.55, '#68b4b0');
    grad.addColorStop(1, '#397c85');
  } else if (isCool) {
    grad.addColorStop(0, '#b8d7f2');
    grad.addColorStop(0.55, '#3b6d9c');
    grad.addColorStop(1, '#1d4368');
  } else {
    grad.addColorStop(0, PALETTE.waterHighlight);
    grad.addColorStop(0.55, PALETTE.waterWarm);
    grad.addColorStop(1, PALETTE.waterCool);
  }

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  // Delicate ink contour
  ctx.strokeStyle = 'rgba(27, 23, 20, 0.45)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Specular glint
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.beginPath();
  ctx.arc(x - radius * 0.3, y - radius * 0.32, radius * 0.24, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawObstacle(ctx, obs) {
  ctx.save();
  ctx.fillStyle = 'rgba(54, 44, 36, 0.85)';
  ctx.fillRect(obs.x, obs.y, obs.w, obs.h);

  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 2;
  ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);

  ctx.strokeStyle = 'rgba(246, 237, 217, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(obs.x + 3, obs.y + 3, Math.max(0, obs.w - 6), Math.max(0, obs.h - 6));
  ctx.restore();
}

export function drawChannel(ctx, ch) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = ch.thickness;
  ctx.beginPath();
  ctx.moveTo(ch.x1, ch.y1);
  ctx.lineTo(ch.x2, ch.y2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(246, 237, 217, 0.45)';
  ctx.lineWidth = Math.max(1.5, ch.thickness * 0.25);
  ctx.beginPath();
  ctx.moveTo(ch.x1, ch.y1);
  ctx.lineTo(ch.x2, ch.y2);
  ctx.stroke();
  ctx.restore();
}

export function drawWaterGate(ctx, gate) {
  ctx.save();
  if (gate.isOpen) {
    ctx.strokeStyle = 'rgba(74, 63, 53, 0.45)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.6;
    ctx.strokeRect(gate.x, gate.y, gate.w, gate.h);
    ctx.setLineDash([]);
  } else {
    ctx.fillStyle =
      gate.maxParcelRadius !== null
        ? 'rgba(46, 111, 142, 0.35)'
        : 'rgba(158, 42, 32, 0.72)';
    ctx.fillRect(gate.x, gate.y, gate.w, gate.h);
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 2;
    ctx.strokeRect(gate.x, gate.y, gate.w, gate.h);
  }
  ctx.restore();
}

export function drawWaterSystem(ctx, waterSystem) {
  for (const ch of waterSystem.channels ?? []) {
    drawChannel(ctx, ch);
  }
  for (const obs of waterSystem.obstacles ?? []) {
    drawObstacle(ctx, obs);
  }
  for (const gate of waterSystem.gates ?? []) {
    drawWaterGate(ctx, gate);
  }
  for (const reservoir of waterSystem.reservoirs) {
    drawReservoir(ctx, reservoir);
  }
  for (const parcel of waterSystem.parcels) {
    drawWaterParcel(ctx, parcel);
  }
}
