// Keyboard state and pointer actions;
// no simulation logic lives here.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();

  const pointer = {
    x: 0,
    y: 0,
    down: false,
    clicked: false
  };

  const blocked = new Set([
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Space'
  ]);

  window.addEventListener('keydown', e => {
    if (!keys.has(e.code)) {
      pressed.add(e.code);
    }

    keys.add(e.code);

    if (blocked.has(e.code)) {
      e.preventDefault();
    }
  });

  window.addEventListener('keyup', e => {
    keys.delete(e.code);
  });

  window.addEventListener('blur', () => {
    keys.clear();
    pressed.clear();
  });

  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();

    pointer.x =
      (e.clientX - r.left) * canvas.width / r.width;

    pointer.y =
      (e.clientY - r.top) * canvas.height / r.height;
  });

  canvas.addEventListener('pointerdown', e => {
    pointer.down = true;
    pointer.clicked = true;

    canvas.setPointerCapture?.(e.pointerId);
  });

  window.addEventListener('pointerup', () => {
    pointer.down = false;
  });

  return {
    held(code) {
      return keys.has(code);
    },

    takePress(code) {
      const value = pressed.has(code);
      pressed.delete(code);
      return value;
    },

    axis(negative, positive) {
      return (
        (keys.has(positive) ? 1 : 0) -
        (keys.has(negative) ? 1 : 0)
      );
    },

    pointer,

    consumeClick() {
      const value = pointer.clicked;
      pointer.clicked = false;
      return value;
    }
  };
}
