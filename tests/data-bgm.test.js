import test from 'node:test';
import assert from 'node:assert/strict';
import titleBGM from '../src/data/bgm/title.js';
import stageBGM from '../src/data/bgm/stage.js';
import bossBGM from '../src/data/bgm/boss.js';

const allTracks = [titleBGM, stageBGM, bossBGM];
const trackNames = ['title', 'stage', 'boss'];

// ---- Required fields ----

test('all BGM tracks have required fields: name, bpm, totalBars, melody, bass', () => {
  for (let i = 0; i < allTracks.length; i++) {
    const track = allTracks[i];
    assert.ok(typeof track.name === 'string', `${trackNames[i]}: missing name`);
    assert.ok(typeof track.bpm === 'number', `${trackNames[i]}: missing bpm`);
    assert.ok(typeof track.totalBars === 'number', `${trackNames[i]}: missing totalBars`);
    assert.ok(typeof track.melody === 'object', `${trackNames[i]}: missing melody`);
    assert.ok('bass' in track, `${trackNames[i]}: missing bass`);
  }
});

// ---- BPM ----

test('all BGM tracks have positive BPM', () => {
  for (let i = 0; i < allTracks.length; i++) {
    assert.ok(allTracks[i].bpm > 0, `${trackNames[i]}: bpm must be positive`);
  }
});

test('BGM BPM values are reasonable (60-300)', () => {
  for (let i = 0; i < allTracks.length; i++) {
    assert.ok(allTracks[i].bpm >= 60 && allTracks[i].bpm <= 300,
      `${trackNames[i]}: bpm ${allTracks[i].bpm} outside reasonable range`);
  }
});

// ---- Melody ----

test('all BGM melodies have non-empty notes array', () => {
  for (let i = 0; i < allTracks.length; i++) {
    const melody = allTracks[i].melody;
    assert.ok(Array.isArray(melody.notes), `${trackNames[i]}: melody.notes should be array`);
    assert.ok(melody.notes.length > 0, `${trackNames[i]}: melody.notes should not be empty`);
  }
});

test('all melody notes have required fields: note, beat, dur', () => {
  for (let i = 0; i < allTracks.length; i++) {
    for (const n of allTracks[i].melody.notes) {
      assert.ok(typeof n.note === 'string', `${trackNames[i]}: melody note missing 'note'`);
      assert.ok(typeof n.beat === 'number', `${trackNames[i]}: melody note missing 'beat'`);
      assert.ok(typeof n.dur === 'number', `${trackNames[i]}: melody note missing 'dur'`);
      assert.ok(n.dur > 0, `${trackNames[i]}: note duration must be positive`);
    }
  }
});

test('melody has waveType and gain', () => {
  for (let i = 0; i < allTracks.length; i++) {
    assert.ok(typeof allTracks[i].melody.waveType === 'string',
      `${trackNames[i]}: melody missing waveType`);
    assert.ok(typeof allTracks[i].melody.gain === 'number',
      `${trackNames[i]}: melody missing gain`);
  }
});

// ---- Bass ----

test('all BGM bass sections have patterns array', () => {
  for (let i = 0; i < allTracks.length; i++) {
    const bass = allTracks[i].bass;
    assert.ok(Array.isArray(bass.patterns), `${trackNames[i]}: bass.patterns should be array`);
    assert.ok(bass.patterns.length > 0, `${trackNames[i]}: bass.patterns should not be empty`);
  }
});

test('bass patterns have notes and bars arrays', () => {
  for (let i = 0; i < allTracks.length; i++) {
    for (const p of allTracks[i].bass.patterns) {
      assert.ok(Array.isArray(p.notes), `${trackNames[i]}: bass pattern missing notes`);
      assert.ok(Array.isArray(p.bars), `${trackNames[i]}: bass pattern missing bars`);
    }
  }
});

// ---- Track names ----

test('track names match: title, stage, boss', () => {
  assert.equal(titleBGM.name, 'title');
  assert.equal(stageBGM.name, 'stage');
  assert.equal(bossBGM.name, 'boss');
});

// ---- Drums ----

test('stage and boss BGM have drums', () => {
  assert.ok(stageBGM.drums !== null, 'stage should have drums');
  assert.ok(bossBGM.drums !== null, 'boss should have drums');
});

test('title BGM has no drums', () => {
  assert.equal(titleBGM.drums, null);
});

// ---- TotalBars ----

test('totalBars is a positive integer', () => {
  for (let i = 0; i < allTracks.length; i++) {
    assert.ok(Number.isInteger(allTracks[i].totalBars), `${trackNames[i]}: totalBars should be integer`);
    assert.ok(allTracks[i].totalBars > 0, `${trackNames[i]}: totalBars should be positive`);
  }
});
