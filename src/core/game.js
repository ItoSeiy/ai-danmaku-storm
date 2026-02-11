// Central game state and orchestration logic

import { W, H } from "../utils/math.js";
import { loadHiScore, saveHiScore, getEnemyScore, getItemScore, getBulletCancelScore } from "../systems/score.js";
import { getSpawnsAtTime, isWaveCleared, getWaveBonus } from "../systems/wave.js";
import { findBulletEnemyHits, findEnemyBulletPlayerHit, findEnemyBodyPlayerHit } from "../systems/collision.js";
import { createPlayer, updatePlayer, firePlayerBullets } from "../entities/player.js";
import { spawnEnemy, updateEnemies, fireEnemyPattern } from "../entities/enemy.js";
import { updatePlayerBullets, updateEnemyBullets } from "../entities/bullet.js";
import { spawnItem, updateItems } from "../entities/item.js";

// ---- Shared mutable game state ----
export const state = {
  mode: "title",   // title | playing | gameover | settings
  score: 0,
  hiScore: loadHiScore(),
  lives: 3,
  bombs: 2,
  wave: 0,
  waveTimer: 0,
  waveCleared: false,
  bossActive: false,
  shakeTimer: 0,
  shakeIntensity: 0,
  slowMode: false,
  frameCount: 0,
  player: null,
  playerBullets: [],
  enemies: [],
  enemyBullets: [],
  particles: [],
  items: [],
  stars: [],
  audioInitialized: false,
};

// ---- Stars ----
export function initStars() {
  state.stars = [];
  for (let i = 0; i < 120; i++) {
    state.stars.push({
      x: Math.random() * W,
      y: Math.random() * H,
      speed: 0.5 + Math.random() * 2.5,
      size: 0.5 + Math.random() * 1.5,
      brightness: 0.3 + Math.random() * 0.7,
    });
  }
}

export function updateStars() {
  for (const s of state.stars) {
    s.y += s.speed;
    if (s.y > H) { s.y = 0; s.x = Math.random() * W; }
  }
}

// ---- Particles ----
export function spawnParticles(x, y, color, count, sizeBase) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 4;
    const life = 20 + Math.random() * 20;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life,
      maxLife: life,
      color,
      size: (sizeBase || 2) + Math.random() * 3,
    });
  }
}

export function updateParticles() {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.97;
    p.vy *= 0.97;
    p.life--;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
}

// ---- Audio callback (set by main.js) ----
let audioCallback = null;
export function setAudioCallback(fn) { audioCallback = fn; }
function emitAudio(event) { if (audioCallback) audioCallback(event); }

// ---- Bomb ----
export function useBomb() {
  if (state.bombs <= 0) return;
  state.bombs--;
  for (const b of state.enemyBullets) {
    spawnParticles(b.x, b.y, "#ffffff", 2);
    state.score += getBulletCancelScore();
  }
  state.enemyBullets.length = 0;
  for (const e of state.enemies) {
    e.hp -= 10;
  }
  state.shakeTimer = 15;
  state.shakeIntensity = 8;
  spawnParticles(W / 2, H / 2, "#ffffff", 40, 5);
  state.player.invincible = Math.max(state.player.invincible, 60);
  emitAudio("bomb");
}

// ---- Destroy enemy ----
function destroyEnemy(e, idx) {
  state.score += getEnemyScore(e.type);
  spawnParticles(e.x, e.y, e.color, e.type === "boss" ? 60 : 15, e.type === "boss" ? 6 : 3);
  state.shakeTimer = e.type === "boss" ? 30 : 8;
  state.shakeIntensity = e.type === "boss" ? 12 : 4;

  const roll = Math.random();
  if (e.type === "boss") {
    spawnItem(state, e.x - 20, e.y, "power");
    spawnItem(state, e.x + 20, e.y, "power");
    spawnItem(state, e.x, e.y - 15, "bomb");
    spawnItem(state, e.x, e.y + 15, "life");
    spawnItem(state, e.x - 30, e.y + 10, "score");
    spawnItem(state, e.x + 30, e.y + 10, "score");
    emitAudio("boss_defeat");
  } else if (e.type === "medium") {
    if (roll < 0.4) spawnItem(state, e.x, e.y, "power");
    else if (roll < 0.55) spawnItem(state, e.x, e.y, "bomb");
    else if (roll < 0.65) spawnItem(state, e.x, e.y, "score");
    emitAudio("explosion");
  } else {
    if (roll < 0.08) spawnItem(state, e.x, e.y, "power");
    else if (roll < 0.12) spawnItem(state, e.x, e.y, "score");
    else if (roll < 0.14) spawnItem(state, e.x, e.y, "shield");
    emitAudio("explosion");
  }

  if (e.type === "boss") state.bossActive = false;
  state.enemies.splice(idx, 1);
}

