// Hand-drawn canvas icons: the cartographer with her lantern, the glowing
// exit door, brass key, locked gate, star shard, oil flask, mason hammer,
// moon-well portal and thorn patch. No images, no fonts — pure paths, so
// every screenshot is the game's own code rendering itself.

import { PALETTE } from './game-config.js';

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** The cartographer: teal cloak, round hat, and a lantern held out front. */
export function drawCartographer(ctx, cx, cy, size, facing, bob) {
  const s = size;
  ctx.save();
  ctx.translate(cx, cy + bob);
  // cloak
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.34);
  ctx.quadraticCurveTo(s * 0.34, -s * 0.05, s * 0.30, s * 0.40);
  ctx.quadraticCurveTo(0, s * 0.30, -s * 0.30, s * 0.40);
  ctx.quadraticCurveTo(-s * 0.34, -s * 0.05, 0, -s * 0.34);
  ctx.fillStyle = '#1f7a72';
  ctx.fill();
  ctx.strokeStyle = '#0e4a45';
  ctx.lineWidth = Math.max(1.5, s * 0.045);
  ctx.stroke();
  // satchel with rolled maps
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(-s * 0.30, s * 0.02, s * 0.20, s * 0.26);
  ctx.fillStyle = PALETTE.parchment;
  ctx.fillRect(-s * 0.27, -s * 0.10, s * 0.06, s * 0.16);
  ctx.fillRect(-s * 0.19, -s * 0.13, s * 0.06, s * 0.19);
  // head and wide hat
  circle(ctx, 0, -s * 0.30, s * 0.17, '#f0c297');
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.40, s * 0.34, s * 0.11, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#b3543f';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.47, s * 0.19, s * 0.13, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  // arm reaching toward the facing side, lantern swinging from the hand
  const side = facing === 3 ? -1 : 1;
  ctx.strokeStyle = '#1f7a72';
  ctx.lineWidth = s * 0.11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(side * s * 0.16, -s * 0.08);
  ctx.lineTo(side * s * 0.42, s * 0.10);
  ctx.stroke();
  drawLantern(ctx, side * s * 0.46, s * 0.22, s * 0.30);
  ctx.restore();
}

export function drawLantern(ctx, cx, cy, size) {
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 1.5);
  glow.addColorStop(0, 'rgba(255,190,80,0.85)');
  glow.addColorStop(1, 'rgba(255,190,80,0)');
  circle(ctx, cx, cy, size * 1.5, glow);
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = Math.max(1.5, size * 0.12);
  ctx.strokeRect(cx - size * 0.32, cy - size * 0.42, size * 0.64, size * 0.84);
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(cx - size * 0.22, cy - size * 0.30, size * 0.44, size * 0.60);
  circle(ctx, cx, cy, size * 0.14, '#fff3c4');
}

