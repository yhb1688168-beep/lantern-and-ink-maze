// Drawing the maze itself: parchment floors where the lantern has been,
// indigo fog where it has not, violet ink walls with lit tops, the golden
// trail of your walk, and every treasure, trap and door in its cell.
// The exit beacon always burns through the fog — the way out is marked,
// finding a road to it is the game.

import { LAYOUT, PALETTE } from './game-config.js';
import { DIRS, cellKey } from './maze-forge.js';
import {
  drawBrassKey, drawCartographer, drawChalkCross, drawExitDoor, drawLockedGate,
  drawMasonHammer, drawMoonWell, drawOilFlask, drawStarShard, drawThornPatch,
} from './draw-icons.js';

/** Pixel geometry of the maze board for a maze of this shape. */
export function mazeGeometry(maze) {
  const box = LAYOUT.maze;
  const cell = Math.floor(Math.min(box.w / maze.cols, box.h / maze.rows));
  const w = cell * maze.cols;
  const h = cell * maze.rows;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, cell, w, h };
}

export function cellCenter(geo, x, y) {
  return { cx: geo.x + (x + 0.5) * geo.cell, cy: geo.y + (y + 0.5) * geo.cell };
}

function drawFloors(ctx, run, geo) {
  const { maze } = run;
  ctx.fillStyle = '#0e1226';
  ctx.fillRect(geo.x - 10, geo.y - 10, geo.w + 20, geo.h + 20);
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const px = geo.x + x * geo.cell;
      const py = geo.y + y * geo.cell;
      const seen = run.explored.has(cellKey(x, y));
      if (seen) {
        ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.parchment : PALETTE.parchmentDim;
      } else {
        ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.fogFloor : '#111830';
      }
      ctx.fillRect(px, py, geo.cell, geo.cell);
      if (seen) {
        // faint cartographer's grid dots on inked paper
        ctx.fillStyle = 'rgba(122,96,52,0.35)';
        ctx.fillRect(px + geo.cell / 2 - 1, py + geo.cell / 2 - 1, 2, 2);
      }
    }
  }
}

/** The golden ink line of everywhere the cartographer has walked. */
function drawTrail(ctx, run, geo) {
  if (run.trail.length < 2) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(217,164,65,0.75)';
  ctx.lineWidth = Math.max(3, geo.cell * 0.16);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash([geo.cell * 0.34, geo.cell * 0.20]);
  ctx.beginPath();
  run.trail.forEach((key, i) => {
    const [x, y] = key.split(',').map(Number);
    const { cx, cy } = cellCenter(geo, x, y);
    if (i === 0) ctx.moveTo(cx, cy);
    else ctx.lineTo(cx, cy);
  });
  ctx.stroke();
  ctx.restore();
}

/** The echo bell's answer: a bright dotted route, fading as it rings out. */
function drawEchoRoute(ctx, run, geo, now) {
  if (!run.echoRoute || run.echoRoute.length < 2) return;
  const left = Math.max(0, run.echoUntil - run.seconds);
  ctx.save();
  ctx.globalAlpha = Math.min(1, left / 1.2);
  ctx.strokeStyle = '#ffe27a';
  ctx.lineWidth = Math.max(3, geo.cell * 0.20);
  ctx.lineCap = 'round';
  ctx.setLineDash([1, geo.cell * 0.42]);
  ctx.lineDashOffset = -now * geo.cell * 1.4;
  ctx.beginPath();
  run.echoRoute.forEach((cell, i) => {
    const { cx, cy } = cellCenter(geo, cell.x, cell.y);
    if (i === 0) ctx.moveTo(cx, cy);
    else ctx.lineTo(cx, cy);
  });
  ctx.stroke();
  ctx.restore();
}