// ---- Player hit ----
function playerHit() {
  state.lives--;
  state.player.invincible = 120;
  state.player.power = Math.max(1, state.player.power - 1);
  state.shakeTimer = 20;
  state.shakeIntensity = 10;
  spawnParticles(state.player.x, state.player.y, "#ff4444", 30, 4);
  spawnItem(state, state.player.x, state.player.y - 40, "power");
  emitAudio("hit");

  if (state.lives <= 0) {
    gameOver();
  }
}

// ---- Collision orchestration ----
export function processCollisions() {
  const s = state;

  // Player bullets vs enemies
  const bulletHits = findBulletEnemyHits(s.playerBullets, s.enemies);
  // Process in reverse bullet index order to splice safely
  const sortedHits = bulletHits.sort((a, b) => b.bulletIdx - a.bulletIdx);
  for (const hit of sortedHits) {
    const e = s.enemies[hit.enemyIdx];
    if (!e) continue;
    e.hp -= hit.dmg;
    s.playerBullets.splice(hit.bulletIdx, 1);
    spawnParticles(hit.bx, hit.by, "#88ffff", 3);
    if (e.hp <= 0) {
      // Need to find current index since array may have shifted
      const currentIdx = s.enemies.indexOf(e);
      if (currentIdx !== -1) destroyEnemy(e, currentIdx);
    }
  }

  // Enemy bullets vs player
  if (s.player.invincible <= 0) {
    const hitIdx = findEnemyBulletPlayerHit(
      s.enemyBullets, s.player.x, s.player.y, s.player.hitboxRadius
    );
    if (hitIdx >= 0) {
      playerHit();
    }
  }

  // Enemy body vs player
  if (s.player.invincible <= 0) {
    const bodyHit = findEnemyBodyPlayerHit(
      s.enemies, s.player.x, s.player.y, 6
    );
    if (bodyHit >= 0) {
      playerHit();
    }
  }
}

// ---- Wave update ----
export function updateWave() {
  const s = state;
  if (s.waveCleared) return;

  s.waveTimer++;

  const spawns = getSpawnsAtTime(s.wave, s.waveTimer);
  for (const sp of spawns) {
    spawnEnemy(s, sp.type, sp.x, sp.y, sp.pattern);
    if (sp.type === "boss") {
      s.bossActive = true;
      emitAudio("boss_appear");
    }
  }

  if (isWaveCleared(s.wave, s.waveTimer, s.enemies.length)) {
    s.waveCleared = true;
    s.score += getWaveBonus(s.wave);
    setTimeout(() => {
      if (s.mode === "playing") startWave(s.wave + 1);
    }, 2000);
  }
}

// ---- Wave start ----
function startWave(n) {
  state.wave = n;
  state.waveTimer = 0;
  state.waveCleared = false;
}

// ---- Game flow ----
export function startGame() {
  const s = state;
  s.mode = "playing";
  s.score = 0;
  s.lives = 3;
  s.bombs = 2;
  s.player = createPlayer();
  s.playerBullets = [];
  s.enemies = [];
  s.enemyBullets = [];
  s.particles = [];
  s.items = [];
  s.bossActive = false;
  s.frameCount = 0;
  startWave(1);
  emitAudio("game_start");
}

export function gameOver() {
  state.mode = "gameover";
  if (state.score > state.hiScore) {
    state.hiScore = state.score;
    saveHiScore(state.hiScore);
  }
  emitAudio("game_over");
}

// ---- Main update tick ----
export function update() {
  const s = state;
  if (s.mode !== "playing") return;

  updatePlayer(s);
  if (s.player.fired) {
    firePlayerBullets(s);
    s.player.fired = false;
    emitAudio("shot");
  }
  updatePlayerBullets(s);
  updateEnemies(s);
  updateEnemyBullets(s);
  updateItems(s);
  if (s._itemCollected) {
    spawnParticles(s._itemCollected.x, s._itemCollected.y, "#ffffff", 8);
    emitAudio("powerup");
    s._itemCollected = null;
  }
  updateParticles();
  processCollisions();
  updateWave();
  if (s.shakeTimer > 0) s.shakeTimer--;
}
