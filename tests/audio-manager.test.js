import test from 'node:test';
import assert from 'node:assert/strict';

// ---- Mocks ----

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

// ---- init ----

test('init: AudioManager can be initialized', () => {
  localStorage.clear();
  AudioManager.init();
  // No throw means success — AudioContext was created
  assert.ok(true);
});

test('init: calling init twice does not throw', () => {
  AudioManager.init();
  assert.ok(true);
});

// ---- BGM volume ----

test('getBGMVolume: default is 0.7', () => {
  // After init with empty localStorage, default is 0.7
  const vol = AudioManager.getBGMVolume();
  assert.ok(Math.abs(vol - 0.7) < 0.01, `Expected ~0.7, got ${vol}`);
});

test('setBGMVolume / getBGMVolume roundtrip', () => {
  AudioManager.setBGMVolume(0.5);
  assert.ok(Math.abs(AudioManager.getBGMVolume() - 0.5) < 0.001);
});

test('setBGMVolume clamps to [0, 1]', () => {
  AudioManager.setBGMVolume(-0.5);
  assert.equal(AudioManager.getBGMVolume(), 0);
  AudioManager.setBGMVolume(1.5);
  assert.equal(AudioManager.getBGMVolume(), 1);
});

// ---- SE volume ----

test('setSEVolume / getSEVolume roundtrip', () => {
  AudioManager.setSEVolume(0.3);
  assert.ok(Math.abs(AudioManager.getSEVolume() - 0.3) < 0.001);
});

test('setSEVolume clamps to [0, 1]', () => {
  AudioManager.setSEVolume(-1);
  assert.equal(AudioManager.getSEVolume(), 0);
  AudioManager.setSEVolume(2);
  assert.equal(AudioManager.getSEVolume(), 1);
});

// ---- mute ----

test('toggleMute: starts unmuted, toggles on then off', () => {
  // Reset to unmuted state
  if (AudioManager.isMuted()) AudioManager.toggleMute();
  assert.equal(AudioManager.isMuted(), false);

  AudioManager.toggleMute();
  assert.equal(AudioManager.isMuted(), true);

  AudioManager.toggleMute();
  assert.equal(AudioManager.isMuted(), false);
});

// ---- saveSettings / loadSettings ----

test('saveSettings persists to localStorage', () => {
  AudioManager.setBGMVolume(0.4);
  AudioManager.setSEVolume(0.6);
  AudioManager.saveSettings();

  const raw = localStorage.getItem('danmaku_audio_settings');
  assert.ok(raw !== null, 'Settings should be stored');
  const data = JSON.parse(raw);
  assert.ok(Math.abs(data.bgmVolume - 0.4) < 0.001);
  assert.ok(Math.abs(data.seVolume - 0.6) < 0.001);
});

test('loadSettings restores values from localStorage', () => {
  localStorage.setItem('danmaku_audio_settings', JSON.stringify({
    bgmVolume: 0.25,
    seVolume: 0.35,
    muted: true,
  }));
  AudioManager.loadSettings();
  assert.ok(Math.abs(AudioManager.getBGMVolume() - 0.25) < 0.001);
  assert.ok(Math.abs(AudioManager.getSEVolume() - 0.35) < 0.001);
  assert.equal(AudioManager.isMuted(), true);
});

test('loadSettings: corrupted data does not throw', () => {
  localStorage.setItem('danmaku_audio_settings', 'NOT_JSON');
  AudioManager.loadSettings(); // should not throw
  assert.ok(true);
});

// ---- playSE ----

test('playSE: known SE type does not throw', () => {
  AudioManager.playSE('shot');
  AudioManager.playSE('explosion');
  AudioManager.playSE('hit');
  AudioManager.playSE('powerup');
  AudioManager.playSE('boss_appear');
  AudioManager.playSE('boss_defeat');
  assert.ok(true);
});

test('playSE: unknown SE type does not throw', () => {
  AudioManager.playSE('nonexistent');
  assert.ok(true);
});
