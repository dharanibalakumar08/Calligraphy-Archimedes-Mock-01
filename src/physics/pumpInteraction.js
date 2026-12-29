export class PumpInteractionSystem {
  constructor(options = {}) {
    this.capturePadding = options.capturePadding ?? 28;
    this.suctionStrength = options.suctionStrength ?? 260;
    this.dischargeSpeed = options.dischargeSpeed ?? 145;
    this.maxParcelsPerScrew = options.maxParcelsPerScrew ?? 14;
  }

  update(dt, waterSystem, screws) {
    const screwCounts = new Map();
    for (const screw of screws) {
      screwCounts.set(screw, 0);
    }

    // Count currently captured parcels per screw
    for (const p of waterSystem.parcels) {
      if (p.state === 'captured' && p.capturedBy) {
        screwCounts.set(p.capturedBy, (screwCounts.get(p.capturedBy) ?? 0) + 1);
      }
    }

    for (const p of waterSystem.parcels) {
      if (p.state === 'contaminated') {
        continue;
      }

      if (p.state === 'captured' && p.capturedBy) {
        this._updateCapturedParcel(dt, p, p.capturedBy);
        continue;
      }

      // Allow free parcels to be drawn into an active intake (CW) or discharge (CCW reverse)
      if (p.state === 'free') {
        for (const screw of screws) {
          const isForward = screw.spinVelocity > 0.3;
          const isReverse = screw.spinVelocity < -0.3;
          if (!isForward && !isReverse) {
            continue;
          }
          const currentCount = screwCounts.get(screw) ?? 0;
          if (currentCount >= this.maxParcelsPerScrew) {
            continue;
          }

          const { intake, discharge } = screw.getEndpoints();
          const mouth = isForward ? intake : discharge;
          const dx = mouth.x - p.x;
          const dy = mouth.y - p.y;
          const dist = Math.hypot(dx, dy);
          const suctionRadius = Math.max(
            screw.radius + this.capturePadding + 24,
            screw.entryZoneRadius ?? 96
          );
          const captureRadius = screw.captureRadius ?? screw.radius + 22;

          if (dist < captureRadius) {
            p.state = 'captured';
            p.capturedBy = screw;
            p.screwT = isForward ? 0.04 : 0.96;
            p.vx = 0;
            p.vy = 0;
            screwCounts.set(screw, currentCount + 1);
            break;
          } else if (dist < suctionRadius && dist > 0.001) {
            // Smooth, reliable guiding velocity toward the pump entrance
            // that overcomes gravity and prevents balls from bouncing away
            const proximity = 1 - dist / suctionRadius;
            const targetSpeed = 140 + proximity * (screw.guidingForce ?? 260);
            const targetVx = (dx / dist) * targetSpeed;
            const targetVy = (dy / dist) * targetSpeed;
            const blend = Math.min(1, dt * (5.5 + proximity * 7));
            p.vx += (targetVx - p.vx) * blend;
            p.vy += (targetVy - p.vy) * blend;
          }
        }
      }
    }
  }

  _updateCapturedParcel(dt, parcel, screw) {
    // Advance along screw axis proportional to helical rotation & thermal lift
    const turns = Math.max(1, screw.turns);
    const liftRate =
      (screw.spinVelocity / (Math.PI * 2 * turns)) * (parcel.liftScale ?? 1);

    // Subtle gravity back-slip when crank is idle on an inclined screw
    const slopeSin = -screw.dirY; // positive when pointing upward
    const slip = Math.abs(screw.spinVelocity) < 0.25 ? Math.max(0, slopeSin) * 0.045 : 0;

    parcel.screwT += (liftRate - slip) * dt;

    if (parcel.screwT >= 1.0) {
      // Eject cleanly from the discharge spout with thermal lift scaling
      const { discharge, dir } = screw.getEndpoints();
      const baseDischarge = screw.dischargeSpeed ?? this.dischargeSpeed;
      const spinFactor = screw.dischargeSpinFactor ?? 14;
      const baseSpeed = baseDischarge + Math.max(0, screw.spinVelocity) * spinFactor;
      const speed = baseSpeed * (parcel.liftScale ?? 1);
      parcel.state = 'free';
      parcel.capturedBy = null;
      parcel.x = discharge.x + dir.x * 10;
      parcel.y = discharge.y + dir.y * 10;
      parcel.vx = dir.x * speed + (Math.random() - 0.5) * 14;
      parcel.vy = dir.y * speed - 24 * (parcel.liftScale ?? 1);
      return;
    }

    if (parcel.screwT <= 0.0) {
      // Release back at the intake
      const { intake, dir } = screw.getEndpoints();
      parcel.state = 'free';
      parcel.capturedBy = null;
      parcel.x = intake.x - dir.x * 8;
      parcel.y = intake.y - dir.y * 8;
      parcel.vx = -dir.x * 40;
      parcel.vy = -dir.y * 40;
      return;
    }

    // Ride visually inside the helical pocket
    const helixAngle = parcel.screwT * Math.PI * 2 * turns - screw.spinPhase;
    const lateral = Math.sin(helixAngle) * (screw.radius - parcel.radius - 3);
    const pos = screw.pointAt(parcel.screwT, lateral);
    parcel.x = pos.x;
    parcel.y = pos.y;
  }

  isLevelComplete(waterSystem) {
    const cisterns = waterSystem.reservoirs.filter((r) => r.type === 'cistern');
    if (cisterns.length === 0) {
      return false;
    }
    return cisterns.every((c) => c.collectedCount >= c.targetCount);
  }
}
