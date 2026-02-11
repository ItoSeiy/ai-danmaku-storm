import test from 'node:test';
import assert from 'node:assert/strict';

// localStorage mock (score.js uses it for hi-score)
const store = {};
globalThis.localStorage = {
  getItem(k) { return store[k] !== undefined ? store[k] : null; },
  setItem(k, v) { store[k] = String(v); },
  removeItem(k) { delete store[k]; },
  clear() { for (const k in store) delete store[k]; },
};

import {
  getEnemyScore,
  getItemScore,
  getWaveBonus,
  getBulletCancelScore,
  loadHiScore,
  saveHiScore,
} from '../src/systems/score.js';

// ---- getEnemyScore ----

test('getEnemyScore: small enemy = 100', () => {
  assert.equal(getEnemyScore('small'), 100);
});

test('getEnemyScore: medium enemy = 500', () => {
  assert.equal(getEnemyScore('medium'), 500);
});

test('getEnemyScore: boss = 5000', () => {
  assert.equal(getEnemyScore('boss'), 5000);
});

test('getEnemyScore: unknown type = 0', () => {
  assert.equal(getEnemyScore('unknown'), 0);
});

// ---- getItemScore ----

test('getItemScore: power = 50', () => {
  assert.equal(getItemScore('power'), 50);
});

test('getItemScore: score item = 1000', () => {
  assert.equal(getItemScore('score'), 1000);
});

test('getItemScore: life = 100', () => {
  assert.equal(getItemScore('life'), 100);
});

test('getItemScore: unknown = 0', () => {
  assert.equal(getItemScore('xyz'), 0);
});

// ---- getWaveBonus ----

test('getWaveBonus: wave 1 = 1000', () => {
  assert.equal(getWaveBonus(1), 1000);
});

test('getWaveBonus: wave 5 = 5000', () => {
  assert.equal(getWaveBonus(5), 5000);
});

test('getWaveBonus: wave 10 = 10000', () => {
  assert.equal(getWaveBonus(10), 10000);
});

// ---- getBulletCancelScore ----

test('getBulletCancelScore returns 10', () => {
  assert.equal(getBulletCancelScore(), 10);
});

// ---- loadHiScore / saveHiScore ----

test('loadHiScore: returns 0 when nothing stored', () => {
  localStorage.clear();
  assert.equal(loadHiScore(), 0);
});

test('saveHiScore then loadHiScore roundtrip', () => {
  localStorage.clear();
  saveHiScore(12345);
  assert.equal(loadHiScore(), 12345);
});

test('saveHiScore overwrites previous value', () => {
  localStorage.clear();
  saveHiScore(100);
  saveHiScore(999);
  assert.equal(loadHiScore(), 999);
});
