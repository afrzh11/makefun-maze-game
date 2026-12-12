// render.js — all canvas art for Lanterndeep: the sunken stone maze lit by a
// lantern, the parchment map that fills in, HUD chips and the win panel.

import { key } from './maze.js';

export const VIEW = { w: 1280, h: 720 };
export const MAZE_BOX = { x: 26, y: 92, w: 862, h: 602 };
export const PANEL = { x: 912, y: 92, w: 342, h: 602 };

const INK = '#e8e3d3';
const GOLD = '#e9c46a';
const GOLD_DEEP = '#c9973f';
const TEAL = '#2ec4b6';

export function cellSize(maze) {
  return Math.min(MAZE_BOX.w / maze.cols, MAZE_BOX.h / maze.rows);
}
export function mazeOrigin(maze) {
  const s = cellSize(maze);
  return {
    x: MAZE_BOX.x + (MAZE_BOX.w - s * maze.cols) / 2,
    y: MAZE_BOX.y + (MAZE_BOX.h - s * maze.rows) / 2,
    s,
  };
}
export function cellCenter(maze, cx, cy) {
  const o = mazeOrigin(maze);
  return { x: o.x + (cx + 0.5) * o.s, y: o.y + (cy + 0.5) * o.s, s: o.s };
}

export function panelButtons() {
  const x = PANEL.x + 18, w = (PANEL.w - 48) / 2, y = PANEL.y + 430;
  return [
    { id: 'pulse', x, y, w, h: 52, label: 'Lantern Pulse', sub: 'SPACE · reveal' },
    { id: 'chalk', x: x + w + 12, y, w, h: 52, label: 'Chalk Mark', sub: 'C · mark junction' },
    { id: 'restart', x, y: y + 62, w, h: 44, label: 'Restart Run', sub: 'R' },
    { id: 'new', x: x + w + 12, y: y + 62, w, h: 44, label: 'New Maze', sub: 'N' },
  ];
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function seededNoise(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + salt * 974634211) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

function drawBackdrop(ctx, t) {
  const g = ctx.createRadialGradient(460, 360, 120, 640, 380, 900);
  g.addColorStop(0, '#16263f');
  g.addColorStop(0.55, '#0b1526');
  g.addColorStop(1, '#05080f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // drifting dust motes in the lantern air
  ctx.fillStyle = 'rgba(233,196,106,0.16)';
  for (let i = 0; i < 42; i++) {
    const x = (seededNoise(i, 7, 1) * VIEW.w + t * (4 + seededNoise(i, 3, 2) * 7)) % VIEW.w;
    const y = seededNoise(i, 11, 3) * VIEW.h + Math.sin(t * 0.7 + i) * 9;
    ctx.beginPath();
    ctx.arc(x, y, 1 + seededNoise(i, 5, 4) * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function chip(ctx, x, y, label, value, accent) {
  ctx.font = '600 11px Georgia, serif';
  const lw = ctx.measureText(label).width;
  ctx.font = '700 19px Georgia, serif';
  const vw = ctx.measureText(value).width;
  const w = lw + vw + 34;
  roundRect(ctx, x, y, w, 40, 10);
  ctx.fillStyle = 'rgba(13,24,43,0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(233,196,106,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = 'rgba(232,227,211,0.62)';
  ctx.font = '600 11px Georgia, serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 13, y + 21);
  ctx.fillStyle = accent || INK;
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText(value, x + 20 + lw, y + 21);
  return w;
}

function drawHeader(ctx, st) {
  ctx.textBaseline = 'middle';
  ctx.fillStyle = GOLD;
  ctx.font = '700 34px Georgia, "Times New Roman", serif';
  ctx.fillText('LANTERNDEEP', 28, 38);
  ctx.fillStyle = 'rgba(232,227,211,0.72)';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('the sunken maze — gather the sun shards, wake the exit gate', 30, 68);
  let x = 512;
  x += chip(ctx, x, 16, 'DEPTH', String(st.level), TEAL) + 10;
  x += chip(ctx, x, 16, 'TIME', formatTime(st.timer), INK) + 10;
  x += chip(ctx, x, 16, 'MOVES', String(st.moves), INK) + 10;
  chip(ctx, x, 16, 'SHARDS', st.shardsGot + ' / ' + st.shards.length, GOLD);
  // lantern oil bar, top right
  const bx = 1024, bw = 228;
  ctx.fillStyle = 'rgba(232,227,211,0.62)';
  ctx.font = '600 11px Georgia, serif';
  ctx.fillText('LANTERN OIL', bx, 24);
  roundRect(ctx, bx, 36, bw, 14, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fill();
  const oilFrac = Math.max(0, Math.min(1, st.oil / 100));
  const og = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  og.addColorStop(0, '#f4a259');
  og.addColorStop(1, GOLD);
  roundRect(ctx, bx, 36, Math.max(14, bw * oilFrac), 14, 7);
  ctx.fillStyle = oilFrac < 0.22 ? '#e4572e' : og;
  ctx.fill();
  ctx.fillStyle = 'rgba(232,227,211,0.55)';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('braziers refill your light', bx, 66);
}

function visibility(st, cx, cy) {
  const dx = cx - st.player.x, dy = cy - st.player.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  const radius = st.lanternRadius + (st.pulseT > 0 ? 2.6 * Math.min(1, st.pulseT) : 0);
  if (d <= radius) return 2;
  if (st.explored.has(key(cx, cy))) return 1;
  return 0;
}

function drawFloorAndWalls(ctx, st, t) {
  const { maze } = st;
  const o = mazeOrigin(maze);
  const s = o.s;
  // stone slab under the maze
  roundRect(ctx, o.x - 14, o.y - 14, s * maze.cols + 28, s * maze.rows + 28, 16);
  ctx.fillStyle = '#0a1220';
  ctx.fill();
  ctx.strokeStyle = 'rgba(233,196,106,0.28)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  for (const cell of maze.cells) {
    const vis = visibility(st, cell.x, cell.y);
    const px = o.x + cell.x * s, py = o.y + cell.y * s;
    if (vis === 0) {
      ctx.fillStyle = '#0d1626';
      ctx.fillRect(px, py, s + 0.5, s + 0.5);
      continue;
    }
    const checker = (cell.x + cell.y) % 2 === 0;
    const base = vis === 2 ? (checker ? '#2e4a68' : '#29435f') : (checker ? '#1d3049' : '#1a2c44');
    ctx.fillStyle = base;
    ctx.fillRect(px, py, s + 0.5, s + 0.5);
    // worn stone speckles + a moss fleck here and there
    const n = seededNoise(cell.x, cell.y, 9);
    ctx.fillStyle = vis === 2 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.025)';
    ctx.beginPath();
    ctx.arc(px + s * (0.25 + n * 0.5), py + s * (0.3 + seededNoise(cell.y, cell.x, 4) * 0.4), s * 0.07, 0, Math.PI * 2);
    ctx.fill();
    if (n > 0.78) {
      ctx.fillStyle = vis === 2 ? 'rgba(84,160,110,0.5)' : 'rgba(84,160,110,0.22)';
      ctx.beginPath();
      ctx.arc(px + s * 0.82, py + s * 0.84, s * 0.09, 0, Math.PI * 2);
      ctx.arc(px + s * 0.7, py + s * 0.9, s * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // breadcrumb trail of where the lantern has been
  ctx.fillStyle = 'rgba(233,196,106,0.5)';
  for (const p of st.trail) {
    const c = cellCenter(maze, p.x, p.y);
    ctx.beginPath();
    ctx.arc(c.x, c.y, Math.max(2, s * 0.055), 0, Math.PI * 2);
    ctx.fill();
  }

  drawSpecials(ctx, st, t, o);

  // walls as raised stone: dark body, lit top edge
  const wallW = Math.max(5, s * 0.30);
  for (const pass of [0, 1]) {
    ctx.lineCap = 'round';
    for (const cell of maze.cells) {
      const vis = visibility(st, cell.x, cell.y);
      const px = o.x + cell.x * s, py = o.y + cell.y * s;
      const segs = [];
      if (cell.walls[0]) segs.push([px, py, px + s, py]);
      if (cell.walls[3]) segs.push([px, py, px, py + s]);
      if (cell.y === maze.rows - 1 && cell.walls[2]) segs.push([px, py + s, px + s, py + s]);
      if (cell.x === maze.cols - 1 && cell.walls[1]) segs.push([px + s, py, px + s, py + s]);
      for (const [x1, y1, x2, y2] of segs) {
        ctx.beginPath();
        if (pass === 0) {
          ctx.strokeStyle = vis === 2 ? '#101d31' : vis === 1 ? '#0c1626' : '#0a1322';
          ctx.lineWidth = wallW + 3;
          ctx.moveTo(x1, y1 + 2.5);
          ctx.lineTo(x2, y2 + 2.5);
        } else {
          ctx.strokeStyle = vis === 2 ? '#3d5a80' : vis === 1 ? '#2a4062' : '#1b2c47';
          ctx.lineWidth = wallW;
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
        }
        ctx.stroke();
        if (pass === 1 && vis === 2) {
          ctx.beginPath();
          ctx.strokeStyle = 'rgba(148,190,233,0.55)';
          ctx.lineWidth = Math.max(1.4, wallW * 0.22);
          ctx.moveTo(x1, y1 - wallW * 0.30);
          ctx.lineTo(x2, y2 - wallW * 0.30);
          ctx.stroke();
        }
      }
    }
  }
}

function drawSpecials(ctx, st, t, o) {
  const s = o.s;
  const centre = (cx, cy) => ({ x: o.x + (cx + 0.5) * s, y: o.y + (cy + 0.5) * s });

  // thorn patches: a wrong turn that costs five seconds
  for (const k of st.thorns) {
    const [cx, cy] = k.split(',').map(Number);
    if (visibility(st, cx, cy) === 0) continue;
    const c = centre(cx, cy);
    const hit = st.thornHit.has(k);
    ctx.strokeStyle = hit ? 'rgba(140,90,90,0.55)' : '#c1443c';
    ctx.lineWidth = Math.max(1.6, s * 0.05);
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + seededNoise(cx, cy, i) * 0.7;
      const r = s * (0.20 + seededNoise(cy, cx, i + 3) * 0.14);
      ctx.beginPath();
      ctx.moveTo(c.x - Math.cos(a) * r, c.y - Math.sin(a) * r * 0.8);
      ctx.quadraticCurveTo(c.x, c.y - r * 0.7, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * 0.8);
      ctx.stroke();
    }
    if (!hit) {
      ctx.fillStyle = '#e4572e';
      ctx.beginPath();
      ctx.arc(c.x, c.y, Math.max(2, s * 0.06), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // braziers refill lantern oil
  for (const b of st.braziers) {
    if (visibility(st, b.x, b.y) === 0) continue;
    const c = centre(b.x, b.y);
    const flick = 0.85 + Math.sin(t * 9 + b.x * 3 + b.y) * 0.15;
    const glow = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, s * 0.85);
    glow.addColorStop(0, 'rgba(244,162,89,0.5)');
    glow.addColorStop(1, 'rgba(244,162,89,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(c.x, c.y, s * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5b4636';
    ctx.beginPath();
    ctx.moveTo(c.x - s * 0.22, c.y + s * 0.10);
    ctx.lineTo(c.x + s * 0.22, c.y + s * 0.10);
    ctx.lineTo(c.x + s * 0.12, c.y + s * 0.30);
    ctx.lineTo(c.x - s * 0.12, c.y + s * 0.30);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4a259';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y - s * 0.06 * flick, s * 0.13, s * 0.24 * flick, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe8b3';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, s * 0.07, s * 0.14 * flick, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // portal pairs: step in one ring, out the other
  for (const portal of st.portals) {
    for (const end of [portal.a, portal.b]) {
      if (visibility(st, end.x, end.y) === 0) continue;
      const c = centre(end.x, end.y);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(46,196,182,' + (0.85 - i * 0.24) + ')';
        ctx.lineWidth = Math.max(1.6, s * 0.055);
        const r = s * (0.30 - i * 0.075);
        const start = t * (1.6 + i * 0.5) + i * 2.1;
        ctx.arc(c.x, c.y, r, start, start + Math.PI * 1.45);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(190,255,248,0.9)';
      ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(2, s * 0.05), 0, Math.PI * 2); ctx.fill();
    }
  }

  // sun shards: collect them all to wake the gate
  for (const shard of st.shards) {
    if (shard.taken || visibility(st, shard.x, shard.y) === 0) continue;
    const c = centre(shard.x, shard.y);
    const bob = Math.sin(t * 2.6 + shard.x) * s * 0.05;
    const glow = ctx.createRadialGradient(c.x, c.y + bob, 2, c.x, c.y + bob, s * 0.8);
    glow.addColorStop(0, 'rgba(233,196,106,0.55)');
    glow.addColorStop(1, 'rgba(233,196,106,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(c.x, c.y + bob, s * 0.8, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(c.x, c.y + bob);
    ctx.rotate(Math.sin(t * 1.8 + shard.y) * 0.35);
    const r = s * 0.26;
    const grad = ctx.createLinearGradient(0, -r, 0, r);
    grad.addColorStop(0, '#fff3c4');
    grad.addColorStop(0.5, GOLD);
    grad.addColorStop(1, GOLD_DEEP);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.62, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.62, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,243,196,0.9)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.stroke();
    ctx.restore();
  }

  // chalk marks the player leaves at junctions
  ctx.strokeStyle = 'rgba(240,240,230,0.92)';
  ctx.lineWidth = Math.max(2, s * 0.07);
  ctx.lineCap = 'round';
  for (const k of st.chalk) {
    const [cx, cy] = k.split(',').map(Number);
    const c = centre(cx, cy);
    const r = s * 0.17;
    ctx.beginPath();
    ctx.moveTo(c.x - r, c.y - r); ctx.lineTo(c.x + r, c.y + r);
    ctx.moveTo(c.x + r, c.y - r); ctx.lineTo(c.x - r, c.y + r);
    ctx.stroke();
  }

  drawExitGate(ctx, st, t, o);
}

function drawExitGate(ctx, st, t, o) {
  const s = o.s;
  const ex = st.exit;
  const vis = visibility(st, ex.x, ex.y);
  const px = o.x + ex.x * s, py = o.y + ex.y * s;
  const cx = px + s / 2, cy = py + s / 2;
  if (vis === 0 && !st.unlocked) return;
  const open = st.unlocked;
  // golden threshold
  ctx.fillStyle = open ? 'rgba(233,196,106,0.30)' : 'rgba(233,196,106,0.13)';
  ctx.fillRect(px + 3, py + 3, s - 6, s - 6);
  ctx.strokeStyle = open ? GOLD : 'rgba(201,151,63,0.75)';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(px + 4, py + 4, s - 8, s - 8);
  // arch
  ctx.strokeStyle = open ? '#ffe8b3' : '#a87f3d';
  ctx.lineWidth = Math.max(3, s * 0.11);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy + s * 0.28, s * 0.30, Math.PI, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.30, cy + s * 0.28); ctx.lineTo(cx - s * 0.30, cy + s * 0.40);
  ctx.moveTo(cx + s * 0.30, cy + s * 0.28); ctx.lineTo(cx + s * 0.30, cy + s * 0.40);
  ctx.stroke();
  if (open) {
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, s * 1.15);
    glow.addColorStop(0, 'rgba(255,232,179,0.75)');
    glow.addColorStop(1, 'rgba(255,232,179,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy, s * 1.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff7dd';
    ctx.beginPath(); ctx.arc(cx, cy + s * 0.05, s * 0.13 + Math.sin(t * 3) * 1.6, 0, Math.PI * 2); ctx.fill();
  } else {
    // padlock with the shard count still owed
    ctx.fillStyle = '#2a2118';
    roundRect(ctx, cx - s * 0.17, cy - s * 0.05, s * 0.34, s * 0.30, 4);
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.05, s * 0.11, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.font = '700 ' + Math.max(11, s * 0.30) + 'px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(st.shards.length - st.shardsGot), cx, cy + s * 0.11);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = open ? '#ffe8b3' : 'rgba(233,196,106,0.85)';
  ctx.font = '700 12px Georgia, serif';
  ctx.textAlign = 'center';
  const labelX = Math.max(o.x + 34, Math.min(o.x + s * st.maze.cols - 34, cx));
  ctx.fillText(open ? 'EXIT OPEN' : 'EXIT GATE', labelX, py < o.y + s * 0.6 ? py + s + 11 : py - 7);
  ctx.textAlign = 'left';
}

function drawPlayer(ctx, st, t) {
  const c = cellCenter(st.maze, st.player.px, st.player.py);
  const s = c.s;
  const bob = st.player.moving ? Math.abs(Math.sin(t * 11)) * s * 0.05 : Math.sin(t * 2.2) * s * 0.02;
  // lantern glow
  const glowR = s * (2.1 + st.lanternRadius * 0.55) * (0.94 + Math.sin(t * 7) * 0.04);
  const glow = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, glowR);
  glow.addColorStop(0, 'rgba(255,214,140,0.34)');
  glow.addColorStop(0.55, 'rgba(244,162,89,0.13)');
  glow.addColorStop(1, 'rgba(244,162,89,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(c.x, c.y, glowR, 0, Math.PI * 2); ctx.fill();
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + s * 0.34, s * 0.26, s * 0.10, 0, 0, Math.PI * 2);
  ctx.fill();
  const flip = st.player.face < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(c.x, c.y - bob);
  ctx.scale(flip, 1);
  // cloak
  const cloak = ctx.createLinearGradient(0, -s * 0.42, 0, s * 0.36);
  cloak.addColorStop(0, '#7c4a8f');
  cloak.addColorStop(1, '#472a5e');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.44);
  ctx.quadraticCurveTo(s * 0.30, -s * 0.30, s * 0.27, s * 0.34);
  ctx.quadraticCurveTo(0, s * 0.24, -s * 0.27, s * 0.34);
  ctx.quadraticCurveTo(-s * 0.30, -s * 0.30, 0, -s * 0.44);
  ctx.fill();
  ctx.strokeStyle = 'rgba(233,196,106,0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-s * 0.24, s * 0.30);
  ctx.quadraticCurveTo(0, s * 0.20, s * 0.24, s * 0.30);
  ctx.stroke();
  // hood + face
  ctx.fillStyle = '#5e3a75';
  ctx.beginPath(); ctx.arc(0, -s * 0.30, s * 0.21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c99a';
  ctx.beginPath(); ctx.arc(s * 0.03, -s * 0.27, s * 0.135, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b1c34';
  ctx.beginPath(); ctx.arc(s * 0.09, -s * 0.29, s * 0.028, 0, Math.PI * 2); ctx.fill();
  // scarf
  ctx.fillStyle = TEAL;
  roundRect(ctx, -s * 0.16, -s * 0.17, s * 0.34, s * 0.10, s * 0.05);
  ctx.fill();
  // lantern on a short pole, swung ahead
  const lx = s * 0.40, ly = s * 0.02 + Math.sin(t * 5) * s * 0.02;
  ctx.strokeStyle = '#3a2c20';
  ctx.lineWidth = Math.max(2, s * 0.05);
  ctx.beginPath();
  ctx.moveTo(s * 0.16, -s * 0.02);
  ctx.lineTo(lx, ly - s * 0.20);
  ctx.stroke();
  ctx.fillStyle = '#2a2118';
  roundRect(ctx, lx - s * 0.11, ly - s * 0.16, s * 0.22, s * 0.30, 3);
  ctx.fill();
  ctx.strokeStyle = GOLD_DEEP;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  const flame = ctx.createRadialGradient(lx, ly, 1, lx, ly, s * 0.16);
  flame.addColorStop(0, '#fff7dd');
  flame.addColorStop(1, 'rgba(244,162,89,0.1)');
  ctx.fillStyle = flame;
  ctx.beginPath(); ctx.arc(lx, ly, s * 0.13, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // compass needle while a pulse rings out
  if (st.pulseT > 0 && st.compassTarget) {
    const target = cellCenter(st.maze, st.compassTarget.x, st.compassTarget.y);
    const a = Math.atan2(target.y - c.y, target.x - c.x);
    ctx.save();
    ctx.translate(c.x, c.y - s * 0.72);
    ctx.rotate(a);
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(s * 0.30, 0);
    ctx.lineTo(-s * 0.14, -s * 0.11);
    ctx.lineTo(-s * 0.05, 0);
    ctx.lineTo(-s * 0.14, s * 0.11);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawPulseAndFloaters(ctx, st, t) {
  if (st.pulseT > 0) {
    const c = cellCenter(st.maze, st.player.px, st.player.py);
    const frac = 1 - st.pulseT / 1.6;
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(233,196,106,' + (0.75 * (1 - frac)) + ')';
    ctx.lineWidth = 3;
    ctx.arc(c.x, c.y, 20 + frac * c.s * 5.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(46,196,182,' + (0.5 * (1 - frac)) + ')';
    ctx.arc(c.x, c.y, 10 + frac * c.s * 3.6, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of st.floaters) {
    const c = cellCenter(st.maze, f.x, f.y);
    const rise = (1.6 - f.t) * 26;
    ctx.globalAlpha = Math.min(1, f.t / 0.5);
    ctx.font = '700 19px Georgia, serif';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText(f.text, c.x + 1.5, c.y - 30 - rise + 1.5);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, c.x, c.y - 30 - rise);
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'left';
}

function drawMinimap(ctx, st, t) {
  const { maze } = st;
  const mx = PANEL.x + 18, my = PANEL.y + 128, mw = PANEL.w - 36, mh = 178;
  roundRect(ctx, mx - 6, my - 26, mw + 12, mh + 38, 12);
  ctx.fillStyle = 'rgba(20,32,54,0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(233,196,106,0.30)';
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = '700 13px Georgia, serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('MAP OF THE DEEP', mx, my - 13);
  const exploredCount = st.explored.size;
  const total = maze.cols * maze.rows;
  ctx.fillStyle = 'rgba(232,227,211,0.65)';
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(Math.round((exploredCount / total) * 100) + '% charted', mx + mw, my - 13);
  ctx.textAlign = 'left';
  // parchment
  const pg = ctx.createLinearGradient(mx, my, mx, my + mh);
  pg.addColorStop(0, '#e8d9b0');
  pg.addColorStop(1, '#d9c48d');
  roundRect(ctx, mx, my, mw, mh, 8);
  ctx.fillStyle = pg;
  ctx.fill();
  const cs = Math.min(mw / maze.cols, mh / maze.rows);
  const ox = mx + (mw - cs * maze.cols) / 2;
  const oy = my + (mh - cs * maze.rows) / 2;
  for (const cell of maze.cells) {
    const seen = st.explored.has(key(cell.x, cell.y));
    const px = ox + cell.x * cs, py = oy + cell.y * cs;
    ctx.fillStyle = seen ? '#f4ead0' : 'rgba(120,96,58,0.20)';
    ctx.fillRect(px, py, cs + 0.4, cs + 0.4);
    if (!seen) continue;
    ctx.strokeStyle = '#6d5636';
    ctx.lineWidth = Math.max(1.1, cs * 0.16);
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (cell.walls[0]) { ctx.moveTo(px, py); ctx.lineTo(px + cs, py); }
    if (cell.walls[3]) { ctx.moveTo(px, py); ctx.lineTo(px, py + cs); }
    if (cell.y === maze.rows - 1 && cell.walls[2]) { ctx.moveTo(px, py + cs); ctx.lineTo(px + cs, py + cs); }
    if (cell.x === maze.cols - 1 && cell.walls[1]) { ctx.moveTo(px + cs, py); ctx.lineTo(px + cs, py + cs); }
    ctx.stroke();
  }
  const dot = (cx, cy) => ({ x: ox + (cx + 0.5) * cs, y: oy + (cy + 0.5) * cs });
  for (const shard of st.shards) {
    if (shard.taken || !st.explored.has(key(shard.x, shard.y))) continue;
    const p = dot(shard.x, shard.y);
    ctx.fillStyle = GOLD_DEEP;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - cs * 0.34);
    ctx.lineTo(p.x + cs * 0.24, p.y);
    ctx.lineTo(p.x, p.y + cs * 0.34);
    ctx.lineTo(p.x - cs * 0.24, p.y);
    ctx.closePath(); ctx.fill();
  }
  if (st.explored.has(key(st.exit.x, st.exit.y)) || st.unlocked) {
    const p = dot(st.exit.x, st.exit.y);
    ctx.fillStyle = st.unlocked ? '#b8860b' : '#8a6d3b';
    ctx.font = '700 ' + Math.max(11, cs * 0.9) + 'px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('EXIT', p.x, p.y + 1);
    ctx.textAlign = 'left';
  }
  ctx.strokeStyle = 'rgba(90,60,30,0.8)';
  ctx.lineWidth = 1.6;
  for (const k of st.chalk) {
    const [cx, cy] = k.split(',').map(Number);
    const p = dot(cx, cy);
    const r = cs * 0.26;
    ctx.beginPath();
    ctx.moveTo(p.x - r, p.y - r); ctx.lineTo(p.x + r, p.y + r);
    ctx.moveTo(p.x + r, p.y - r); ctx.lineTo(p.x - r, p.y + r);
    ctx.stroke();
  }
  const pp = dot(st.player.px, st.player.py);
  ctx.fillStyle = '#7c4a8f';
  ctx.beginPath(); ctx.arc(pp.x, pp.y, Math.max(3.4, cs * 0.30), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff7dd';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.beginPath();
  ctx.strokeStyle = 'rgba(124,74,143,' + (0.45 + Math.sin(t * 4) * 0.25) + ')';
  ctx.arc(pp.x, pp.y, Math.max(6, cs * 0.52), 0, Math.PI * 2);
  ctx.stroke();
}

function drawPanel(ctx, st, t) {
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16);
  ctx.fillStyle = 'rgba(10,18,33,0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(233,196,106,0.28)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // objective banner
  const ox = PANEL.x + 18, ow = PANEL.w - 36;
  roundRect(ctx, ox, PANEL.y + 14, ow, 84, 12);
  const og = ctx.createLinearGradient(ox, PANEL.y, ox + ow, PANEL.y + 92);
  og.addColorStop(0, st.unlocked ? '#3d3410' : '#1d2c47');
  og.addColorStop(1, st.unlocked ? '#57460f' : '#142238');
  ctx.fillStyle = og;
  ctx.fill();
  ctx.strokeStyle = st.unlocked ? GOLD : 'rgba(46,196,182,0.5)';
  ctx.stroke();
  ctx.fillStyle = st.unlocked ? '#ffe8b3' : TEAL;
  ctx.font = '700 12px Georgia, serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(st.unlocked ? '✦ THE GATE IS AWAKE' : '✦ YOUR QUEST', ox + 14, PANEL.y + 34);
  ctx.fillStyle = INK;
  ctx.font = '600 16.5px Georgia, serif';
  const lines = st.unlocked
    ? ['Reach the golden EXIT gate', 'before your lantern dies.']
    : ['Gather ' + st.shards.length + ' sun shards (' + st.shardsGot + ' found),',
       'then escape through the EXIT gate.'];
  ctx.fillText(lines[0], ox + 14, PANEL.y + 54);
  ctx.fillText(lines[1], ox + 14, PANEL.y + 76);

  drawMinimap(ctx, st, t);

  // run ledger
  const ly = PANEL.y + 336;
  ctx.fillStyle = GOLD;
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText('RUN LEDGER', ox, ly);
  const rows = [
    ['Time', formatTime(st.timer)],
    ['Moves', String(st.moves)],
    ['Par', formatTime(st.par)],
    ['Best depth', String(st.bestDepth)],
  ];
  ctx.font = '14px Georgia, serif';
  rows.forEach(([label, value], i) => {
    const x = ox + (i % 2) * (ow / 2);
    const y = ly + 24 + Math.floor(i / 2) * 26;
    ctx.fillStyle = 'rgba(232,227,211,0.6)';
    ctx.fillText(label, x, y);
    ctx.fillStyle = INK;
    ctx.font = '700 15px Georgia, serif';
    ctx.fillText(value, x + 86, y);
    ctx.font = '14px Georgia, serif';
  });

  // tool buttons
  for (const b of panelButtons()) {
    const active = (b.id === 'pulse' && st.pulseCooldown > 0);
    roundRect(ctx, b.x, b.y, b.w, b.h, 11);
    ctx.fillStyle = active ? 'rgba(40,52,74,0.9)' : 'rgba(24,40,66,0.95)';
    ctx.fill();
    ctx.strokeStyle = b.id === 'pulse' && st.pulseCooldown <= 0 ? GOLD : 'rgba(233,196,106,0.35)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '700 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 - 8);
    ctx.fillStyle = 'rgba(232,227,211,0.55)';
    ctx.font = '11.5px Georgia, serif';
    const sub = b.id === 'pulse' && st.pulseCooldown > 0
      ? 'recharging ' + Math.ceil(st.pulseCooldown) + 's'
      : b.id === 'chalk' ? 'C · ' + st.chalk.size + ' / 12 marks' : b.sub;
    ctx.fillText(sub, b.x + b.w / 2, b.y + b.h / 2 + 11);
    ctx.textAlign = 'left';
  }

  ctx.fillStyle = 'rgba(232,227,211,0.62)';
  ctx.font = '13.5px Georgia, serif';
  const help = [
    'WASD / arrows — walk      SHIFT — hurry',
    'Click a corridor — pathfind there',
    'Thorns cost +5s · portals swap ends',
  ];
  help.forEach((line, i) => ctx.fillText(line, ox, PANEL.y + 552 + i * 19));
}

function drawMessage(ctx, st) {
  if (!st.message || st.messageT <= 0) return;
  ctx.font = '700 19px Georgia, serif';
  const w = ctx.measureText(st.message).width + 44;
  const x = MAZE_BOX.x + (MAZE_BOX.w - w) / 2;
  const y = MAZE_BOX.y + MAZE_BOX.h - 58;
  ctx.globalAlpha = Math.min(1, st.messageT / 0.4);
  roundRect(ctx, x, y, w, 42, 12);
  ctx.fillStyle = 'rgba(8,14,26,0.92)';
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#ffe8b3';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(st.message, x + w / 2, y + 22);
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;
}

function drawWinOverlay(ctx, st, t) {
  ctx.fillStyle = 'rgba(4,7,14,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 520, h = 380;
  const x = (VIEW.w - w) / 2 - 90, y = (VIEW.h - h) / 2;
  roundRect(ctx, x, y, w, h, 20);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#1c2c47');
  g.addColorStop(1, '#0d1830');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = GOLD;
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText('✦ DEPTH ' + st.level + ' CLEARED ✦', x + w / 2, y + 46);
  ctx.fillStyle = '#fff7dd';
  ctx.font = '700 42px Georgia, serif';
  ctx.fillText('You found the way out!', x + w / 2, y + 92);
  const rows = [
    ['Time', formatTime(st.timer) + '  (par ' + formatTime(st.par) + ')'],
    ['Moves', String(st.moves)],
    ['Sun shards', st.shardsGot + ' / ' + st.shards.length],
    ['Map charted', Math.round((st.explored.size / (st.maze.cols * st.maze.rows)) * 100) + '%'],
    ['Score', String(st.score)],
  ];
  ctx.font = '17px Georgia, serif';
  rows.forEach(([label, value], i) => {
    const ry = y + 148 + i * 34;
    ctx.fillStyle = 'rgba(232,227,211,0.62)';
    ctx.textAlign = 'right';
    ctx.fillText(label, x + w / 2 - 16, ry);
    ctx.fillStyle = INK;
    ctx.font = '700 18px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(value, x + w / 2 + 16, ry);
    ctx.font = '17px Georgia, serif';
  });
  const bw = 300, bx = x + (w - bw) / 2, by = y + h - 66;
  roundRect(ctx, bx, by, bw, 46, 12);
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.fillStyle = '#2a2118';
  ctx.font = '700 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Descend to Depth ' + (st.level + 1) + '  →', x + w / 2, by + 24);
  ctx.fillStyle = 'rgba(232,227,211,0.6)';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('press ENTER or click', x + w / 2, by - 14);
  ctx.textAlign = 'left';
  st.winButton = { x: bx, y: by, w: bw, h: 46 };
  // celebratory sparks
  for (let i = 0; i < 26; i++) {
    const a = seededNoise(i, st.level, 21) * Math.PI * 2;
    const r = 60 + ((t * 46 + seededNoise(i, 4, 8) * 130) % 190);
    ctx.fillStyle = 'rgba(233,196,106,' + Math.max(0, 0.8 - r / 280) + ')';
    ctx.beginPath();
    ctx.arc(x + w / 2 + Math.cos(a) * r * 1.5, y + 110 + Math.sin(a) * r * 0.62, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawScene(ctx, st, t) {
  drawBackdrop(ctx, t);
  drawHeader(ctx, st);
  drawFloorAndWalls(ctx, st, t);
  drawPlayer(ctx, st, t);
  drawPulseAndFloaters(ctx, st, t);
  drawPanel(ctx, st, t);
  drawMessage(ctx, st);
  if (st.won) drawWinOverlay(ctx, st, t);
}
