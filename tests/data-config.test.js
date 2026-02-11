import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GAME, PLAYER, PLAYER_SHOTS, ENEMY, ENEMY_FIRING_ZONE, ENEMY_OFFSCREEN,
  BULLET_PATTERNS, ITEM, DROP_RATES, SCORE, BOMB, SHAKE, PARTICLES, STARS,
  BULLET_OFFSCREEN_MARGIN,
} from '../src/data/config.js';

// ---- GAME ----

test('GAME: has required keys', () => {
  assert.ok(typeof GAME.canvasWidth === 'number');
  assert.ok(typeof GAME.canvasHeight === 'number');
  assert.ok(typeof GAME.waveClearGrace === 'number');
  assert.ok(typeof GAME.waveBonusMultiplier === 'number');
});

test('GAME: canvas dimensions are positive', () => {
  assert.ok(GAME.canvasWidth > 0);
  assert.ok(GAME.canvasHeight > 0);
});

// ---- PLAYER ----

test('PLAYER: has required keys', () => {
  for (const key of ['w', 'h', 'speed', 'focusSpeed', 'fireRate', 'hitboxRadius',
                      'initialPower', 'maxPower', 'initialLives', 'maxLives',
                      'initialBombs', 'maxBombs']) {
    assert.ok(key in PLAYER, `PLAYER missing key: ${key}`);
  }
});

test('PLAYER: speed values are positive', () => {
  assert.ok(PLAYER.speed > 0);
  assert.ok(PLAYER.focusSpeed > 0);
  assert.ok(PLAYER.focusSpeed < PLAYER.speed, 'focusSpeed should be slower than speed');
});

test('PLAYER: initial values do not exceed maximums', () => {
  assert.ok(PLAYER.initialPower <= PLAYER.maxPower);
  assert.ok(PLAYER.initialLives <= PLAYER.maxLives);
  assert.ok(PLAYER.initialBombs <= PLAYER.maxBombs);
});

test('PLAYER: hitboxRadius is positive', () => {
  assert.ok(PLAYER.hitboxRadius > 0);
});

// ---- PLAYER_SHOTS ----

test('PLAYER_SHOTS: has configs for power levels 1-4', () => {
  for (let p = 1; p <= 4; p++) {
    assert.ok(Array.isArray(PLAYER_SHOTS[p]), `Missing shot config for power ${p}`);
    assert.ok(PLAYER_SHOTS[p].length > 0);
  }
});

test('PLAYER_SHOTS: each shot has required fields', () => {
  for (const [, shots] of Object.entries(PLAYER_SHOTS)) {
    for (const s of shots) {
      for (const key of ['dx', 'dy', 'vx', 'vy', 'w', 'h', 'dmg']) {
        assert.ok(key in s, `Shot missing key: ${key}`);
      }
      assert.ok(s.dmg > 0, 'damage must be positive');
    }
  }
});

// ---- ENEMY ----

test('ENEMY: has small, medium, boss types', () => {
  assert.ok('small' in ENEMY);
  assert.ok('medium' in ENEMY);
  assert.ok('boss' in ENEMY);
});

test('ENEMY: each type has positive HP', () => {
  for (const [type, data] of Object.entries(ENEMY)) {
    assert.ok(Number.isInteger(data.hp), `${type} hp should be integer`);
    assert.ok(data.hp > 0, `${type} hp should be positive`);
  }
});

test('ENEMY: each type has positive dimensions', () => {
  for (const [type, data] of Object.entries(ENEMY)) {
    assert.ok(data.w > 0, `${type} w should be positive`);
    assert.ok(data.h > 0, `${type} h should be positive`);
  }
});

test('ENEMY: each type has fireRate', () => {
  for (const [type, data] of Object.entries(ENEMY)) {
    assert.ok(typeof data.fireRate === 'number', `${type} missing fireRate`);
    assert.ok(data.fireRate > 0, `${type} fireRate should be positive`);
  }
});

test('ENEMY: boss HP is much higher than small', () => {
  assert.ok(ENEMY.boss.hp > ENEMY.small.hp * 10);
});

// ---- BULLET_PATTERNS ----

test('BULLET_PATTERNS: has aimed, radial, spiral, spread', () => {
  for (const name of ['aimed', 'radial', 'spiral', 'spread']) {
    assert.ok(name in BULLET_PATTERNS, `Missing pattern: ${name}`);
  }
});

test('BULLET_PATTERNS: each pattern has positive baseSpeed', () => {
  for (const [name, pat] of Object.entries(BULLET_PATTERNS)) {
    assert.ok(pat.baseSpeed > 0, `${name} baseSpeed should be positive`);
  }
});

// ---- ITEM ----

test('ITEM: has fallSpeed, dimensions, types', () => {
  assert.ok(ITEM.fallSpeed > 0);
  assert.ok(ITEM.w > 0);
  assert.ok(ITEM.h > 0);
  assert.ok(typeof ITEM.types === 'object');
});

test('ITEM: all item types have color and label', () => {
  for (const [name, data] of Object.entries(ITEM.types)) {
    assert.ok(typeof data.color === 'string', `${name} missing color`);
    assert.ok(typeof data.label === 'string', `${name} missing label`);
  }
});

// ---- SCORE ----

test('SCORE: enemy scores match expected values', () => {
  assert.equal(SCORE.enemy.small, 100);
  assert.equal(SCORE.enemy.medium, 500);
  assert.equal(SCORE.enemy.boss, 5000);
});

test('SCORE: item scores are positive', () => {
  for (const [name, val] of Object.entries(SCORE.item)) {
    assert.ok(val > 0, `${name} item score should be positive`);
  }
});

test('SCORE: bulletCancel is positive', () => {
  assert.ok(SCORE.bulletCancel > 0);
});

// ---- DROP_RATES ----

test('DROP_RATES: has boss, medium, small', () => {
  assert.ok(Array.isArray(DROP_RATES.boss));
  assert.ok(Array.isArray(DROP_RATES.medium));
  assert.ok(Array.isArray(DROP_RATES.small));
});

// ---- BOMB ----

test('BOMB: has positive damage', () => {
  assert.ok(BOMB.damage > 0);
});

// ---- BULLET_OFFSCREEN_MARGIN ----

test('BULLET_OFFSCREEN_MARGIN is a positive number', () => {
  assert.ok(typeof BULLET_OFFSCREEN_MARGIN === 'number');
  assert.ok(BULLET_OFFSCREEN_MARGIN > 0);
});
