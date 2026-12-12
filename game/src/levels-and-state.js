// Level definitions, palettes and the mutable run state for one garden visit.
import { generateMaze, placeTreasures } from './maze-generator.js';

export const LEVELS = [
  {
    name: 'Level 1 · Dawn Hedge', cols: 15, rows: 15, seed: 20261212,
    sky: ['#8fd3f4', '#eafbe7'], hedge: '#2e7d46', hedgeDark: '#1d5c31', hedgeLight: '#57b06e',
    path: '#f7e8bd', pathAlt: '#f1dcab', accent: '#e8873a', panel: '#fff8e6', ink: '#274435',
  },
  {
    name: 'Level 2 · Rose Court', cols: 19, rows: 19, seed: 7712026,
    sky: ['#f6c6d9', '#fff3e0'], hedge: '#7a3b5e', hedgeDark: '#5c2a46', hedgeLight: '#a85a84',
    path: '#fdf0d5', pathAlt: '#f7e3bc', accent: '#d94f70', panel: '#fff6ec', ink: '#4a2438',
  },
  {
    name: 'Level 3 · Moon Conservatory', cols: 23, rows: 23, seed: 424242,
    sky: ['#2b3a67', '#7f9cc4'], hedge: '#2f6f6a', hedgeDark: '#1e4f4b', hedgeLight: '#4fa39a',
    path: '#e8e4c9', pathAlt: '#dcd6b4', accent: '#f2c14e', panel: '#f4f1de', ink: '#22304a', titleInk: '#f4f1de',
  },
];

export function newRun(levelIndex) {
  const level = LEVELS[levelIndex];
  const maze = generateMaze(level.cols, level.rows, level.seed);
  const { exit, seeds, brambles } = placeTreasures(maze, level.seed);
  const state = {
    levelIndex, level, maze, exit, seeds, brambles,
    player: { x: 0, y: 0, px: 0, py: 0, facing: 1 },
    explored: new Set(),
    trail: [],
    moves: 0,
    seconds: 0,
    penaltySeconds: 0,
    hintsLeft: 3,
    hintPath: [],
    hintUntil: 0,
    message: 'Find 3 sunseeds, then reach the EXIT gate!',
    messageUntil: 0,
    mode: 'playing', // playing | won
    startedAt: performance.now(),
    finishedSeconds: 0,
    score: 0,
    queue: [],
    moving: null,
  };
  revealAround(state, 0, 0);
  return state;
}

export function revealAround(state, cx, cy) {
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const x = cx + dx, y = cy + dy;
      if (x >= 0 && y >= 0 && x < state.maze.cols && y < state.maze.rows) {
        state.explored.add(y * state.maze.cols + x);
      }
    }
  }
}

export function exploredPercent(state) {
  return Math.round((state.explored.size / (state.maze.cols * state.maze.rows)) * 100);
}

export function seedsTaken(state) {
  return state.seeds.filter((s) => s.taken).length;
}

export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

export function computeScore(state) {
  const timeBonus = Math.max(0, 900 - Math.floor(state.seconds) * 2);
  return seedsTaken(state) * 250 + timeBonus + exploredPercent(state) * 2 - state.moves;
}
