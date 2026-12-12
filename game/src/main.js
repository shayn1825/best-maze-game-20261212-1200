// Sunpetal Sky Garden: game loop, keyboard + mouse movement, sunseed/exit
// rules, firefly hints, bramble penalties and deterministic demo states.
import { DIRS, findPath } from './maze-generator.js';
import { LEVELS, computeScore, newRun, revealAround, seedsTaken } from './levels-and-state.js';
import { VIEW, drawGame } from './render-garden.js';
import { chimeBramble, chimeHint, chimeSeed, chimeStep, chimeWin, unlockSound } from './sound-chimes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let state = newRun(0);
const held = new Set();

function say(text) {
  state.message = text;
  state.messageUntil = performance.now() + 4200;
}

function tryStep(dx, dy) {
  if (state.mode !== 'playing' || state.moving) return false;
  const cell = state.maze.at(state.player.x, state.player.y);
  const dir = DIRS.find((d) => d.dx === dx && d.dy === dy);
  if (!dir || cell.walls[dir.wall]) return false;
  state.moving = {
    fromX: state.player.x, fromY: state.player.y,
    toX: state.player.x + dx, toY: state.player.y + dy,
    start: performance.now(), dur: 130,
  };
  if (dx) state.player.facing = dx;
  return true;
}

function arrive() {
  const p = state.player;
  p.x = state.moving.toX; p.y = state.moving.toY;
  p.px = p.x; p.py = p.y;
  state.moving = null;
  state.moves++;
  state.trail.push([p.x, p.y]);
  if (state.trail.length > 400) state.trail.shift();
  revealAround(state, p.x, p.y);
  chimeStep();
  const seed = state.seeds.find((s) => !s.taken && s.x === p.x && s.y === p.y);
  if (seed) {
    seed.taken = true;
    chimeSeed();
    say(seedsTaken(state) >= 3 ? 'All 3 sunseeds! The EXIT gate is OPEN!' : 'Sunseed ' + seedsTaken(state) + '/3 — keep exploring!');
  }
  if (state.brambles.has(p.y * state.maze.cols + p.x)) {
    state.penaltySeconds += 3;
    state.brambles.delete(p.y * state.maze.cols + p.x);
    chimeBramble();
    say('Ouch — bramble thorns! +3 seconds');
  }
  if (p.x === state.exit.x && p.y === state.exit.y) {
    if (seedsTaken(state) >= 3) {
      state.mode = 'won';
      state.score = computeScore(state);
      chimeWin();
    } else {
      say('The gate is locked — find ' + (3 - seedsTaken(state)) + ' more sunseed(s) first!');
    }
  }
}

function fireflyHint() {
  if (state.mode !== 'playing') return;
  if (state.hintsLeft <= 0) { say('No firefly hints left!'); return; }
  const target = state.seeds.find((s) => !s.taken) || state.exit;
  state.hintPath = findPath(state.maze, state.player.x, state.player.y, target.x, target.y).slice(1, 26);
  state.hintUntil = performance.now() + 2600;
  state.hintsLeft--;
  state.penaltySeconds += 10;
  chimeHint();
  say('Fireflies light the way (+10s)');
}

function restart(levelIndex) {
  state = newRun(Math.max(0, Math.min(LEVELS.length - 1, levelIndex)));
}

window.addEventListener('keydown', (e) => {
  unlockSound();
  const k = e.key.toLowerCase();
  held.add(k);
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === 'f') fireflyHint();
  if (k === 'r') restart(state.levelIndex);
  if (k === 'n' && state.mode === 'won') restart(state.levelIndex + 1);
  if (k >= '1' && k <= '3') restart(Number(k) - 1);
});
window.addEventListener('keyup', (e) => held.delete(e.key.toLowerCase()));

canvas.addEventListener('pointerdown', (e) => {
  unlockSound();
  const rect = canvas.getBoundingClientRect();
  const mx = ((e.clientX - rect.left) / rect.width) * 1280;
  const my = ((e.clientY - rect.top) / rect.height) * 800;
  const cell = VIEW.mazeSize / state.maze.cols;
  const tx = Math.floor((mx - VIEW.mazeX) / cell);
  const ty = Math.floor((my - VIEW.mazeY) / cell);
  if (tx < 0 || ty < 0 || tx >= state.maze.cols || ty >= state.maze.rows) return;
  const path = findPath(state.maze, state.player.x, state.player.y, tx, ty);
  state.queue = path.slice(1, 60).map(([x, y], i, arr) => {
    const [px, py] = i === 0 ? [state.player.x, state.player.y] : arr[i - 1];
    return [x - px, y - py];
  });
});

// Deterministic demo states so screenshots show a real mid-run game.
function applyDemoState(kind) {
  if (kind === 'level2') restart(1);
  if (kind === 'level3') restart(2);
  const target = state.seeds[0];
  const path = findPath(state.maze, 0, 0, target.x, target.y);
  const steps = kind === 'win' ? path.length - 1 : Math.floor(path.length * 0.82);
  for (let i = 1; i <= steps && i < path.length; i++) {
    const [x, y] = path[i];
    state.player.x = x; state.player.y = y; state.player.px = x; state.player.py = y;
    state.trail.push([x, y]);
    revealAround(state, x, y);
    state.moves++;
  }
  if (kind === 'mid' || kind === 'level2' || kind === 'level3') {
    if (state.seeds[2]) state.seeds[2].taken = true;
    state.seconds = 83;
    state.penaltySeconds = 0;
    state.startedAt = performance.now() - 83000;
    say('Sunseed ahead — map filling as you explore!');
    state.messageUntil = performance.now() + 60000;
  }
  if (kind === 'win') {
    state.seeds.forEach((s) => { s.taken = true; });
    state.player.x = state.exit.x; state.player.y = state.exit.y;
    state.player.px = state.exit.x; state.player.py = state.exit.y;
    revealAround(state, state.exit.x, state.exit.y);
    state.seconds = 147;
    state.moves = 96;
    state.mode = 'won';
    state.score = computeScore(state);
  }
}
const demo = new URLSearchParams(location.search).get('demo');
if (demo) applyDemoState(demo);

function frame(t) {
  if (state.mode === 'playing') {
    state.seconds = (performance.now() - state.startedAt) / 1000 + state.penaltySeconds;
    if (state.message && performance.now() > state.messageUntil && !demo) state.message = '';
    if (state.moving) {
      const k = Math.min(1, (performance.now() - state.moving.start) / state.moving.dur);
      state.player.px = state.moving.fromX + (state.moving.toX - state.moving.fromX) * k;
      state.player.py = state.moving.fromY + (state.moving.toY - state.moving.fromY) * k;
      if (k >= 1) arrive();
    } else if (state.queue.length) {
      const [dx, dy] = state.queue.shift();
      if (!tryStep(dx, dy)) state.queue = [];
    } else {
      if (held.has('arrowup') || held.has('w')) tryStep(0, -1);
      else if (held.has('arrowdown') || held.has('s')) tryStep(0, 1);
      else if (held.has('arrowleft') || held.has('a')) tryStep(-1, 0);
      else if (held.has('arrowright') || held.has('d')) tryStep(1, 0);
    }
  }
  drawGame(ctx, state, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