function drawWalls(ctx, run, geo) {
  const { maze } = run;
  const thick = Math.max(4, geo.cell * 0.21);
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const px = geo.x + x * geo.cell;
      const py = geo.y + y * geo.cell;
      const seen = run.explored.has(cellKey(x, y))
        || run.explored.has(cellKey(x + 1, y)) || run.explored.has(cellKey(x, y + 1));
      const wall = seen ? PALETTE.inkWall : PALETTE.fogWall;
      const top = seen ? PALETTE.inkWallTop : PALETTE.fogWallTop;
      const walls = maze.cells[y][x].walls;
      // east and south walls here; north/west belong to the neighbours,
      // except on the outer rim where they are drawn too.
      const segments = [];
      if (walls[1]) segments.push([px + geo.cell, py, px + geo.cell, py + geo.cell]);
      if (walls[2]) segments.push([px, py + geo.cell, px + geo.cell, py + geo.cell]);
      if (y === 0 && walls[0]) segments.push([px, py, px + geo.cell, py]);
      if (x === 0 && walls[3]) segments.push([px, py, px, py + geo.cell]);
      for (const [x1, y1, x2, y2] of segments) {
        ctx.strokeStyle = wall;
        ctx.lineWidth = thick;
        ctx.lineCap = 'square';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.strokeStyle = top;
        ctx.lineWidth = Math.max(1.5, thick * 0.38);
        ctx.beginPath();
        ctx.moveTo(x1, y1 - thick * 0.22);
        ctx.lineTo(x2, y2 - thick * 0.22);
        ctx.stroke();
      }
    }
  }
  // the cracked wall wears its cracks in red, hammer or no hammer
  const cracked = maze.cracked;
  if (cracked && !cracked.broken) {
    const px = geo.x + cracked.x * geo.cell;
    const py = geo.y + cracked.y * geo.cell;
    const vertical = cracked.dir === 1;
    const x1 = vertical ? px + geo.cell : px;
    const y1 = vertical ? py : py + geo.cell;
    const x2 = vertical ? px + geo.cell : px + geo.cell;
    const y2 = vertical ? py + geo.cell : py + geo.cell;
    ctx.strokeStyle = '#e5534b';
    ctx.lineWidth = Math.max(2, geo.cell * 0.07);
    ctx.beginPath();
    const steps = 5;
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const jag = (i % 2 === 0 ? 1 : -1) * geo.cell * 0.09;
      const mx = x1 + (x2 - x1) * t + (vertical ? jag : 0);
      const my = y1 + (y2 - y1) * t + (vertical ? 0 : jag);
      if (i === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    }
    ctx.stroke();
  }
}

