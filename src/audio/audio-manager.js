// AudioManager — Data-driven ES Module engine
// BGM data and SE definitions are imported from src/data/

import titleData from '../data/bgm/title.js';
import stageData from '../data/bgm/stage.js';
import bossData  from '../data/bgm/boss.js';
import seDefs    from '../data/se/definitions.js';

let ctx = null, masterGain = null, bgmGain = null, seGain = null;
let bgmVolume = 0.7, seVolume = 0.8, muted = false;
let currentBGM = null, initialized = false;
const STORAGE_KEY = "danmaku_audio_settings";

// ---- Note Frequencies ----
const NOTE = {};
const NAMES = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
for (let o = 0; o <= 8; o++)
  for (let i = 0; i < 12; i++)
    NOTE[NAMES[i] + o] = 440 * Math.pow(2, ((o + 1) * 12 + i - 69) / 12);
const FLATS = { Db:"C#", Eb:"D#", Fb:"E", Gb:"F#", Ab:"G#", Bb:"A#" };
for (let o = 0; o <= 8; o++)
  for (const [f, s] of Object.entries(FLATS))
    NOTE[f + o] = NOTE[s + o];
function n(name) { return NOTE[name] || 440; }

// ---- Audio Helpers ----

function scheduleNote(dest, freq, start, dur, type, gv) {
  if (!ctx) return;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type || "square";
  osc.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(gv !== undefined ? gv : 0.3, start);
  g.gain.setValueAtTime(0, start + dur - 0.005);
  osc.connect(g); g.connect(dest);
  osc.start(start); osc.stop(start + dur);
  return osc;
}

