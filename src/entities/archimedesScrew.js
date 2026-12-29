export class ArchimedesScrew {
  constructor({
    id = 'screw-1',
    x = 640,
    y = 400,
    length = 420,
    radius = 28,
    turns = 5,
    angle = -0.52,
    minAngle = -1.15,
    maxAngle = -0.15,
    canTilt = true,
    maxSpinSpeed = 9.5,
    entryZoneRadius = 96,
    captureRadius = null,
    guidingForce = 380,
    dischargeSpeed = null,
    dischargeSpinFactor = 14,
  } = {}) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.length = length;
    this.radius = radius;
    this.turns = turns;
    this.angle = angle;
    this.minAngle = minAngle;
    this.maxAngle = maxAngle;
    this.canTilt = canTilt;

    this.spinPhase = 0;
    this.spinVelocity = 0;
    this.maxSpinSpeed = maxSpinSpeed;
    this.spinAccel = 34;
    this.spinDamping = 3.2;
    this.entryZoneRadius = entryZoneRadius;
    this.captureRadius = captureRadius ?? radius + 22;
    this.guidingForce = guidingForce;
    this.dischargeSpeed = dischargeSpeed;
    this.dischargeSpinFactor = dischargeSpinFactor;
    this.selected = true;
  }

  get dirX() {
    return Math.cos(this.angle);
  }

  get dirY() {
    return Math.sin(this.angle);
  }

  get normalX() {
    return -Math.sin(this.angle);
  }

  get normalY() {
    return Math.cos(this.angle);
  }

  getEndpoints() {
    const half = this.length / 2;
    const dx = this.dirX * half;
    const dy = this.dirY * half;
    return {
      intake: { x: this.x - dx, y: this.y - dy },
      discharge: { x: this.x + dx, y: this.y + dy },
      dir: { x: this.dirX, y: this.dirY },
      normal: { x: this.normalX, y: this.normalY },
    };
  }

  pointAt(t, lateralOffset = 0) {
    const along = (t - 0.5) * this.length;
    return {
      x: this.x + this.dirX * along + this.normalX * lateralOffset,
      y: this.y + this.dirY * along + this.normalY * lateralOffset,
    };
  }

  worldToLocal(wx, wy) {
    const rx = wx - this.x;
    const ry = wy - this.y;
    const along = rx * this.dirX + ry * this.dirY;
    const lateral = rx * this.normalX + ry * this.normalY;
    return {
      t: along / this.length + 0.5,
      along,
      lateral,
    };
  }

  containsPoint(wx, wy, padding = 18) {
    const local = this.worldToLocal(wx, wy);
    return (
      local.t >= -0.05 &&
      local.t <= 1.05 &&
      Math.abs(local.lateral) <= this.radius + padding
    );
  }

  applySpinInput(direction, dt) {
    if (direction === 0) {
      return;
    }
    this.spinVelocity += direction * this.spinAccel * dt;
    this.spinVelocity = Math.max(
      -this.maxSpinSpeed,
      Math.min(this.maxSpinSpeed, this.spinVelocity)
    );
  }

  nudgeSpin(deltaPhase) {
    this.spinPhase += deltaPhase;
    this.spinVelocity = Math.max(
      -this.maxSpinSpeed,
      Math.min(this.maxSpinSpeed, this.spinVelocity + deltaPhase * 6)
    );
  }

  tilt(deltaAngle) {
    if (!this.canTilt) {
      return;
    }
    this.angle = Math.max(
      this.minAngle,
      Math.min(this.maxAngle, this.angle + deltaAngle)
    );
  }

  getDirectionLabel() {
    if (this.spinVelocity > 0.25) {
      return 'CW (Lifting)';
    }
    if (this.spinVelocity < -0.25) {
      return 'CCW (Reversing)';
    }
    return 'Idle';
  }

  getTiltDegrees() {
    return Math.round((this.angle * 180) / Math.PI);
  }

  update(dt) {
    this.spinPhase += this.spinVelocity * dt;
    const decay = Math.exp(-this.spinDamping * dt);
    this.spinVelocity *= decay;
    if (Math.abs(this.spinVelocity) < 0.01) {
      this.spinVelocity = 0;
    }
  }
}
