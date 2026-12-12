// The maze forge: seeded generation of one district — a carved labyrinth
// with loops braided in, a locked gate on the true route with its brass key
// hidden in a reachable dead end, moon-well portals, thorn patches, star
// shards in the dead ends, and one cracked wall that hides a shortcut.

export const DIRS = [
  { dx: 0, dy: -1, name: 'north' },
  { dx: 1, dy: 0, name: 'east' },
  { dx: 0, dy: 1, name: 'south' },
  { dx: -1, dy: 0, name: 'west' },
];
export const opposite = (dir) => (dir + 2) % 4;
export const cellKey = (x, y) => `${x},${y}`;

/** A small deterministic random source, so a seed always forges one maze. */
export function seededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Breadth-first route between two cells; `blocked` cells may not be entered. */
export function findRoute(maze, from, to, blocked = new Set()) {
  const { cols, rows, cells } = maze;
  const prev = new Map([[cellKey(from.x, from.y), null]]);
  const queue = [from];
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur.x === to.x && cur.y === to.y) break;
    for (let dir = 0; dir < 4; dir += 1) {
      if (cells[cur.y][cur.x].walls[dir]) continue;
      const nx = cur.x + DIRS[dir].dx;
      const ny = cur.y + DIRS[dir].dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const key = cellKey(nx, ny);
      if (prev.has(key) || blocked.has(key)) continue;
      prev.set(key, cur);
      queue.push({ x: nx, y: ny });
    }
  }
  if (!prev.has(cellKey(to.x, to.y))) return null;
  const route = [];
  let cur = to;
  while (cur) {
    route.push(cur);
    cur = prev.get(cellKey(cur.x, cur.y));
  }
  return route.reverse();
}

/** Distance from `from` to every reachable cell, honouring `blocked`. */
function floodDistances(maze, from, blocked = new Set()) {
  const dist = new Map([[cellKey(from.x, from.y), 0]]);
  const queue = [from];
  while (queue.length > 0) {
    const cur = queue.shift();
    const d = dist.get(cellKey(cur.x, cur.y));
    for (let dir = 0; dir < 4; dir += 1) {
      if (maze.cells[cur.y][cur.x].walls[dir]) continue;
      const nx = cur.x + DIRS[dir].dx;
      const ny = cur.y + DIRS[dir].dy;
      if (nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) continue;
      const key = cellKey(nx, ny);
      if (dist.has(key) || blocked.has(key)) continue;
      dist.set(key, d + 1);
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

function carveLabyrinth(cols, rows, rand) {
  const cells = [];
  for (let y = 0; y < rows; y += 1) {
    const row = [];
    for (let x = 0; x < cols; x += 1) row.push({ walls: [true, true, true, true], visited: false });
    cells.push(row);
  }
  const stack = [{ x: 0, y: rows - 1 }];
  cells[rows - 1][0].visited = true;
  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const options = [];
    for (let dir = 0; dir < 4; dir += 1) {
      const nx = cur.x + DIRS[dir].dx;
      const ny = cur.y + DIRS[dir].dy;
      if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !cells[ny][nx].visited) options.push(dir);
    }
    if (options.length === 0) { stack.pop(); continue; }
    const dir = options[Math.floor(rand() * options.length)];
    const nx = cur.x + DIRS[dir].dx;
    const ny = cur.y + DIRS[dir].dy;
    cells[cur.y][cur.x].walls[dir] = false;
    cells[ny][nx].walls[opposite(dir)] = false;
    cells[ny][nx].visited = true;
    stack.push({ x: nx, y: ny });
  }
  return cells;
}

/** Knock out a share of inner walls so the maze has loops, not one answer. */
function braidLoops(maze, share, rand) {
  const { cols, rows, cells } = maze;
  const inner = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      for (const dir of [1, 2]) {
        const nx = x + DIRS[dir].dx;
        const ny = y + DIRS[dir].dy;
        if (nx < cols && ny < rows && cells[y][x].walls[dir]) inner.push({ x, y, dir });
      }
    }
  }
  const knock = Math.floor(inner.length * share);
  const knocked = [];
  for (let i = 0; i < knock && inner.length > 0; i += 1) {
    const pick = inner.splice(Math.floor(rand() * inner.length), 1)[0];
    const nx = pick.x + DIRS[pick.dir].dx;
    const ny = pick.y + DIRS[pick.dir].dy;
    cells[pick.y][pick.x].walls[pick.dir] = false;
    cells[ny][nx].walls[opposite(pick.dir)] = false;
    knocked.push(pick);
  }
  return knocked;
}

