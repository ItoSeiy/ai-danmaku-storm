import test from 'node:test';
import assert from 'node:assert/strict';
import waveDefinitions from '../src/data/waves/definitions.js';
import { BOSS_PHASES } from '../src/data/waves/boss-patterns.js';
import { ENEMY, BULLET_PATTERNS } from '../src/data/config.js';

const VALID_ENEMY_TYPES = Object.keys(ENEMY);
const VALID_PATTERN_NAMES = [...Object.keys(BULLET_PATTERNS), 'boss_multi'];

// ---- Wave definitions structure ----

test('waveDefinitions: is a non-empty array', () => {
  assert.ok(Array.isArray(waveDefinitions));
  assert.ok(waveDefinitions.length > 0);
});

test('waveDefinitions: has 7 waves', () => {
  assert.equal(waveDefinitions.length, 7);
});

test('waveDefinitions: each wave has a spawns array', () => {
  for (let i = 0; i < waveDefinitions.length; i++) {
    assert.ok(Array.isArray(waveDefinitions[i].spawns), `Wave ${i + 1} missing spawns array`);
    assert.ok(waveDefinitions[i].spawns.length > 0, `Wave ${i + 1} has empty spawns`);
  }
});

test('waveDefinitions: each spawn has required fields (t, type, x, pattern)', () => {
  for (let i = 0; i < waveDefinitions.length; i++) {
    for (const spawn of waveDefinitions[i].spawns) {
      assert.ok(typeof spawn.t === 'number', `Wave ${i + 1} spawn missing t`);
      assert.ok(typeof spawn.type === 'string', `Wave ${i + 1} spawn missing type`);
      assert.ok(typeof spawn.x === 'number', `Wave ${i + 1} spawn missing x`);
      assert.ok(typeof spawn.pattern === 'string', `Wave ${i + 1} spawn missing pattern`);
    }
  }
});

test('waveDefinitions: spawn times are non-negative', () => {
  for (let i = 0; i < waveDefinitions.length; i++) {
    for (const spawn of waveDefinitions[i].spawns) {
      assert.ok(spawn.t >= 0, `Wave ${i + 1} has negative spawn time`);
    }
  }
});

// ---- Boss waves ----

test('boss waves: wave 3 (index 2) contains a boss spawn', () => {
  const hasBoss = waveDefinitions[2].spawns.some(s => s.type === 'boss');
  assert.ok(hasBoss, 'Wave 3 should contain a boss');
});

test('boss waves: wave 5 (index 4) contains a boss spawn', () => {
  const hasBoss = waveDefinitions[4].spawns.some(s => s.type === 'boss');
  assert.ok(hasBoss, 'Wave 5 should contain a boss');
});

test('boss waves: wave 7 (index 6) contains a boss spawn', () => {
  const hasBoss = waveDefinitions[6].spawns.some(s => s.type === 'boss');
  assert.ok(hasBoss, 'Wave 7 should contain a boss');
});

test('non-boss waves: 1, 2, 4, 6 have no boss', () => {
  for (const idx of [0, 1, 3, 5]) {
    const hasBoss = waveDefinitions[idx].spawns.some(s => s.type === 'boss');
    assert.ok(!hasBoss, `Wave ${idx + 1} should not contain a boss`);
  }
});

// ---- Enemy type / pattern cross-reference with config ----

test('all spawn enemy types exist in ENEMY config', () => {
  for (let i = 0; i < waveDefinitions.length; i++) {
    for (const spawn of waveDefinitions[i].spawns) {
      assert.ok(VALID_ENEMY_TYPES.includes(spawn.type),
        `Wave ${i + 1}: unknown enemy type "${spawn.type}"`);
    }
  }
});

test('all spawn patterns are valid pattern names', () => {
  for (let i = 0; i < waveDefinitions.length; i++) {
    for (const spawn of waveDefinitions[i].spawns) {
      assert.ok(VALID_PATTERN_NAMES.includes(spawn.pattern),
        `Wave ${i + 1}: unknown pattern "${spawn.pattern}"`);
    }
  }
});

test('spawn x positions are within canvas width', () => {
  for (let i = 0; i < waveDefinitions.length; i++) {
    for (const spawn of waveDefinitions[i].spawns) {
      assert.ok(spawn.x >= 0 && spawn.x <= 480,
        `Wave ${i + 1}: spawn x=${spawn.x} out of canvas bounds`);
    }
  }
});

// ---- BOSS_PHASES ----

test('BOSS_PHASES: is a non-empty array', () => {
  assert.ok(Array.isArray(BOSS_PHASES));
  assert.ok(BOSS_PHASES.length > 0);
});

test('BOSS_PHASES: has 3 phases', () => {
  assert.equal(BOSS_PHASES.length, 3);
});

test('BOSS_PHASES: each phase has hpAbove and type', () => {
  for (const phase of BOSS_PHASES) {
    assert.ok(typeof phase.hpAbove === 'number', 'Missing hpAbove');
    assert.ok(typeof phase.type === 'string', 'Missing type');
  }
});

test('BOSS_PHASES: hpAbove thresholds are in descending order', () => {
  for (let i = 1; i < BOSS_PHASES.length; i++) {
    assert.ok(BOSS_PHASES[i].hpAbove < BOSS_PHASES[i - 1].hpAbove,
      `Phase ${i} hpAbove should be less than phase ${i - 1}`);
  }
});

test('BOSS_PHASES: last phase covers 0 HP', () => {
  assert.equal(BOSS_PHASES[BOSS_PHASES.length - 1].hpAbove, 0);
});
