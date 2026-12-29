export class InkHazard {
  constructor({
    id,
    x,
    y,
    radius = 30,
    moveAxis = 'y', // 'x' | 'y' | 'none'
    moveRange = 0,
    moveSpeed = 1.4,
    phase = 0,
    seed = 1,
  }) {
    this.id = id;
    this.originX = x;
    this.originY = y;
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.moveAxis = moveAxis;
    this.moveRange = moveRange;
    this.moveSpeed = moveSpeed;
    this.phase = phase;
    this.seed = seed;
    this.pulse = 0;
  }

  update(dt) {
    this.phase += dt * this.moveSpeed;
    this.pulse += dt * 3.0;
    const offset = Math.sin(this.phase) * this.moveRange;
    this.x = this.originX + (this.moveAxis === 'x' ? offset : 0);
    this.y = this.originY + (this.moveAxis === 'y' ? offset : 0);
  }
}

export class InkHazardSystem {
  constructor() {
    this.hazards = [];
    this.splashes = [];
    this.drips = [];
    this.contaminatedCount = 0;
    this._dripTimer = 0;
  }

  reset(hazardConfigs = []) {
    this.hazards = hazardConfigs.map((cfg) => new InkHazard(cfg));
    this.splashes = [];
    this.drips = [];
    this.contaminatedCount = 0;
    this._dripTimer = 0;
  }

  update(dt, waterSystem) {
    this._dripTimer += dt;
    for (const h of this.hazards) {
      h.update(dt);
      if (this._dripTimer > 0.16 && this.drips.length < 32) {
        this.drips.push({
          x: h.x + (Math.random() - 0.5) * h.radius * 0.9,
          y: h.y + h.radius * 0.4,
          vy: 28 + Math.random() * 24,
          radius: 2 + Math.random() * 2.5,
          life: 0.65,
          maxLife: 0.65,
        });
      }
    }
    if (this._dripTimer > 0.16) {
      this._dripTimer = 0;
    }

    for (let i = this.drips.length - 1; i >= 0; i -= 1) {
      const d = this.drips[i];
      d.life -= dt;
      d.y += d.vy * dt;
      if (d.life <= 0) {
        this.drips.splice(i, 1);
      }
    }

    // Update splash rings
    for (let i = this.splashes.length - 1; i >= 0; i -= 1) {
      const s = this.splashes[i];
      s.life -= dt;
      s.radius += dt * 42;
      if (s.life <= 0) {
        this.splashes.splice(i, 1);
      }
    }

    if (this.hazards.length === 0) {
      return;
    }

    for (const p of waterSystem.parcels) {
      if (p.state === 'contaminated' || p.state === 'collected') {
        continue;
      }
      for (const h of this.hazards) {
        const dx = p.x - h.x;
        const dy = p.y - h.y;
        const hitDist = h.radius * 0.92 + p.radius * 0.85;
        if (dx * dx + dy * dy <= hitDist * hitDist) {
          p.state = 'contaminated';
          p.capturedBy = null;
          this.contaminatedCount += 1;
          this.splashes.push({
            x: p.x,
            y: p.y,
            radius: p.radius,
            life: 0.45,
            maxLife: 0.45,
          });
          break;
        }
      }
    }
    return;
  }

  checkFailure(waterSystem) {
    if (this.hazards.length === 0) {
      return null;
    }
    const cisterns = waterSystem.reservoirs.filter((r) => r.type === 'cistern');
    const totalTarget = cisterns.reduce((sum, c) => sum + c.targetCount, 0);
    const viableParcels = waterSystem.parcels.filter(
      (p) => p.state !== 'contaminated'
    ).length;

    if (viableParcels < totalTarget) {
      return `Only ${viableParcels} clean water parcels remain, but ${totalTarget} are needed.`;
    }
    return null;
  }
}
