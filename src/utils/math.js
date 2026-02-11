// Pure math utilities — no DOM/Canvas dependency

export const W = 480;
export const H = 720;

export function distance(x1, y1, x2, y2) {
  const dx = x1 - x2;
  const dy = y1 - y2;
  return Math.sqrt(dx * dx + dy * dy);
}

export function angleTo(x1, y1, x2, y2) {
  return Math.atan2(y2 - y1, x2 - x1);
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}
