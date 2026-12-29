import { ArchimedesScrew } from '../entities/archimedesScrew.js';
import { LEVEL_1 } from './level1.js';
import { LEVEL_2 } from './level2.js';

const LEVEL_REGISTRY = [LEVEL_1, LEVEL_2];

export function getLevelConfig(levelIndex) {
  return LEVEL_REGISTRY[levelIndex] ?? LEVEL_1;
}

export function loadLevelIntoWorld(levelConfig, { waterSystem, thermalSystem }) {
  waterSystem.clear();

  const thermalCfg = levelConfig.thermal ?? { enabled: false, initialTemp: 20 };
  thermalSystem.reset(thermalCfg.initialTemp ?? 20, Boolean(thermalCfg.enabled));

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