function drawCellContents(ctx, run, geo, now) {
  const { maze } = run;
  const seen = (x, y) => run.explored.has(cellKey(x, y));
  // start flag
  const start = cellCenter(geo, maze.start.x, maze.start.y);
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(start.cx - geo.cell * 0.22, start.cy + geo.cell * 0.34);
  ctx.lineTo(start.cx - geo.cell * 0.22, start.cy - geo.cell * 0.36);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(start.cx - geo.cell * 0.22, start.cy - geo.cell * 0.36);
  ctx.lineTo(start.cx + geo.cell * 0.16, start.cy - geo.cell * 0.24);
  ctx.lineTo(start.cx - geo.cell * 0.22, start.cy - geo.cell * 0.12);
  ctx.closePath();
  ctx.fillStyle = '#b3543f';
  ctx.fill();

  for (const key of maze.thorns) {
    const [x, y] = key.split(',').map(Number);
    if (!seen(x, y)) continue;
    const { cx, cy } = cellCenter(geo, x, y);
    drawThornPatch(ctx, cx, cy, geo.cell * 0.92);
  }
  for (const portal of maze.portals) {
    const { cx, cy } = cellCenter(geo, portal.x, portal.y);
    ctx.save();
    if (!seen(portal.x, portal.y)) ctx.globalAlpha = 0.4;
    drawMoonWell(ctx, cx, cy, geo.cell, Math.floor(now * 2));
    ctx.restore();
  }
  for (const gate of maze.gates) {
    const [x, y] = gate.split(',').map(Number);
    ctx.save();
    if (!seen(x, y)) ctx.globalAlpha = 0.55;
    drawLockedGate(ctx, geo.x + x * geo.cell + 2, geo.y + y * geo.cell + 2, geo.cell - 4);
    ctx.restore();
  }
  for (const item of maze.keys) {
    if (item.taken || !seen(item.x, item.y)) continue;
    const { cx, cy } = cellCenter(geo, item.x, item.y);
    drawBrassKey(ctx, cx, cy + Math.sin(now * 3 + item.x) * 2, geo.cell * 0.8, Math.sin(now * 2.4) > 0 ? 1 : 0);
  }
  for (const item of maze.shards) {
    if (item.taken || !seen(item.x, item.y)) continue;
    const { cx, cy } = cellCenter(geo, item.x, item.y);
    drawStarShard(ctx, cx, cy + Math.sin(now * 2.6 + item.y * 2) * 2, geo.cell * 0.8, now * 0.7);
  }
  for (const item of maze.oils) {
    if (item.taken || !seen(item.x, item.y)) continue;
    const { cx, cy } = cellCenter(geo, item.x, item.y);
    drawOilFlask(ctx, cx, cy, geo.cell * 0.78);
  }
  if (maze.hammer && !maze.hammer.taken && seen(maze.hammer.x, maze.hammer.y)) {
    const { cx, cy } = cellCenter(geo, maze.hammer.x, maze.hammer.y);
    drawMasonHammer(ctx, cx, cy, geo.cell * 0.85);
  }
  for (const key of run.chalk) {
    const [x, y] = key.split(',').map(Number);
    const { cx, cy } = cellCenter(geo, x, y);
    drawChalkCross(ctx, cx + geo.cell * 0.2, cy + geo.cell * 0.2, geo.cell * 0.55);
  }
  // the door itself, beacon and all, fog or no fog
  const exit = cellCenter(geo, maze.exit.x, maze.exit.y);
  const doorCy = Math.max(exit.cy, geo.y + geo.cell * 0.82);
  const doorCx = Math.min(Math.max(exit.cx, geo.x + geo.cell * 0.55), geo.x + geo.w - geo.cell * 0.55);
  drawExitDoor(ctx, doorCx, doorCy, geo.cell * 1.05, (Math.sin(now * 2.2) + 1) / 2);
}

/** Warm lantern light pooling around the cartographer. */
function drawLanternLight(ctx, run, geo, now) {
  const cx = geo.x + (run.drawX + 0.5) * geo.cell;
  const cy = geo.y + (run.drawY + 0.5) * geo.cell;
  const radius = geo.cell * (2.9 + Math.sin(now * 7) * 0.06);
  const glow = ctx.createRadialGradient(cx, cy, geo.cell * 0.3, cx, cy, radius);
  glow.addColorStop(0, 'rgba(255,184,77,0.34)');
  glow.addColorStop(0.6, 'rgba(255,160,60,0.14)');
  glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
}

export function drawMaze(ctx, run, now) {
  const geo = mazeGeometry(run.maze);
  drawFloors(ctx, run, geo);
  drawTrail(ctx, run, geo);
  drawCellContents(ctx, run, geo, now);
  drawWalls(ctx, run, geo);
  drawEchoRoute(ctx, run, geo, now);
  drawLanternLight(ctx, run, geo, now);
  const bob = run.glide ? Math.abs(Math.sin(now * 16)) * -geo.cell * 0.05 : Math.sin(now * 2.4) * geo.cell * 0.02;
  drawCartographer(
    ctx,
    geo.x + (run.drawX + 0.5) * geo.cell,
    geo.y + (run.drawY + 0.5) * geo.cell,
    geo.cell * 1.14,
    run.facing,
    bob,
  );
  // board frame
  ctx.strokeStyle = PALETTE.deskEdge;
  ctx.lineWidth = 3;
  ctx.strokeRect(geo.x - 10, geo.y - 10, geo.w + 20, geo.h + 20);
  return geo;
}

export { DIRS };
