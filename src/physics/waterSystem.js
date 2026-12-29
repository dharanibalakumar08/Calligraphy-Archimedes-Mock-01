import { GAME_CONFIG } from '../config.js';

export class WaterParcel {
  constructor(x, y, options = {}) {
    this.x = x;
    this.y = y;
    this.vx = options.vx ?? 0;
    this.vy = options.vy ?? 0;
    this.baseRadius = options.radius ?? 8;
    this.radius = this.baseRadius;
    this.temperature = options.temperature ?? 20;
    this.state = options.state ?? 'free'; // 'free' | 'captured' | 'collected' | 'contaminated'
    this.capturedBy = null;
    this.screwT = 0;
    this.phase = Math.random() * Math.PI * 2;
  }
}

export class Reservoir {
  constructor({
    id,
    x,
    y,
    w,
    h,
    type = 'source', // 'source' | 'cistern'
    label = '',
    targetCount = 12,
    flowX = 0,
    flowY = 0,
  }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.type = type;
    this.label = label;
    this.targetCount = targetCount;
    this.flowX = flowX;
    this.flowY = flowY;
    this.collectedCount = 0;
    this.visualFill = type === 'source' ? 0.55 : 0;
    this.wavePhase = Math.random() * Math.PI * 2;
  }

  get wallThickness() {
    return 8;
  }

  get innerLeft() {
    return this.x + this.wallThickness;
  }

  get innerRight() {
    return this.x + this.w - this.wallThickness;
  }

  get innerBottom() {
    return this.y + this.h - this.wallThickness;
  }

  containsPoint(px, py) {
    return (
      px >= this.innerLeft &&
      px <= this.innerRight &&
      py >= this.y &&
      py <= this.innerBottom
    );
  }
}

export class Channel {
  constructor({ id, x1, y1, x2, y2, thickness = 10, label = '' }) {
    this.id = id;
    this.x1 = x1;
    this.y1 = y1;
    this.x2 = x2;
    this.y2 = y2;
    this.thickness = thickness;
    this.label = label;
  }
}

export class WaterGate {
  constructor({
    id,
    x,
    y,
    w = 18,
    h = 90,
    isOpen = false,
    toggleable = true,
    maxParcelRadius = null,
    label = '',
  }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.isOpen = isOpen;
    this.toggleable = toggleable;
    this.maxParcelRadius = maxParcelRadius;
    this.label = label;
  }

  containsPoint(px, py, pad = 8) {
    return (
      px >= this.x - pad &&
      px <= this.x + this.w + pad &&
      py >= this.y - pad &&
      py <= this.y + this.h + pad
    );
  }

  blocksParcel(parcel) {
    if (this.isOpen) {
      return false;
    }
    if (this.maxParcelRadius !== null) {
      return parcel.radius > this.maxParcelRadius;
    }
    return true;
  }
}

export class WaterPhysicsSystem {
  constructor(options = {}) {
    this.gravity = options.gravity ?? 520;
    this.drag = options.drag ?? 0.992;
    this.bounce = options.bounce ?? 0.26;
    this.substeps = options.substeps ?? 2;
    this.bounds = options.bounds ?? {
      left: 36,
      right: GAME_CONFIG.logicalWidth - 36,
      top: 108,
      bottom: GAME_CONFIG.logicalHeight - 40,
    };

    this.parcels = [];
    this.reservoirs = [];
    this.obstacles = [];
    this.channels = [];
    this.gates = [];
  }

  clear() {
    this.parcels = [];
    this.reservoirs = [];
    this.obstacles = [];
    this.channels = [];
    this.gates = [];
  }

  addObstacle(rect) {
    this.obstacles.push(rect);
    return rect;
  }

  addChannel(config) {
    const channel = config instanceof Channel ? config : new Channel(config);
    this.channels.push(channel);
    return channel;
  }

  addGate(config) {
    const gate = config instanceof WaterGate ? config : new WaterGate(config);
    this.gates.push(gate);
    return gate;
  }

  toggleGateAt(px, py) {
    for (const gate of this.gates) {
      if (gate.toggleable && gate.containsPoint(px, py)) {
        gate.isOpen = !gate.isOpen;
        return gate;
      }
    }
    return null;
  }