function deadEnds(maze, taken) {
  const ends = [];
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const open = maze.cells[y][x].walls.filter((w) => !w).length;
      if (open === 1 && !taken.has(cellKey(x, y))) ends.push({ x, y });
    }
  }
  return ends;
}

function shuffled(list, rand) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * A gate must actually bar the road: braided loops would otherwise let the
 * cartographer stroll around it and the brass key would be decoration.
 * So a gate is only ever hung on a cut cell of the true route — a cell
 * whose removal leaves no road from start to door at all — choosing the
 * cut cell nearest the wanted share of the route.
 */
/** A reachable street off the true route where a brass key can hide. */
function hasKeySpot(reach, taken, onSolution) {
  for (const key of reach.keys()) {
    if (!taken.has(key) && !onSolution.has(key)) return true;
  }
  return false;
}

function pickGateCell(maze, fraction, taken, earlierGates, onSolution) {
  const wanted = Math.floor(maze.solution.length * fraction);
  let best = null;
  let bestCut = null;
  for (let i = 2; i < maze.solution.length - 1; i += 1) {
    const cell = maze.solution[i];
    if (taken.has(cellKey(cell.x, cell.y))) continue;
    if (findRoute(maze, maze.start, maze.exit, new Set([cellKey(cell.x, cell.y)]))) continue;
    if (!bestCut || Math.abs(i - wanted) < Math.abs(bestCut.index - wanted)) bestCut = { cell, index: i };
    // The key needs a hiding place on the start side of its gate: a street
    // off the true route, in a region big enough to be worth searching.
    const reach = floodDistances(maze, maze.start, new Set([...earlierGates, cellKey(cell.x, cell.y)]));
    if (!hasKeySpot(reach, taken, onSolution)) continue;
    if (reach.size < maze.cols * maze.rows * 0.08) continue;
    if (!best || Math.abs(i - wanted) < Math.abs(best.index - wanted)) best = { cell, index: i };
  }
  if (best) return best.cell;
  if (bestCut) return bestCut.cell;
  return maze.solution[Math.min(maze.solution.length - 2, wanted)];
}

/** Is there a cut cell with a key hiding place before it, as pickGateCell wants? */
function hasQualifyingGate(maze, taken, onSolution) {
  for (let i = 2; i < maze.solution.length - 1; i += 1) {
    const cell = maze.solution[i];
    if (taken.has(cellKey(cell.x, cell.y))) continue;
    if (findRoute(maze, maze.start, maze.exit, new Set([cellKey(cell.x, cell.y)]))) continue;
    const reach = floodDistances(maze, maze.start, new Set([cellKey(cell.x, cell.y)]));
    if (hasKeySpot(reach, taken, onSolution) && reach.size >= maze.cols * maze.rows * 0.08) return true;
  }
  return false;
}

/**
 * Forge one district from its recipe. The exit is the cell farthest from the
 * start; gates sit on the true route and each brass key is placed in the
 * farthest dead end reachable before its gate, so the level is always
 * solvable in order: key, gate, key, gate, door.
 */
