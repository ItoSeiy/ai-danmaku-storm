// Wave definitions and progression logic — no DOM/Canvas dependency

export const waveDefinitions = [
  // Wave 1: gentle intro
  { spawns: [
    { t: 60,  type: "small", x: 120, pattern: "aimed" },
    { t: 90,  type: "small", x: 240, pattern: "aimed" },
    { t: 120, type: "small", x: 360, pattern: "aimed" },
    { t: 200, type: "small", x: 100, pattern: "radial" },
    { t: 230, type: "small", x: 200, pattern: "aimed" },
    { t: 260, type: "small", x: 300, pattern: "radial" },
    { t: 290, type: "small", x: 380, pattern: "aimed" },
  ]},
  // Wave 2: medium enemies appear
  { spawns: [
    { t: 60,  type: "small", x: 80,  pattern: "aimed" },
    { t: 60,  type: "small", x: 400, pattern: "aimed" },
    { t: 120, type: "medium", x: 240, pattern: "spread" },
    { t: 200, type: "small", x: 150, pattern: "radial" },
    { t: 200, type: "small", x: 330, pattern: "radial" },
    { t: 300, type: "medium", x: 160, pattern: "spiral" },
    { t: 300, type: "medium", x: 320, pattern: "spread" },
  ]},
  // Wave 3: Boss wave
  { spawns: [
    { t: 60,  type: "small", x: 100, pattern: "aimed" },
    { t: 60,  type: "small", x: 380, pattern: "aimed" },
    { t: 120, type: "small", x: 200, pattern: "spiral" },
    { t: 120, type: "small", x: 280, pattern: "spiral" },
    { t: 250, type: "boss", x: 240, pattern: "boss_multi" },
  ]},
  // Wave 4: intense
  { spawns: [
    { t: 30,  type: "medium", x: 120, pattern: "spiral" },
    { t: 30,  type: "medium", x: 360, pattern: "spiral" },
    { t: 90,  type: "small", x: 60,  pattern: "radial" },
    { t: 90,  type: "small", x: 420, pattern: "radial" },
    { t: 150, type: "small", x: 180, pattern: "aimed" },
    { t: 150, type: "small", x: 300, pattern: "aimed" },
    { t: 210, type: "medium", x: 240, pattern: "spread" },
    { t: 300, type: "small", x: 100, pattern: "spiral" },
    { t: 300, type: "small", x: 380, pattern: "spiral" },
    { t: 350, type: "medium", x: 240, pattern: "radial" },
  ]},
  // Wave 5: Boss 2
  { spawns: [
    { t: 60,  type: "medium", x: 120, pattern: "spread" },
    { t: 60,  type: "medium", x: 360, pattern: "spread" },
    { t: 150, type: "small", x: 80,  pattern: "spiral" },
    { t: 150, type: "small", x: 240, pattern: "radial" },
    { t: 150, type: "small", x: 400, pattern: "spiral" },
    { t: 280, type: "boss", x: 240, pattern: "boss_multi" },
  ]},
  // Wave 6: survival rush
  { spawns: [
    { t: 30,  type: "small", x: 80,  pattern: "spiral" },
    { t: 50,  type: "small", x: 160, pattern: "aimed" },
    { t: 70,  type: "small", x: 240, pattern: "radial" },
    { t: 90,  type: "small", x: 320, pattern: "spiral" },
    { t: 110, type: "small", x: 400, pattern: "aimed" },
    { t: 150, type: "medium", x: 120, pattern: "spiral" },
    { t: 150, type: "medium", x: 360, pattern: "spiral" },
    { t: 250, type: "medium", x: 240, pattern: "spread" },
    { t: 300, type: "small", x: 100, pattern: "radial" },
    { t: 300, type: "small", x: 200, pattern: "radial" },
    { t: 300, type: "small", x: 300, pattern: "radial" },
    { t: 300, type: "small", x: 400, pattern: "radial" },
  ]},
  // Wave 7: Final Boss
  { spawns: [
    { t: 60,  type: "medium", x: 100, pattern: "spiral" },
    { t: 60,  type: "medium", x: 380, pattern: "spiral" },
    { t: 120, type: "medium", x: 240, pattern: "spread" },
    { t: 220, type: "boss", x: 240, pattern: "boss_multi" },
  ]},
];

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
  return timer > getLastSpawnTime(wave) + 60 && enemyCount === 0;
}

export function getWaveBonus(wave) {
  return 1000 * wave;
}
