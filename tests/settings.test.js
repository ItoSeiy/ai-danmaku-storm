import test from 'node:test';
import assert from 'node:assert/strict';

// ---- Mocks (must be set up before module imports) ----

function createAudioParam() {
  return {
    value: 0,
    setValueAtTime(v) { this.value = v; },
    linearRampToValueAtTime(v) { this.value = v; },
    exponentialRampToValueAtTime(v) { this.value = v; },
  };
}

function createGainNode() {
  return { gain: createAudioParam(), connect() {}, disconnect() {} };
}

class AudioContextMock {
  constructor() {
    this.currentTime = 0;
    this.sampleRate = 44100;
    this.destination = createGainNode();
  }
  createGain() { return createGainNode(); }
  createOscillator() {
    return {
      type: 'sine',
      frequency: createAudioParam(),
      connect() {}, start() {}, stop() {},
    };
  }
  createBufferSource() {
    return { buffer: null, connect() {}, start() {}, stop() {} };
  }
  createBiquadFilter() {
    return { type: 'lowpass', frequency: createAudioParam(), connect() {} };
  }
  createBuffer(ch, len) {
    const data = new Float32Array(len);
    return { getChannelData() { return data; } };
  }
}

const store = {};
globalThis.localStorage = {
  getItem(k) { return store[k] !== undefined ? store[k] : null; },
  setItem(k, v) { store[k] = String(v); },
  removeItem(k) { delete store[k]; },
  clear() { for (const k in store) delete store[k]; },
};

globalThis.AudioContext = AudioContextMock;
globalThis.window = globalThis;

import AudioManager from '../src/audio/audio-manager.js';
import { resetSettings, handleSettingsKey } from '../src/ui/settings.js';

// Initialize AudioManager so SE/volume calls work
AudioManager.init();

// ---- resetSettings ----

test('resetSettings: cursor resets to 0 (BGM)', () => {
  // Move cursor down a few times, then reset
  handleSettingsKey('ArrowDown');
  handleSettingsKey('ArrowDown');
  resetSettings();
  // After reset, cursor is at 0 (bgm). Pressing ArrowLeft adjusts BGM volume.
  const before = AudioManager.getBGMVolume();
  handleSettingsKey('ArrowLeft');
  const after = AudioManager.getBGMVolume();
  assert.ok(after < before, 'BGM volume should decrease, confirming cursor is on BGM');
  resetSettings();
});

// ---- navigation ----

test('handleSettingsKey: ArrowDown moves cursor', () => {
  resetSettings();
  // cursor=0 (bgm) → ArrowDown → cursor=1 (se)
  handleSettingsKey('ArrowDown');
  // At cursor=1 (se), ArrowLeft should adjust SE volume
  const before = AudioManager.getSEVolume();
  handleSettingsKey('ArrowLeft');
  const after = AudioManager.getSEVolume();
  assert.ok(after < before, 'SE volume should decrease, confirming cursor moved to SE');
  resetSettings();
});

test('handleSettingsKey: ArrowUp wraps around', () => {
  resetSettings();
  // cursor=0 → ArrowUp → cursor=3 (back)
  const result = handleSettingsKey('ArrowUp');
  assert.equal(result, null); // navigation returns null
  // At cursor=3 (back), pressing Enter should return "title"
  const backResult = handleSettingsKey('Enter');
  assert.equal(backResult, 'title');
  resetSettings();
});

// ---- volume adjustment ----

test('handleSettingsKey: ArrowRight increases BGM volume', () => {
  resetSettings();
  AudioManager.setBGMVolume(0.5);
  handleSettingsKey('ArrowRight');
  assert.ok(AudioManager.getBGMVolume() > 0.5);
  resetSettings();
});

test('handleSettingsKey: ArrowLeft decreases SE volume at cursor=1', () => {
  resetSettings();
  AudioManager.setSEVolume(0.8);
  handleSettingsKey('ArrowDown'); // move to SE
  handleSettingsKey('ArrowLeft');
  assert.ok(AudioManager.getSEVolume() < 0.8);
  resetSettings();
});

// ---- mute toggle ----

test('handleSettingsKey: mute toggle via Space', () => {
  resetSettings();
  const wasMuted = AudioManager.isMuted();
  handleSettingsKey('ArrowDown'); // se
  handleSettingsKey('ArrowDown'); // mute
  handleSettingsKey('Space');
  assert.notEqual(AudioManager.isMuted(), wasMuted);
  // Toggle back
  handleSettingsKey('Space');
  assert.equal(AudioManager.isMuted(), wasMuted);
  resetSettings();
});

// ---- back / escape ----

test('handleSettingsKey: back item returns "title"', () => {
  resetSettings();
  handleSettingsKey('ArrowDown'); // se
  handleSettingsKey('ArrowDown'); // mute
  handleSettingsKey('ArrowDown'); // back
  const result = handleSettingsKey('KeyZ');
  assert.equal(result, 'title');
  resetSettings();
});

test('handleSettingsKey: Escape always returns "title"', () => {
  resetSettings();
  const result = handleSettingsKey('Escape');
  assert.equal(result, 'title');
  resetSettings();
});

// ---- drawSettings ----

test('drawSettings: renders without throwing on mock canvas context', async () => {
  const { drawSettings } = await import('../src/ui/settings.js');
  const calls = [];
  const mockCtx = new Proxy({}, {
    get(target, prop) {
      if (prop === 'fillText' || prop === 'fillRect' || prop === 'strokeRect') {
        return (...args) => calls.push([prop, ...args]);
      }
      if (prop === 'save' || prop === 'restore') return () => {};
      if (prop === 'measureText') return () => ({ width: 100 });
      // Return a no-op setter/getter for style properties
      return undefined;
    },
    set() { return true; },
  });
  drawSettings(mockCtx, 0);
  assert.ok(calls.length > 0, 'drawSettings should call canvas drawing methods');
});
