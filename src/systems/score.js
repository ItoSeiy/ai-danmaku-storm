// Pure score calculations — no DOM/Canvas dependency

const ENEMY_SCORES = { small: 100, medium: 500, boss: 5000 };
const ITEM_SCORES  = { power: 50, bomb: 50, shield: 50, life: 100, score: 1000 };
const STORAGE_KEY  = "danmaku_hiscore";

export function getEnemyScore(type) {
  return ENEMY_SCORES[type] || 0;
}

export function getItemScore(type) {
  return ITEM_SCORES[type] || 0;
}

export function getWaveBonus(wave) {
  return 1000 * wave;
}

export function getBulletCancelScore() {
  return 10;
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
