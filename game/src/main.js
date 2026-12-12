// Lantern & Ink — boot, the frame loop, and celebration particles.
// Guide the cartographer through five districts of the unmapped city:
// ink the map as you walk, fetch brass keys for locked gates, dodge thorn
// patches, ride moon wells, hammer cracked walls, and reach the green
// door against the clock and the step counter.

import { BEST_KEY, FIELD, PALETTE } from './game-config.js';
import { CartographerRun } from './cartographer-state.js';
import { cellCenter, drawMaze, mazeGeometry } from './draw-maze.js';
import { drawControlsHint, drawDesk, drawFinishPanel, drawHeader, drawPaused } from './draw-hud.js';
import { InputControls } from './input-controls.js';
import { SoundSynth } from './sound-synth.js';
import { stageShot } from './shot-scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;
const shot = params.get('shot');

const run = new CartographerRun(seed);
if (shot) stageShot(shot, run);
const sound = new SoundSynth();

let scale = 1;
let offsetX = 0;
let offsetY = 0;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  offsetX = (canvas.width - FIELD.width * scale) / 2;
  offsetY = (canvas.height - FIELD.height * scale) / 2;
}
window.addEventListener('resize', resize);
resize();

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  const dpr = canvas.width / rect.width;
  return {
    x: ((event.clientX - rect.left) * dpr - offsetX) / scale,
    y: ((event.clientY - rect.top) * dpr - offsetY) / scale,
  };
}

const input = new InputControls(canvas, run, sound, toLogical);

// Spark bursts where something good (or thorny) just happened.
const particles = [];
const EVENT_COLOURS = {
  key: PALETTE.brass, gate: PALETTE.brass, shard: '#ffe27a', oil: '#e8862e',
  hammer: '#c7cee4', hammerPickup: '#c7cee4', thorn: PALETTE.thorn,
  portal: PALETTE.portal, flare: PALETTE.lantern, bell: '#ffe27a',
  win: PALETTE.exit, chalk: PALETTE.chalk,
};
function burst(x, y, colour, count = 16) {
  const geo = mazeGeometry(run.maze);
  const { cx, cy } = cellCenter(geo, x, y);
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const speed = 40 + Math.random() * 90;
    particles.push({
      x: cx, y: cy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 30,
      life: 0.7 + Math.random() * 0.4, age: 0, colour,
    });
  }
}

function drainEvents() {
  for (const event of run.events) {
    sound.play(event.kind);
    const colour = EVENT_COLOURS[event.kind];
    if (colour) burst(event.x, event.y, colour, event.kind === 'win' ? 60 : 16);
    if (event.kind === 'win') {
      try {
        const best = Number(localStorage.getItem(BEST_KEY)) || 0;
        if (run.campaignScore > best) localStorage.setItem(BEST_KEY, String(run.campaignScore));
      } catch { /* private mode: the map still works */ }
    }
  }
  run.events = [];
  status.textContent = run.message;
}

function drawParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.age += dt;
    if (p.age >= p.life) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

let last = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  // Screenshot scenes freeze the clock so the frame is always the same.
  const now = shot ? 12.34 : nowMs / 1000;
  if (!shot) {
    input.update();
    run.update(dt);
    drainEvents();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = PALETTE.night;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  drawHeader(ctx, run);
  drawMaze(ctx, run, now);
  drawDesk(ctx, run, now);
  drawControlsHint(ctx);
  if (!shot) drawParticles(dt);
  drawFinishPanel(ctx, run);
  drawPaused(ctx, run);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
