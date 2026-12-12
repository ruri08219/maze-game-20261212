// Lantern Maze tuning: view size, maze growth per level, lantern oil, tools and score values.
export const VIEW = { width: 960, height: 640 };
export const STEP = 1 / 60;
export const MAZE = { baseCols: 15, baseRows: 11, growEvery: 1, maxCols: 31, maxRows: 21, braidChance: 0.14 };
export const PLAYER = { speed: 4.6, radius: 0.32 };
export const OIL = { start: 100, drainPerSecond: 0.85, pickup: 34, spikeCost: 9, wrongTurnHint: 0 };
export const TOOLS = { compassCharges: 3, compassSeconds: 2.6, breakerCharges: 2 };
export const SCORE = { gem: 40, key: 60, exit: 200, levelBonus: 120, oilLeftPerPoint: 2, stepPenalty: 0 };
export const LEVEL = { gems: 6, oils: 3, spikes: 5 };
export const COLORS = {
  bg: '#0b1020', panel: '#131a2e', wall: '#3b4a7a', wallTop: '#84a3ff', floor: '#1e2a4e', floorSeen: '#2e4076',
  trail: '#e8b34b', player: '#ffd166', exit: '#3dff8e', exitLocked: '#7a8aa8', key: '#ffe066', gem: '#4dd8ff',
  oil: '#ff9f43', spike: '#ff5d73', text: '#eef2ff', muted: '#9fb0d8', danger: '#ff5d73',
};
