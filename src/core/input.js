// Keyboard input state manager

const keys = {};

let onKeyAction = null;

export function initInput(keyActionHandler) {
  onKeyAction = keyActionHandler;

  document.addEventListener("keydown", e => {
    keys[e.code] = true;
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "ArrowDown") {
      e.preventDefault();
    }
    if (onKeyAction) onKeyAction(e.code, "down");
  });

  document.addEventListener("keyup", e => {
    keys[e.code] = false;
  });
}

export function isPressed(code) {
  return !!keys[code];
}

export function isShift() {
  return !!keys["ShiftLeft"] || !!keys["ShiftRight"];
}

export function isFiring() {
  return !!keys["Space"] || !!keys["KeyZ"];
}
