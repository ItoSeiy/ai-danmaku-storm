import test from 'node:test';
import assert from 'node:assert/strict';
import {
  waveDefinitions,
  getWaveIndex,
  getWaveDef,
  getSpawnsAtTime,
  getLastSpawnTime,
  isWaveCleared,
  getWaveBonus,
} from '../src/systems/wave.js';

// ---- getWaveIndex ----

test('getWaveIndex: wave 1 → index 0', () => {
  assert.equal(getWaveIndex(1), 0);
});

test('getWaveIndex: wave 7 → index 6', () => {
  assert.equal(getWaveIndex(7), 6);
});

test('getWaveIndex: wave 8 loops back to index 0', () => {
  assert.equal(getWaveIndex(8), 0);
});

test('getWaveIndex: wave 14 loops back to index 6', () => {
  assert.equal(getWaveIndex(14), 6);
});

// ---- getWaveDef ----

test('getWaveDef: wave 1 returns first definition', () => {
  const def = getWaveDef(1);
  assert.equal(def, waveDefinitions[0]);
});

test('getWaveDef: wave 8 loops to wave 1 definition', () => {
  assert.equal(getWaveDef(8), getWaveDef(1));
});

test('getWaveDef: every wave def has spawns array', () => {
  for (let w = 1; w <= 7; w++) {
    const def = getWaveDef(w);
    assert.ok(Array.isArray(def.spawns));
    assert.ok(def.spawns.length > 0);
  }
});

// ---- Boss waves ----

test('boss waves: wave 3 contains a boss spawn', () => {
  const def = getWaveDef(3);
  const hasBoss = def.spawns.some(s => s.type === 'boss');
  assert.ok(hasBoss, 'Wave 3 should contain a boss');
});

test('boss waves: wave 5 contains a boss spawn', () => {
  const def = getWaveDef(5);
  const hasBoss = def.spawns.some(s => s.type === 'boss');
  assert.ok(hasBoss, 'Wave 5 should contain a boss');
});

test('boss waves: wave 7 contains a boss spawn', () => {
  const def = getWaveDef(7);
  const hasBoss = def.spawns.some(s => s.type === 'boss');
  assert.ok(hasBoss, 'Wave 7 should contain a boss');
});

test('non-boss waves: waves 1, 2, 4, 6 have no boss', () => {
  for (const w of [1, 2, 4, 6]) {
    const def = getWaveDef(w);
    const hasBoss = def.spawns.some(s => s.type === 'boss');
    assert.ok(!hasBoss, `Wave ${w} should not contain a boss`);
  }
});

// ---- getSpawnsAtTime ----

test('getSpawnsAtTime: returns spawns matching the timer', () => {
  // Wave 1 has a spawn at t=60
  const origRandom = Math.random;
  Math.random = () => 0.5; // deterministic
  const spawns = getSpawnsAtTime(1, 60);
  Math.random = origRandom;
  assert.ok(spawns.length >= 1);
  assert.equal(spawns[0].type, 'small');
  assert.equal(spawns[0].y, -30);
});

test('getSpawnsAtTime: returns empty for unmatched timer', () => {
  const spawns = getSpawnsAtTime(1, 9999);
  assert.equal(spawns.length, 0);
});

test('getSpawnsAtTime: spawn x has random jitter', () => {
  const origRandom = Math.random;
  Math.random = () => 0; // minimum jitter: (0 - 0.5) * 20 = -10
  const spawns1 = getSpawnsAtTime(1, 60);
  Math.random = () => 1; // maximum jitter: (1 - 0.5) * 20 = +10
  const spawns2 = getSpawnsAtTime(1, 60);
  Math.random = origRandom;
  assert.ok(spawns1.length > 0 && spawns2.length > 0);
  // Original x for wave 1, t=60 is 120. With jitter: 110 or 130
  assert.equal(spawns1[0].x, 110);
  assert.equal(spawns2[0].x, 130);
});

// ---- getLastSpawnTime ----

test('getLastSpawnTime: wave 1 last spawn at correct time', () => {
  const def = getWaveDef(1);
  const expected = Math.max(...def.spawns.map(s => s.t));
  assert.equal(getLastSpawnTime(1), expected);
});

test('getLastSpawnTime: returns positive number for all waves', () => {
  for (let w = 1; w <= 7; w++) {
    assert.ok(getLastSpawnTime(w) > 0);
  }
});

// ---- isWaveCleared ----

test('isWaveCleared: true when timer past last spawn + 60 and no enemies', () => {
  const lastSpawn = getLastSpawnTime(1);
  assert.equal(isWaveCleared(1, lastSpawn + 61, 0), true);
});

test('isWaveCleared: false when enemies remain', () => {
  const lastSpawn = getLastSpawnTime(1);
  assert.equal(isWaveCleared(1, lastSpawn + 61, 3), false);
});

test('isWaveCleared: false when timer is too early', () => {
  assert.equal(isWaveCleared(1, 0, 0), false);
});

// ---- getWaveBonus ----

test('getWaveBonus: wave 1 = 1000', () => {
  assert.equal(getWaveBonus(1), 1000);
});

test('getWaveBonus: wave 7 = 7000', () => {
  assert.equal(getWaveBonus(7), 7000);
});

test('getWaveBonus: scales linearly', () => {
  assert.equal(getWaveBonus(3), 3 * getWaveBonus(1));
});
