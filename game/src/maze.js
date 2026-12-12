// Maze generation and pathfinding: recursive-backtracker carving, braiding for loops,
// farthest-cell placement for the exit and key, and breadth-first search for routes.
export const WALL_N = 1, WALL_E = 2, WALL_S = 4, WALL_W = 8;
const DIRS = [
  { dx: 0, dy: -1, wall: WALL_N, opposite: WALL_S },
  { dx: 1, dy: 0, wall: WALL_E, opposite: WALL_W },
  { dx: 0, dy: 1, wall: WALL_S, opposite: WALL_N },
  { dx: -1, dy: 0, wall: WALL_W, opposite: WALL_E },
];
export function cellIndex(cols, x, y) { return y * cols + x; }
export function generateMaze(cols, rows, random, braidChance) {
  const walls = new Uint8Array(cols * rows).fill(15);
  const visited = new Uint8Array(cols * rows);
  const stack = [0];
  visited[0] = 1;
  while (stack.length) {
    const current = stack[stack.length - 1];
    const cx = current % cols, cy = Math.floor(current / cols);
    const options = [];
    for (const dir of DIRS) {
      const nx = cx + dir.dx, ny = cy + dir.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (!visited[cellIndex(cols, nx, ny)]) options.push(dir);
    }
    if (!options.length) { stack.pop(); continue; }
    const dir = options[Math.floor(random() * options.length)];
    const next = cellIndex(cols, cx + dir.dx, cy + dir.dy);
    walls[current] &= ~dir.wall;
    walls[next] &= ~dir.opposite;
    visited[next] = 1;
    stack.push(next);
  }
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (random() >= braidChance) continue;
    const dir = DIRS[Math.floor(random() * DIRS.length)];
    const nx = x + dir.dx, ny = y + dir.dy;
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    walls[cellIndex(cols, x, y)] &= ~dir.wall;
    walls[cellIndex(cols, nx, ny)] &= ~dir.opposite;
  }
  return walls;
}
export function canMove(walls, cols, x, y, dx, dy) {
  const wall = walls[cellIndex(cols, x, y)];
  if (dx === 1) return !(wall & WALL_E);
  if (dx === -1) return !(wall & WALL_W);
  if (dy === 1) return !(wall & WALL_S);
  if (dy === -1) return !(wall & WALL_N);
  return false;
}
export function breakWall(walls, cols, x, y, dx, dy) {
  const nx = x + dx, ny = y + dy;
  if (nx < 0 || ny < 0) return false;
  for (const dir of DIRS) {
    if (dir.dx === dx && dir.dy === dy) {
      walls[cellIndex(cols, x, y)] &= ~dir.wall;
      walls[cellIndex(cols, nx, ny)] &= ~dir.opposite;
      return true;
    }
  }
  return false;
}
export function bfsDistances(walls, cols, rows, startX, startY) {
  const dist = new Int32Array(cols * rows).fill(-1);
  const queue = [cellIndex(cols, startX, startY)];
  dist[queue[0]] = 0;
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head];
    const cx = current % cols, cy = Math.floor(current / cols);
    for (const dir of DIRS) {
      if (!canMove(walls, cols, cx, cy, dir.dx, dir.dy)) continue;
      const next = cellIndex(cols, cx + dir.dx, cy + dir.dy);
      if (dist[next] === -1) { dist[next] = dist[current] + 1; queue.push(next); }
    }
  }
  return dist;
}
export function findPath(walls, cols, rows, startX, startY, goalX, goalY) {
  const prev = new Int32Array(cols * rows).fill(-2);
  const start = cellIndex(cols, startX, startY), goal = cellIndex(cols, goalX, goalY);
  prev[start] = -1;
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head];
    if (current === goal) break;
    const cx = current % cols, cy = Math.floor(current / cols);
    for (const dir of DIRS) {
      if (!canMove(walls, cols, cx, cy, dir.dx, dir.dy)) continue;
      const next = cellIndex(cols, cx + dir.dx, cy + dir.dy);
      if (prev[next] === -2) { prev[next] = current; queue.push(next); }
    }
  }
  if (prev[goal] === -2) return [];
  const path = [];
  for (let at = goal; at !== -1; at = prev[at]) path.push({ x: at % cols, y: Math.floor(at / cols) });
  return path.reverse();
}
export function farthestCell(dist, cols) {
  let best = 0;
  for (let i = 0; i < dist.length; i++) if (dist[i] > dist[best]) best = i;
  return { x: best % cols, y: Math.floor(best / cols), distance: dist[best] };
}
export function deadEnds(walls, cols, rows) {
  const ends = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const wall = walls[cellIndex(cols, x, y)];
    const openings = [WALL_N, WALL_E, WALL_S, WALL_W].filter((w) => !(wall & w)).length;
    if (openings === 1 && !(x === 0 && y === 0)) ends.push({ x, y });
  }
  return ends;
}
