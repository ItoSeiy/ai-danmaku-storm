// Enemy entities — spawning, movement, firing patterns

import { W, H, angleTo } from "../utils/math.js";
import { ENEMY, ENEMY_FIRING_ZONE, ENEMY_OFFSCREEN, BULLET_PATTERNS } from "../data/config.js";
import { BOSS_PHASES } from "../data/waves/boss-patterns.js";

export function spawnEnemy(state, type, x, y, pattern) {
  const d = ENEMY[type];
  const wave = state.wave;
  const hp = d.hp + wave * d.hpPerWave;
  state.enemies.push({
    type, x, y,
    w: d.w, h: d.h,
    hp,
    maxHp: hp,
    color: d.color,
    pattern: pattern || "radial",
    fireTimer: 0,
    fireRate: d.fireRate,
    age: 0,
    vx: 0,
    vy: type === "boss" ? d.enterSpeed : d.baseSpeed + Math.random() * d.speedRandom,
    phase: 0,
    enterY: type === "boss" ? d.enterY : null,
  });
}

export function updateEnemies(state) {
  const enemies = state.enemies;
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    e.age++;

    if (e.type === "boss") {
      const bd = ENEMY.boss;
      if (e.y < e.enterY) {
        e.y += e.vy;
      } else {
        e.y = e.enterY + Math.sin(e.age * bd.oscillateYFreq) * bd.oscillateYAmp;
        e.x = W / 2 + Math.sin(e.age * bd.oscillateXFreq) * bd.oscillateXAmp;
      }
    } else {
      e.x += e.vx;
      e.y += e.vy;
      if (e.type === "medium") {
        const md = ENEMY.medium;
        e.x += Math.sin(e.age * md.waveFreq) * md.waveAmplitude;
      }
    }

    if (e.y > ENEMY_FIRING_ZONE.minY && e.y < H - ENEMY_FIRING_ZONE.maxYOffset) {
      e.fireTimer++;
      if (e.fireTimer >= e.fireRate) {
        e.fireTimer = 0;
        fireEnemyPattern(state, e);
      }
    }

    const m = ENEMY_OFFSCREEN.margin;
    if (e.y > H + m || e.x < -m || e.x > W + m) {
      enemies.splice(i, 1);
    }
  }
}

export function fireEnemyPattern(state, e) {
  const p = state.player;
  const wave = state.wave;
  const bullets = state.enemyBullets;
  const atp = angleTo(e.x, e.y, p.x, p.y);

  switch (e.pattern) {
    case "aimed": {
      const cfg = BULLET_PATTERNS.aimed;
      const spd = cfg.baseSpeed + wave * cfg.speedPerWave;
      bullets.push({
        x: e.x, y: e.y,
        vx: Math.cos(atp) * spd,
        vy: Math.sin(atp) * spd,
        radius: cfg.radius, color: cfg.color,
      });
      break;
    }
    case "radial": {
      const cfg = BULLET_PATTERNS.radial;
      const count = cfg.baseCount + Math.floor(wave * cfg.countPerWave);
      const spd = cfg.baseSpeed + wave * cfg.speedPerWave;
      const offset = e.age * cfg.rotSpeed;
      for (let j = 0; j < count; j++) {
        const a = (j / count) * Math.PI * 2 + offset;
        bullets.push({
          x: e.x, y: e.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: cfg.radius, color: cfg.color,
        });
      }
      break;
    }
    case "spiral": {
      const cfg = BULLET_PATTERNS.spiral;
      const spd = cfg.baseSpeed + wave * cfg.speedPerWave;
      for (let a = 0; a < cfg.arms; a++) {
        const angle = (a / cfg.arms) * Math.PI * 2 + e.phase;
        bullets.push({
          x: e.x, y: e.y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          radius: cfg.radius, color: cfg.color,
        });
      }
      e.phase += cfg.phaseIncrement;
      break;
    }
    case "spread": {
      const cfg = BULLET_PATTERNS.spread;
      const spd = cfg.baseSpeed + wave * cfg.speedPerWave;
      for (let j = 0; j < cfg.count; j++) {
        const a = atp - cfg.arc / 2 + (j / (cfg.count - 1)) * cfg.arc;
        bullets.push({
          x: e.x, y: e.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: cfg.radius, color: cfg.color,
        });
      }
      break;
    }
    case "boss_multi": {
      const hpRatio = e.hp / e.maxHp;
      // Find active phase
      for (const phase of BOSS_PHASES) {
        if (hpRatio > phase.hpAbove) {
          fireBossPhase(phase, e, atp, wave, bullets);
          break;
        }
      }
      break;
    }
  }
}

function fireBossPhase(phase, e, atp, wave, bullets) {
  switch (phase.type) {
    case "radial": {
      const count = phase.baseCount + wave * phase.countPerWave;
      const offset = e.age * phase.rotSpeed;
      for (let j = 0; j < count; j++) {
        const a = (j / count) * Math.PI * 2 + offset;
        bullets.push({
          x: e.x, y: e.y,
          vx: Math.cos(a) * phase.speed,
          vy: Math.sin(a) * phase.speed,
          radius: phase.radius, color: phase.color,
        });
      }
      break;
    }
    case "double_spiral": {
      for (let a = 0; a < phase.arms; a++) {
        const angle = (a / phase.arms) * Math.PI * 2 + e.phase;
        bullets.push({
          x: e.x, y: e.y,
          vx: Math.cos(angle) * phase.speed,
          vy: Math.sin(angle) * phase.speed,
          radius: phase.radius, color: phase.colors[0],
        });
        const angle2 = (a / phase.arms) * Math.PI * 2 - e.phase;
        bullets.push({
          x: e.x, y: e.y,
          vx: Math.cos(angle2) * phase.speed,
          vy: Math.sin(angle2) * phase.speed,
          radius: phase.radius, color: phase.colors[1],
        });
      }
      e.phase += phase.phaseIncrement;
      break;
    }
    case "dense_radial_aimed": {
      const r = phase.radial;
      const offset = e.age * r.rotSpeed;
      for (let j = 0; j < r.count; j++) {
        const a = (j / r.count) * Math.PI * 2 + offset;
        bullets.push({
          x: e.x, y: e.y,
          vx: Math.cos(a) * r.speed,
          vy: Math.sin(a) * r.speed,
          radius: r.radius, color: r.color,
        });
      }
      const ai = phase.aimed;
      for (let j = 0; j < ai.count; j++) {
        const a = atp - ai.arc / 2 + (j / (ai.count - 1)) * ai.arc;
        bullets.push({
          x: e.x, y: e.y,
          vx: Math.cos(a) * ai.speed,
          vy: Math.sin(a) * ai.speed,
          radius: ai.radius, color: ai.color,
        });
      }
      break;
    }
  }
}
