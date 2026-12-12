// Lantern Maze rules: levels, smooth grid movement, key and locked exit, lantern oil,
// gems, spike traps, compass and wall-breaker tools, fog map, timer and step counting.
import { LEVEL, MAZE, OIL, PLAYER, SCORE, TOOLS } from './config.js';
import { breakWall, bfsDistances, canMove, cellIndex, deadEnds, farthestCell, findPath, generateMaze } from './maze.js';

export const EVENT_STEP = 1, EVENT_GEM = 2, EVENT_KEY = 4, EVENT_OIL = 8, EVENT_SPIKE = 16;
export const EVENT_EXIT = 32, EVENT_DARK = 64, EVENT_BUMP = 128, EVENT_BREAK = 256, EVENT_COMPASS = 512;
export const SCREEN_TITLE = 0, SCREEN_PLAY = 1, SCREEN_CLEAR = 2, SCREEN_DARK = 3;

function levelSize(level) {
  return {
    cols: Math.min(MAZE.maxCols, MAZE.baseCols + (level - 1) * 2),
    rows: Math.min(MAZE.maxRows, MAZE.baseRows + (level - 1) * 2),
  };
}
function pickSpread(cells, count, random, taken) {
  const pool = cells.filter((c) => !taken.has(c.x + ',' + c.y));
  const picked = [];
  for (let i = 0; i < count && pool.length; i++) {
    const at = Math.floor(random() * pool.length);
    picked.push(pool.splice(at, 1)[0]);
  }
  return picked;
}

