// Enemy entities — spawning, movement, firing patterns

import { W, H, angleTo } from "../utils/math.js";

const ENEMY_DEFS = {
  small:  { w: 20, h: 20, hp: 3,   color: "#ff4444" },
  medium: { w: 32, h: 32, hp: 15,  color: "#ff8800" },
  boss:   { w: 56, h: 56, hp: 200, color: "#cc00ff" },
};

export function spawnEnemy(state, type, x, y, pattern) {
  const d = ENEMY_DEFS[type];
  const wave = state.wave;
  const hp = d.hp + wave * (type === "boss" ? 50 : type === "medium" ? 3 : 1);
  state.enemies.push({
    type, x, y,
    w: d.w, h: d.h,
    hp,
    maxHp: hp,
    color: d.color,
    pattern: pattern || "radial",
    fireTimer: 0,
    fireRate: type === "small" ? 60 : type === "medium" ? 40 : 30,
    age: 0,
    vx: 0,
    vy: type === "boss" ? 0.5 : 1 + Math.random(),
    phase: 0,
    enterY: type === "boss" ? 100 : null,
  });
}

export function updateEnemies(state) {
  const enemies = state.enemies;
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    e.age++;

    if (e.type === "boss") {
      if (e.y < e.enterY) {
        e.y += e.vy;
      } else {
        e.y = e.enterY + Math.sin(e.age * 0.015) * 30;
        e.x = W / 2 + Math.sin(e.age * 0.008) * 150;
      }
    } else {
      e.x += e.vx;
      e.y += e.vy;
      if (e.type === "medium") {
        e.x += Math.sin(e.age * 0.03) * 1.5;
      }
    }

    if (e.y > 0 && e.y < H - 50) {
      e.fireTimer++;
      if (e.fireTimer >= e.fireRate) {
        e.fireTimer = 0;
        fireEnemyPattern(state, e);
      }
    }

    if (e.y > H + 60 || e.x < -60 || e.x > W + 60) {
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
      const spd = 3 + wave * 0.15;
      bullets.push({
        x: e.x, y: e.y,
        vx: Math.cos(atp) * spd,
        vy: Math.sin(atp) * spd,
        radius: 4, color: "#ff3333",
      });
      break;
    }
    case "radial": {
      const count = 8 + Math.floor(wave / 2);
      const spd = 2 + wave * 0.1;
      const offset = e.age * 0.05;
      for (let j = 0; j < count; j++) {
        const a = (j / count) * Math.PI * 2 + offset;
        bullets.push({
          x: e.x, y: e.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: 4, color: "#ff6600",
        });
      }
      break;
    }
    case "spiral": {
      const arms = 3;
      const spd = 2.5 + wave * 0.1;
      for (let a = 0; a < arms; a++) {
        const angle = (a / arms) * Math.PI * 2 + e.phase;
        bullets.push({
          x: e.x, y: e.y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          radius: 4, color: "#cc44ff",
        });
      }
      e.phase += 0.15;
      break;
    }
    case "spread": {
      const count = 5;
      const arc = 0.6;
      const spd = 3 + wave * 0.1;
      for (let j = 0; j < count; j++) {
        const a = atp - arc / 2 + (j / (count - 1)) * arc;
        bullets.push({
          x: e.x, y: e.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: 4, color: "#ffaa00",
        });
      }
      break;
    }
    case "boss_multi": {
      const hpRatio = e.hp / e.maxHp;
      if (hpRatio > 0.66) {
        const count = 16 + wave * 2;
        const spd = 2.2;
        const offset = e.age * 0.04;
        for (let j = 0; j < count; j++) {
          const a = (j / count) * Math.PI * 2 + offset;
          bullets.push({
            x: e.x, y: e.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            radius: 5, color: "#ff2200",
          });
        }
      } else if (hpRatio > 0.33) {
        const arms = 5;
        const spd = 2.5;
        for (let a = 0; a < arms; a++) {
          const angle = (a / arms) * Math.PI * 2 + e.phase;
          bullets.push({
            x: e.x, y: e.y,
            vx: Math.cos(angle) * spd,
            vy: Math.sin(angle) * spd,
            radius: 4, color: "#ff00cc",
          });
          const angle2 = (a / arms) * Math.PI * 2 - e.phase;
          bullets.push({
            x: e.x, y: e.y,
            vx: Math.cos(angle2) * spd,
            vy: Math.sin(angle2) * spd,
            radius: 4, color: "#aa00ff",
          });
        }
        e.phase += 0.12;
      } else {
        const count = 24;
        const spd = 2.8;
        const offset = e.age * 0.06;
        for (let j = 0; j < count; j++) {
          const a = (j / count) * Math.PI * 2 + offset;
          bullets.push({
            x: e.x, y: e.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            radius: 4, color: "#ff0044",
          });
        }
        const arc = 0.8;
        const cnt = 3;
        for (let j = 0; j < cnt; j++) {
          const a = atp - arc / 2 + (j / (cnt - 1)) * arc;
          bullets.push({
            x: e.x, y: e.y,
            vx: Math.cos(a) * 4,
            vy: Math.sin(a) * 4,
            radius: 6, color: "#ffff00",
          });
        }
      }
      break;
    }
  }
}
