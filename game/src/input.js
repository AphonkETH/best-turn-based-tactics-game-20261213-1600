// input.js — mouse + keyboard, translated into game commands.
// Keys: arrows/WASD cursor, Enter/Space confirm, Tab cycle hero, Esc cancel,
// E end turn, U undo, F wait, 1-4 action cards, H help, P pause, M music.
export function attachInput(canvas, renderer, game) {
  canvas.addEventListener('pointermove', (event) => {
    const pos = renderer.toLogical(event.clientX, event.clientY);
    game.onHover(pos.px, pos.py);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const pos = renderer.toLogical(event.clientX, event.clientY);
    game.onClick(pos.px, pos.py);
  });
  window.addEventListener('keydown', (event) => {
    const handled = game.onKey(event.code, event.shiftKey);
    if (handled) event.preventDefault();
  });
}
export const KEY_HELP = [
  ['Arrows / WASD', 'Move the gold cursor'],
  ['Enter / Space', 'Confirm tile / start'],
  ['Tab', 'Cycle to next ready hero'],
  ['1–4', 'Attack / ability cards'],
  ['E', 'End turn'], ['U', 'Undo move'], ['F', 'Wait (finish hero)'],
  ['Esc', 'Cancel / back'], ['H', 'Help'], ['P', 'Pause'], ['M', 'Music on/off'],
];
export function cursorDeltaForKey(code) {
  switch (code) {
    case 'ArrowLeft': case 'KeyA': return { dx: -1, dy: 0 };
    case 'ArrowRight': case 'KeyD': return { dx: 1, dy: 0 };
    case 'ArrowUp': case 'KeyW': return { dx: 0, dy: -1 };
    case 'ArrowDown': case 'KeyS': return { dx: 0, dy: 1 };
    default: return null;
  }
}
