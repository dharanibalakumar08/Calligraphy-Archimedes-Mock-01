import { ArchimedesScrew } from '../entities/archimedesScrew.js';
import { LEVEL_1 } from './level1.js';
import { LEVEL_2 } from './level2.js';
import { LEVEL_3 } from './level3.js';
import { LEVEL_4 } from './level4.js';
import { LEVEL_5 } from './level5.js';

const LEVEL_REGISTRY = [LEVEL_1, LEVEL_2, LEVEL_3, LEVEL_4, LEVEL_5];

export function getLevelConfig(levelIndex) {
  return LEVEL_REGISTRY[levelIndex] ?? LEVEL_1;
}

export function loadLevelIntoWorld(
  levelConfig,
  { waterSystem, thermalSystem, inkHazardSystem }
) {
  waterSystem.clear();

  const thermalCfg = levelConfig.thermal ?? { enabled: false, initialTemp: 20, zones: [] };
  thermalSystem.reset(
    thermalCfg.initialTemp ?? 20,
    Boolean(thermalCfg.enabled),
    thermalCfg.zones ?? []
  );

  if (inkHazardSystem) {
    inkHazardSystem.reset(levelConfig.hazards ?? []);
  }

  for (const obs of levelConfig.obstacles ?? []) {
    waterSystem.addObstacle({ ...obs });
  }
  for (const ch of levelConfig.channels ?? []) {
    waterSystem.addChannel({ ...ch });
  }
  for (const gate of levelConfig.gates ?? []) {
    waterSystem.addGate({ ...gate });
  }

  for (const rCfg of levelConfig.reservoirs) {
    const reservoir = waterSystem.addReservoir(rCfg);
    if (rCfg.type === 'source' && rCfg.spawnCount > 0) {
      waterSystem.spawnInReservoir(reservoir, rCfg.spawnCount);
    }
  }

  const screws = levelConfig.screws.map((sCfg, idx) => {
    const screw = new ArchimedesScrew(sCfg);
    screw.selected = idx === 0;
    return screw;
  });

  return {
    levelConfig,
    screws,
    annotations: levelConfig.annotations ?? [],
    instruction: levelConfig.instruction ?? '',
  };
}
