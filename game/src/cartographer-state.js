// The cartographer's state: where you stand, what your lantern has inked
// onto the map, the tools in your satchel, and the counted, timed run.
// Movement is cell to cell with a short animated glide; every rule that can
// change the route — keys, gates, portals, thorns, the cracked wall — is
// decided here, and the renderer only draws what this file reports.

import { LEVELS, RULES } from './game-config.js';
import { DIRS, cellKey, findRoute, forgeMaze, opposite } from './maze-forge.js';

export const PHASE_PLAY = 'play';
export const PHASE_FINISH = 'finish';
export const PHASE_CAMPAIGN = 'campaign';

export class CartographerRun {
  constructor(seed = 1) {
    this.baseSeed = seed;
    this.levelIndex = 0;
    this.campaignScore = 0;
    this.campaignStars = 0;
    this.events = [];
    this.loadLevel(0);
  }

  loadLevel(index) {
    this.levelIndex = index;
    this.recipe = LEVELS[index];
    this.maze = forgeMaze(this.recipe, this.baseSeed * 1000 + index * 77 + 13);
    this.player = { x: this.maze.start.x, y: this.maze.start.y };
    this.drawX = this.player.x;
    this.drawY = this.player.y;
    this.facing = 1;
    this.glide = null;              // {fromX, fromY, toX, toY, t}
    this.walkQueue = [];            // cells queued by a mouse click
    this.explored = new Set();
    this.trail = [cellKey(this.player.x, this.player.y)];
    this.chalk = new Set();
    this.keysHeld = 0;
    this.hasHammer = false;
    this.flares = 1;
    this.echoCharges = RULES.echoCharges;
    this.echoRoute = null;
    this.echoUntil = 0;
    this.steps = 0;
    this.seconds = 0;
    this.penaltySeconds = 0;
    this.score = 0;
    this.shardsFound = 0;
    this.phase = PHASE_PLAY;
    this.paused = false;
    this.message = this.recipe.lesson;
    this.messageUntil = 6;
    this.finish = null;
    this.portalCooldown = 0;
    this.inkAround(this.player.x, this.player.y, RULES.lanternRadius);
  }

  get totalSeconds() {
    return this.seconds + this.penaltySeconds;
  }

  get exploredShare() {
    return this.explored.size / (this.maze.cols * this.maze.rows);
  }

  emit(kind, x = this.player.x, y = this.player.y) {
    this.events.push({ kind, x, y });
  }

  /** Ink every cell within `radius` of a point onto the permanent map. */
  inkAround(cx, cy, radius) {
    const reach = Math.ceil(radius);
    for (let y = cy - reach; y <= cy + reach; y += 1) {
      for (let x = cx - reach; x <= cx + reach; x += 1) {
        if (x < 0 || y < 0 || x >= this.maze.cols || y >= this.maze.rows) continue;
        if (Math.hypot(x - cx, y - cy) <= radius) this.explored.add(cellKey(x, y));
      }
    }
  }

  isGateLocked(x, y) {
    return this.maze.gates.has(cellKey(x, y));
  }

  /** May the cartographer step from the current cell in `dir` right now? */
  canStep(dir) {
    const { x, y } = this.player;
    if (this.maze.cells[y][x].walls[dir]) {
      const cracked = this.maze.cracked;
      const throughCrack = cracked && !cracked.broken && this.hasHammer
        && ((cracked.x === x && cracked.y === y && cracked.dir === dir)
          || (cracked.x === x + DIRS[dir].dx && cracked.y === y + DIRS[dir].dy && cracked.dir === opposite(dir)));
      if (!throughCrack) return false;
      const tx = x + DIRS[dir].dx;
      const ty = y + DIRS[dir].dy;
      if (this.isGateLocked(tx, ty) && this.keysHeld <= 0) return 'locked';
      return 'cracked';
    }
    const nx = x + DIRS[dir].dx;
    const ny = y + DIRS[dir].dy;
    if (this.isGateLocked(nx, ny) && this.keysHeld <= 0) return 'locked';
    return true;
  }

  /** Try to walk one cell. Returns true when a glide begins. */
  tryStep(dir) {
    if (this.phase !== PHASE_PLAY || this.paused || this.glide) return false;
    this.facing = dir;
    const verdict = this.canStep(dir);
    if (verdict === false) {
      this.emit('bump');
      this.say('Stone. The wall does not care how sure you were.');
      return false;
    }
    if (verdict === 'locked') {
      this.emit('locked');
      this.say('Locked fast. Somewhere behind you, a brass key is waiting.');
      return false;
    }
    const from = { ...this.player };
    const to = { x: from.x + DIRS[dir].dx, y: from.y + DIRS[dir].dy };
    if (verdict === 'cracked') {
      this.maze.cracked.broken = true;
      this.maze.cells[from.y][from.x].walls[dir] = false;
      this.maze.cells[to.y][to.x].walls[opposite(dir)] = false;
      this.score += 75;
      this.emit('hammer', to.x, to.y);
      this.say('The cracked wall gives way — a shortcut, inked in red.');
    }
    if (this.isGateLocked(to.x, to.y)) {
      this.keysHeld -= 1;
      this.maze.gates.delete(cellKey(to.x, to.y));
      this.score += RULES.gatePoints;
      this.emit('gate', to.x, to.y);
      this.say('The brass key turns. The gate swings wide.');
    }
    this.player = to;
    this.glide = { fromX: from.x, fromY: from.y, toX: to.x, toY: to.y, t: 0 };
    this.steps += 1;
    this.trail.push(cellKey(to.x, to.y));
    this.inkAround(to.x, to.y, RULES.lanternRadius);
    this.collectAt(to.x, to.y);
    return true;
  }

