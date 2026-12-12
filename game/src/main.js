// Entry point: wires the world, renderer, input and audio into a fixed-step game loop,
// handles screen flow (title, play, clear, dark) and the ?shot= screenshot scenes.
import { STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { seedFromQuery, createRandom } from './random.js';
import { buttonAt, drawGame, pixelToCell } from './render.js';
import { stageShot } from './shots.js';
import {
  createWorld, EVENT_BREAK, EVENT_BUMP, EVENT_COMPASS, EVENT_DARK, EVENT_EXIT,
  EVENT_GEM, EVENT_KEY, EVENT_OIL, EVENT_SPIKE, EVENT_STEP,
  SCREEN_CLEAR, SCREEN_DARK, SCREEN_PLAY, SCREEN_TITLE,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const world = createWorld(createRandom(seedFromQuery()));
const audio = createAudio();
let paused = false;

function announce(text) { status.textContent = text; }
function confirmAction() {
  audio.unlock();
  if (world.state.screen === SCREEN_TITLE || world.state.screen === SCREEN_DARK) {
    world.resetRun(); announce('Lantern Maze started. Find the gold key.');
  } else if (world.state.screen === SCREEN_CLEAR) {
    world.nextLevel(); announce('Level ' + world.state.level + ' started.');
  }
}
const input = createInput(canvas, (x, y) => pixelToCell(world.state, x, y), (action, data) => {
  audio.unlock();
  if (action === 'confirm') confirmAction();
  if (action === 'pause') paused = !paused;
  if (action === 'pointer' && data) {
    const button = buttonAt(data.px, data.py);
    if (button === 'compass') input.trigger('compass');
    else if (button === 'breaker') input.trigger('breaker');
    else if (button === 'up') input.press({ x: 0, y: -1 });
    else if (button === 'down') input.press({ x: 0, y: 1 });
    else if (button === 'left') input.press({ x: -1, y: 0 });
    else if (button === 'right') input.press({ x: 1, y: 0 });
    else if (world.state.screen !== SCREEN_PLAY) confirmAction();
  }
});
function reactToEvents(events) {
  if (events & EVENT_STEP) audio.step();
  if (events & EVENT_GEM) { audio.gem(); announce('Gem collected. ' + world.state.gemsGot + ' of ' + world.state.gemsTotal + '.'); }
  if (events & EVENT_KEY) { audio.key(); announce('Key found. Exit portal open.'); }
  if (events & EVENT_OIL) audio.oil();
  if (events & EVENT_SPIKE) { audio.spike(); announce('Spikes. Lantern oil ' + Math.round(world.state.oil) + ' percent.'); }
  if (events & EVENT_BUMP) audio.bump();
  if (events & EVENT_BREAK) audio.breakWall();
  if (events & EVENT_COMPASS) audio.compass();
  if (events & EVENT_EXIT) { audio.exit(); announce('Level clear. Score ' + world.state.score + '.'); }
  if (events & EVENT_DARK) { audio.dark(); announce('The lantern died. Press Enter to try again.'); }
}
if (shot) {
  stageShot(shot, world);
  drawGame(ctx, world.state, 1.25);
} else {
  let last = performance.now(), accumulator = 0;
  function frame(now) {
    accumulator += Math.min(0.25, (now - last) / 1000);
    last = now;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      if (!paused) reactToEvents(world.step(STEP, input.consume()));
      else input.consume();
    }
    drawGame(ctx, world.state, now / 1000);
    if (paused) {
      ctx.fillStyle = 'rgba(5,8,18,0.6)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#eef2ff'; ctx.font = 'bold 36px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('⏸ PAUSED — press P to resume', canvas.width / 2, canvas.height / 2);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
