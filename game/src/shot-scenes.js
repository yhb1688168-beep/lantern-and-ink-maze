// Screenshot scenes behind ?shot=cover|gate|deep|finish. Each scene plays
// the real rules forward — walking real routes, collecting the real key,
// chalking real dead ends, ringing the real echo bell — so every frame is
// a moment a player could actually reach, frozen mid-run.

import { findRoute } from './maze-forge.js';

/** Walk the true streets to a cell, one real step at a time, instantly. */
function walkTo(run, target, stopShort = 0) {
  const blocked = new Set();
  if (run.keysHeld <= 0) for (const gate of run.maze.gates) blocked.add(gate);
  const route = findRoute(run.maze, run.player, target, blocked);
  if (!route) return false;
  const cells = stopShort > 0 ? route.slice(0, Math.max(1, route.length - stopShort)) : route;
  for (let i = 1; i < cells.length; i += 1) {
    const dx = cells[i].x - run.player.x;
    const dy = cells[i].y - run.player.y;
    const dir = dx === 1 ? 1 : dx === -1 ? 3 : dy === 1 ? 2 : 0;
    if (!run.tryStep(dir)) return false;
    run.glide = null;
    run.drawX = run.player.x;
    run.drawY = run.player.y;
    run.seconds += 1.6;
    if (run.phase !== 'play') return true;
  }
  return true;
}

function nearestUntaken(run, items) {
  let best = null;
  let bestLength = Infinity;
  for (const item of items) {
    if (item.taken) continue;
    const route = findRoute(run.maze, run.player, item, new Set(run.maze.gates));
    if (route && route.length < bestLength) {
      best = item;
      bestLength = route.length;
    }
  }
  return best;
}

/**
 * The cover: mid-run in the Moonwell Rows — key in hand, a shard detour
 * chalked behind you, half the map inked gold, and the echo bell's route
 * dotted through the locked gate to the green door.
 */
function stageCover(run) {
  run.loadLevel(2);
  const shard = nearestUntaken(run, run.maze.shards);
  if (shard) {
    walkTo(run, shard);
    run.dropChalk();
  }
  const key = run.maze.keys.find((k) => !k.taken);
  if (key) walkTo(run, key);
  const gate = [...run.maze.gates][0];
  if (gate) {
    const [gx, gy] = gate.split(',').map(Number);
    walkTo(run, { x: gx, y: gy }, 3);
  }
  run.seconds = 84;
  run.ringEchoBell();
  run.seconds = 84;
  run.echoUntil = run.seconds + 4;
  run.say('Key in hand, gate ahead — the echo bell draws the rest of the road.');
}

/** The brass gate up close, key carried, door glowing beyond the bars. */
function stageGate(run) {
  run.loadLevel(1);
  const key = run.maze.keys.find((k) => !k.taken);
  if (key) walkTo(run, key);
  const shard = nearestUntaken(run, run.maze.shards);
  if (shard) walkTo(run, shard);
  const gate = [...run.maze.gates][0];
  if (gate) {
    const [gx, gy] = gate.split(',').map(Number);
    walkTo(run, { x: gx, y: gy }, 1);
  }
  run.seconds = 57;
  run.say('The brass key turns. The gate swings wide.');
}

/**
 * Deep in the Unmapped Heart: the biggest maze, one gate already opened,
 * a flare's wide disc of ink, thorns and moon wells on the map.
 */
function stageDeep(run) {
  run.loadLevel(4);
  const key = run.maze.keys.find((k) => !k.taken);
  if (key) walkTo(run, key);
  const gate = [...run.maze.gates][0];
  if (gate) {
    const [gx, gy] = gate.split(',').map(Number);
    walkTo(run, { x: gx, y: gy });
  }
  const shard = nearestUntaken(run, run.maze.shards);
  if (shard) {
    walkTo(run, shard);
    run.dropChalk();
  }
  walkTo(run, run.maze.exit, Math.floor(run.maze.solution.length * 0.45));
  run.burnFlare();
  run.seconds = 131;
  run.say('Flare! A whole neighbourhood joins the map.');
}

/** The finish: the Paper Quarter walked end to end, graded in stars. */
function stageFinish(run) {
  run.loadLevel(0);
  const shard = nearestUntaken(run, run.maze.shards);
  if (shard) walkTo(run, shard);
  run.seconds = 34;
  walkTo(run, run.maze.exit);
}

export function stageShot(name, run) {
  if (name === 'gate') stageGate(run);
  else if (name === 'deep') stageDeep(run);
  else if (name === 'finish') stageFinish(run);
  else stageCover(run);
  run.events = [];
  run.glide = null;
  run.drawX = run.player.x;
  run.drawY = run.player.y;
}
