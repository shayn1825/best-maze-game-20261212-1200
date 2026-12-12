// Canvas rendering: sky-garden hedge maze, gardener, sunseeds, exit gate,
// brambles, trail, HUD panels, minimap that fills as you explore, win overlay.
import { exploredPercent, formatClock, seedsTaken } from './levels-and-state.js';

export const VIEW = { mazeX: 36, mazeY: 118, mazeSize: 640, panelX: 712, panelW: 532 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSkyAndTitle(ctx, state, t) {
  const L = state.level;
  const grad = ctx.createLinearGradient(0, 0, 0, 800);
  grad.addColorStop(0, L.sky[0]);
  grad.addColorStop(1, L.sky[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 800);
  // Drifting clouds and a smiling sun / moon.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 317 + t * 0.012) % 1400) - 60;
    const cy = 34 + (i % 3) * 22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 5, 38, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(1216, 58, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f2b63c'; ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.0002;
    ctx.beginPath();
    ctx.moveTo(1216 + Math.cos(a) * 38, 58 + Math.sin(a) * 38);
    ctx.lineTo(1216 + Math.cos(a) * 50, 58 + Math.sin(a) * 50);
    ctx.stroke();
  }
  ctx.fillStyle = L.titleInk || L.ink;
  ctx.textAlign = 'left';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('SUNPETAL SKY GARDEN', 36, 58);
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('Maze of the Three Sunseeds · ' + L.name, 38, 92);
}

function drawMaze(ctx, state, t) {
  const L = state.level;
  const { maze } = state;
  const cell = VIEW.mazeSize / maze.cols;
  const ox = VIEW.mazeX, oy = VIEW.mazeY;
  // Garden bed frame.
  ctx.fillStyle = 'rgba(39,68,53,0.25)';
  roundRect(ctx, ox - 10, oy - 4, VIEW.mazeSize + 20, VIEW.mazeSize + 20, 18); ctx.fill();
  // Paths: warm gravel checker with flower speckles on explored cells.
  for (const c of maze.cells) {
    const x = ox + c.x * cell, y = oy + c.y * cell;
    ctx.fillStyle = (c.x + c.y) % 2 ? L.path : L.pathAlt;
    ctx.fillRect(x, y, cell + 0.5, cell + 0.5);
    if (state.explored.has(c.y * maze.cols + c.x) && (c.x * 7 + c.y * 13) % 9 === 0) {
      ctx.fillStyle = '#e77fa2';
      ctx.beginPath(); ctx.arc(x + cell * 0.72, y + cell * 0.28, Math.max(2, cell * 0.07), 0, Math.PI * 2); ctx.fill();
    }
  }
  // Golden trail of where you have walked.
  ctx.strokeStyle = 'rgba(232,135,58,0.55)';
  ctx.lineWidth = Math.max(3, cell * 0.16);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  state.trail.forEach(([x, y], i) => {
    const px = ox + (x + 0.5) * cell, py = oy + (y + 0.5) * cell;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();
  // Firefly hint sparkles.
  if (state.hintPath.length && performance.now() < state.hintUntil) {
    ctx.fillStyle = '#fff3a0';
    state.hintPath.forEach(([x, y], i) => {
      const pulse = 0.5 + 0.5 * Math.sin(t * 0.01 + i);
      ctx.beginPath();
      ctx.arc(ox + (x + 0.5) * cell, oy + (y + 0.5) * cell, cell * (0.1 + 0.08 * pulse), 0, Math.PI * 2);
      ctx.fill();
    });
  }
  // Bramble thorns.
  ctx.strokeStyle = '#5b3a6e'; ctx.lineWidth = Math.max(2, cell * 0.07);
  for (const key of state.brambles) {
    const x = ox + (key % maze.cols) * cell, y = oy + Math.floor(key / maze.cols) * cell;
    ctx.beginPath();
    ctx.moveTo(x + cell * 0.2, y + cell * 0.8); ctx.lineTo(x + cell * 0.5, y + cell * 0.25);
    ctx.lineTo(x + cell * 0.8, y + cell * 0.8); ctx.moveTo(x + cell * 0.25, y + cell * 0.35);
    ctx.lineTo(x + cell * 0.75, y + cell * 0.6);
    ctx.stroke();
  }
  // Hedge walls: thick rounded green strokes with a lighter top edge.
  const wall = (x1, y1, x2, y2) => {
    ctx.strokeStyle = L.hedgeDark; ctx.lineWidth = cell * 0.34; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = L.hedge; ctx.lineWidth = cell * 0.26;
    ctx.beginPath(); ctx.moveTo(x1, y1 - cell * 0.03); ctx.lineTo(x2, y2 - cell * 0.03); ctx.stroke();
    ctx.strokeStyle = L.hedgeLight; ctx.lineWidth = cell * 0.09;
    ctx.beginPath(); ctx.moveTo(x1, y1 - cell * 0.1); ctx.lineTo(x2, y2 - cell * 0.1); ctx.stroke();
  };
  for (const c of maze.cells) {
    const x = ox + c.x * cell, y = oy + c.y * cell;
    if (c.walls.n) wall(x, y, x + cell, y);
    if (c.walls.w) wall(x, y, x, y + cell);
    if (c.y === maze.rows - 1 && c.walls.s) wall(x, y + cell, x + cell, y + cell);
    if (c.x === maze.cols - 1 && c.walls.e) wall(x + cell, y, x + cell, y + cell);
  }
  drawExitGate(ctx, state, t, cell);
  drawSunseeds(ctx, state, t, cell);
  drawGardener(ctx, state, t, cell);
}

function drawExitGate(ctx, state, t, cell) {
  const x = VIEW.mazeX + (state.exit.x + 0.5) * cell;
  const y = VIEW.mazeY + (state.exit.y + 0.5) * cell;
  const open = seedsTaken(state) >= 3;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, cell * 1.5);
  glow.addColorStop(0, open ? 'rgba(255,217,77,0.95)' : 'rgba(255,217,77,0.45)');
  glow.addColorStop(1, 'rgba(255,217,77,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, cell * 1.5, 0, Math.PI * 2); ctx.fill();
  // Arch gate.
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = Math.max(4, cell * 0.14);
  ctx.beginPath(); ctx.arc(x, y + cell * 0.34, cell * 0.36, Math.PI, 0); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - cell * 0.36, y + cell * 0.34); ctx.lineTo(x - cell * 0.36, y + cell * 0.46);
  ctx.moveTo(x + cell * 0.36, y + cell * 0.34); ctx.lineTo(x + cell * 0.36, y + cell * 0.46);
  ctx.stroke();
  ctx.fillStyle = open ? '#ffd94d' : '#c9b8a3';
  ctx.beginPath(); ctx.arc(x, y + cell * 0.05, cell * 0.2, 0, Math.PI * 2); ctx.fill();
  // EXIT label with bouncing arrow — the way out, marked.
  const bob = Math.sin(t * 0.006) * 4;
  ctx.fillStyle = '#b3541e';
  ctx.font = 'bold ' + Math.max(15, cell * 0.42) + 'px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(open ? 'EXIT OPEN!' : 'EXIT', x, y - cell * 0.62 + bob);
  ctx.beginPath();
  ctx.moveTo(x - 8, y - cell * 0.52 + bob); ctx.lineTo(x + 8, y - cell * 0.52 + bob);
  ctx.lineTo(x, y - cell * 0.34 + bob); ctx.closePath(); ctx.fill();
}

function drawSunseeds(ctx, state, t, cell) {
  for (const s of state.seeds) {
    if (s.taken) continue;
    const x = VIEW.mazeX + (s.x + 0.5) * cell;
    const y = VIEW.mazeY + (s.y + 0.5) * cell + Math.sin(t * 0.005 + s.x) * 3;
    const glow = ctx.createRadialGradient(x, y, 1, x, y, cell * 0.85);
    glow.addColorStop(0, 'rgba(255,190,60,0.9)');
    glow.addColorStop(1, 'rgba(255,190,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, cell * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb703';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 0.001;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * cell * 0.24, y + Math.sin(a) * cell * 0.24, cell * 0.13, cell * 0.07, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath(); ctx.arc(x, y, cell * 0.16, 0, Math.PI * 2); ctx.fill();
  }
}

function drawGardener(ctx, state, t, cell) {
  const p = state.player;
  const x = VIEW.mazeX + (p.px + 0.5) * cell;
  const y = VIEW.mazeY + (p.py + 0.5) * cell;
  const r = cell * 0.34;
  ctx.fillStyle = 'rgba(39,68,53,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + r * 0.95, r * 0.8, r * 0.28, 0, 0, Math.PI * 2); ctx.fill();
  // Dress, face, straw hat, watering can.
  ctx.fillStyle = '#e8873a';
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.25); ctx.lineTo(x - r * 0.75, y + r * 0.95); ctx.lineTo(x + r * 0.75, y + r * 0.95);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd9b3';
  ctx.beginPath(); ctx.arc(x, y - r * 0.45, r * 0.52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.ellipse(x, y - r * 0.82, r * 0.95, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - r * 0.86, r * 0.48, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#274435';
  ctx.beginPath();
  ctx.arc(x - r * 0.18 * p.facing, y - r * 0.45, Math.max(1.6, r * 0.07), 0, Math.PI * 2);
  ctx.arc(x + r * 0.2 * p.facing, y - r * 0.45, Math.max(1.6, r * 0.07), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#274435'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y - r * 0.32, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  const canX = x + p.facing * r * 0.95, canY = y + r * 0.45 + Math.sin(t * 0.008) * 1.5;
  ctx.fillStyle = '#4a90d9';
  roundRect(ctx, canX - r * 0.3, canY - r * 0.25, r * 0.6, r * 0.5, 4); ctx.fill();
  ctx.strokeStyle = '#4a90d9'; ctx.lineWidth = Math.max(3, r * 0.12);
  ctx.beginPath(); ctx.moveTo(canX + p.facing * r * 0.3, canY); ctx.lineTo(canX + p.facing * r * 0.62, canY - r * 0.28); ctx.stroke();
  ctx.fillStyle = '#b3541e';
  ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('YOU', x, y - r * 1.45);
}

function drawPanel(ctx, state) {
  const L = state.level;
  const x = VIEW.panelX, w = VIEW.panelW;
  ctx.fillStyle = L.panel;
  roundRect(ctx, x, 118, w, 640, 18); ctx.fill();
  ctx.strokeStyle = L.hedge; ctx.lineWidth = 3;
  roundRect(ctx, x, 118, w, 640, 18); ctx.stroke();
  ctx.fillStyle = L.ink; ctx.textAlign = 'left';
  // Timed and counted: big clock, moves, seeds, explored.
  const stats = [
    ['TIME', formatClock(state.seconds)],
    ['MOVES', String(state.moves)],
    ['SUNSEEDS', seedsTaken(state) + ' / 3'],
    ['EXPLORED', exploredPercent(state) + '%'],
  ];
  stats.forEach(([label, value], i) => {
    const sx = x + 24 + (i % 2) * 256, sy = 140 + Math.floor(i / 2) * 92;
    ctx.fillStyle = 'rgba(46,125,70,0.12)';
    roundRect(ctx, sx, sy, 232, 78, 12); ctx.fill();
    ctx.fillStyle = L.accent; ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText(label, sx + 16, sy + 28);
    ctx.fillStyle = L.ink; ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText(value, sx + 16, sy + 68);
  });
  drawMinimap(ctx, state, x + 24, 338, 484, 252);
  ctx.textAlign = 'left';
  ctx.fillStyle = L.ink; ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('MAP FILLS AS YOU EXPLORE', x + 24, 330);
  ctx.font = '20px Georgia, serif';
  const lines = [
    'Goal: collect 3 sunseeds, then EXIT.',
    'Move: WASD / arrows, or click a path.',
    'F = firefly hint (' + state.hintsLeft + ' left, +10s) · R = restart',
    'Bramble thorns cost +3 seconds!',
    '1 / 2 / 3 = choose garden level',
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 24, 632 + i * 27));
  if (state.message) {
    ctx.fillStyle = '#b3541e'; ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText(state.message, x + 24, 622 - 14);
  }
}

function drawMinimap(ctx, state, x, y, w, h) {
  const { maze } = state;
  const cw = w / maze.cols, ch = h / maze.rows;
  ctx.fillStyle = '#d9e8d0';
  roundRect(ctx, x - 4, y - 4, w + 8, h + 8, 10); ctx.fill();
  for (const c of maze.cells) {
    const key = c.y * maze.cols + c.x;
    const mx = x + c.x * cw, my = y + c.y * ch;
    if (!state.explored.has(key)) {
      ctx.fillStyle = '#9db8a4';
      ctx.fillRect(mx, my, cw + 0.5, ch + 0.5);
      continue;
    }
    ctx.fillStyle = '#f7e8bd';
    ctx.fillRect(mx, my, cw + 0.5, ch + 0.5);
    ctx.strokeStyle = state.level.hedge;
    ctx.lineWidth = Math.max(1.4, cw * 0.22);
    ctx.beginPath();
    if (c.walls.n) { ctx.moveTo(mx, my); ctx.lineTo(mx + cw, my); }
    if (c.walls.w) { ctx.moveTo(mx, my); ctx.lineTo(mx, my + ch); }
    if (c.walls.s) { ctx.moveTo(mx, my + ch); ctx.lineTo(mx + cw, my + ch); }
    if (c.walls.e) { ctx.moveTo(mx + cw, my); ctx.lineTo(mx + cw, my + ch); }
    ctx.stroke();
  }
  // Exit, seeds, player markers on the map.
  ctx.fillStyle = '#e8873a';
  ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('EXIT', x + (state.exit.x + 0.5) * cw, y + (state.exit.y + 0.5) * ch + 4);
  for (const s of state.seeds) {
    if (s.taken) continue;
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.arc(x + (s.x + 0.5) * cw, y + (s.y + 0.5) * ch, Math.max(3, cw * 0.3), 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#d94f70';
  ctx.beginPath();
  ctx.arc(x + (state.player.x + 0.5) * cw, y + (state.player.y + 0.5) * ch, Math.max(4, cw * 0.36), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
}

function drawWinOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(39,68,53,0.55)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = '#fff8e6';
  roundRect(ctx, 340, 190, 600, 420, 24); ctx.fill();
  ctx.strokeStyle = '#e8873a'; ctx.lineWidth = 5;
  roundRect(ctx, 340, 190, 600, 420, 24); ctx.stroke();
  ctx.fillStyle = '#274435'; ctx.textAlign = 'center';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('GARDEN ESCAPED!', 640, 275);
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText(state.level.name + ' complete', 640, 318);
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('Time ' + formatClock(state.seconds) + '   ·   Moves ' + state.moves, 640, 385);
  ctx.fillText('Sunseeds 3/3   ·   Explored ' + exploredPercent(state) + '%', 640, 435);
  ctx.fillStyle = '#b3541e';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('SCORE ' + state.score, 640, 505);
  ctx.fillStyle = '#274435'; ctx.font = '24px Georgia, serif';
  ctx.fillText(state.levelIndex < 2 ? 'Press N for the next garden · R to replay' : 'Press R to play again · 1/2/3 for levels', 640, 560);
}

export function drawGame(ctx, state, t) {
  drawSkyAndTitle(ctx, state, t);
  drawMaze(ctx, state, t);
  drawPanel(ctx, state);
  if (state.mode === 'won') drawWinOverlay(ctx, state);
}