export function forgeMaze(recipe, seed) {
  const rand = seededRandom(seed);
  const { cols, rows } = recipe;
  const maze = {
    cols, rows, cells: carveLabyrinth(cols, rows, rand),
    start: { x: 0, y: rows - 1 }, exit: null, solution: [],
    gates: new Set(), keys: [], shards: [], oils: [],
    thorns: new Set(), portals: [], cracked: null, hammer: null,
  };
  const braided = braidLoops(maze, recipe.braid, rand);

  const dist = floodDistances(maze, maze.start);
  let farthest = maze.start;
  for (const [key, d] of dist) {
    const [x, y] = key.split(',').map(Number);
    if (d > dist.get(cellKey(farthest.x, farthest.y))) farthest = { x, y };
  }
  maze.exit = farthest;
  maze.solution = findRoute(maze, maze.start, maze.exit) || [];
  let onSolution = new Set(maze.solution.map((c) => cellKey(c.x, c.y)));
  const taken = new Set([cellKey(maze.start.x, maze.start.y), cellKey(maze.exit.x, maze.exit.y)]);

  // If braiding dissolved every good gate cell, brick loop openings back
  // up (never one the true route uses) until a gate can truly bar the road.
  if (recipe.gates > 0) {
    const solutionEdges = new Set();
    const refreshSolution = () => {
      maze.solution = findRoute(maze, maze.start, maze.exit) || maze.solution;
      onSolution = new Set(maze.solution.map((c) => cellKey(c.x, c.y)));
      solutionEdges.clear();
      for (let i = 1; i < maze.solution.length; i += 1) {
        const a = maze.solution[i - 1];
        const b = maze.solution[i];
        solutionEdges.add(`${cellKey(a.x, a.y)}>${cellKey(b.x, b.y)}`);
        solutionEdges.add(`${cellKey(b.x, b.y)}>${cellKey(a.x, a.y)}`);
      }
    };
    refreshSolution();
    for (const edge of braided) {
      if (hasQualifyingGate(maze, taken, onSolution)) break;
      const nx = edge.x + DIRS[edge.dir].dx;
      const ny = edge.y + DIRS[edge.dir].dy;
      if (solutionEdges.has(`${cellKey(edge.x, edge.y)}>${cellKey(nx, ny)}`)) continue;
      maze.cells[edge.y][edge.x].walls[edge.dir] = true;
      maze.cells[ny][nx].walls[opposite(edge.dir)] = true;
      refreshSolution();
    }
  }

  // Locked gates on the true route, keys in dead ends before each gate.
  const gateFractions = recipe.gates === 2 ? [0.38, 0.72] : recipe.gates === 1 ? [0.58] : [];
  const earlierGates = new Set();
  for (const fraction of gateFractions) {
    const at = pickGateCell(maze, fraction, taken, earlierGates, onSolution);
    if (!at || taken.has(cellKey(at.x, at.y))) continue;
    const blocked = new Set([...earlierGates, cellKey(at.x, at.y)]);
    const reach = floodDistances(maze, maze.start, blocked);
    const candidates = deadEnds(maze, taken)
      .filter((c) => reach.has(cellKey(c.x, c.y)) && !onSolution.has(cellKey(c.x, c.y)))
      .sort((a, b) => reach.get(cellKey(b.x, b.y)) - reach.get(cellKey(a.x, a.y)));
    let keyCell = candidates[0];
    if (!keyCell) {
      // No dead end before the gate: hide the key in the farthest reachable
      // street instead — always on the start side, never beyond the gate.
      let farthest = maze.start;
      let farthestOffRoute = null;
      for (const [key, d] of reach) {
        const [x, y] = key.split(',').map(Number);
        if (taken.has(key)) continue;
        if (d > (reach.get(cellKey(farthest.x, farthest.y)) || 0)) farthest = { x, y };
        if (!onSolution.has(key)
          && (!farthestOffRoute || d > reach.get(cellKey(farthestOffRoute.x, farthestOffRoute.y)))) {
          farthestOffRoute = { x, y };
        }
      }
      keyCell = farthestOffRoute || farthest;
    }
    maze.gates.add(cellKey(at.x, at.y));
    taken.add(cellKey(at.x, at.y));
    maze.keys.push({ x: keyCell.x, y: keyCell.y, taken: false });
    taken.add(cellKey(keyCell.x, keyCell.y));
    earlierGates.add(cellKey(at.x, at.y));
  }
  // Moon-well portals: one early, one late, both off the true route.
  if (recipe.portals > 0) {
    const ends = shuffled(deadEnds(maze, taken).filter((c) => !onSolution.has(cellKey(c.x, c.y))), rand);
    const early = ends.find((c) => dist.get(cellKey(c.x, c.y)) < maze.solution.length * 0.45);
    const late = ends.find((c) => c !== early && dist.get(cellKey(c.x, c.y)) > maze.solution.length * 0.6);
    if (early && late) {
      maze.portals = [early, late];
      taken.add(cellKey(early.x, early.y));
      taken.add(cellKey(late.x, late.y));
    }
  }

  // A cracked wall between two stretches of route far apart in steps but
  // side by side in stone: hammering through it is a real shortcut.
  if (recipe.cracked > 0) {
    const stepOf = new Map(maze.solution.map((c, i) => [cellKey(c.x, c.y), i]));
    let best = null;
    let fallback = null;
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        for (const dir of [1, 2]) {
          if (!maze.cells[y][x].walls[dir]) continue;
          const nx = x + DIRS[dir].dx;
          const ny = y + DIRS[dir].dy;
          if (nx >= cols || ny >= rows) continue;
          const a = stepOf.get(cellKey(x, y));
          const b = stepOf.get(cellKey(nx, ny));
          if (a !== undefined && b !== undefined) {
            const saving = Math.abs(a - b);
            if (saving > 2 && (!best || saving > best.saving)) best = { x, y, dir, saving };
          } else if (!fallback && (a !== undefined || b !== undefined)) {
            // A wall off the true route still promises a district that
            // promises a hammer: better a modest shortcut than none.
            fallback = { x, y, dir, saving: 0 };
          }
        }
      }
    }
    const chosen = best || fallback;
    if (chosen) {
      maze.cracked = { x: chosen.x, y: chosen.y, dir: chosen.dir, broken: false };
      const ends = shuffled(deadEnds(maze, taken).filter((c) => !onSolution.has(cellKey(c.x, c.y))), rand);
      let hammerCell = ends[0];
      if (!hammerCell) {
        const spare = [];
        for (let y = 0; y < rows; y += 1) {
          for (let x = 0; x < cols; x += 1) {
            if (!taken.has(cellKey(x, y)) && !onSolution.has(cellKey(x, y))) spare.push({ x, y });
          }
        }
        hammerCell = shuffled(spare, rand)[0] || maze.solution[2];
      }
      if (hammerCell) {
        maze.hammer = { x: hammerCell.x, y: hammerCell.y, taken: false };
        taken.add(cellKey(hammerCell.x, hammerCell.y));
      }
    }
  }

  // Star shards reward checking dead ends; oil flares reward detours too.
  const shardCells = shuffled(deadEnds(maze, taken), rand).slice(0, recipe.shards);
  for (const c of shardCells) {
    maze.shards.push({ x: c.x, y: c.y, taken: false });
    taken.add(cellKey(c.x, c.y));
  }
  const freeCells = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      if (!taken.has(cellKey(x, y))) freeCells.push({ x, y });
    }
  }
  for (const c of shuffled(freeCells, rand).slice(0, recipe.oil)) {
    maze.oils.push({ x: c.x, y: c.y, taken: false });
    taken.add(cellKey(c.x, c.y));
  }

  // Thorns: mostly on tempting side paths, a few on the true route itself,
  // so the shortest way is not always the cheapest way.
  const thornPool = shuffled(freeCells.filter((c) => !taken.has(cellKey(c.x, c.y))), rand);
  const onRoute = thornPool.filter((c) => onSolution.has(cellKey(c.x, c.y)));
  const offRoute = thornPool.filter((c) => !onSolution.has(cellKey(c.x, c.y)));
  const thornCells = [...offRoute.slice(0, Math.ceil(recipe.thorns * 0.7)), ...onRoute.slice(0, Math.floor(recipe.thorns * 0.3))];
  for (const c of thornCells.slice(0, recipe.thorns)) maze.thorns.add(cellKey(c.x, c.y));

  return maze;
}
