// Power-up items

import { H } from "../utils/math.js";
import { getItemScore } from "../systems/score.js";
import { ITEM, PLAYER } from "../data/config.js";

export function spawnItem(state, x, y, type) {
  state.items.push({ x, y, type, vy: ITEM.fallSpeed, w: ITEM.w, h: ITEM.h, age: 0 });
}

export function updateItems(state) {
  const items = state.items;
  const p = state.player;
  const cr = ITEM.collectRadius;

  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    it.y += it.vy;
    it.age++;
    if (it.y > H + 20) { items.splice(i, 1); continue; }

    const dx = it.x - p.x;
    const dy = it.y - p.y;
    if (Math.abs(dx) < cr && Math.abs(dy) < cr) {
      applyItemEffect(state, it.type);
      state.score += getItemScore(it.type);
      state._itemCollected = { x: it.x, y: it.y };
      items.splice(i, 1);
    }
  }
}

function applyItemEffect(state, type) {
  switch (type) {
    case "power":
      state.player.power = Math.min(PLAYER.maxPower, state.player.power + 1);
      break;
    case "bomb":
      state.bombs = Math.min(PLAYER.maxBombs, state.bombs + 1);
      break;
    case "shield":
      state.player.invincible = PLAYER.invincibleOnShield;
      break;
    case "life":
      state.lives = Math.min(PLAYER.maxLives, state.lives + 1);
      break;
    case "score":
      break;
  }
}
