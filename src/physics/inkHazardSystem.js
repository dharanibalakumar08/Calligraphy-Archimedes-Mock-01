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
    this.contaminatedCount = 0;
  }

  reset(hazardConfigs = []) {
    this.hazards = hazardConfigs.map((cfg) => new InkHazard(cfg));
    this.splashes = [];
    this.contaminatedCount = 0;
  }

  update(dt, waterSystem) {
    for (const h of this.hazards) {
      h.update(dt);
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
  }
}
