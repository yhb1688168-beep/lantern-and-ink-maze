// Lantern & Ink — every tuning number, colour and level recipe in one place.
// The playfield is a fixed 1280x800 logical canvas; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 800 };

// Where things sit on the canvas: a header strip, the maze on the left, and
// the cartographer's desk (map, compass, tools) down the right-hand side.
export const LAYOUT = {
  header: { x: 0, y: 0, w: 1280, h: 68 },
  maze: { x: 22, y: 86, w: 858, h: 692 },
  desk: { x: 900, y: 86, w: 358, h: 692 },
  minimap: { x: 922, y: 150, w: 314, h: 216 },
};

export const PALETTE = {
  night: '#0b0e1a',        // page backdrop, deep indigo night
  desk: '#171c30',         // sidebar panel
  deskEdge: '#2c3557',
  parchment: '#e8d9b0',    // explored floor, warm map paper
  parchmentDim: '#cdbb8a',
  inkWall: '#3a2f4f',      // explored walls, violet ink stone
  inkWallTop: '#57487a',
  fogFloor: '#141a2e',     // unexplored floor
  fogWall: '#2b3760',      // unexplored wall silhouette
  fogWallTop: '#3d4f85',
  trail: '#d9a441',        // the golden ink trail of where you have walked
  lantern: '#ffb84d',
  exit: '#3fe08c',         // the way out always glows green
  exitDeep: '#0e5c38',
  brass: '#f2c94c',        // keys, gates, shards
  thorn: '#e5534b',
  portal: '#57c7e8',
  chalk: '#f4f1e6',
  text: '#f2ecd9',
  muted: '#9aa3c0',
  panel: '#1e2542',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

// Five districts of the unmapped city. Each one is bigger and adds one new
// idea: a brass key and locked gate, moon-well portals and thorn patches,
// then a cracked wall you can hammer through for a shortcut.
export const LEVELS = [
  {
    name: 'I. The Paper Quarter', cols: 15, rows: 11, braid: 0.10,
    gates: 0, portals: 0, thorns: 0, cracked: 0, shards: 3, oil: 1,
    parSeconds: 75, parSteps: 64,
    lesson: 'Follow the green beacon. Your lantern inks the map as you walk.',
  },
  {
    name: 'II. The Brass Arcade', cols: 17, rows: 13, braid: 0.12,
    gates: 1, portals: 0, thorns: 0, cracked: 0, shards: 4, oil: 1,
    parSeconds: 110, parSteps: 92,
    lesson: 'A locked gate bars the way out. The brass key hides off the path.',
  },
  {
    name: 'III. The Moonwell Rows', cols: 19, rows: 13, braid: 0.14,
    gates: 1, portals: 1, thorns: 5, cracked: 0, shards: 5, oil: 2,
    parSeconds: 140, parSteps: 118,
    lesson: 'Moon wells swap you across the maze. Thorns cost 4 seconds a step.',
  },
  {
    name: 'IV. The Cracked Wall', cols: 21, rows: 15, braid: 0.15,
    gates: 1, portals: 1, thorns: 7, cracked: 1, shards: 6, oil: 2,
    parSeconds: 175, parSteps: 150,
    lesson: 'Find the mason hammer: a cracked wall is a shortcut waiting.',
  },
  {
    name: 'V. The Unmapped Heart', cols: 23, rows: 15, braid: 0.17,
    gates: 2, portals: 1, thorns: 9, cracked: 1, shards: 7, oil: 2,
    parSeconds: 215, parSteps: 185,
    lesson: 'Two gates, one heart. Ring the echo bell only when truly lost.',
  },
];

export const RULES = {
  lanternRadius: 2.7,      // cells your light inks permanently
  flareRadius: 5.2,        // a lantern flare inks a wide disc at once
  echoCharges: 3,          // echo-bell rings per level
  echoSeconds: 4.5,        // how long the golden route stays drawn
  echoPenaltySeconds: 5,   // ringing the bell is never free
  thornPenaltySeconds: 4,
  chalkMarks: 14,
  stepSeconds: 0.13,       // one cell of walking, animated
  shardPoints: 150,
  keyPoints: 100,
  gatePoints: 100,
  exitBasePoints: 1000,
};

export const BEST_KEY = 'lantern-and-ink.best';
