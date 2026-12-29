import { PALETTE } from '../config.js';

export function drawInkStroke(ctx, points, options = {}) {
  if (!points || points.length < 2) {
    return;
  }

  const {
    color = PALETTE.inkDark,
    baseWidth = 4,
    taper = true,
    alpha = 0.94,
  } = options;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;

  for (let i = 1; i < points.length; i += 1) {
    const p0 = points[i - 1];
    const p1 = points[i];
    const t = i / (points.length - 1);
    const widthFactor = taper ? Math.sin(t * Math.PI) * 0.75 + 0.25 : 1;
    ctx.lineWidth = Math.max(0.8, baseWidth * widthFactor);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawInkDivider(ctx, cx, y, halfWidth, options = {}) {
  const { color = PALETTE.inkSoft, accent = PALETTE.vermilion } = options;

  ctx.save();
  const grad = ctx.createLinearGradient(cx - halfWidth, y, cx + halfWidth, y);
  grad.addColorStop(0, 'rgba(74, 63, 53, 0)');
  grad.addColorStop(0.2, color);
  grad.addColorStop(0.5, PALETTE.inkDark);
  grad.addColorStop(0.8, color);
  grad.addColorStop(1, 'rgba(74, 63, 53, 0)');

  ctx.strokeStyle = grad;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - halfWidth, y);
  ctx.lineTo(cx + halfWidth, y);
  ctx.stroke();

  // Central vermilion diamond ornament
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(cx, y - 5);
  ctx.lineTo(cx + 6, y);
  ctx.lineTo(cx, y + 5);
  ctx.lineTo(cx - 6, y);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function drawWaxSeal(ctx, cx, cy, radius = 24, glyph = 'A') {
  ctx.save();
  ctx.translate(cx, cy);

  // Outer scalloped wax edge
  ctx.fillStyle = PALETTE.vermilion;
  ctx.beginPath();
  const lobes = 14;
  for (let i = 0; i <= lobes * 4; i += 1) {
    const angle = (i / (lobes * 4)) * Math.PI * 2;
    const r = radius + Math.sin(angle * lobes) * 1.8;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.closePath();
  ctx.fill();

  // Recessed inner ring
  ctx.strokeStyle = 'rgba(255, 232, 210, 0.42)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  // Embossed glyph
  ctx.fillStyle = '#f8e9d6';
  ctx.font = `italic bold ${Math.round(radius * 0.9)}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph, 0, 1);

  ctx.restore();
}

export function drawInkBlot(ctx, cx, cy, radius, seed = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = PALETTE.blotInk;

  ctx.beginPath();
  const steps = 36;
  for (let i = 0; i <= steps; i += 1) {
    const angle = (i / steps) * Math.PI * 2;
    const wobble =
      1 +
      0.16 * Math.sin(angle * 3 + seed * 1.7) +
      0.1 * Math.cos(angle * 5 - seed * 2.3) +
      0.06 * Math.sin(angle * 7 + seed * 0.9);
    const r = radius * wobble;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawCalligraphyButton(
  ctx,
  rect,
  label,
  isHovered,
  isAccent = false
) {
  ctx.save();

  const fill = isHovered
    ? isAccent
      ? PALETTE.vermilion
      : PALETTE.inkDark
    : isAccent
      ? 'rgba(158, 42, 32, 0.1)'
      : 'rgba(234, 218, 185, 0.72)';

  const stroke = isAccent ? PALETTE.vermilion : PALETTE.inkDark;

  ctx.fillStyle = fill;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

  // Outer hand-inked border
  ctx.strokeStyle = stroke;
  ctx.lineWidth = isHovered ? 2.4 : 1.8;
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

  // Inner hairline border
  ctx.strokeStyle = isHovered
    ? 'rgba(246, 237, 217, 0.45)'
    : 'rgba(74, 63, 53, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(rect.x + 4, rect.y + 4, rect.w - 8, rect.h - 8);

  // Label
  const fontSize = rect.h <= 36 ? 14 : 20;
  ctx.fillStyle = isHovered
    ? PALETTE.parchmentLight
    : isAccent
      ? PALETTE.vermilion
      : PALETTE.inkDark;
  ctx.font = `italic ${fontSize}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);

  ctx.restore();
}

export function drawCalligraphyText(ctx, text, x, y, options = {}) {
  const {
    font = 'italic 48px Georgia, "Times New Roman", serif',
    color = PALETTE.inkDark,
    align = 'center',
    baseline = 'middle',
  } = options;

  ctx.save();
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;

  // Subtle parchment ink-bleed halo
  ctx.fillStyle = 'rgba(27, 23, 20, 0.12)';
  ctx.fillText(text, x + 1.5, y + 1.5);

  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}