/** The way out: an arched green door with a beacon of light above it. */
export function drawExitDoor(ctx, cx, cy, size, pulse) {
  const w = size * 0.72;
  const h = size * 0.92;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * (1.15 + pulse * 0.18));
  glow.addColorStop(0, 'rgba(63,224,140,0.55)');
  glow.addColorStop(1, 'rgba(63,224,140,0)');
  circle(ctx, cx, cy, size * 1.3, glow);
  // beacon beam
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.16, cy - h * 0.5);
  ctx.lineTo(cx, cy - h * 1.55 - pulse * size * 0.12);
  ctx.lineTo(cx + w * 0.16, cy - h * 0.5);
  ctx.closePath();
  ctx.fillStyle = 'rgba(120,255,190,0.35)';
  ctx.fill();
  // arched door
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy - h * 0.12);
  ctx.quadraticCurveTo(cx, cy - h * 0.72, cx + w / 2, cy - h * 0.12);
  ctx.lineTo(cx + w / 2, cy + h / 2);
  ctx.closePath();
  ctx.fillStyle = PALETTE.exitDeep;
  ctx.fill();
  ctx.strokeStyle = PALETTE.exit;
  ctx.lineWidth = Math.max(2, size * 0.07);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(160,255,210,0.8)';
  ctx.lineWidth = Math.max(1, size * 0.035);
  ctx.beginPath();
  ctx.moveTo(cx, cy - h * 0.44);
  ctx.lineTo(cx, cy + h / 2);
  ctx.stroke();
  circle(ctx, cx - w * 0.13, cy + h * 0.05, size * 0.055, PALETTE.brass);
  circle(ctx, cx + w * 0.13, cy + h * 0.05, size * 0.055, PALETTE.brass);
  // EXIT sign
  ctx.fillStyle = '#0b0e1a';
  const signW = size * 0.86;
  ctx.fillRect(cx - signW / 2, cy - h * 0.78, signW, size * 0.30);
  ctx.strokeStyle = PALETTE.exit;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(cx - signW / 2, cy - h * 0.78, signW, size * 0.30);
  ctx.fillStyle = '#b8ffd9';
  ctx.font = `bold ${Math.max(9, size * 0.22)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', cx, cy - h * 0.78 + size * 0.16);
}

export function drawBrassKey(ctx, cx, cy, size, sparkle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.6);
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = Math.max(2.5, size * 0.13);
  ctx.beginPath();
  ctx.arc(-size * 0.22, 0, size * 0.24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size * 0.46, 0);
  ctx.moveTo(size * 0.34, 0);
  ctx.lineTo(size * 0.34, size * 0.22);
  ctx.moveTo(size * 0.46, 0);
  ctx.lineTo(size * 0.46, size * 0.28);
  ctx.stroke();
  ctx.restore();
  if (sparkle > 0.5) drawSparkle(ctx, cx + size * 0.4, cy - size * 0.42, size * 0.22);
}

export function drawSparkle(ctx, cx, cy, size) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.quadraticCurveTo(cx, cy, cx + size, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + size);
  ctx.quadraticCurveTo(cx, cy, cx - size, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - size);
  ctx.fillStyle = '#fff3c4';
  ctx.fill();
}

/** A locked gate filling its cell: brass bars and a big padlock. */
export function drawLockedGate(ctx, x, y, size) {
  ctx.fillStyle = '#2a2140';
  ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = Math.max(2, size * 0.07);
  for (let i = 1; i <= 3; i += 1) {
    const bx = x + (size * i) / 4;
    ctx.beginPath();
    ctx.moveTo(bx, y + size * 0.06);
    ctx.lineTo(bx, y + size * 0.94);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x + size * 0.05, y + size * 0.30);
  ctx.lineTo(x + size * 0.95, y + size * 0.30);
  ctx.moveTo(x + size * 0.05, y + size * 0.72);
  ctx.lineTo(x + size * 0.95, y + size * 0.72);
  ctx.stroke();
  // padlock
  const cx = x + size / 2;
  const cy = y + size / 2;
  ctx.strokeStyle = '#d9d9d9';
  ctx.lineWidth = Math.max(2, size * 0.08);
  ctx.beginPath();
  ctx.arc(cx, cy - size * 0.10, size * 0.14, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(cx - size * 0.19, cy - size * 0.10, size * 0.38, size * 0.34);
  circle(ctx, cx, cy + size * 0.05, size * 0.06, '#5a4632');
}

export function drawStarShard(ctx, cx, cy, size, spin) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(spin);
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? size * 0.42 : size * 0.18;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = PALETTE.brass;
  ctx.fill();
  ctx.strokeStyle = '#a87b1e';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export function drawOilFlask(ctx, cx, cy, size) {
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(cx - size * 0.09, cy - size * 0.42, size * 0.18, size * 0.18);
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.09, cy - size * 0.24);
  ctx.quadraticCurveTo(cx - size * 0.34, cy, cx - size * 0.26, cy + size * 0.34);
  ctx.quadraticCurveTo(cx, cy + size * 0.48, cx + size * 0.26, cy + size * 0.34);
  ctx.quadraticCurveTo(cx + size * 0.34, cy, cx + size * 0.09, cy - size * 0.24);
  ctx.closePath();
  ctx.fillStyle = '#e8862e';
  ctx.fill();
  ctx.strokeStyle = '#8a4d12';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  circle(ctx, cx - size * 0.08, cy + size * 0.08, size * 0.07, '#ffd97a');
}

export function drawMasonHammer(ctx, cx, cy, size) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(0.7);
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(-size * 0.07, -size * 0.05, size * 0.14, size * 0.52);
  ctx.fillStyle = '#9aa3c0';
  ctx.fillRect(-size * 0.34, -size * 0.34, size * 0.68, size * 0.30);
  ctx.fillStyle = '#c7cee4';
  ctx.fillRect(-size * 0.34, -size * 0.34, size * 0.68, size * 0.10);
  ctx.restore();
}

/** A moon well: concentric glowing rings with a crescent above. */
export function drawMoonWell(ctx, cx, cy, size, phase) {
  for (let i = 3; i >= 1; i -= 1) {
    ctx.beginPath();
    ctx.ellipse(cx, cy + size * 0.16, size * 0.16 * i, size * 0.075 * i, 0, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(87,199,232,${0.35 + 0.2 * ((phase + i) % 3) / 2})`;
    ctx.lineWidth = Math.max(1.5, size * 0.05);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy - size * 0.22, size * 0.20, Math.PI * 0.35, Math.PI * 1.65);
  ctx.quadraticCurveTo(cx + size * 0.16, cy - size * 0.22, cx + size * 0.13, cy - size * 0.38);
  ctx.fillStyle = '#d9f4ff';
  ctx.fill();
}

