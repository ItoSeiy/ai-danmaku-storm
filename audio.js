// ============================================================
//  DANMAKU STORM — Audio Module (Web Audio API Chiptune)
//  No external audio files required. All sounds are generated
//  procedurally using OscillatorNode and noise buffers.
// ============================================================

const AudioManager = (() => {
  "use strict";

  // ---- Internal State ----
  let ctx = null;           // AudioContext
  let masterGain = null;    // Master volume node
  let bgmGain = null;       // BGM volume node
  let seGain = null;        // SE volume node

  let bgmVolume = 0.7;
  let seVolume = 0.8;
  let muted = false;
  let currentBGM = null;    // { track, nodes, stop() }
  let initialized = false;

  const STORAGE_KEY = "danmaku_audio_settings";

  // ---- Note Frequencies (A4 = 440Hz) ----
  const NOTE = {};
  const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  for (let oct = 0; oct <= 8; oct++) {
    for (let i = 0; i < 12; i++) {
      const midi = (oct + 1) * 12 + i;
      NOTE[NOTE_NAMES[i] + oct] = 440 * Math.pow(2, (midi - 69) / 12);
    }
  }

  // Add enharmonic (flat) aliases: Db=C#, Eb=D#, Gb=F#, Ab=G#, Bb=A#
  const FLAT_MAP = { "Db": "C#", "Eb": "D#", "Fb": "E", "Gb": "F#", "Ab": "G#", "Bb": "A#" };
  for (let oct = 0; oct <= 8; oct++) {
    for (const [flat, sharp] of Object.entries(FLAT_MAP)) {
      NOTE[flat + oct] = NOTE[sharp + oct];
    }
  }

  // Helper: shorthand for note frequency
  function n(name) { return NOTE[name] || 440; }

  // ---- Utility: schedule an oscillator note ----
  function scheduleNote(dest, freq, start, dur, type, gainVal) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || "square";
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(gainVal !== undefined ? gainVal : 0.3, start);
    g.gain.setValueAtTime(0, start + dur - 0.005);
    osc.connect(g);
    g.connect(dest);
    osc.start(start);
    osc.stop(start + dur);
    return osc;
  }

  // ---- Utility: create noise buffer ----
  function createNoiseBuffer(duration) {
    const len = ctx.sampleRate * duration;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  // ======================================================
  //  BGM DEFINITIONS — Each returns { start(), stop() }
  // ======================================================

  // ---- BGM: Title Screen ----
  // Calm, mysterious chiptune. C minor pentatonic melody with arpeggiated bass.
  function createTitleBGM() {
    const bpm = 100;
    const beatLen = 60 / bpm;
    const barLen = beatLen * 4;
    const totalBars = 8;
    const loopLen = barLen * totalBars;

    // Melody: gentle triangle wave, C minor pentatonic
    const melody = [
      // bar 1
      { note: "C4", beat: 0, dur: 2 },
      { note: "Eb4", beat: 2, dur: 1 },
      { note: "G4", beat: 3, dur: 1 },
      // bar 2
      { note: "Bb4", beat: 4, dur: 2 },
      { note: "G4", beat: 6, dur: 1 },
      { note: "Eb4", beat: 7, dur: 1 },
      // bar 3
      { note: "F4", beat: 8, dur: 2 },
      { note: "Eb4", beat: 10, dur: 1 },
      { note: "C4", beat: 11, dur: 1 },
      // bar 4
      { note: "Eb4", beat: 12, dur: 3 },
      { note: "D4", beat: 15, dur: 1 },
      // bar 5
      { note: "C4", beat: 16, dur: 1.5 },
      { note: "Eb4", beat: 17.5, dur: 0.5 },
      { note: "G4", beat: 18, dur: 1 },
      { note: "Bb4", beat: 19, dur: 1 },
      // bar 6
      { note: "C5", beat: 20, dur: 2 },
      { note: "Bb4", beat: 22, dur: 1 },
      { note: "G4", beat: 23, dur: 1 },
      // bar 7
      { note: "Ab4", beat: 24, dur: 1 },
      { note: "G4", beat: 25, dur: 1 },
      { note: "F4", beat: 26, dur: 1 },
      { note: "Eb4", beat: 27, dur: 1 },
      // bar 8
      { note: "C4", beat: 28, dur: 3 },
      { note: "G3", beat: 31, dur: 1 },
    ];

    // Bass: arpeggiated pattern (square wave, low volume)
    const bassPattern = [
      // Cm
      { notes: ["C2", "G2", "C3", "G2"], bars: [0, 2, 4, 6] },
      // Ab
      { notes: ["Ab1", "Eb2", "Ab2", "Eb2"], bars: [1, 5] },
      // Fm
      { notes: ["F2", "C3", "F3", "C3"], bars: [3] },
      // Bb
      { notes: ["Bb1", "F2", "Bb2", "F2"], bars: [7] },
    ];

    function start() {
      const merger = ctx.createGain();
      merger.gain.value = 1.0;
      merger.connect(bgmGain);

      const allOscillators = [];
      let loopInterval = null;

      function scheduleLoop(baseTime) {
        // Melody
        for (const m of melody) {
          const t = baseTime + m.beat * beatLen;
          const osc = scheduleNote(merger, n(m.note), t, m.dur * beatLen * 0.9, "triangle", 0.25);
          if (osc) allOscillators.push(osc);
        }

        // Bass arpeggios
        for (const bp of bassPattern) {
          for (const bar of bp.bars) {
            for (let beat = 0; beat < 4; beat++) {
              const t = baseTime + (bar * 4 + beat) * beatLen;
              const noteIdx = beat % bp.notes.length;
              const osc = scheduleNote(merger, n(bp.notes[noteIdx]), t, beatLen * 0.8, "square", 0.12);
              if (osc) allOscillators.push(osc);
            }
          }
        }
      }

      // Schedule first loop
      const startTime = ctx.currentTime + 0.05;
      scheduleLoop(startTime);

      // Schedule overlapping loops
      let nextLoopTime = startTime + loopLen;
      loopInterval = setInterval(() => {
        if (ctx.currentTime > nextLoopTime - 2) {
          scheduleLoop(nextLoopTime);
          nextLoopTime += loopLen;
        }
      }, 1000);

      return {
        stop() {
          clearInterval(loopInterval);
          for (const osc of allOscillators) {
            try { osc.stop(ctx.currentTime + 0.01); } catch (e) { /* already stopped */ }
          }
          allOscillators.length = 0;
          merger.disconnect();
        }
      };
    }

    return { start };
  }

  // ---- BGM: Stage (Normal) ----
  // Upbeat, driving chiptune. E minor with energetic pulse bass.
  function createStageBGM() {
    const bpm = 150;
    const beatLen = 60 / bpm;
    const barLen = beatLen * 4;
    const totalBars = 8;
    const loopLen = barLen * totalBars;

    // Melody: square wave, E minor scale, energetic
    const melody = [
      // bar 1: quick ascending run
      { note: "E4", beat: 0, dur: 0.5 },
      { note: "G4", beat: 0.5, dur: 0.5 },
      { note: "A4", beat: 1, dur: 0.5 },
      { note: "B4", beat: 1.5, dur: 0.5 },
      { note: "D5", beat: 2, dur: 1 },
      { note: "B4", beat: 3, dur: 0.5 },
      { note: "A4", beat: 3.5, dur: 0.5 },
      // bar 2
      { note: "G4", beat: 4, dur: 1 },
      { note: "A4", beat: 5, dur: 0.5 },
      { note: "B4", beat: 5.5, dur: 0.5 },
      { note: "E5", beat: 6, dur: 1.5 },
      { note: "D5", beat: 7.5, dur: 0.5 },
      // bar 3
      { note: "C5", beat: 8, dur: 0.5 },
      { note: "B4", beat: 8.5, dur: 0.5 },
      { note: "A4", beat: 9, dur: 1 },
      { note: "G4", beat: 10, dur: 0.5 },
      { note: "A4", beat: 10.5, dur: 0.5 },
      { note: "B4", beat: 11, dur: 1 },
      // bar 4
      { note: "A4", beat: 12, dur: 1 },
      { note: "G4", beat: 13, dur: 1 },
      { note: "F#4", beat: 14, dur: 1 },
      { note: "E4", beat: 15, dur: 1 },
      // bar 5: variation
      { note: "E5", beat: 16, dur: 0.5 },
      { note: "D5", beat: 16.5, dur: 0.5 },
      { note: "B4", beat: 17, dur: 0.5 },
      { note: "A4", beat: 17.5, dur: 0.5 },
      { note: "G4", beat: 18, dur: 1 },
      { note: "B4", beat: 19, dur: 0.5 },
      { note: "D5", beat: 19.5, dur: 0.5 },
      // bar 6
      { note: "E5", beat: 20, dur: 1.5 },
      { note: "D5", beat: 21.5, dur: 0.5 },
      { note: "C5", beat: 22, dur: 0.5 },
      { note: "B4", beat: 22.5, dur: 0.5 },
      { note: "A4", beat: 23, dur: 0.5 },
      { note: "G4", beat: 23.5, dur: 0.5 },
      // bar 7
      { note: "F#4", beat: 24, dur: 0.5 },
      { note: "G4", beat: 24.5, dur: 0.5 },
      { note: "A4", beat: 25, dur: 0.5 },
      { note: "B4", beat: 25.5, dur: 0.5 },
      { note: "C5", beat: 26, dur: 1 },
      { note: "B4", beat: 27, dur: 0.5 },
      { note: "A4", beat: 27.5, dur: 0.5 },
      // bar 8: ending phrase
      { note: "B4", beat: 28, dur: 1 },
      { note: "G4", beat: 29, dur: 1 },
      { note: "E4", beat: 30, dur: 1.5 },
      { note: "D4", beat: 31.5, dur: 0.5 },
    ];

    // Pulse bass: driving eighth notes
    const bassNotes = [
      { note: "E2", bars: [0, 4] },
      { note: "C2", bars: [1, 5] },
      { note: "D2", bars: [2, 6] },
      { note: "B1", bars: [3, 7] },
    ];

    // Drum-like noise hits on beats
    function scheduleDrums(merger, baseTime) {
      const nodes = [];
      for (let bar = 0; bar < totalBars; bar++) {
        for (let beat = 0; beat < 4; beat++) {
          const t = baseTime + (bar * 4 + beat) * beatLen;
          // Kick on 1 and 3
          if (beat === 0 || beat === 2) {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(150, t);
            osc.frequency.exponentialRampToValueAtTime(40, t + 0.08);
            g.gain.setValueAtTime(0.3, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
            osc.connect(g);
            g.connect(merger);
            osc.start(t);
            osc.stop(t + 0.1);
            nodes.push(osc);
          }
          // Hi-hat on every beat
          const noiseBuf = createNoiseBuffer(0.05);
          const src = ctx.createBufferSource();
          const hg = ctx.createGain();
          const hp = ctx.createBiquadFilter();
          src.buffer = noiseBuf;
          hp.type = "highpass";
          hp.frequency.value = 8000;
          hg.gain.setValueAtTime(beat % 2 === 0 ? 0.08 : 0.05, t);
          hg.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
          src.connect(hp);
          hp.connect(hg);
          hg.connect(merger);
          src.start(t);
          nodes.push(src);
        }
      }
      return nodes;
    }

    function start() {
      const merger = ctx.createGain();
      merger.gain.value = 1.0;
      merger.connect(bgmGain);

      const allNodes = [];
      let loopInterval = null;

      function scheduleLoop(baseTime) {
        // Melody
        for (const m of melody) {
          const t = baseTime + m.beat * beatLen;
          const osc = scheduleNote(merger, n(m.note), t, m.dur * beatLen * 0.85, "square", 0.2);
          if (osc) allNodes.push(osc);
        }

        // Bass
        for (const bp of bassNotes) {
          for (const bar of bp.bars) {
            for (let eighth = 0; eighth < 8; eighth++) {
              const t = baseTime + (bar * 4 + eighth * 0.5) * beatLen;
              const osc = scheduleNote(merger, n(bp.note), t, beatLen * 0.4, "square", 0.15);
              if (osc) allNodes.push(osc);
            }
          }
        }

        // Drums
        const drumNodes = scheduleDrums(merger, baseTime);
        allNodes.push(...drumNodes);
      }

      const startTime = ctx.currentTime + 0.05;
      scheduleLoop(startTime);

      let nextLoopTime = startTime + loopLen;
      loopInterval = setInterval(() => {
        if (ctx.currentTime > nextLoopTime - 2) {
          scheduleLoop(nextLoopTime);
          nextLoopTime += loopLen;
        }
      }, 1000);

      return {
        stop() {
          clearInterval(loopInterval);
          for (const nd of allNodes) {
            try { nd.stop(ctx.currentTime + 0.01); } catch (e) { /* already stopped */ }
          }
          allNodes.length = 0;
          merger.disconnect();
        }
      };
    }

    return { start };
  }

  // ---- BGM: Boss Battle ----
  // Intense, heavy chiptune. D minor, fast tempo, dissonant tension.
  function createBossBGM() {
    const bpm = 170;
    const beatLen = 60 / bpm;
    const barLen = beatLen * 4;
    const totalBars = 8;
    const loopLen = barLen * totalBars;

    // Melody: aggressive sawtooth, D minor
    const melody = [
      // bar 1: driving staccato
      { note: "D5", beat: 0, dur: 0.25 },
      { note: "D5", beat: 0.5, dur: 0.25 },
      { note: "F5", beat: 1, dur: 0.5 },
      { note: "E5", beat: 1.5, dur: 0.25 },
      { note: "D5", beat: 2, dur: 0.5 },
      { note: "C5", beat: 2.5, dur: 0.25 },
      { note: "A4", beat: 3, dur: 0.5 },
      { note: "Bb4", beat: 3.5, dur: 0.5 },
      // bar 2
      { note: "C5", beat: 4, dur: 0.25 },
      { note: "D5", beat: 4.5, dur: 0.25 },
      { note: "F5", beat: 5, dur: 0.5 },
      { note: "G5", beat: 5.5, dur: 0.5 },
      { note: "A5", beat: 6, dur: 1 },
      { note: "G5", beat: 7, dur: 0.5 },
      { note: "F5", beat: 7.5, dur: 0.5 },
      // bar 3
      { note: "E5", beat: 8, dur: 0.5 },
      { note: "F5", beat: 8.5, dur: 0.5 },
      { note: "E5", beat: 9, dur: 0.5 },
      { note: "D5", beat: 9.5, dur: 0.5 },
      { note: "C5", beat: 10, dur: 0.5 },
      { note: "Bb4", beat: 10.5, dur: 0.5 },
      { note: "A4", beat: 11, dur: 1 },
      // bar 4: tension build
      { note: "D5", beat: 12, dur: 0.25 },
      { note: "E5", beat: 12.5, dur: 0.25 },
      { note: "F5", beat: 13, dur: 0.25 },
      { note: "G5", beat: 13.5, dur: 0.25 },
      { note: "A5", beat: 14, dur: 0.25 },
      { note: "Bb5", beat: 14.5, dur: 0.25 },
      { note: "A5", beat: 15, dur: 0.5 },
      { note: "G5", beat: 15.5, dur: 0.5 },
      // bar 5: climax
      { note: "F5", beat: 16, dur: 1 },
      { note: "E5", beat: 17, dur: 0.5 },
      { note: "D5", beat: 17.5, dur: 0.5 },
      { note: "C5", beat: 18, dur: 0.5 },
      { note: "D5", beat: 18.5, dur: 0.5 },
      { note: "E5", beat: 19, dur: 0.5 },
      { note: "F5", beat: 19.5, dur: 0.5 },
      // bar 6
      { note: "G5", beat: 20, dur: 0.5 },
      { note: "A5", beat: 20.5, dur: 0.5 },
      { note: "Bb5", beat: 21, dur: 1 },
      { note: "A5", beat: 22, dur: 0.5 },
      { note: "G5", beat: 22.5, dur: 0.5 },
      { note: "F5", beat: 23, dur: 0.5 },
      { note: "E5", beat: 23.5, dur: 0.5 },
      // bar 7: descending fury
      { note: "D5", beat: 24, dur: 0.25 },
      { note: "C5", beat: 24.5, dur: 0.25 },
      { note: "Bb4", beat: 25, dur: 0.25 },
      { note: "A4", beat: 25.5, dur: 0.25 },
      { note: "G4", beat: 26, dur: 0.5 },
      { note: "A4", beat: 26.5, dur: 0.5 },
      { note: "Bb4", beat: 27, dur: 0.5 },
      { note: "C5", beat: 27.5, dur: 0.5 },
      // bar 8: resolve back
      { note: "D5", beat: 28, dur: 1 },
      { note: "A4", beat: 29, dur: 0.5 },
      { note: "D4", beat: 29.5, dur: 0.5 },
      { note: "D5", beat: 30, dur: 1 },
      { note: "F5", beat: 31, dur: 0.5 },
      { note: "D5", beat: 31.5, dur: 0.5 },
    ];

    // Heavy bass: power chords style
    const bassChords = [
      { notes: ["D2", "A2"], bars: [0, 4] },
      { notes: ["Bb1", "F2"], bars: [1, 5] },
      { notes: ["C2", "G2"], bars: [2, 6] },
      { notes: ["A1", "E2"], bars: [3, 7] },
    ];

    // Aggressive drum pattern
    function scheduleDrums(merger, baseTime) {
      const nodes = [];
      for (let bar = 0; bar < totalBars; bar++) {
        for (let sixteenth = 0; sixteenth < 16; sixteenth++) {
          const t = baseTime + (bar * 4 + sixteenth * 0.25) * beatLen;
          // Kick on 1, 3, and syncopated hits
          if (sixteenth === 0 || sixteenth === 4 || sixteenth === 8 || sixteenth === 10 || sixteenth === 12) {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(180, t);
            osc.frequency.exponentialRampToValueAtTime(35, t + 0.1);
            g.gain.setValueAtTime(0.35, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
            osc.connect(g);
            g.connect(merger);
            osc.start(t);
            osc.stop(t + 0.12);
            nodes.push(osc);
          }
          // Snare on 2 and 4
          if (sixteenth === 4 || sixteenth === 12) {
            const noiseBuf = createNoiseBuffer(0.1);
            const src = ctx.createBufferSource();
            const sg = ctx.createGain();
            src.buffer = noiseBuf;
            sg.gain.setValueAtTime(0.15, t);
            sg.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
            src.connect(sg);
            sg.connect(merger);
            src.start(t);
            nodes.push(src);
          }
          // Fast hi-hat on every sixteenth
          if (sixteenth % 2 === 0) {
            const noiseBuf = createNoiseBuffer(0.03);
            const src = ctx.createBufferSource();
            const hg = ctx.createGain();
            const hp = ctx.createBiquadFilter();
            src.buffer = noiseBuf;
            hp.type = "highpass";
            hp.frequency.value = 9000;
            hg.gain.setValueAtTime(0.06, t);
            hg.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
            src.connect(hp);
            hp.connect(hg);
            hg.connect(merger);
            src.start(t);
            nodes.push(src);
          }
        }
      }
      return nodes;
    }

    function start() {
      const merger = ctx.createGain();
      merger.gain.value = 1.0;
      merger.connect(bgmGain);

      const allNodes = [];
      let loopInterval = null;

      function scheduleLoop(baseTime) {
        // Melody (sawtooth for aggressive tone)
        for (const m of melody) {
          const t = baseTime + m.beat * beatLen;
          const osc = scheduleNote(merger, n(m.note), t, m.dur * beatLen * 0.8, "sawtooth", 0.18);
          if (osc) allNodes.push(osc);
        }

        // Bass power chords
        for (const bc of bassChords) {
          for (const bar of bc.bars) {
            for (let eighth = 0; eighth < 8; eighth++) {
              const t = baseTime + (bar * 4 + eighth * 0.5) * beatLen;
              for (const noteStr of bc.notes) {
                const osc = scheduleNote(merger, n(noteStr), t, beatLen * 0.4, "square", 0.12);
                if (osc) allNodes.push(osc);
              }
            }
          }
        }

        // Drums
        const drumNodes = scheduleDrums(merger, baseTime);
        allNodes.push(...drumNodes);
      }

      const startTime = ctx.currentTime + 0.05;
      scheduleLoop(startTime);

      let nextLoopTime = startTime + loopLen;
      loopInterval = setInterval(() => {
        if (ctx.currentTime > nextLoopTime - 2) {
          scheduleLoop(nextLoopTime);
          nextLoopTime += loopLen;
        }
      }, 1000);

      return {
        stop() {
          clearInterval(loopInterval);
          for (const nd of allNodes) {
            try { nd.stop(ctx.currentTime + 0.01); } catch (e) { /* already stopped */ }
          }
          allNodes.length = 0;
          merger.disconnect();
        }
      };
    }

    return { start };
  }

  // BGM factory map
  const bgmFactories = {
    title: createTitleBGM,
    stage: createStageBGM,
    boss:  createBossBGM,
  };

  // ======================================================
  //  SE DEFINITIONS
  // ======================================================

  // SE: shot — short high-pitched pulse
  function playShotSE() {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(1200, t);
    osc.frequency.exponentialRampToValueAtTime(800, t + 0.06);
    g.gain.setValueAtTime(0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(g);
    g.connect(seGain);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  // SE: explosion — noise burst with pitch sweep
  function playExplosionSE() {
    const t = ctx.currentTime;
    // Noise burst
    const noiseBuf = createNoiseBuffer(0.3);
    const src = ctx.createBufferSource();
    const ng = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    src.buffer = noiseBuf;
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(3000, t);
    lp.frequency.exponentialRampToValueAtTime(200, t + 0.3);
    ng.gain.setValueAtTime(0.4, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    src.connect(lp);
    lp.connect(ng);
    ng.connect(seGain);
    src.start(t);

    // Low thump
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(200, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    og.gain.setValueAtTime(0.35, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(og);
    og.connect(seGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  // SE: hit — low impact sound
  function playHitSE() {
    const t = ctx.currentTime;
    // Heavy low impact
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(300, t);
    osc.frequency.exponentialRampToValueAtTime(50, t + 0.2);
    g.gain.setValueAtTime(0.4, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.connect(g);
    g.connect(seGain);
    osc.start(t);
    osc.stop(t + 0.25);

    // Noise layer
    const noiseBuf = createNoiseBuffer(0.15);
    const src = ctx.createBufferSource();
    const ng = ctx.createGain();
    src.buffer = noiseBuf;
    ng.gain.setValueAtTime(0.2, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    src.connect(ng);
    ng.connect(seGain);
    src.start(t);
  }

  // SE: powerup — ascending arpeggio
  function playPowerupSE() {
    const t = ctx.currentTime;
    const notes = [n("C5"), n("E5"), n("G5"), n("C6")];
    const step = 0.07;
    for (let i = 0; i < notes.length; i++) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(notes[i], t + i * step);
      g.gain.setValueAtTime(0.2, t + i * step);
      g.gain.setValueAtTime(0.2, t + i * step + step * 0.8);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * step + step * 1.5);
      osc.connect(g);
      g.connect(seGain);
      osc.start(t + i * step);
      osc.stop(t + i * step + step * 1.5);
    }
    // Final shimmer
    const shimmer = ctx.createOscillator();
    const sg = ctx.createGain();
    shimmer.type = "triangle";
    shimmer.frequency.setValueAtTime(n("C6"), t + notes.length * step);
    sg.gain.setValueAtTime(0.15, t + notes.length * step);
    sg.gain.exponentialRampToValueAtTime(0.001, t + notes.length * step + 0.3);
    shimmer.connect(sg);
    sg.connect(seGain);
    shimmer.start(t + notes.length * step);
    shimmer.stop(t + notes.length * step + 0.3);
  }

  // SE: boss_appear — ominous warning siren
  function playBossAppearSE() {
    const t = ctx.currentTime;
    // Siren sweep
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      const offset = i * 0.3;
      osc.frequency.setValueAtTime(200, t + offset);
      osc.frequency.linearRampToValueAtTime(600, t + offset + 0.15);
      osc.frequency.linearRampToValueAtTime(200, t + offset + 0.3);
      g.gain.setValueAtTime(0.25, t + offset);
      g.gain.setValueAtTime(0.25, t + offset + 0.25);
      g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.3);
      osc.connect(g);
      g.connect(seGain);
      osc.start(t + offset);
      osc.stop(t + offset + 0.3);
    }
    // Sub bass impact
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(80, t);
    subG.gain.setValueAtTime(0.3, t);
    subG.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    sub.connect(subG);
    subG.connect(seGain);
    sub.start(t);
    sub.stop(t + 0.9);
  }

  // SE: boss_defeat — dramatic explosion cascade
  function playBossDefeatSE() {
    const t = ctx.currentTime;
    // Multiple explosion bursts
    for (let i = 0; i < 5; i++) {
      const offset = i * 0.15;
      // Noise
      const noiseBuf = createNoiseBuffer(0.25);
      const src = ctx.createBufferSource();
      const ng = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      src.buffer = noiseBuf;
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(4000 - i * 500, t + offset);
      lp.frequency.exponentialRampToValueAtTime(100, t + offset + 0.25);
      ng.gain.setValueAtTime(0.3, t + offset);
      ng.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.25);
      src.connect(lp);
      lp.connect(ng);
      ng.connect(seGain);
      src.start(t + offset);

      // Tonal hit
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(300 - i * 40, t + offset);
      osc.frequency.exponentialRampToValueAtTime(30, t + offset + 0.2);
      og.gain.setValueAtTime(0.25, t + offset);
      og.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.2);
      osc.connect(og);
      og.connect(seGain);
      osc.start(t + offset);
      osc.stop(t + offset + 0.2);
    }
    // Victory fanfare chord
    const fanfareTime = t + 0.8;
    const chord = [n("D5"), n("F#5"), n("A5"), n("D6")];
    for (const freq of chord) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, fanfareTime);
      g.gain.setValueAtTime(0.12, fanfareTime);
      g.gain.exponentialRampToValueAtTime(0.001, fanfareTime + 0.6);
      osc.connect(g);
      g.connect(seGain);
      osc.start(fanfareTime);
      osc.stop(fanfareTime + 0.6);
    }
  }

  // SE dispatch map
  const seFunctions = {
    shot:        playShotSE,
    explosion:   playExplosionSE,
    hit:         playHitSE,
    powerup:     playPowerupSE,
    boss_appear: playBossAppearSE,
    boss_defeat: playBossDefeatSE,
  };

  // ======================================================
  //  PUBLIC API
  // ======================================================

  function init() {
    if (initialized) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();

    // Master gain → destination
    masterGain = ctx.createGain();
    masterGain.connect(ctx.destination);

    // BGM gain → master
    bgmGain = ctx.createGain();
    bgmGain.connect(masterGain);

    // SE gain → master
    seGain = ctx.createGain();
    seGain.connect(masterGain);

    initialized = true;
    loadSettings();
    applyVolumes();
  }

  function applyVolumes() {
    if (!initialized) return;
    bgmGain.gain.setValueAtTime(muted ? 0 : bgmVolume, ctx.currentTime);
    seGain.gain.setValueAtTime(muted ? 0 : seVolume, ctx.currentTime);
  }

  function playBGM(track) {
    if (!initialized) return;
    if (!bgmFactories[track]) return;

    // Stop current BGM with fade-out
    if (currentBGM) {
      const oldBGM = currentBGM;
      const fadeTime = 0.3;
      bgmGain.gain.setValueAtTime(bgmGain.gain.value, ctx.currentTime);
      bgmGain.gain.linearRampToValueAtTime(0, ctx.currentTime + fadeTime);
      setTimeout(() => {
        oldBGM.stop();
        // Restore BGM gain for new track
        bgmGain.gain.setValueAtTime(muted ? 0 : bgmVolume, ctx.currentTime);
        const factory = bgmFactories[track];
        const handle = factory().start();
        currentBGM = { track, stop: handle.stop };
      }, fadeTime * 1000 + 50);
      currentBGM = null;
      return;
    }

    const factory = bgmFactories[track];
    const handle = factory().start();
    currentBGM = { track, stop: handle.stop };
  }

  function stopBGM() {
    if (!initialized) return;
    if (currentBGM) {
      currentBGM.stop();
      currentBGM = null;
    }
  }

  function playSE(type) {
    if (!initialized) return;
    if (seFunctions[type]) {
      seFunctions[type]();
    }
  }

  function setBGMVolume(value) {
    bgmVolume = Math.max(0, Math.min(1, value));
    applyVolumes();
    saveSettings();
  }

  function setSEVolume(value) {
    seVolume = Math.max(0, Math.min(1, value));
    applyVolumes();
    saveSettings();
  }

  function getBGMVolume() {
    return bgmVolume;
  }

  function getSEVolume() {
    return seVolume;
  }

  function toggleMute() {
    muted = !muted;
    applyVolumes();
    saveSettings();
  }

  function isMuted() {
    return muted;
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (typeof data.bgmVolume === "number") bgmVolume = data.bgmVolume;
        if (typeof data.seVolume === "number") seVolume = data.seVolume;
        if (typeof data.muted === "boolean") muted = data.muted;
        applyVolumes();
      }
    } catch (e) {
      // Silently ignore corrupt data
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        bgmVolume: bgmVolume,
        seVolume: seVolume,
        muted: muted,
      }));
    } catch (e) {
      // Silently ignore quota errors
    }
  }

  // ---- Public interface ----
  return {
    init,
    playBGM,
    stopBGM,
    playSE,
    setBGMVolume,
    setSEVolume,
    getBGMVolume,
    getSEVolume,
    toggleMute,
    isMuted,
    loadSettings,
    saveSettings,
  };
})();