  addReservoir(config) {
    const reservoir = config instanceof Reservoir ? config : new Reservoir(config);
    this.reservoirs.push(reservoir);
    return reservoir;
  }

  spawnParcel(x, y, options = {}) {
    const parcel = new WaterParcel(x, y, options);
    this.parcels.push(parcel);
    return parcel;
  }

  spawnInReservoir(reservoir, count = 18) {
    const cols = Math.max(1, Math.floor((reservoir.innerRight - reservoir.innerLeft) / 20));
    for (let i = 0; i < count; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const jitterX = (Math.random() - 0.5) * 6;
      const x = Math.min(
        reservoir.innerRight - 10,
        Math.max(reservoir.innerLeft + 10, reservoir.innerLeft + 14 + col * 19 + jitterX)
      );
      const y = reservoir.innerBottom - 12 - row * 17;
      this.spawnParcel(x, y, {
        vx: (Math.random() - 0.5) * 18,
        vy: 0,
      });
    }
  }

  update(dt) {
    for (const r of this.reservoirs) {
      r.wavePhase += dt * 2.4;
    }

    const stepDt = dt / this.substeps;
    for (let s = 0; s < this.substeps; s += 1) {
      for (const p of this.parcels) {
        if (p.state === 'captured' || p.state === 'contaminated') {
          continue;
        }

        p.vy += this.gravity * (p.gravityScale ?? 1) * stepDt;
        p.vx *= Math.pow(this.drag, stepDt * 60);
        p.vy *= Math.pow(this.drag, stepDt * 60);

        p.x += p.vx * stepDt;
        p.y += p.vy * stepDt;

        this._constrainToWorld(p);
        this._resolveObstacles(p);
        this._resolveGates(p);
        this._resolveChannels(p);
        this._resolveReservoirs(p);
      }

      // Soft parcel-to-parcel liquid repulsion
      this._resolveParcelRepulsion();
    }

    // Update reservoir visual fill levels
    for (const r of this.reservoirs) {
      let insideCount = 0;
      for (const p of this.parcels) {
        if (p.state !== 'contaminated' && r.containsPoint(p.x, p.y)) {
          insideCount += 1;
        }
      }
      if (r.type === 'cistern') {
        r.collectedCount = insideCount;
        const targetFill = Math.min(1, insideCount / Math.max(1, r.targetCount));
        r.visualFill += (targetFill - r.visualFill) * Math.min(1, dt * 6);
      } else {
        const targetFill = Math.min(0.85, insideCount / 28);
        r.visualFill += (targetFill - r.visualFill) * Math.min(1, dt * 5);
      }
    }
  }

  _constrainToWorld(p) {
    const { left, right, top, bottom } = this.bounds;
    if (p.x - p.radius < left) {
      p.x = left + p.radius;
      p.vx = Math.abs(p.vx) * this.bounce;
    } else if (p.x + p.radius > right) {
      p.x = right - p.radius;
      p.vx = -Math.abs(p.vx) * this.bounce;
    }

    if (p.y - p.radius < top) {
      p.y = top + p.radius;
      p.vy = Math.abs(p.vy) * this.bounce;
    } else if (p.y + p.radius > bottom) {
      p.y = bottom - p.radius;
      p.vy = -Math.abs(p.vy) * this.bounce;
      p.vx *= 0.9;
    }
  }

  _resolveRectCollision(p, rect) {
    const closestX = Math.max(rect.x, Math.min(p.x, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(p.y, rect.y + rect.h));
    const dx = p.x - closestX;
    const dy = p.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq < p.radius * p.radius) {
      const dist = Math.sqrt(distSq) || 0.001;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = p.radius - dist;
      p.x += nx * overlap;
      p.y += ny * overlap;

      const vn = p.vx * nx + p.vy * ny;
      if (vn < 0) {
        p.vx -= (1 + this.bounce) * vn * nx;
        p.vy -= (1 + this.bounce) * vn * ny;
      }
    }
  }

  _resolveObstacles(p) {
    for (const obs of this.obstacles) {
      this._resolveRectCollision(p, obs);
    }
  }

  _resolveGates(p) {
    for (const gate of this.gates) {
      if (gate.blocksParcel(p)) {
        this._resolveRectCollision(p, gate);
      }
    }
  }

