// Screenshot scenes behind ?shot=start|play|clear|deep. Each scene plays the real rules
// forward with a pathfinding autopilot, so every frame is a genuine moment of the game.
import { STEP } from './config.js';
import { findPath } from './maze.js';
import { SCREEN_CLEAR, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

function autopilotStep(world) {
  const state = world.state;
  if (state.screen !== SCREEN_PLAY) return;
  const goal = state.hasKey ? state.exit : state.key;
  const path = findPath(state.walls, state.cols, state.rows, state.player.cx, state.player.cy, goal.x, goal.y);
  let input = { dx: 0, dy: 0, sprint: false, compass: false, breaker: false, target: null };
  if (path.length > 1 && !state.player.moving) {
    input.dx = path[1].x - state.player.cx;
    input.dy = path[1].y - state.player.cy;
  }
  world.step(STEP, input);
}
function playSeconds(world, seconds) {
  for (let i = 0; i < seconds / STEP && world.state.screen === SCREEN_PLAY; i++) autopilotStep(world);
}
export function stageShot(name, world) {
  world.resetRun();
  if (name === 'start') {
    playSeconds(world, 3);
    world.state.screen = SCREEN_TITLE;
    world.state.message = 'Find the gold key, then reach the green exit!';
    world.state.messageTimer = 99;
    return;
  }
  if (name === 'play') {
    playSeconds(world, 8);
    world.step(STEP, { dx: 0, dy: 0, sprint: false, compass: true, breaker: false, target: null });
    world.state.compassTimer = 99;
    playSeconds(world, 2);
    return;
  }
  if (name === 'deep') {
    world.state.level = 3;
    world.buildLevel(3);
    world.state.screen = SCREEN_PLAY;
    playSeconds(world, 13);
    world.step(STEP, { dx: 0, dy: 0, sprint: false, compass: true, breaker: false, target: null });
    world.state.compassTimer = 99;
    playSeconds(world, 2);
    return;
  }
  for (let i = 0; i < 600 / STEP && world.state.screen === SCREEN_PLAY; i++) autopilotStep(world);
  if (world.state.screen !== SCREEN_CLEAR) {
    world.state.screen = SCREEN_CLEAR;
  }
  world.state.messageTimer = 0;
}