function noiseBuf(dur) {
  const len = ctx.sampleRate * dur, buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

// SE micro-helpers: reduce Web Audio boilerplate
function makeOsc(type, fStart, fEnd, fDur, gStart, gDur, dest) {
  const t = ctx.currentTime, osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(fStart, t);
  if (fEnd) osc.frequency.exponentialRampToValueAtTime(fEnd, t + fDur);
  g.gain.setValueAtTime(gStart, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + gDur);
  osc.connect(g); g.connect(dest || seGain);
  osc.start(t); osc.stop(t + gDur);
}

function makeOscAt(t, type, fStart, fEnd, fDur, gStart, gDur, dest) {
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(fStart, t);
  if (fEnd) osc.frequency.exponentialRampToValueAtTime(fEnd, t + fDur);
  g.gain.setValueAtTime(gStart, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + gDur);
  osc.connect(g); g.connect(dest || seGain);
  osc.start(t); osc.stop(t + gDur);
}

function makeNoiseAt(t, dur, filterFreq, filterEnd, gain, dest) {
  const src = ctx.createBufferSource(), ng = ctx.createGain();
  const lp = ctx.createBiquadFilter();
  src.buffer = noiseBuf(dur);
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(filterFreq, t);
  lp.frequency.exponentialRampToValueAtTime(filterEnd, t + dur);
  ng.gain.setValueAtTime(gain, t);
  ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(lp); lp.connect(ng); ng.connect(dest || seGain);
  src.start(t);
}

function makeHihatAt(t, dur, filterFreq, gain, dest) {
  const src = ctx.createBufferSource(), hg = ctx.createGain();
  const hp = ctx.createBiquadFilter();
  src.buffer = noiseBuf(dur);
  hp.type = "highpass"; hp.frequency.value = filterFreq;
  hg.gain.setValueAtTime(gain, t);
  hg.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(hp); hp.connect(hg); hg.connect(dest);
  src.start(t); return src;
}

// ====== Generic BGM Engine ======

const bgmDataMap = { title: titleData, stage: stageData, boss: bossData };

function createBGM(data) {
  const beatLen = 60 / data.bpm, loopLen = beatLen * 4 * data.totalBars;

  function scheduleDrums(merger, baseTime, nodes) {
    if (!data.drums) return;
    const d = data.drums;
    const totalSubs = d.kick && d.kick.resolution === 'sixteenth' ? 16 : 4;
    const subMul = totalSubs === 16 ? 0.25 : 1;
    for (let bar = 0; bar < data.totalBars; bar++) {
      for (let sub = 0; sub < totalSubs; sub++) {
        const t = baseTime + (bar * 4 + sub * subMul) * beatLen;
        if (d.kick && d.kick.hits.includes(sub)) {
          makeOscAt(t, "sine", d.kick.freqStart, d.kick.freqEnd, d.kick.freqRampDur,
            d.kick.gainStart, d.kick.duration, merger);
        }
        if (d.snare && d.snare.hits.includes(sub)) {
          const src = ctx.createBufferSource(), sg = ctx.createGain();
          src.buffer = noiseBuf(d.snare.duration);
          sg.gain.setValueAtTime(d.snare.gain, t);
          sg.gain.exponentialRampToValueAtTime(0.001, t + d.snare.duration);
          src.connect(sg); sg.connect(merger); src.start(t); nodes.push(src);
        }
        if (d.hihat) {
          const hit = d.hihat.hits ? d.hihat.hits.includes(sub) : true;
          if (hit) {
            const gain = d.hihat.gain !== undefined ? d.hihat.gain
              : (sub % 2 === 0 ? d.hihat.gainStrong : d.hihat.gainWeak);
            nodes.push(makeHihatAt(t, d.hihat.duration, d.hihat.filterFreq, gain, merger));
          }
        }
      }
    }
  }

  function start() {
    const merger = ctx.createGain();
    merger.gain.value = 1.0; merger.connect(bgmGain);
    const allNodes = [];
    let loopInterval = null;

    function scheduleLoop(baseTime) {
      for (const m of data.melody.notes) {
        const t = baseTime + m.beat * beatLen;
        const osc = scheduleNote(merger, n(m.note), t,
          m.dur * beatLen * data.melody.gate, data.melody.waveType, data.melody.gain);
        if (osc) allNodes.push(osc);
      }
      const b = data.bass, subLen = 4 / b.subdivisions;
      for (const pat of b.patterns) {
        for (const bar of pat.bars) {
          for (let s = 0; s < b.subdivisions; s++) {
            const t = baseTime + (bar * 4 + s * subLen) * beatLen;
            const dur = beatLen * subLen * b.gate;
            if (b.mode === 'cycle') {
              const osc = scheduleNote(merger, n(pat.notes[s % pat.notes.length]), t, dur, b.waveType, b.gain);
              if (osc) allNodes.push(osc);
            } else if (b.mode === 'chord') {
              for (const ns of pat.notes) {
                const osc = scheduleNote(merger, n(ns), t, dur, b.waveType, b.gain);
                if (osc) allNodes.push(osc);
              }
            } else {
              const osc = scheduleNote(merger, n(pat.notes[0]), t, dur, b.waveType, b.gain);
              if (osc) allNodes.push(osc);
            }
          }
        }
      }
      scheduleDrums(merger, baseTime, allNodes);
    }

    const t0 = ctx.currentTime + 0.05;
    scheduleLoop(t0);
    let next = t0 + loopLen;
    loopInterval = setInterval(() => {
      if (ctx.currentTime > next - 2) { scheduleLoop(next); next += loopLen; }
    }, 1000);

    return { stop() {
      clearInterval(loopInterval);
      for (const nd of allNodes) { try { nd.stop(ctx.currentTime + 0.01); } catch (e) {} }
      allNodes.length = 0; merger.disconnect();
    }};
  }
  return { start };
}

// ====== SE Template Renderers ======

const seRenderers = {
  tonePulse(p) {
    makeOsc(p.type, p.freqStart, p.freqEnd, p.freqRampDur, p.gainStart, p.duration);
  },
  noiseThump(p) {
    const t = ctx.currentTime;
    makeNoiseAt(t, p.noiseDuration, p.filterFreqStart, p.filterFreqEnd, p.noiseGain);
    makeOscAt(t, p.thumpType, p.thumpFreqStart, p.thumpFreqEnd, p.thumpFreqRampDur,
      p.thumpGain, p.thumpDuration);
  },
  sweepNoise(p) {
    const t = ctx.currentTime;
    makeOscAt(t, p.oscType, p.freqStart, p.freqEnd, p.freqRampDur, p.oscGain, p.oscDuration);
    const src = ctx.createBufferSource(), ng = ctx.createGain();
    src.buffer = noiseBuf(p.noiseDuration);
    ng.gain.setValueAtTime(p.noiseGain, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + p.noiseDuration);
    src.connect(ng); ng.connect(seGain); src.start(t);
  },
  arpeggio(p) {
    const t = ctx.currentTime;
    p.notes.forEach((name, i) => {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = p.waveType;
      osc.frequency.setValueAtTime(n(name), t + i * p.step);
      g.gain.setValueAtTime(p.noteGain, t + i * p.step);
      g.gain.setValueAtTime(p.noteGain, t + i * p.step + p.step * 0.8);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * p.step + p.step * 1.5);
      osc.connect(g); g.connect(seGain);
      osc.start(t + i * p.step); osc.stop(t + i * p.step + p.step * 1.5);
    });
    const sT = t + p.notes.length * p.step;
    const sh = ctx.createOscillator(), sg = ctx.createGain();
    sh.type = p.shimmerType;
    sh.frequency.setValueAtTime(n(p.shimmerNote), sT);
    sg.gain.setValueAtTime(p.shimmerGain, sT);
    sg.gain.exponentialRampToValueAtTime(0.001, sT + p.shimmerDuration);
    sh.connect(sg); sg.connect(seGain); sh.start(sT); sh.stop(sT + p.shimmerDuration);
  },
  siren(p) {
    const t = ctx.currentTime;
    for (let i = 0; i < p.sweepCount; i++) {
      const off = i * p.sweepInterval;
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = p.sweepType;
      osc.frequency.setValueAtTime(p.freqStart, t + off);
      osc.frequency.linearRampToValueAtTime(p.freqPeak, t + off + p.sweepDuration / 2);
      osc.frequency.linearRampToValueAtTime(p.freqStart, t + off + p.sweepDuration);
      g.gain.setValueAtTime(p.sweepGain, t + off);
      g.gain.setValueAtTime(p.sweepGain, t + off + p.sweepDuration - 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + off + p.sweepDuration);
      osc.connect(g); g.connect(seGain);
      osc.start(t + off); osc.stop(t + off + p.sweepDuration);
    }
    makeOscAt(t, p.subType, p.subFreq, null, 0, p.subGain, p.subDuration);
  },
  explosionCascade(p) {
    const t = ctx.currentTime;
    for (let i = 0; i < p.burstCount; i++) {
      const off = i * p.burstInterval;
      makeNoiseAt(t + off, p.noiseDuration,
        p.filterFreqBase + i * p.filterFreqStep, p.filterFreqEnd, p.noiseGain);
      makeOscAt(t + off, p.hitType,
        p.hitFreqBase + i * p.hitFreqStep, p.hitFreqEnd, p.hitDuration,
        p.hitGain, p.hitDuration);
    }
    const ft = t + p.fanfareDelay;
    for (const name of p.fanfareChord) {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = p.fanfareType;
      osc.frequency.setValueAtTime(n(name), ft);
      g.gain.setValueAtTime(p.fanfareGain, ft);
      g.gain.exponentialRampToValueAtTime(0.001, ft + p.fanfareDuration);
      osc.connect(g); g.connect(seGain); osc.start(ft); osc.stop(ft + p.fanfareDuration);
    }
  },
};

