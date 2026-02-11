// HUD — DOM-based score/lives/wave display

let scoreEl, hiScoreEl, waveEl, livesEl, bombsEl;

export function initHUD() {
  scoreEl   = document.getElementById("score");
  hiScoreEl = document.getElementById("hiscore");
  waveEl    = document.getElementById("wave");
  livesEl   = document.getElementById("lives");
  bombsEl   = document.getElementById("bombs");
}

export function updateHUD(state) {
  scoreEl.textContent   = state.score;
  hiScoreEl.textContent = state.hiScore;
  waveEl.textContent    = state.wave;
  livesEl.textContent   = "\u2665".repeat(Math.max(0, state.lives));
  bombsEl.textContent   = "\u25CF".repeat(Math.max(0, state.bombs));
}