export function createWorld(random) {
  const state = {
    screen: SCREEN_TITLE, level: 1, score: 0, best: 0, elapsed: 0, steps: 0,
    cols: 0, rows: 0, walls: null, seen: null, trail: [],
    player: { cx: 0, cy: 0, x: 0, y: 0, tx: 0, ty: 0, moving: false, faceX: 1, faceY: 0 },
    exit: { x: 0, y: 0 }, key: { x: 0, y: 0, taken: false }, hasKey: false,
    gems: [], oils: [], spikes: [], gemsGot: 0, gemsTotal: 0,
    oil: OIL.start, compassLeft: TOOLS.compassCharges, compassTimer: 0, compassPath: [],
    breakerLeft: TOOLS.breakerCharges, pathQueue: [], shake: 0, flash: 0,
    levelTime: 0, totalTime: 0, cleared: 0, message: '', messageTimer: 0,
    particles: [], exploredPercent: 0,
  };
  function say(text) { state.message = text; state.messageTimer = 2.4; }
  function burst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      state.particles.push({ x, y, vx: (random() - 0.5) * 3, vy: (random() - 0.5) * 3 - 1, life: 0.7, color });
    }
  }
  function markSeen(cx, cy) {
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const x = cx + dx, y = cy + dy;
      if (x < 0 || y < 0 || x >= state.cols || y >= state.rows) continue;
      if (Math.abs(dx) + Math.abs(dy) <= 3) state.seen[cellIndex(state.cols, x, y)] = 1;
    }
    let seenCount = 0;
    for (let i = 0; i < state.seen.length; i++) seenCount += state.seen[i];
    state.exploredPercent = Math.round((seenCount / state.seen.length) * 100);
  }
  function buildLevel(level) {
    const { cols, rows } = levelSize(level);
    state.cols = cols; state.rows = rows;
    state.walls = generateMaze(cols, rows, random, MAZE.braidChance);
    state.seen = new Uint8Array(cols * rows);
    state.trail = [{ x: 0, y: 0 }];
    const dist = bfsDistances(state.walls, cols, rows, 0, 0);
    state.exit = farthestCell(dist, cols);
    const ends = deadEnds(state.walls, cols, rows).filter((c) => !(c.x === state.exit.x && c.y === state.exit.y));
    ends.sort((a, b) => dist[cellIndex(cols, b.x, b.y)] - dist[cellIndex(cols, a.x, a.y)]);
    state.key = { ...(ends[0] || { x: cols - 1, y: 0 }), taken: false };
    const taken = new Set(['0,0', state.exit.x + ',' + state.exit.y, state.key.x + ',' + state.key.y]);
    const all = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) all.push({ x, y });
    const far = all.filter((c) => dist[cellIndex(cols, c.x, c.y)] > 4);
    state.gems = pickSpread(ends.slice(1).concat(far), LEVEL.gems, random, taken).map((c) => ({ ...c, taken: false }));
    state.gems.forEach((g) => taken.add(g.x + ',' + g.y));
    state.oils = pickSpread(far, LEVEL.oils, random, taken).map((c) => ({ ...c, taken: false }));
    state.oils.forEach((o) => taken.add(o.x + ',' + o.y));
    state.spikes = pickSpread(far, LEVEL.spikes + Math.min(6, level), random, taken).map((c) => ({ ...c, armed: true }));
    state.gemsTotal = state.gems.length; state.gemsGot = 0;
    state.player = { cx: 0, cy: 0, x: 0, y: 0, tx: 0, ty: 0, moving: false, faceX: 1, faceY: 0 };
    state.hasKey = false;
    state.oil = OIL.start;
    state.compassLeft = TOOLS.compassCharges; state.compassTimer = 0; state.compassPath = [];
    state.breakerLeft = TOOLS.breakerCharges;
    state.pathQueue = []; state.levelTime = 0; state.steps = 0;
    markSeen(0, 0);
    say('Level ' + level + ': find the gold key, then reach the green exit!');
  }
  function resetRun() {
    state.score = 0; state.level = 1; state.totalTime = 0; state.cleared = 0; state.particles = [];
    buildLevel(1);
    state.screen = SCREEN_PLAY;
  }
  function arriveCell() {
    const { cx, cy } = state.player;
    state.steps += 1;
    state.trail.push({ x: cx, y: cy });
    if (state.trail.length > 400) state.trail.shift();
    markSeen(cx, cy);
    let events = EVENT_STEP;
    for (const gem of state.gems) if (!gem.taken && gem.x === cx && gem.y === cy) {
      gem.taken = true; state.gemsGot += 1; state.score += SCORE.gem; events |= EVENT_GEM;
      burst(cx + 0.5, cy + 0.5, '#4dd8ff', 10); say('Gem! +' + SCORE.gem + '  (' + state.gemsGot + '/' + state.gemsTotal + ')');
    }
    if (!state.key.taken && state.key.x === cx && state.key.y === cy) {
      state.key.taken = true; state.hasKey = true; state.score += SCORE.key; events |= EVENT_KEY;
      burst(cx + 0.5, cy + 0.5, '#ffe066', 16); say('Key found! The exit portal is open.');
    }
    for (const oil of state.oils) if (!oil.taken && oil.x === cx && oil.y === cy) {
      oil.taken = true; state.oil = Math.min(100, state.oil + OIL.pickup); events |= EVENT_OIL;
      burst(cx + 0.5, cy + 0.5, '#ff9f43', 10); say('Lantern oil +' + OIL.pickup);
    }
    for (const spike of state.spikes) if (spike.armed && spike.x === cx && spike.y === cy) {
      spike.armed = false; state.oil -= OIL.spikeCost; state.shake = 0.35; state.flash = 0.25; events |= EVENT_SPIKE;
      burst(cx + 0.5, cy + 0.5, '#ff5d73', 12); say('Spikes! Lantern oil -' + OIL.spikeCost);
    }
    if (cx === state.exit.x && cy === state.exit.y) {
      if (state.hasKey) {
        state.score += SCORE.exit + SCORE.levelBonus + Math.round(state.oil) * SCORE.oilLeftPerPoint;
        state.cleared += 1; state.screen = SCREEN_CLEAR; events |= EVENT_EXIT;
        burst(cx + 0.5, cy + 0.5, '#3dff8e', 30);
        state.best = Math.max(state.best, state.score);
      } else {
        say('Locked! You need the gold key first.');
        events |= EVENT_BUMP;
      }
    }
    return events;
  }
  function tryStep(dx, dy) {
    const p = state.player;
    p.faceX = dx; p.faceY = dy;
    if (!canMove(state.walls, state.cols, p.cx, p.cy, dx, dy)) return EVENT_BUMP;
    p.tx = p.cx + dx; p.ty = p.cy + dy; p.moving = true;
    return 0;
  }
  function useCompass() {
    if (state.compassLeft <= 0) { say('No compass charges left.'); return 0; }
    const goal = state.hasKey ? state.exit : state.key;
    state.compassPath = findPath(state.walls, state.cols, state.rows, state.player.cx, state.player.cy, goal.x, goal.y);
    state.compassLeft -= 1; state.compassTimer = TOOLS.compassSeconds;
    say(state.hasKey ? 'Compass: route to the exit!' : 'Compass: route to the key!');
    return EVENT_COMPASS;
  }
  function useBreaker() {
    const p = state.player;
    if (state.breakerLeft <= 0) { say('No wall-breaker charges left.'); return 0; }
    if (canMove(state.walls, state.cols, p.cx, p.cy, p.faceX, p.faceY)) { say('Face a wall to break it.'); return 0; }
    if (breakWall(state.walls, state.cols, p.cx, p.cy, p.faceX, p.faceY)) {
      state.breakerLeft -= 1; state.shake = 0.2;
      burst(p.cx + 0.5 + p.faceX * 0.5, p.cy + 0.5 + p.faceY * 0.5, '#e8b34b', 14);
      say('Wall broken! Breaker charges: ' + state.breakerLeft);
      return EVENT_BREAK;
    }
    return 0;
  }
  function setPathTo(x, y) {
    if (x < 0 || y < 0 || x >= state.cols || y >= state.rows) return;
    const path = findPath(state.walls, state.cols, state.rows, state.player.cx, state.player.cy, x, y);
    state.pathQueue = path.slice(1);
  }
  function step(dt, input) {
    let events = 0;
    state.elapsed += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
    if (state.messageTimer > 0) state.messageTimer = Math.max(0, state.messageTimer - dt);
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 2 * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    if (state.screen !== SCREEN_PLAY) return events;
    state.levelTime += dt; state.totalTime += dt;
    state.oil -= OIL.drainPerSecond * dt;
    if (state.compassTimer > 0) state.compassTimer = Math.max(0, state.compassTimer - dt);
    if (state.oil <= 0) {
      state.oil = 0; state.screen = SCREEN_DARK; state.best = Math.max(state.best, state.score);
      return events | EVENT_DARK;
    }
    if (input.compass) events |= useCompass();
    if (input.breaker) events |= useBreaker();
    if (input.target) setPathTo(input.target.x, input.target.y);
    const p = state.player;
    if (!p.moving) {
      let dx = input.dx, dy = input.dy;
      if (dx || dy) state.pathQueue = [];
      else if (state.pathQueue.length) {
        const next = state.pathQueue[0];
        dx = next.x - p.cx; dy = next.y - p.cy;
        if (dx || dy) state.pathQueue.shift();
      }
      if (dx || dy) events |= tryStep(dx, dy);
    }
    if (p.moving) {
      const speed = PLAYER.speed * (input.sprint ? 1.45 : 1);
      const gx = p.tx, gy = p.ty;
      const dx = gx - p.x, dy = gy - p.y;
      const dist = Math.hypot(dx, dy);
      const move = speed * dt;
      if (dist <= move) {
        p.x = gx; p.y = gy; p.cx = gx; p.cy = gy; p.moving = false;
        events |= arriveCell();
      } else {
        p.x += (dx / dist) * move; p.y += (dy / dist) * move;
      }
    }
    return events;
  }
  function nextLevel() {
    state.level += 1;
    buildLevel(state.level);
    state.screen = SCREEN_PLAY;
  }
  buildLevel(1);
  state.screen = SCREEN_TITLE;
  return { state, step, resetRun, nextLevel, buildLevel };
}
