// Procedural hedge-maze generation: recursive backtracker with braided loops,
// farthest-cell exit placement, sunseed and bramble placement, BFS pathfinding.

export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const DIRS = [
  { dx: 0, dy: -1, wall: 'n', opp: 's' },
  { dx: 1, dy: 0, wall: 'e', opp: 'w' },
  { dx: 0, dy: 1, wall: 's', opp: 'n' },
  { dx: -1, dy: 0, wall: 'w', opp: 'e' },
];

export function generateMaze(cols, rows, seed) {
  const rand = seededRandom(seed);
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: { n: true, e: true, s: true, w: true }, seen: false });
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? null : cells[y * cols + x]);
  const stack = [at(0, 0)];
  stack[0].seen = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS
      .map((d) => ({ d, next: at(cur.x + d.dx, cur.y + d.dy) }))
      .filter((o) => o.next && !o.next.seen);
    if (!options.length) { stack.pop(); continue; }
    const { d, next } = options[Math.floor(rand() * options.length)];
    cur.walls[d.wall] = false;
    next.walls[d.opp] = false;
    next.seen = true;
    stack.push(next);
  }
  // Braid: knock out extra walls so wrong turns loop back instead of dead-ending every time.
  for (const c of cells) {
    if (rand() < 0.14) {
      const d = DIRS[Math.floor(rand() * 4)];
      const next = at(c.x + d.dx, c.y + d.dy);
      if (next) { c.walls[d.wall] = false; next.walls[d.opp] = false; }
    }
  }
  return { cols, rows, cells, at };
}

export function bfsDistances(maze, sx, sy) {
  const dist = new Map();
  const queue = [[sx, sy]];
  dist.set(sy * maze.cols + sx, 0);
  while (queue.length) {
    const [x, y] = queue.shift();
    const cell = maze.at(x, y);
    const d0 = dist.get(y * maze.cols + x);
    for (const d of DIRS) {
      if (cell.walls[d.wall]) continue;
      const nx = x + d.dx, ny = y + d.dy;
      const key = ny * maze.cols + nx;
      if (!dist.has(key)) { dist.set(key, d0 + 1); queue.push([nx, ny]); }
    }
  }
  return dist;
}

export function findPath(maze, sx, sy, tx, ty) {
  const prev = new Map();
  const queue = [[sx, sy]];
  prev.set(sy * maze.cols + sx, null);
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === tx && y === ty) break;
    const cell = maze.at(x, y);
    for (const d of DIRS) {
      if (cell.walls[d.wall]) continue;
      const nx = x + d.dx, ny = y + d.dy;
      const key = ny * maze.cols + nx;
      if (!prev.has(key)) { prev.set(key, [x, y]); queue.push([nx, ny]); }
    }
  }
  if (!prev.has(ty * maze.cols + tx)) return [];
  const path = [];
  let cur = [tx, ty];
  while (cur) { path.push(cur); cur = prev.get(cur[1] * maze.cols + cur[0]); }
  return path.reverse();
}

export function placeTreasures(maze, seed) {
  const rand = seededRandom(seed * 7 + 13);
  const dist = bfsDistances(maze, 0, 0);
  const sorted = [...dist.entries()].sort((a, b) => b[1] - a[1]);
  const exitKey = sorted[0][0];
  const exit = { x: exitKey % maze.cols, y: Math.floor(exitKey / maze.cols) };
  // Three sunseeds: far from start, spread apart, never on the exit.
  const seeds = [];
  const candidates = sorted.filter(([k, d]) => {
    const x = k % maze.cols, y = Math.floor(k / maze.cols);
    return d > maze.cols * 0.7 && Math.abs(x - exit.x) + Math.abs(y - exit.y) >= 4;
  });
  for (const [k] of candidates) {
    if (seeds.length >= 3) break;
    const x = k % maze.cols, y = Math.floor(k / maze.cols);
    if (seeds.every((s) => Math.abs(s.x - x) + Math.abs(s.y - y) >= maze.cols * 0.45)) {
      seeds.push({ x, y, taken: false });
    }
  }
  while (seeds.length < 3 && candidates.length) {
    const [k] = candidates.splice(Math.floor(rand() * candidates.length), 1)[0];
    const x = k % maze.cols, y = Math.floor(k / maze.cols);
    if (!seeds.some((s) => s.x === x && s.y === y)) seeds.push({ x, y, taken: false });
  }
  // Bramble thorns on mid-distance cells: stepping in costs +3 seconds.
  const brambles = new Set();
  const mid = sorted.filter(([, d]) => d > 4 && d < maze.cols * 1.4);
  while (brambles.size < Math.floor(maze.cols * 0.55) && mid.length) {
    const [k] = mid.splice(Math.floor(rand() * mid.length), 1)[0];
    const x = k % maze.cols, y = Math.floor(k / maze.cols);
    if (k !== exitKey && !seeds.some((s) => s.x === x && s.y === y)) brambles.add(k);
  }
  return { exit, seeds, brambles };
}
