import { drawInkBlot } from './calligraphyRenderer.js';

export function drawInkHazards(ctx, inkHazardSystem) {
  for (const h of inkHazardSystem.hazards) {
    ctx.save();

    // Subtle dotted patrol guide so players can time lifts fairly
    if (h.moveRange > 0 && h.moveAxis !== 'none') {
      ctx.strokeStyle = 'rgba(18, 15, 18, 0.22)';
      ctx.setLineDash([4, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (h.moveAxis === 'y') {
        ctx.moveTo(h.originX, h.originY - h.moveRange);
        ctx.lineTo(h.originX, h.originY + h.moveRange);
      } else {
        ctx.moveTo(h.originX - h.moveRange, h.originY);
        ctx.lineTo(h.originX + h.moveRange, h.originY);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Outer ink-bleed warning halo
    const pulseR = h.radius + 5 + Math.sin(h.pulse) * 2.5;
    ctx.fillStyle = 'rgba(18, 15, 18, 0.16)';
    ctx.beginPath();
    ctx.arc(h.x, h.y, pulseR, 0, Math.PI * 2);
    ctx.fill();

    // Organic blotting-ink core
    drawInkBlot(ctx, h.x, h.y, h.radius, h.seed);

    // Subtle glossy wet-ink sheen
    ctx.fillStyle = 'rgba(255, 248, 232, 0.18)';
    ctx.beginPath();
    ctx.arc(h.x - h.radius * 0.28, h.y - h.radius * 0.28, h.radius * 0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Flowing ink drip trails
  for (const d of inkHazardSystem.drips ?? []) {
    const alpha = Math.max(0, d.life / d.maxLife);
    ctx.save();
    ctx.fillStyle = `rgba(18, 15, 18, ${alpha * 0.55})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Contamination splash rings
  for (const s of inkHazardSystem.splashes) {
    const alpha = Math.max(0, s.life / s.maxLife);
    ctx.save();
    ctx.strokeStyle = `rgba(18, 15, 18, ${alpha * 0.7})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
