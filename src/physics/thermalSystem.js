export class ThermalSystem {
  constructor(options = {}) {
    this.minTemp = options.minTemp ?? 0;
    this.maxTemp = options.maxTemp ?? 80;
    this.neutralTemp = options.neutralTemp ?? 20;
    this.temperature = options.temperature ?? this.neutralTemp;
    this.enabled = options.enabled ?? true;
    this.zones = [];
  }

  reset(temperature = this.neutralTemp, enabled = true, zones = []) {
    this.temperature = Math.max(this.minTemp, Math.min(this.maxTemp, temperature));
    this.enabled = enabled;
    this.zones = Array.isArray(zones) ? zones.map((z) => ({ ...z })) : [];
  }

  adjustTemperature(delta) {
    if (!this.enabled) {
      return;
    }
    this.temperature = Math.max(
      this.minTemp,
      Math.min(this.maxTemp, this.temperature + delta)
    );
  }

  getNormalized(temp = this.temperature) {
    if (temp >= this.neutralTemp) {
      return (temp - this.neutralTemp) / Math.max(1, this.maxTemp - this.neutralTemp);
    }
    return -((this.neutralTemp - temp) / Math.max(1, this.neutralTemp - this.minTemp));
  }

  getGravityScale(temp = this.temperature) {
    const norm = this.getNormalized(temp);
    return norm >= 0 ? 1 - norm * 0.36 : 1 - norm * 0.28;
  }

  getLiftScale(temp = this.temperature) {
    const norm = this.getNormalized(temp);
    return norm >= 0 ? 1 + norm * 0.34 : 1 + norm * 0.22;
  }

  getStateLabel(temp = this.temperature) {
    if (temp >= 34) {
      return 'Expanded · Buoyant';
    }
    if (temp <= 14) {
      return 'Contracted · Dense';
    }
    return 'Neutral';
  }

  update(dt, waterSystem) {
    const blend = Math.min(1, dt * 4.5);

    for (const p of waterSystem.parcels) {
      if (p.state === 'contaminated') {
        continue;
      }

      let targetTemp = this.enabled ? this.temperature : this.neutralTemp;
      for (const zone of this.zones) {
        const dx = p.x - zone.x;
        const dy = p.y - zone.y;
        if (dx * dx + dy * dy <= zone.radius * zone.radius) {
          targetTemp = zone.temperature;
          break;
        }
      }

      p.temperature += (targetTemp - p.temperature) * blend;
      const norm = this.getNormalized(p.temperature); // [-1 (cold), +1 (hot)]

      // Expansion when warm, contraction when cool
      const radiusScale = norm >= 0 ? 1 + norm * 0.36 : 1 + norm * 0.26;
      p.radius = p.baseRadius * radiusScale;

      // Warm parcels are more buoyant (lower effective gravity) and lift faster;
      // Cool parcels are denser (higher effective gravity) and drop more steeply.
      p.gravityScale = norm >= 0 ? 1 - norm * 0.34 : 1 - norm * 0.28;
      p.liftScale = norm >= 0 ? 1 + norm * 0.32 : 1 + norm * 0.22;
    }
  }
}