  _resolveChannels(p) {
    for (const ch of this.channels) {
      const abx = ch.x2 - ch.x1;
      const aby = ch.y2 - ch.y1;
      const lenSq = abx * abx + aby * aby;
      if (lenSq < 0.0001) {
        continue;
      }
      const apx = p.x - ch.x1;
      const apy = p.y - ch.y1;
      const t = Math.max(0, Math.min(1, (apx * abx + apy * aby) / lenSq));
      const cx = ch.x1 + abx * t;
      const cy = ch.y1 + aby * t;

      const dx = p.x - cx;
      const dy = p.y - cy;
      const minDist = p.radius + ch.thickness * 0.5;
      const distSq = dx * dx + dy * dy;

      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq) || 0.001;
        const nx = dx / dist;
        const ny = dy / dist;
        p.x += nx * (minDist - dist);
        p.y += ny * (minDist - dist);

        const vn = p.vx * nx + p.vy * ny;
        if (vn < 0) {
          p.vx -= (1 + this.bounce * 0.5) * vn * nx;
          p.vy -= (1 + this.bounce * 0.5) * vn * ny;
        }
      }
    }
  }

  _resolveReservoirs(p) {
    for (const r of this.reservoirs) {
      const wt = r.wallThickness;
      const inVerticalSpan = p.y + p.radius > r.y && p.y - p.radius < r.y + r.h;

      if (inVerticalSpan) {
        // Left wall
        const leftWallCenter = r.x + wt / 2;
        if (Math.abs(p.x - leftWallCenter) < p.radius + wt / 2) {
          if (p.x < leftWallCenter) {
            p.x = r.x - p.radius;
            p.vx = -Math.abs(p.vx) * this.bounce;
          } else {
            p.x = r.innerLeft + p.radius;
            p.vx = Math.abs(p.vx) * this.bounce;
          }
        }

        // Right wall
        const rightWallCenter = r.x + r.w - wt / 2;
        if (Math.abs(p.x - rightWallCenter) < p.radius + wt / 2) {
          if (p.x > rightWallCenter) {
            p.x = r.x + r.w + p.radius;
            p.vx = Math.abs(p.vx) * this.bounce;
          } else {
            p.x = r.innerRight - p.radius;
            p.vx = -Math.abs(p.vx) * this.bounce;
          }
        }
      }

      // Floor of basin
      if (p.x + p.radius > r.x && p.x - p.radius < r.x + r.w) {
        const floorTop = r.innerBottom;
        const floorBottom = r.y + r.h;
        if (p.y + p.radius > floorTop && p.y - p.radius < floorBottom) {
          if (p.vy >= 0 && p.y < floorBottom) {
            p.y = floorTop - p.radius;
            p.vy = -Math.abs(p.vy) * this.bounce;
            p.vx *= 0.97;
            if (r.type === 'cistern' && r.containsPoint(p.x, p.y)) {
              p.state = 'collected';
            }
          }
        }
      }

      // Gentle natural water current inside source reservoirs
      if (r.type === 'source' && (r.flowX !== 0 || r.flowY !== 0) && r.containsPoint(p.x, p.y)) {
        p.vx += r.flowX * 0.016;
        p.vy += r.flowY * 0.016;
      }
    }
  }

  _resolveParcelRepulsion() {
    const count = this.parcels.length;
    for (let i = 0; i < count; i += 1) {
      const a = this.parcels[i];
      if (a.state === 'captured' || a.state === 'contaminated') {
        continue;
      }
      for (let j = i + 1; j < count; j += 1) {
        const b = this.parcels[j];
        if (b.state === 'captured' || b.state === 'contaminated') {
          continue;
        }
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = a.radius + b.radius + 1.5;
        const distSq = dx * dx + dy * dy;

        if (distSq > 0.0001 && distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          const overlap = (minDist - dist) * 0.45;
          const nx = dx / dist;
          const ny = dy / dist;

          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          const relVx = b.vx - a.vx;
          const relVy = b.vy - a.vy;
          const sepVel = relVx * nx + relVy * ny;
          if (sepVel < 0) {
            const impulse = sepVel * 0.35;
            a.vx += nx * impulse;
            a.vy += ny * impulse;
            b.vx -= nx * impulse;
            b.vy -= ny * impulse;
          }
        }
      }
    }
  }
}