  collectAt(x, y) {
    const key = this.maze.keys.find((k) => !k.taken && k.x === x && k.y === y);
    if (key) {
      key.taken = true;
      this.keysHeld += 1;
      this.score += RULES.keyPoints;
      this.emit('key', x, y);
      this.say('Brass key in hand. Now the gate owes you a road.');
    }
    const shard = this.maze.shards.find((s) => !s.taken && s.x === x && s.y === y);
    if (shard) {
      shard.taken = true;
      this.shardsFound += 1;
      this.score += RULES.shardPoints;
      this.emit('shard', x, y);
      this.say(`Star shard ${this.shardsFound} of ${this.maze.shards.length} — dead ends pay rent.`);
    }
    const oil = this.maze.oils.find((o) => !o.taken && o.x === x && o.y === y);
    if (oil) {
      oil.taken = true;
      this.flares += 1;
      this.emit('oil', x, y);
      this.say('Lantern oil. Press F to flare and ink a wide disc of map.');
    }
    if (this.maze.hammer && !this.maze.hammer.taken && this.maze.hammer.x === x && this.maze.hammer.y === y) {
      this.maze.hammer.taken = true;
      this.hasHammer = true;
      this.emit('hammerPickup', x, y);
      this.say('Mason hammer taken. Walk into a cracked wall to break through.');
    }
    if (this.maze.thorns.has(cellKey(x, y))) {
      this.penaltySeconds += RULES.thornPenaltySeconds;
      this.emit('thorn', x, y);
      this.say(`Thorns! +${RULES.thornPenaltySeconds}s while you pick them out.`);
    }
    const portalIndex = this.maze.portals.findIndex((p) => p.x === x && p.y === y);
    if (portalIndex >= 0 && this.portalCooldown <= 0) {
      const other = this.maze.portals[1 - portalIndex];
      this.portalCooldown = 1.2;
      this.player = { x: other.x, y: other.y };
      this.drawX = other.x;
      this.drawY = other.y;
      this.glide = null;
      this.walkQueue = [];
      this.trail.push(cellKey(other.x, other.y));
      this.inkAround(other.x, other.y, RULES.lanternRadius);
      this.emit('portal', other.x, other.y);
      this.say('The moon well swaps you across the district.');
    }
    if (x === this.maze.exit.x && y === this.maze.exit.y) this.finishLevel();
  }

  /**
   * Mouse play: queue a walk along the known streets to a clicked cell.
   * Only inked streets may be strolled — clicking the glowing door across
   * unmapped dark must not solve the maze for you.
   */
  walkTo(tx, ty) {
    if (this.phase !== PHASE_PLAY || this.paused) return false;
    if (!this.explored.has(cellKey(tx, ty))) {
      this.say('That street is not on your map yet. Walk it first, then stroll it.');
      return false;
    }
    const blocked = new Set();
    if (this.keysHeld <= 0) for (const gate of this.maze.gates) blocked.add(gate);
    for (let y = 0; y < this.maze.rows; y += 1) {
      for (let x = 0; x < this.maze.cols; x += 1) {
        if (!this.explored.has(cellKey(x, y))) blocked.add(cellKey(x, y));
      }
    }
    blocked.delete(cellKey(this.player.x, this.player.y));
    const route = findRoute(this.maze, this.player, { x: tx, y: ty }, blocked);
    if (!route || route.length < 2) {
      if (this.isGateLocked(tx, ty)) this.say('That gate wants a brass key first.');
      return false;
    }
    this.walkQueue = route.slice(1);
    return true;
  }

  /** Chalk: mark this cell so a dead end is never paid for twice. */
  dropChalk() {
    if (this.phase !== PHASE_PLAY || this.paused) return;
    const key = cellKey(this.player.x, this.player.y);
    if (this.chalk.has(key)) { this.chalk.delete(key); return; }
    if (this.chalk.size >= RULES.chalkMarks) { this.say('Out of chalk. Rub one out with C on its cell.'); return; }
    this.chalk.add(key);
    this.emit('chalk');
    this.say('Chalk cross dropped. Future you says thanks.');
  }

