import { PALETTE } from '../config.js';

export function drawArchimedesScrew(ctx, screw, thermalPreview = null) {
  const { x, y, length, radius, turns, angle, spinPhase, selected } = screw;
  const half = length / 2;
  const samples = Math.max(80, Math.round(turns * 24));

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Subtle selection aura
  if (selected) {
    ctx.strokeStyle = 'rgba(158, 42, 32, 0.22)';
    ctx.lineWidth = 8;
    ctx.strokeRect(-half - 4, -radius - 4, length + 8, radius * 2 + 8);
  }

  // Translucent barrel interior wash
  const barrelGrad = ctx.createLinearGradient(0, -radius, 0, radius);
  barrelGrad.addColorStop(0, 'rgba(246, 237, 217, 0.55)');
  barrelGrad.addColorStop(0.5, 'rgba(234, 218, 185, 0.25)');
  barrelGrad.addColorStop(1, 'rgba(138, 108, 72, 0.28)');
  ctx.fillStyle = barrelGrad;
  ctx.fillRect(-half, -radius, length, radius * 2);

  // Back-side helical calligraphy flights (behind central shaft)
  ctx.lineCap = 'round';
  for (let i = 1; i <= samples; i += 1) {
    const t0 = (i - 1) / samples;
    const t1 = i / samples;
    const a0 = t0 * Math.PI * 2 * turns - spinPhase;
    const a1 = t1 * Math.PI * 2 * turns - spinPhase;
    const depth = Math.cos((a0 + a1) * 0.5);

    if (depth < 0) {
      const x0 = -half + t0 * length;
      const y0 = Math.sin(a0) * (radius - 4);
      const x1 = -half + t1 * length;
      const y1 = Math.sin(a1) * (radius - 4);

      ctx.strokeStyle = 'rgba(74, 63, 53, 0.34)';
      ctx.lineWidth = 2.6 + (1 + depth) * 1.4;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
  }

  // Central ink-drawn axle shaft
  ctx.strokeStyle = PALETTE.inkSoft;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-half - 10, 0);
  ctx.lineTo(half + 14, 0);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(246, 237, 217, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-half - 8, -1.2);
  ctx.lineTo(half + 12, -1.2);
  ctx.stroke();

  // Front-side helical calligraphy flights (rich dark ink strokes)
  for (let i = 1; i <= samples; i += 1) {
    const t0 = (i - 1) / samples;
    const t1 = i / samples;
    const a0 = t0 * Math.PI * 2 * turns - spinPhase;
    const a1 = t1 * Math.PI * 2 * turns - spinPhase;
    const depth = Math.cos((a0 + a1) * 0.5);

    if (depth >= 0) {
      const x0 = -half + t0 * length;
      const y0 = Math.sin(a0) * (radius - 4);
      const x1 = -half + t1 * length;
      const y1 = Math.sin(a1) * (radius - 4);

      ctx.strokeStyle = PALETTE.inkDark;
      ctx.lineWidth = 3.2 + depth * 3.2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
  }

  // Outer cylinder ink rails
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-half, -radius);
  ctx.lineTo(half, -radius);
  ctx.moveTo(-half, radius);
  ctx.lineTo(half, radius);
  ctx.stroke();

  // Intake collar (left / lower end)
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(-half, 0, 7, radius, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Discharge spout collar (right / upper end)
  ctx.fillStyle = 'rgba(158, 42, 32, 0.14)';
  ctx.beginPath();
  ctx.ellipse(half, 0, 7, radius, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = selected ? PALETTE.vermilion : PALETTE.inkDark;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Rotating hand-crank wheel at discharge axle
  const crankX = half + 18;
  const crankY = Math.sin(spinPhase) * 14;
  ctx.strokeStyle = PALETTE.vermilion;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(half + 12, 0);
  ctx.lineTo(crankX, crankY);
  ctx.stroke();

  ctx.fillStyle = PALETTE.vermilion;
  ctx.beginPath();
  ctx.arc(crankX, crankY, 5, 0, Math.PI * 2);
  ctx.fill();

  // Central pivot brass/vermilion medallion
  ctx.fillStyle = PALETTE.parchmentLight;
  ctx.strokeStyle = selected ? PALETTE.vermilion : PALETTE.inkDark;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = selected ? PALETTE.vermilion : PALETTE.inkDark;
  ctx.beginPath();
  ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Visible intake entry zone (gentle funnel glow)
  const entryR = screw.entryZoneRadius ?? 96;
  const { intake } = screw.getEndpoints();
  ctx.save();
  const isSpinningForward = screw.spinVelocity > 0.3;
  const entryGrad = ctx.createRadialGradient(
    intake.x,
    intake.y,
    screw.radius * 0.4,
    intake.x,
    intake.y,
    entryR
  );
  entryGrad.addColorStop(
    0,
    isSpinningForward ? 'rgba(87, 160, 184, 0.28)' : 'rgba(87, 160, 184, 0.14)'
  );
  entryGrad.addColorStop(1, 'rgba(87, 160, 184, 0)');
  ctx.fillStyle = entryGrad;
  ctx.beginPath();
  ctx.arc(intake.x, intake.y, entryR, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isSpinningForward
    ? 'rgba(46, 111, 142, 0.7)'
    : 'rgba(46, 111, 142, 0.32)';
  ctx.setLineDash([5, 5]);
  ctx.lineWidth = isSpinningForward ? 2.2 : 1.5;
  ctx.beginPath();
  ctx.arc(intake.x, intake.y, screw.captureRadius ?? screw.radius + 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Animated inward flow indicator when spinning forward
  if (isSpinningForward) {
    const pulse = (screw.spinPhase * 0.6) % 1;
    const ringR = (screw.captureRadius ?? 50) + (1 - pulse) * 34;
    ctx.strokeStyle = `rgba(46, 111, 142, ${pulse * 0.5})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(intake.x, intake.y, ringR, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Alignment & trajectory guide for selected screw
  if (selected) {
    const { discharge, dir } = screw.getEndpoints();
    const gravityScale = thermalPreview?.gravityScale ?? 1;
    const liftScale = thermalPreview?.liftScale ?? 1;
    ctx.save();
    ctx.strokeStyle = 'rgba(158, 42, 32, 0.34)';
    ctx.setLineDash([4, 5]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const speed = (155 + Math.max(0, screw.spinVelocity) * 14) * liftScale;
    let px = discharge.x + dir.x * 10;
    let py = discharge.y + dir.y * 10;
    let vx = dir.x * speed;
    let vy = dir.y * speed - 24 * liftScale;
    ctx.moveTo(px, py);
    for (let i = 0; i < 14; i += 1) {
      const step = 0.045;
      vy += 520 * gravityScale * step;
      px += vx * step;
      py += vy * step;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    if (screw.canTilt) {
      ctx.fillStyle = 'rgba(74, 63, 53, 0.78)';
      ctx.font = 'italic 12px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(
        `${screw.getTiltDegrees()}° · ${screw.getDirectionLabel()}`,
        screw.x,
        screw.y + screw.radius + 14
      );
    }
    ctx.restore();
  }
}