// ====== Public API ======

function init() {
  if (initialized) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  masterGain = ctx.createGain(); masterGain.connect(ctx.destination);
  bgmGain = ctx.createGain(); bgmGain.connect(masterGain);
  seGain = ctx.createGain(); seGain.connect(masterGain);
  initialized = true; loadSettings(); applyVolumes();
}

function applyVolumes() {
  if (!initialized) return;
  bgmGain.gain.setValueAtTime(muted ? 0 : bgmVolume, ctx.currentTime);
  seGain.gain.setValueAtTime(muted ? 0 : seVolume, ctx.currentTime);
}

function playBGM(track) {
  if (!initialized || !bgmDataMap[track]) return;
  if (currentBGM) {
    const oldBGM = currentBGM;
    bgmGain.gain.setValueAtTime(bgmGain.gain.value, ctx.currentTime);
    bgmGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
    setTimeout(() => {
      oldBGM.stop();
      bgmGain.gain.setValueAtTime(muted ? 0 : bgmVolume, ctx.currentTime);
      const h = createBGM(bgmDataMap[track]).start();
      currentBGM = { track, stop: h.stop };
    }, 350);
    currentBGM = null; return;
  }
  const h = createBGM(bgmDataMap[track]).start();
  currentBGM = { track, stop: h.stop };
}

function stopBGM() {
  if (!initialized || !currentBGM) return;
  currentBGM.stop(); currentBGM = null;
}

function playSE(type) {
  if (!initialized) return;
  const def = seDefs[type];
  if (def && seRenderers[def.template]) seRenderers[def.template](def);
}

function setBGMVolume(v) { bgmVolume = Math.max(0, Math.min(1, v)); applyVolumes(); saveSettings(); }
function setSEVolume(v) { seVolume = Math.max(0, Math.min(1, v)); applyVolumes(); saveSettings(); }
function getBGMVolume() { return bgmVolume; }
function getSEVolume() { return seVolume; }
function toggleMute() { muted = !muted; applyVolumes(); saveSettings(); }
function isMuted() { return muted; }

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (typeof d.bgmVolume === "number") bgmVolume = d.bgmVolume;
      if (typeof d.seVolume === "number") seVolume = d.seVolume;
      if (typeof d.muted === "boolean") muted = d.muted;
      applyVolumes();
    }
  } catch (e) {}
}

function saveSettings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ bgmVolume, seVolume, muted }));
  } catch (e) {}
}

const AudioManager = {
  init, playBGM, stopBGM, playSE,
  setBGMVolume, setSEVolume, getBGMVolume, getSEVolume,
  toggleMute, isMuted, loadSettings, saveSettings,
};
export default AudioManager;
export { AudioManager };
