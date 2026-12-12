// The cartographer's desk: header with the timed, counted run; the inked
// minimap that fills as you explore; a compass that always knows where the
// door is; the satchel of route-changing tools as clickable buttons; and
// the finish panel that grades the run in stars.

import { FIELD, FONT, FONT_UI, LAYOUT, PALETTE, RULES } from './game-config.js';
import { cellKey } from './maze-forge.js';
import { drawBrassKey, drawChalkCross, drawEchoBell, drawLantern, drawMasonHammer, drawStarShard } from './draw-icons.js';
import { PHASE_CAMPAIGN, PHASE_FINISH } from './cartographer-state.js';

export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** Clickable satchel buttons on the desk; input-controls hit-tests these. */
export function toolButtons() {
  const x = LAYOUT.desk.x + 20;
  const w = (LAYOUT.desk.w - 52) / 2;
  const y = 540;
  const h = 58;
  return [
    { id: 'chalk', x, y, w, h },
    { id: 'flare', x: x + w + 12, y, w, h },
    { id: 'bell', x, y: y + h + 12, w, h },
    { id: 'restart', x: x + w + 12, y: y + h + 12, w, h },
  ];
}

function panel(ctx, x, y, w, h, fill = PALETTE.desk) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = PALETTE.deskEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function label(ctx, text, x, y, size = 13, colour = PALETTE.muted, align = 'left', font = FONT_UI) {
  ctx.fillStyle = colour;
  ctx.font = `bold ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

export function drawHeader(ctx, run) {
  ctx.fillStyle = '#11162a';
  ctx.fillRect(0, 0, FIELD.width, LAYOUT.header.h);
  ctx.strokeStyle = PALETTE.deskEdge;
  ctx.beginPath();
  ctx.moveTo(0, LAYOUT.header.h);
  ctx.lineTo(FIELD.width, LAYOUT.header.h);
  ctx.stroke();
  drawLantern(ctx, 50, 34, 28);
  label(ctx, 'LANTERN & INK', 72, 26, 25, PALETTE.text, 'left', FONT);
  label(ctx, "the cartographer's maze", 74, 50, 13, PALETTE.muted, 'left', FONT);
  label(ctx, run.recipe.name.toUpperCase(), 470, 34, 17, PALETTE.trail, 'center', FONT);
  const stats = [
    ['TIME', formatTime(run.totalSeconds), run.totalSeconds > run.recipe.parSeconds ? PALETTE.thorn : PALETTE.text],
    ['PAR', formatTime(run.recipe.parSeconds), PALETTE.muted],
    ['STEPS', String(run.steps), PALETTE.text],
    ['SCORE', String(run.score), PALETTE.brass],
  ];
  stats.forEach(([name, value, colour], i) => {
    const x = 760 + i * 128;
    label(ctx, name, x, 20, 11, PALETTE.muted, 'center');
    label(ctx, value, x, 44, 24, colour, 'center');
  });
}

/**
 * The map that fills as you go: inked parchment where you have been, blank
 * night where you have not, your golden trail, and the green door.
 */
function drawMinimap(ctx, run) {
  const box = LAYOUT.minimap;
  panel(ctx, box.x - 10, box.y - 34, box.w + 20, box.h + 78, PALETTE.panel);
  label(ctx, 'THE MAP SO FAR', box.x, box.y - 16, 14, PALETTE.text);
  label(ctx, `${Math.round(run.exploredShare * 100)}% inked`, box.x + box.w, box.y - 16, 14, PALETTE.trail, 'right');
  const { maze } = run;
  const cell = Math.min(box.w / maze.cols, box.h / maze.rows);
  const ox = box.x + (box.w - cell * maze.cols) / 2;
  const oy = box.y + (box.h - cell * maze.rows) / 2;
  ctx.fillStyle = '#0b0f20';
  ctx.fillRect(ox - 3, oy - 3, cell * maze.cols + 6, cell * maze.rows + 6);
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      if (!run.explored.has(cellKey(x, y))) continue;
      ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.parchment : PALETTE.parchmentDim;
      ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell);
    }
  }
  // walls of the inked streets, drawn in ink
  ctx.strokeStyle = PALETTE.inkWall;
  ctx.lineWidth = Math.max(1, cell * 0.22);
  ctx.beginPath();
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      if (!run.explored.has(cellKey(x, y))) continue;
      const px = ox + x * cell;
      const py = oy + y * cell;
      const walls = maze.cells[y][x].walls;
      if (walls[0]) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
      if (walls[1]) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
      if (walls[2]) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
      if (walls[3]) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
    }
  }
  ctx.stroke();
  // trail, treasures, gates, door, you
  ctx.strokeStyle = PALETTE.trail;
  ctx.lineWidth = Math.max(1.5, cell * 0.3);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  run.trail.forEach((key, i) => {
    const [x, y] = key.split(',').map(Number);
    const cx = ox + (x + 0.5) * cell;
    const cy = oy + (y + 0.5) * cell;
    if (i === 0) ctx.moveTo(cx, cy);
    else ctx.lineTo(cx, cy);
  });
  ctx.stroke();
  for (const gate of maze.gates) {
    const [x, y] = gate.split(',').map(Number);
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(ox + x * cell + 1, oy + y * cell + 1, cell - 2, cell - 2);
  }
  for (const key of maze.keys) {
    if (key.taken || !run.explored.has(cellKey(key.x, key.y))) continue;
    ctx.fillStyle = '#a87b1e';
    ctx.beginPath();
    ctx.arc(ox + (key.x + 0.5) * cell, oy + (key.y + 0.5) * cell, Math.max(2.5, cell * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }
  const exitX = ox + (maze.exit.x + 0.5) * cell;
  const exitY = oy + (maze.exit.y + 0.5) * cell;
  ctx.fillStyle = PALETTE.exit;
  ctx.beginPath();
  ctx.arc(exitX, exitY, Math.max(4, cell * 0.48), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#06281a';
  ctx.font = `bold ${Math.max(8, cell * 0.62)}px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('E', exitX, exitY + 0.5);
  const youX = ox + (run.drawX + 0.5) * cell;
  const youY = oy + (run.drawY + 0.5) * cell;
  ctx.fillStyle = '#1f7a72';
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(youX, youY, Math.max(4, cell * 0.44), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // explored bar
  const barY = box.y + box.h + 16;
  ctx.fillStyle = '#0b0f20';
  ctx.beginPath();
  ctx.roundRect(box.x, barY, box.w, 12, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.trail;
  ctx.beginPath();
  ctx.roundRect(box.x, barY, Math.max(12, box.w * run.exploredShare), 12, 6);
  ctx.fill();
}

/** A brass compass whose needle always leans toward the glowing door. */
function drawCompass(ctx, run, cx, cy, radius) {
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#0b0f20';
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  ctx.stroke();
  label(ctx, 'N', cx, cy - radius + 13, 12, PALETTE.muted, 'center');
  label(ctx, 'S', cx, cy + radius - 13, 12, PALETTE.muted, 'center');
  label(ctx, 'W', cx - radius + 13, cy, 12, PALETTE.muted, 'center');
  label(ctx, 'E', cx + radius - 13, cy, 12, PALETTE.muted, 'center');
  const angle = run.bearingToExit();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(radius - 12, 0);
  ctx.lineTo(-8, -7);
  ctx.lineTo(-8, 7);
  ctx.closePath();
  ctx.fillStyle = PALETTE.exit;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-radius + 16, 0);
  ctx.lineTo(-8, -5);
  ctx.lineTo(-8, 5);
  ctx.closePath();
  ctx.fillStyle = '#5a6486';
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.brass;
  ctx.fill();
}

function drawSatchel(ctx, run, now) {
  const desk = LAYOUT.desk;
  label(ctx, 'THE SATCHEL', desk.x + 20, 526, 14, PALETTE.text);
  const tools = {
    chalk: { title: 'Chalk cross', hint: `C · ${RULES.chalkMarks - run.chalk.size} left`, icon: (x, y) => drawChalkCross(ctx, x, y, 34), ready: true },
    flare: { title: 'Lantern flare', hint: `F · ${run.flares} oil`, icon: (x, y) => drawLantern(ctx, x, y, 26), ready: run.flares > 0 },
    bell: { title: 'Echo bell', hint: `SPACE · ${run.echoCharges} rings`, icon: (x, y) => drawEchoBell(ctx, x, y, 34), ready: run.echoCharges > 0 },
    restart: { title: 'Redraw map', hint: 'R · start over', icon: (x, y) => drawStarShard(ctx, x, y, 36, now * 0.5), ready: true },
  };
  for (const button of toolButtons()) {
    const tool = tools[button.id];
    ctx.save();
    if (!tool.ready) ctx.globalAlpha = 0.45;
    panel(ctx, button.x, button.y, button.w, button.h, '#232b4d');
    tool.icon(button.x + 30, button.y + button.h / 2);
    label(ctx, tool.title, button.x + 56, button.y + 22, 15, PALETTE.text);
    label(ctx, tool.hint, button.x + 56, button.y + 44, 12, PALETTE.muted);
    ctx.restore();
  }
}

function drawInventoryStrip(ctx, run) {
  const desk = LAYOUT.desk;
  const y = 500;
  label(ctx, 'CARRYING', desk.x + 20, y, 12, PALETTE.muted);
  let x = desk.x + 110;
  if (run.keysHeld > 0) {
    drawBrassKey(ctx, x + 14, y, 30, 0);
    label(ctx, `x${run.keysHeld}`, x + 36, y, 15, PALETTE.brass);
    x += 78;
  }
  if (run.hasHammer) {
    drawMasonHammer(ctx, x + 14, y, 32);
    label(ctx, 'hammer', x + 36, y, 14, PALETTE.text);
    x += 112;
  }
  drawStarShard(ctx, x + 14, y, 30, 0.4);
  label(ctx, `${run.shardsFound}/${run.maze.shards.length} shards`, x + 36, y, 14, PALETTE.text);
}

export function drawDesk(ctx, run, now) {
  const desk = LAYOUT.desk;
  panel(ctx, desk.x, desk.y, desk.w, desk.h);
  drawMinimap(ctx, run);
  drawCompass(ctx, run, desk.x + 72, 450, 40);
  label(ctx, 'the needle leans', desk.x + 132, 432, 14, PALETTE.text);
  label(ctx, 'toward the door', desk.x + 132, 452, 14, PALETTE.text);
  label(ctx, 'walls permitting', desk.x + 132, 472, 13, PALETTE.muted);
  drawInventoryStrip(ctx, run);
  drawSatchel(ctx, run, now);
  // the cartographer's margin note
  const noteY = 684;
  panel(ctx, desk.x + 20, noteY, desk.w - 40, 76, '#141a30');
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = `italic 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  wrapText(ctx, run.message, desk.x + 36, noteY + 12, desk.w - 72, 20, 3);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      line = word;
      if (lines >= maxLines) return;
    } else line = trial;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

export function drawFinishPanel(ctx, run) {
  if (run.phase !== PHASE_FINISH && run.phase !== PHASE_CAMPAIGN) return;
  const f = run.finish;
  ctx.fillStyle = 'rgba(5,8,18,0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const w = 560;
  const h = 470;
  const x = (FIELD.width - w) / 2 - 120;
  const y = (FIELD.height - h) / 2 + 20;
  panel(ctx, x, y, w, h, '#1a2140');
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.stroke();
  const title = run.phase === PHASE_CAMPAIGN ? 'THE CITY, MAPPED AT LAST' : 'DISTRICT INKED!';
  label(ctx, title, x + w / 2, y + 52, 30, PALETTE.text, 'center', FONT);
  label(ctx, run.recipe.name, x + w / 2, y + 88, 16, PALETTE.trail, 'center', FONT);
  for (let i = 0; i < 3; i += 1) {
    ctx.save();
    if (i >= f.stars) ctx.globalAlpha = 0.22;
    drawStarShard(ctx, x + w / 2 + (i - 1) * 84, y + 148, 74, 0);
    ctx.restore();
  }
  const rows = [
    ['Time on the clock', `${formatTime(f.seconds)}  (par ${formatTime(run.recipe.parSeconds)})`],
    ['Steps counted', `${f.steps}  (par ${run.recipe.parSteps})`],
    ['Map inked', `${Math.round(f.exploredShare * 100)}% of the district`],
    ['Star shards', `${f.shards} of ${f.shardTotal}`],
    ['Bonuses', `time +${f.timeBonus} · steps +${f.stepBonus} · map +${f.mapBonus}`],
    ['District score', String(f.score)],
  ];
  rows.forEach(([name, value], i) => {
    const ry = y + 206 + i * 34;
    label(ctx, name, x + 56, ry, 16, PALETTE.muted);
    label(ctx, value, x + w - 56, ry, 16, PALETTE.text, 'right');
  });
  const prompt = run.phase === PHASE_CAMPAIGN
    ? `Campaign score ${run.campaignScore} · ${run.campaignStars} stars — press ENTER to map it all again`
    : 'Press ENTER or click for the next district';
  label(ctx, prompt, x + w / 2, y + h - 36, 16, PALETTE.exit, 'center');
}

export function drawPaused(ctx, run) {
  if (!run.paused) return;
  ctx.fillStyle = 'rgba(5,8,18,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  label(ctx, 'PAUSED', FIELD.width / 2 - 120, FIELD.height / 2, 44, PALETTE.text, 'center', FONT);
  label(ctx, 'press P to walk on', FIELD.width / 2 - 120, FIELD.height / 2 + 44, 17, PALETTE.muted, 'center');
}

export function drawControlsHint(ctx) {
  label(
    ctx,
    'WASD / arrows walk · click a street to stroll there · C chalk · F flare · SPACE echo bell · P pause · R redraw',
    24, FIELD.height - 12, 12.5, 'rgba(154,163,192,0.85)',
  );
}
