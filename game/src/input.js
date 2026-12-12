// Input: keyboard (arrows/WASD, Shift sprint, C compass, B breaker), mouse click-to-walk,
// touch swipe and tap-to-walk, plus on-screen touch buttons handled by the renderer layout.
export function createInput(canvas, toCell, onAction) {
  const keys = new Set();
  const input = { dx: 0, dy: 0, sprint: false, compass: false, breaker: false, target: null };
  let touchStart = null;
  function refreshDirection() {
    input.dx = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
    input.dy = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0);
    if (input.dx && input.dy) input.dy = 0;
    input.sprint = keys.has('sprint');
  }
  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };
  addEventListener('keydown', (event) => {
    if (KEYMAP[event.code]) { keys.add(KEYMAP[event.code]); refreshDirection(); event.preventDefault(); }
    if (event.code === 'KeyC') input.compass = true;
    if (event.code === 'KeyB' || event.code === 'Space') { input.breaker = true; event.preventDefault(); }
    if (event.code === 'Enter' || event.code === 'KeyR') onAction('confirm');
    if (event.code === 'KeyP' || event.code === 'Escape') onAction('pause');
  });
  addEventListener('keyup', (event) => {
    if (KEYMAP[event.code]) { keys.delete(KEYMAP[event.code]); refreshDirection(); }
  });
  function pointerCell(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    return { px: x, py: y, cell: toCell(x, y) };
  }
  canvas.addEventListener('pointerdown', (event) => {
    touchStart = pointerCell(event);
    onAction('pointer', touchStart);
  });
  canvas.addEventListener('pointerup', (event) => {
    const end = pointerCell(event);
    if (touchStart) {
      const dx = end.px - touchStart.px, dy = end.py - touchStart.py;
      if (Math.hypot(dx, dy) > 28) {
        input.dx = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0;
        input.dy = Math.abs(dx) > Math.abs(dy) ? 0 : Math.sign(dy);
        setTimeout(() => { input.dx = 0; input.dy = 0; }, 220);
      } else if (end.cell) {
        input.target = end.cell;
      }
    }
    touchStart = null;
  });
  function consume() {
    const out = { dx: input.dx, dy: input.dy, sprint: input.sprint, compass: input.compass, breaker: input.breaker, target: input.target };
    input.compass = false; input.breaker = false; input.target = null;
    return out;
  }
  function press(direction) {
    input.dx = direction.x; input.dy = direction.y;
    setTimeout(() => { input.dx = 0; input.dy = 0; }, 200);
  }
  function trigger(name) {
    if (name === 'compass') input.compass = true;
    if (name === 'breaker') input.breaker = true;
  }
  return { consume, press, trigger };
}
