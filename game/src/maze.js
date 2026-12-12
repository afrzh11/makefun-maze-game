// maze.js — seeded maze generation, braiding, distances and pathfinding.
// A cell is { x, y, walls: [north, east, south, west] } with true = wall.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s |= 0; s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DIRS = [
  { dx: 0, dy: -1, wall: 0, opposite: 2, name: 'north' },
  { dx: 1, dy: 0, wall: 1, opposite: 3, name: 'east' },
  { dx: 0, dy: 1, wall: 2, opposite: 0, name: 'south' },
  { dx: -1, dy: 0, wall: 3, opposite: 1, name: 'west' },
];

export function key(x, y) { return x + ',' + y; }
export function parseKey(k) { const [x, y] = k.split(',').map(Number); return { x, y }; }

// Recursive-backtracker maze, then braid: knock out extra walls at dead ends
// so the maze has loops and route choices instead of one forced corridor.
export function generateMaze(cols, rows, seed, braidChance) {
  const rng = makeRng(seed);
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) cells.push({ x, y, walls: [true, true, true, true] });
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows) ? null : cells[y * cols + x];
  const visited = new Set([key(0, 0)]);
  const stack = [at(0, 0)];
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS
      .map((d) => ({ d, next: at(cur.x + d.dx, cur.y + d.dy) }))
      .filter((o) => o.next && !visited.has(key(o.next.x, o.next.y)));
    if (!options.length) { stack.pop(); continue; }
    const { d, next } = options[Math.floor(rng() * options.length)];
    cur.walls[d.wall] = false;
    next.walls[d.opposite] = false;
    visited.add(key(next.x, next.y));
    stack.push(next);
  }
  for (const cell of cells) {
    const open = cell.walls.filter((w) => !w).length;
    if (open === 1 && rng() < braidChance) {
      const closed = DIRS.filter((d) => cell.walls[d.wall] && at(cell.x + d.dx, cell.y + d.dy));
      if (closed.length) {
        const d = closed[Math.floor(rng() * closed.length)];
        cell.walls[d.wall] = false;
        at(cell.x + d.dx, cell.y + d.dy).walls[d.opposite] = false;
      }
    }
  }
  return { cols, rows, cells, at, rng };
}

export function openNeighbours(maze, cell) {
  const out = [];
  for (const d of DIRS) {
    if (cell.walls[d.wall]) continue;
    const next = maze.at(cell.x + d.dx, cell.y + d.dy);
    if (next) out.push(next);
  }
  return out;
}

// Breadth-first distances from a cell; also returns parent links for paths.
export function floodFrom(maze, start) {
  const dist = new Map([[key(start.x, start.y), 0]]);
  const parent = new Map();
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift();
    for (const next of openNeighbours(maze, cur)) {
      const k = key(next.x, next.y);
      if (dist.has(k)) continue;
      dist.set(k, dist.get(key(cur.x, cur.y)) + 1);
      parent.set(k, cur);
      queue.push(next);
    }
  }
  return { dist, parent };
}

export function pathBetween(maze, from, to) {
  const { parent, dist } = floodFrom(maze, from);
  if (!dist.has(key(to.x, to.y))) return null;
  const path = [to];
  let cur = to;
  while (!(cur.x === from.x && cur.y === from.y)) {
    cur = parent.get(key(cur.x, cur.y));
    if (!cur) return null;
    path.push(cur);
  }
  return path.reverse();
}

export function deadEnds(maze) {
  return maze.cells.filter((c) => c.walls.filter((w) => !w).length === 1);
}

// Pick spread-out special cells: far from the start and far from each other.
export function pickSpreadCells(maze, dist, count, minDist, taken) {
  const rng = maze.rng;
  const pool = maze.cells
    .filter((c) => (dist.get(key(c.x, c.y)) || 0) >= minDist && !taken.has(key(c.x, c.y)))
    .sort((a, b) => (dist.get(key(b.x, b.y)) || 0) - (dist.get(key(a.x, a.y)) || 0));
  const picked = [];
  const shuffledTop = pool.slice(0, Math.max(count * 6, 12));
  for (let i = shuffledTop.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffledTop[i], shuffledTop[j]] = [shuffledTop[j], shuffledTop[i]];
  }
  for (const cell of shuffledTop) {
    if (picked.length >= count) break;
    if (picked.some((p) => Math.abs(p.x - cell.x) + Math.abs(p.y - cell.y) < 5)) continue;
    picked.push(cell);
    taken.add(key(cell.x, cell.y));
  }
  for (const cell of pool) {
    if (picked.length >= count) break;
    if (taken.has(key(cell.x, cell.y))) continue;
    picked.push(cell);
    taken.add(key(cell.x, cell.y));
  }
  return picked;
}
