// Keyboard and mouse: WASD/arrows walk cell to cell (hold to keep walking),
// clicking a street strolls there along the known roads, and the satchel
// tools answer to C (chalk), F (flare) and SPACE (echo bell) as well as to
// clicks on their desk buttons.

import { toolButtons } from './draw-hud.js';
import { mazeGeometry } from './draw-maze.js';
import { PHASE_CAMPAIGN, PHASE_FINISH } from './cartographer-state.js';

const KEY_DIRS = {
  ArrowUp: 0, KeyW: 0,
  ArrowRight: 1, KeyD: 1,
  ArrowDown: 2, KeyS: 2,
  ArrowLeft: 3, KeyA: 3,
};

export class InputControls {
  constructor(canvas, run, sound, toLogical) {
    this.canvas = canvas;
    this.run = run;
    this.sound = sound;
    this.toLogical = toLogical;
    this.held = new Set();
    window.addEventListener('keydown', (event) => this.onKeyDown(event));
    window.addEventListener('keyup', (event) => {
      const dir = KEY_DIRS[event.code];
      if (dir !== undefined) this.held.delete(dir);
    });
    canvas.addEventListener('pointerdown', (event) => this.onPointer(event));
    window.addEventListener('blur', () => this.held.clear());
  }

  onKeyDown(event) {
    this.sound.wake();
    const run = this.run;
    const dir = KEY_DIRS[event.code];
    if (event.repeat && dir === undefined) return; // holding SPACE is one ring, not three
    if (dir !== undefined) {
      event.preventDefault();
      this.held.add(dir);
      run.walkQueue = [];
      run.tryStep(dir);
      return;
    }
    switch (event.code) {
      case 'Space':
        event.preventDefault();
        run.ringEchoBell();
        break;
      case 'KeyC': run.dropChalk(); break;
      case 'KeyF': run.burnFlare(); break;
      case 'KeyP': run.paused = !run.paused; break;
      case 'KeyM': this.sound.muted = !this.sound.muted; break;
      case 'KeyR': run.restartLevel(); break;
      case 'Enter':
        if (run.phase === PHASE_FINISH) run.nextLevel();
        else if (run.phase === PHASE_CAMPAIGN) { run.campaignScore = 0; run.campaignStars = 0; run.loadLevel(0); }
        break;
      default: break;
    }
  }

  onPointer(event) {
    this.sound.wake();
    const run = this.run;
    const point = this.toLogical(event);
    if (run.phase === PHASE_FINISH) { run.nextLevel(); return; }
    if (run.phase === PHASE_CAMPAIGN) { run.campaignScore = 0; run.campaignStars = 0; run.loadLevel(0); return; }
    for (const button of toolButtons()) {
      if (point.x >= button.x && point.x <= button.x + button.w
        && point.y >= button.y && point.y <= button.y + button.h) {
        if (button.id === 'chalk') run.dropChalk();
        else if (button.id === 'flare') run.burnFlare();
        else if (button.id === 'bell') run.ringEchoBell();
        else if (button.id === 'restart') run.restartLevel();
        return;
      }
    }
    const geo = mazeGeometry(run.maze);
    const cellX = Math.floor((point.x - geo.x) / geo.cell);
    const cellY = Math.floor((point.y - geo.y) / geo.cell);
    if (cellX >= 0 && cellY >= 0 && cellX < run.maze.cols && cellY < run.maze.rows) {
      run.walkTo(cellX, cellY);
    }
  }

  /** Held directions keep walking as each glide lands. */
  update() {
    if (this.run.glide || this.held.size === 0) return;
    const dir = [...this.held].pop();
    // A held key against stone stays quiet; the first press already bumped.
    if (this.run.canStep(dir) === true || this.run.canStep(dir) === 'cracked') {
      this.run.tryStep(dir);
    }
  }
}
