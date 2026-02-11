// Power-up items

import { H } from "../utils/math.js";
import { getItemScore } from "../systems/score.js";

export function spawnItem(state, x, y, type) {
  state.items.push({ x, y, type, vy: 1.5, w: 16, h: 16, age: 0 });
}

export function updateItems(state) {
  const items = state.items;
  const p = state.player;

  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    it.y += it.vy;
    it.age++;
    if (it.y > H + 20) { items.splice(i, 1); continue; }

    const dx = it.x - p.x;
    const dy = it.y - p.y;
    if (Math.abs(dx) < 20 && Math.abs(dy) < 20) {
      applyItemEffect(state, it.type);
      state.score += getItemScore(it.type);
      // Particle spawn handled by game.js callback
      state._itemCollected = { x: it.x, y: it.y };
      items.splice(i, 1);
    }
  }
}

function applyItemEffect(state, type) {
  switch (type) {
    case "power":
      state.player.power = Math.min(4, state.player.power + 1);
      break;
    case "bomb":
      state.bombs = Math.min(5, state.bombs + 1);
      break;
    case "shield":
      state.player.invincible = 180;
      break;
    case "life":
      state.lives = Math.min(5, state.lives + 1);
      break;
    case "score":
      // Score bonus already handled by getItemScore
      break;
  }
}
