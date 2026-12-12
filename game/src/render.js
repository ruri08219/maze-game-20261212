// Rendering: lantern-lit maze view, filling fog minimap, HUD with timer/steps/score/oil,
// touch buttons, particles, and title/clear/dark screens. Everything is drawn on one canvas.
import { COLORS, VIEW } from './config.js';
import { SCREEN_CLEAR, SCREEN_DARK, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

export const LAYOUT = { mazeX: 16, mazeY: 56, mazeW: 648, mazeH: 568, sideX: 680, sideW: 264 };
export const BUTTONS = [
  { id: 'compass', label: '🧭 COMPASS', x: 680, y: 470, w: 126, h: 44 },
  { id: 'breaker', label: '⛏ BREAK', x: 818, y: 470, w: 126, h: 44 },
  { id: 'up', label: '▲', x: 756, y: 524, w: 52, h: 36 },
  { id: 'left', label: '◀', x: 700, y: 564, w: 52, h: 36 },
  { id: 'down', label: '▼', x: 756, y: 564, w: 52, h: 36 },
  { id: 'right', label: '▶', x: 812, y: 564, w: 52, h: 36 },
];
export function cellSizeFor(state) {
  return Math.min(LAYOUT.mazeW / state.cols, LAYOUT.mazeH / state.rows);
}
export function pixelToCell(state, px, py) {
  const size = cellSizeFor(state);
  const ox = LAYOUT.mazeX + (LAYOUT.mazeW - size * state.cols) / 2;
  const oy = LAYOUT.mazeY + (LAYOUT.mazeH - size * state.rows) / 2;
  const x = Math.floor((px - ox) / size), y = Math.floor((py - oy) / size);
  if (x < 0 || y < 0 || x >= state.cols || y >= state.rows) return null;
  return { x, y };
}
export function buttonAt(px, py) {
  for (const b of BUTTONS) if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return b.id;
  return null;
}
function formatTime(seconds) {
  const m = Math.floor(seconds / 60), s = Math.floor(seconds % 60);
  return m + ':' + String(s).padStart(2, '0');
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawMaze(ctx, state, now) {
  const size = cellSizeFor(state);
  const ox = LAYOUT.mazeX + (LAYOUT.mazeW - size * state.cols) / 2;
  const oy = LAYOUT.mazeY + (LAYOUT.mazeH - size * state.rows) / 2;
  const shakeX = state.shake > 0 ? (Math.random() - 0.5) * 8 * state.shake : 0;
  const shakeY = state.shake > 0 ? (Math.random() - 0.5) * 8 * state.shake : 0;
  ctx.save(); ctx.translate(shakeX, shakeY);
  roundRect(ctx, LAYOUT.mazeX - 6, LAYOUT.mazeY - 6, LAYOUT.mazeW + 12, LAYOUT.mazeH + 12, 12);
  ctx.fillStyle = '#0e1528'; ctx.fill();
  for (let y = 0; y < state.rows; y++) for (let x = 0; x < state.cols; x++) {
    const seen = state.seen[y * state.cols + x];
    ctx.fillStyle = seen ? COLORS.floorSeen : COLORS.floor;
    ctx.fillRect(ox + x * size, oy + y * size, size, size);
  }
  ctx.strokeStyle = 'rgba(232,179,75,0.35)'; ctx.lineWidth = Math.max(2, size * 0.14); ctx.lineCap = 'round';
  ctx.beginPath();
  state.trail.forEach((cell, i) => {
    const px = ox + (cell.x + 0.5) * size, py = oy + (cell.y + 0.5) * size;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();
  if (state.compassTimer > 0 && state.compassPath.length) {
    ctx.strokeStyle = 'rgba(61,255,142,0.9)'; ctx.lineWidth = Math.max(3, size * 0.2);
    ctx.setLineDash([size * 0.35, size * 0.22]); ctx.beginPath();
    state.compassPath.forEach((cell, i) => {
      const px = ox + (cell.x + 0.5) * size, py = oy + (cell.y + 0.5) * size;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke(); ctx.setLineDash([]);
  }
  for (const spike of state.spikes) {
    if (!spike.armed) continue;
    const px = ox + spike.x * size, py = oy + spike.y * size;
    ctx.fillStyle = COLORS.spike;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(px + size * (0.2 + i * 0.25), py + size * 0.8);
      ctx.lineTo(px + size * (0.32 + i * 0.25), py + size * 0.3);
      ctx.lineTo(px + size * (0.45 + i * 0.25), py + size * 0.8);
      ctx.fill();
    }
  }
  for (const gem of state.gems) {
    if (gem.taken) continue;
    const px = ox + (gem.x + 0.5) * size, py = oy + (gem.y + 0.5) * size + Math.sin(now * 3 + gem.x) * 2;
    ctx.fillStyle = COLORS.gem;
    ctx.beginPath(); ctx.moveTo(px, py - size * 0.28); ctx.lineTo(px + size * 0.22, py); ctx.lineTo(px, py + size * 0.28); ctx.lineTo(px - size * 0.22, py); ctx.closePath(); ctx.fill();
  }
  for (const oil of state.oils) {
    if (oil.taken) continue;
    const px = ox + (oil.x + 0.5) * size, py = oy + (oil.y + 0.5) * size;
    ctx.fillStyle = COLORS.oil;
    ctx.beginPath(); ctx.arc(px, py, size * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3d6'; ctx.font = 'bold ' + Math.max(10, size * 0.3) + 'px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('◍', px, py);
  }
  if (!state.key.taken) {
    const px = ox + (state.key.x + 0.5) * size, py = oy + (state.key.y + 0.5) * size;
    ctx.fillStyle = COLORS.key; ctx.font = Math.max(14, size * 0.62) + 'px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🗝', px, py);
  }
  const ex = ox + (state.exit.x + 0.5) * size, ey = oy + (state.exit.y + 0.5) * size;
  const pulse = 0.5 + Math.sin(now * 4) * 0.12;
  const glow = ctx.createRadialGradient(ex, ey, 2, ex, ey, size * (state.hasKey ? 2.4 : 1.4));
  glow.addColorStop(0, state.hasKey ? 'rgba(61,255,142,0.55)' : 'rgba(122,138,168,0.35)');
  glow.addColorStop(1, 'rgba(61,255,142,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(ex, ey, size * 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = state.hasKey ? COLORS.exit : COLORS.exitLocked; ctx.lineWidth = Math.max(3, size * 0.14);
  ctx.beginPath(); ctx.arc(ex, ey, size * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = state.hasKey ? COLORS.exit : COLORS.exitLocked;
  ctx.font = 'bold ' + Math.max(11, size * 0.34) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(state.hasKey ? 'EXIT' : '🔒', ex, ey);
  ctx.strokeStyle = COLORS.wall; ctx.lineCap = 'square';
  for (let y = 0; y < state.rows; y++) for (let x = 0; x < state.cols; x++) {
    const wall = state.walls[y * state.cols + x];
    const px = ox + x * size, py = oy + y * size;
    ctx.lineWidth = Math.max(3, size * 0.16);
    ctx.strokeStyle = COLORS.wallTop;
    ctx.beginPath();
    if (wall & 1) { ctx.moveTo(px, py); ctx.lineTo(px + size, py); }
    if (wall & 2) { ctx.moveTo(px + size, py); ctx.lineTo(px + size, py + size); }
    if (wall & 4) { ctx.moveTo(px, py + size); ctx.lineTo(px + size, py + size); }
    if (wall & 8) { ctx.moveTo(px, py); ctx.lineTo(px, py + size); }
    ctx.stroke();
  }
  const p = state.player;
  const px = ox + (p.x + 0.5) * size, py = oy + (p.y + 0.5) * size;
  const lantern = ctx.createRadialGradient(px, py, 4, px, py, size * 4.2);
  lantern.addColorStop(0, 'rgba(255,209,102,0.35)'); lantern.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = lantern; ctx.beginPath(); ctx.arc(px, py, size * 4.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.player; ctx.beginPath(); ctx.arc(px, py, size * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a4b00'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#7a4b00'; ctx.beginPath(); ctx.arc(px + p.faceX * size * 0.12, py + p.faceY * size * 0.12, size * 0.09, 0, Math.PI * 2); ctx.fill();
  for (const part of state.particles) {
    ctx.globalAlpha = Math.max(0, part.life / 0.7);
    ctx.fillStyle = part.color;
    ctx.fillRect(ox + part.x * size - 3, oy + part.y * size - 3, 6, 6);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  if (state.flash > 0) { ctx.fillStyle = 'rgba(255,93,115,' + state.flash * 0.7 + ')'; ctx.fillRect(0, 0, VIEW.width, VIEW.height); }
}
function drawMinimap(ctx, state) {
  const mx = LAYOUT.sideX, my = 196, mw = LAYOUT.sideW, mh = 150;
  roundRect(ctx, mx, my, mw, mh, 10); ctx.fillStyle = '#0e1528'; ctx.fill();
  ctx.fillStyle = COLORS.muted; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText('MAP — fills as you explore  ' + state.exploredPercent + '%', mx + 10, my + 8);
  const size = Math.min((mw - 20) / state.cols, (mh - 36) / state.rows);
  const ox = mx + (mw - size * state.cols) / 2, oy = my + 28 + ((mh - 36) - size * state.rows) / 2;
  for (let y = 0; y < state.rows; y++) for (let x = 0; x < state.cols; x++) {
    if (!state.seen[y * state.cols + x]) continue;
    ctx.fillStyle = '#31406e'; ctx.fillRect(ox + x * size, oy + y * size, size, size);
  }
  ctx.fillStyle = COLORS.exit; ctx.fillRect(ox + state.exit.x * size - 1, oy + state.exit.y * size - 1, size + 2, size + 2);
  if (!state.key.taken) { ctx.fillStyle = COLORS.key; ctx.fillRect(ox + state.key.x * size, oy + state.key.y * size, size, size); }
  ctx.fillStyle = COLORS.player;
  ctx.beginPath(); ctx.arc(ox + (state.player.x + 0.5) * size, oy + (state.player.y + 0.5) * size, Math.max(3, size * 0.5), 0, Math.PI * 2); ctx.fill();
}
function drawHud(ctx, state) {
  ctx.fillStyle = COLORS.bg; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = COLORS.text; ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('🏮 LANTERN MAZE', 16, 28);
  ctx.font = 'bold 15px sans-serif'; ctx.fillStyle = COLORS.muted;
  ctx.fillText('Ember Descent — key, exit, oil & gems', 330, 30);
  const x = LAYOUT.sideX;
  roundRect(ctx, x, 56, LAYOUT.sideW, 128, 10); ctx.fillStyle = COLORS.panel; ctx.fill();
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  const rows = [
    ['⏱ TIME', formatTime(state.levelTime)], ['👣 STEPS', String(state.steps)],
    ['⭐ SCORE', String(state.score)], ['🌀 LEVEL', String(state.level)],
    ['💎 GEMS', state.gemsGot + '/' + state.gemsTotal], ['🗝 KEY', state.hasKey ? 'YES ✓' : 'not yet'],
  ];
  rows.forEach((row, i) => {
    const colX = x + 12 + (i % 2) * 132, rowY = 66 + Math.floor(i / 2) * 38;
    ctx.fillStyle = COLORS.muted; ctx.font = 'bold 12px sans-serif'; ctx.fillText(row[0], colX, rowY);
    ctx.fillStyle = COLORS.text; ctx.font = 'bold 22px sans-serif'; ctx.fillText(row[1], colX, rowY + 15);
  });
  roundRect(ctx, x, 356, LAYOUT.sideW, 102, 10); ctx.fillStyle = COLORS.panel; ctx.fill();
  ctx.fillStyle = COLORS.muted; ctx.font = 'bold 13px sans-serif'; ctx.fillText('🏮 LANTERN OIL', x + 12, 366);
  ctx.fillStyle = '#0e1528'; roundRect(ctx, x + 12, 388, LAYOUT.sideW - 24, 18, 8); ctx.fill();
  ctx.fillStyle = state.oil < 25 ? COLORS.danger : COLORS.oil;
  roundRect(ctx, x + 12, 388, (LAYOUT.sideW - 24) * Math.max(0, state.oil / 100), 18, 8); ctx.fill();
  ctx.fillStyle = COLORS.text; ctx.font = 'bold 14px sans-serif';
  ctx.fillText('🧭 Compass ×' + state.compassLeft + '   ⛏ Breaker ×' + state.breakerLeft, x + 12, 416);
  ctx.fillStyle = COLORS.muted; ctx.font = '12px sans-serif';
  ctx.fillText('C = compass route · B = break wall', x + 12, 438);
  for (const b of BUTTONS) {
    roundRect(ctx, b.x, b.y, b.w, b.h, 9); ctx.fillStyle = '#22305c'; ctx.fill();
    ctx.strokeStyle = COLORS.wallTop; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = COLORS.text; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2);
  }
  ctx.textAlign = 'left';
  if (state.messageTimer > 0 && state.message) {
    ctx.globalAlpha = Math.min(1, state.messageTimer);
    roundRect(ctx, 120, 596, 520, 34, 9); ctx.fillStyle = 'rgba(19,26,46,0.92)'; ctx.fill();
    ctx.fillStyle = COLORS.text; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(state.message, 380, 613);
    ctx.globalAlpha = 1;
  }
}
function overlayPanel(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(5,8,18,0.72)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  roundRect(ctx, 230, 150, 500, 340, 18); ctx.fillStyle = '#131a2e'; ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = accent; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(title, 480, 205);
  ctx.fillStyle = COLORS.text; ctx.font = '19px sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, 480, 258 + i * 34));
}
export function drawGame(ctx, state, now) {
  drawHud(ctx, state);
  drawMaze(ctx, state, now);
  drawMinimap(ctx, state);
  ctx.fillStyle = COLORS.muted; ctx.font = '13px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('Move: WASD / arrows · Click or tap a tile to walk · Swipe / buttons on phone · Shift = sprint', 16, 632);
  if (state.screen === SCREEN_TITLE) {
    overlayPanel(ctx, '🏮 LANTERN MAZE', [
      'Find the gold key, then escape through the green EXIT.',
      'Your lantern oil drains — wrong turns cost you.',
      'Grab gems and oil, dodge spikes, fill the map.',
      '🧭 Compass (C) shows the route · ⛏ Breaker (B) breaks a wall',
      'Click a tile to walk there. How deep can you go?',
      '',
      '▶  Press ENTER or tap to start',
    ], COLORS.player);
  } else if (state.screen === SCREEN_CLEAR) {
    overlayPanel(ctx, '✨ LEVEL CLEAR!', [
      'Time  ' + formatTime(state.levelTime) + '    Steps  ' + state.steps,
      'Gems  ' + state.gemsGot + '/' + state.gemsTotal + '    Oil left  ' + Math.round(state.oil) + '%',
      'Map explored  ' + state.exploredPercent + '%',
      'Score  ' + state.score + '    Best  ' + state.best,
      'The next maze is bigger, with more spikes…',
      '',
      '▶  Press ENTER for Level ' + (state.level + 1),
    ], COLORS.exit);
  } else if (state.screen === SCREEN_DARK) {
    overlayPanel(ctx, '🌑 THE LANTERN DIED', [
      'Darkness took the maze on Level ' + state.level + '.',
      'Score  ' + state.score + '    Best  ' + state.best,
      'Levels cleared  ' + state.cleared + '    Total time  ' + formatTime(state.totalTime),
      'Tip: use the compass early, and grab oil flasks.',
      '',
      '▶  Press ENTER to try again',
    ], COLORS.danger);
  }
}
export { SCREEN_PLAY };
