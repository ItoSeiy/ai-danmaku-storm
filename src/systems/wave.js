// Wave progression logic — no DOM/Canvas dependency

import waveDefinitions from "../data/waves/definitions.js";
import { GAME } from "../data/config.js";

export { waveDefinitions };

export function getWaveIndex(wave) {
  return (wave - 1) % waveDefinitions.length;
}

export function getWaveDef(wave) {
  return waveDefinitions[getWaveIndex(wave)];
}

export function getSpawnsAtTime(wave, timer) {
  const def = getWaveDef(wave);
  const results = [];
  for (const s of def.spawns) {
    if (timer === s.t) {
      results.push({
        type: s.type,
        x: s.x + (Math.random() - 0.5) * 20,
        y: -30,
        pattern: s.pattern,
      });
    }
  }
  return results;
}

export function getLastSpawnTime(wave) {
  const def = getWaveDef(wave);
  return Math.max(...def.spawns.map(s => s.t));
}

export function isWaveCleared(wave, timer, enemyCount) {
  return timer > getLastSpawnTime(wave) + GAME.waveClearGrace && enemyCount === 0;
}

export function getWaveBonus(wave) {
  return GAME.waveBonusMultiplier * wave;
}