export function drawThornPatch(ctx, cx, cy, size) {
  ctx.strokeStyle = '#5c7a3a';
  ctx.lineWidth = Math.max(1.5, size * 0.05);
  ctx.lineCap = 'round';
  const spikes = [[-0.3, 0.25, -0.42, -0.2], [-0.12, 0.3, -0.16, -0.34], [0.06, 0.3, 0.1, -0.4], [0.24, 0.28, 0.4, -0.18], [0, 0.32, -0.3, -0.05], [0.14, 0.32, 0.44, 0.02]];
  for (const [x1, y1, x2, y2] of spikes) {
    ctx.beginPath();
    ctx.moveTo(cx + x1 * size, cy + y1 * size);
    ctx.quadraticCurveTo(cx + (x1 + x2) / 2 * size, cy + y2 * size * 0.4, cx + x2 * size, cy + y2 * size);
    ctx.stroke();
  }
  circle(ctx, cx - size * 0.16, cy - size * 0.30, size * 0.07, PALETTE.thorn);
  circle(ctx, cx + size * 0.10, cy - size * 0.38, size * 0.07, PALETTE.thorn);
  circle(ctx, cx + size * 0.38, cy - size * 0.16, size * 0.06, PALETTE.thorn);
}

export function drawChalkCross(ctx, cx, cy, size) {
  ctx.strokeStyle = PALETTE.chalk;
  ctx.lineWidth = Math.max(2, size * 0.09);
  ctx.lineCap = 'round';
  const r = size * 0.26;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy - r);
  ctx.lineTo(cx + r, cy + r);
  ctx.moveTo(cx + r, cy - r);
  ctx.lineTo(cx - r, cy + r);
  ctx.stroke();
}

export function drawEchoBell(ctx, cx, cy, size) {
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.34, cy + size * 0.30);
  ctx.quadraticCurveTo(cx - size * 0.30, cy - size * 0.28, cx, cy - size * 0.36);
  ctx.quadraticCurveTo(cx + size * 0.30, cy - size * 0.28, cx + size * 0.34, cy + size * 0.30);
  ctx.closePath();
  ctx.fillStyle = PALETTE.brass;
  ctx.fill();
  ctx.strokeStyle = '#a87b1e';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  circle(ctx, cx, cy + size * 0.40, size * 0.10, '#a87b1e');
  circle(ctx, cx, cy - size * 0.44, size * 0.08, '#a87b1e');
}
