// Pure score calculations — no DOM/Canvas dependency

import { SCORE, GAME } from "../data/config.js";

const STORAGE_KEY = "danmaku_hiscore";

export function getEnemyScore(type) {
  return SCORE.enemy[type] || 0;
}

export function getItemScore(type) {
  return SCORE.item[type] || 0;
}

export function getWaveBonus(wave) {
  return GAME.waveBonusMultiplier * wave;
}

export function getBulletCancelScore() {
  return SCORE.bulletCancel;
}

export function loadHiScore() {
  try {
    return parseInt(localStorage.getItem(STORAGE_KEY)) || 0;
  } catch { return 0; }
}

export function saveHiScore(score) {
  try {
    localStorage.setItem(STORAGE_KEY, String(score));
  } catch { /* quota error */ }
}
