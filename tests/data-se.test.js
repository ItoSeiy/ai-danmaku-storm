import test from 'node:test';
import assert from 'node:assert/strict';
import seDefinitions from '../src/data/se/definitions.js';

const REQUIRED_SE = ['shot', 'explosion', 'hit', 'powerup', 'boss_appear', 'boss_defeat'];

// ---- All SE types exist ----

test('all required SE types are defined', () => {
  for (const name of REQUIRED_SE) {
    assert.ok(name in seDefinitions, `Missing SE definition: ${name}`);
  }
});

test('SE definitions count matches expected', () => {
  assert.equal(Object.keys(seDefinitions).length, REQUIRED_SE.length);
});

// ---- Template field ----

test('each SE has a template string', () => {
  for (const [name, def] of Object.entries(seDefinitions)) {
    assert.ok(typeof def.template === 'string', `${name}: missing template`);
    assert.ok(def.template.length > 0, `${name}: template should not be empty`);
  }
});

// ---- shot SE ----

test('shot SE: has frequency and gain parameters', () => {
  const s = seDefinitions.shot;
  assert.ok(typeof s.freqStart === 'number');
  assert.ok(typeof s.freqEnd === 'number');
  assert.ok(typeof s.gainStart === 'number');
  assert.ok(typeof s.duration === 'number');
  assert.ok(s.duration > 0);
});

// ---- explosion SE ----

test('explosion SE: has noise and thump parameters', () => {
  const e = seDefinitions.explosion;
  assert.ok(typeof e.noiseDuration === 'number');
  assert.ok(typeof e.noiseGain === 'number');
  assert.ok(typeof e.thumpType === 'string');
  assert.ok(typeof e.thumpGain === 'number');
});

// ---- hit SE ----

test('hit SE: has oscillator and noise parameters', () => {
  const h = seDefinitions.hit;
  assert.ok(typeof h.oscType === 'string');
  assert.ok(typeof h.freqStart === 'number');
  assert.ok(typeof h.oscGain === 'number');
  assert.ok(typeof h.noiseDuration === 'number');
});

// ---- powerup SE ----

test('powerup SE: has notes array', () => {
  const p = seDefinitions.powerup;
  assert.ok(Array.isArray(p.notes));
  assert.ok(p.notes.length > 0);
  assert.ok(typeof p.step === 'number');
  assert.ok(p.step > 0);
});

// ---- boss_appear SE ----

test('boss_appear SE: has sweep parameters', () => {
  const b = seDefinitions.boss_appear;
  assert.ok(typeof b.sweepCount === 'number');
  assert.ok(b.sweepCount > 0);
  assert.ok(typeof b.sweepType === 'string');
  assert.ok(typeof b.subType === 'string');
});

// ---- boss_defeat SE ----

test('boss_defeat SE: has cascade and fanfare parameters', () => {
  const d = seDefinitions.boss_defeat;
  assert.ok(typeof d.burstCount === 'number');
  assert.ok(d.burstCount > 0);
  assert.ok(Array.isArray(d.fanfareChord));
  assert.ok(d.fanfareChord.length > 0);
  assert.ok(typeof d.fanfareType === 'string');
});

// ---- Gain values in valid range ----

test('all gain values are between 0 and 1', () => {
  const gainKeys = ['gainStart', 'noiseGain', 'thumpGain', 'oscGain', 'noteGain',
                     'shimmerGain', 'sweepGain', 'subGain', 'hitGain', 'fanfareGain'];
  for (const [name, def] of Object.entries(seDefinitions)) {
    for (const key of gainKeys) {
      if (key in def) {
        assert.ok(def[key] >= 0 && def[key] <= 1,
          `${name}.${key} = ${def[key]} out of [0,1] range`);
      }
    }
  }
});