  /** Lantern flare: burn oil to ink a wide disc of the map at once. */
  burnFlare() {
    if (this.phase !== PHASE_PLAY || this.paused) return;
    if (this.flares <= 0) { this.say('No oil left. The dark keeps its secrets.'); return; }
    this.flares -= 1;
    this.inkAround(this.player.x, this.player.y, RULES.flareRadius);
    this.emit('flare');
    this.say('Flare! A whole neighbourhood joins the map.');
  }

  /**
   * Echo bell: ring it and the true route to the door is drawn in gold for a
   * few seconds — at a price in time, so memory stays worth more than bells.
   */
  ringEchoBell() {
    if (this.phase !== PHASE_PLAY || this.paused) return;
    if (this.echoCharges <= 0) { this.say('The bell is silent. Your map will have to do.'); return; }
    const blocked = new Set();
    if (this.keysHeld <= 0) for (const gate of this.maze.gates) blocked.add(gate);
    let route = findRoute(this.maze, this.player, this.maze.exit, blocked);
    if (!route && this.maze.keys.some((k) => !k.taken)) {
      const key = this.maze.keys.find((k) => !k.taken);
      route = findRoute(this.maze, this.player, key, blocked);
      this.say('The echo bends toward the brass key, not the door.');
    } else {
      this.say(`The echo draws the way out. +${RULES.echoPenaltySeconds}s for the ringing.`);
    }
    if (!route) return;
    this.echoCharges -= 1;
    this.penaltySeconds += RULES.echoPenaltySeconds;
    this.echoRoute = route;
    this.echoUntil = this.seconds + RULES.echoSeconds;
    this.emit('bell');
  }

  say(text) {
    this.message = text;
    this.messageUntil = this.seconds + 5;
  }

  finishLevel() {
    const timeBonus = Math.max(0, Math.round((this.recipe.parSeconds - this.totalSeconds) * 4));
    const stepBonus = Math.max(0, (this.recipe.parSteps - this.steps) * 3);
    const mapBonus = Math.round(this.exploredShare * 300);
    this.score += RULES.exitBasePoints + timeBonus + stepBonus + mapBonus;
    let stars = 1;
    if (this.totalSeconds <= this.recipe.parSeconds && this.steps <= this.recipe.parSteps) stars = 3;
    else if (this.totalSeconds <= this.recipe.parSeconds * 1.5) stars = 2;
    this.finish = {
      stars, timeBonus, stepBonus, mapBonus,
      seconds: this.totalSeconds, steps: this.steps,
      exploredShare: this.exploredShare, shards: this.shardsFound,
      shardTotal: this.maze.shards.length, score: this.score,
    };
    this.campaignScore += this.score;
    this.campaignStars += stars;
    this.phase = this.levelIndex >= LEVELS.length - 1 ? PHASE_CAMPAIGN : PHASE_FINISH;
    this.emit('win');
  }

  nextLevel() {
    if (this.levelIndex < LEVELS.length - 1) this.loadLevel(this.levelIndex + 1);
  }

  restartLevel() {
    // Redrawing a finished district un-banks its score and stars first,
    // so the campaign ledger can never count one district twice.
    if (this.finish && this.phase !== PHASE_PLAY) {
      this.campaignScore -= this.finish.score;
      this.campaignStars -= this.finish.stars;
    }
    this.loadLevel(this.levelIndex);
  }

  /** Advance timers and the walking glide; queued mouse walks follow on. */
  update(dt) {
    if (this.paused) return;
    if (this.phase === PHASE_PLAY) this.seconds += dt;
    if (this.portalCooldown > 0) this.portalCooldown -= dt;
    if (this.glide) {
      this.glide.t += dt / RULES.stepSeconds;
      const t = Math.min(1, this.glide.t);
      const ease = t * t * (3 - 2 * t);
      this.drawX = this.glide.fromX + (this.glide.toX - this.glide.fromX) * ease;
      this.drawY = this.glide.fromY + (this.glide.toY - this.glide.fromY) * ease;
      if (t >= 1) {
        this.glide = null;
        this.drawX = this.player.x;
        this.drawY = this.player.y;
      }
    } else if (this.walkQueue.length > 0 && this.phase === PHASE_PLAY) {
      const next = this.walkQueue[0];
      const dx = next.x - this.player.x;
      const dy = next.y - this.player.y;
      const dir = DIRS.findIndex((d) => d.dx === dx && d.dy === dy);
      this.walkQueue.shift();
      if (dir >= 0 && !this.tryStep(dir)) this.walkQueue = [];
    }
    if (this.echoRoute && this.seconds > this.echoUntil) this.echoRoute = null;
  }

  /** Compass bearing from the cartographer to the glowing door, in radians. */
  bearingToExit() {
    return Math.atan2(this.maze.exit.y - this.player.y, this.maze.exit.x - this.player.x);
  }
}
