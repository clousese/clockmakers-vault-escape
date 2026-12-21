// state.js — puzzle data and the single mutable game state.
// The chain: wall clock stopped at 4:18 -> desk keypad code 0418 ->
// screwdriver + Elias's note -> painting order Sun/Wave/Leaf opens the
// symbol safe -> brass key; screwdriver opens the vent -> door handle;
// handle + key on the door -> escape.
'use strict';

const KEYPAD_CODE = '0418';
const DIAL_SYMBOLS = ['sun', 'moon', 'wave', 'leaf', 'star', 'key'];
const DIAL_SOLUTION = ['sun', 'wave', 'leaf'];

const ITEM_DEFS = {
  screwdriver: {
    name: 'Screwdriver',
    examine: 'A sturdy <b>screwdriver</b>, its handle worn smooth. Elias fixed everything with this.',
  },
  note: {
    name: "Elias's note",
    examine: 'A note in shaky pencil. Click it in the satchel again to read it.',
  },
  brasskey: {
    name: 'Brass key',
    examine: 'A heavy <b>brass key</b> with a clock-face bow. This must be the door key.',
  },
  handle: {
    name: 'Door handle',
    examine: 'The missing <b>door handle</b>, screws still in its plate. Someone hid it on purpose.',
  },
};

function freshState() {
  return {
    phase: 'title', // title | playing | escaped
    startedAt: 0,
    elapsedMs: 0,
    clicks: 0,
    hintsUsed: 0,
    hintStep: 0,
    muted: false,
    inventory: [],
    selectedItem: null,
    flags: {
      drawerOpen: false,
      safeOpen: false,
      ventOpen: false,
      handleFitted: false,
      doorUnlocked: false,
      sawClock: false,
      sawPainting: false,
    },
    dial: [1, 4, 0], // moon, star, sun — deliberately not the solution
    keypadEntry: '',
    openPanel: null, // null | keypad | dial | note
  };
}

let G = freshState();

function hasItem(id) { return G.inventory.includes(id); }

function giveItem(id) {
  if (!hasItem(id)) G.inventory.push(id);
}

function currentObjective() {
  const f = G.flags;
  if (G.phase === 'escaped') return 'You are out. The clocks tick on without you.';
  if (!f.drawerOpen) return 'Objective: open the locked desk drawer.';
  if (!f.safeOpen) return 'Objective: open the symbol safe under the painting.';
  if (!f.ventOpen) return 'Objective: something in this room still hides the door handle.';
  if (!f.handleFitted) return 'Objective: fit the handle back onto the door.';
  if (!f.doorUnlocked) return 'Objective: unlock the door with the brass key.';
  return 'Objective: open the door and walk out.';
}

// Escalating hints, in puzzle order; the first unfinished step wins.
const HINT_LADDER = [
  {
    done: (f) => f.drawerOpen,
    hints: [
      'The drawer keypad wants four digits. Elias loved this room — what in it is a number?',
      'Look at the wall clock. It stopped at a very particular moment.',
      'The clock stopped at 4:18. Four digits: 0, 4, 1, 8.',
    ],
  },
  {
    done: (f) => f.safeOpen,
    hints: [
      'Read the note from the drawer, then look at the painting above the safe.',
      'The painting shows three things, top to bottom. The safe wheels want the same order.',
      'Set the wheels to Sun, Wave, Leaf — exactly as painted.',
    ],
  },
  {
    done: (f) => f.ventOpen,
    hints: [
      'You have the key, but the door has no handle. Where would Elias hide one?',
      'That vent near the floor is held by four ordinary screws…',
      'Select the screwdriver in your satchel, then click the vent.',
    ],
  },
  {
    done: (f) => f.handleFitted,
    hints: [
      'The handle belongs on the door. Select it, then click the door.',
    ],
  },
  {
    done: (f) => f.doorUnlocked,
    hints: [
      'Now the brass key. Select it, then click the door.',
    ],
  },
  {
    done: () => false,
    hints: ['Click the door. Freedom is one click away.'],
  },
];

function nextHint() {
  for (const step of HINT_LADDER) {
    if (!step.done(G.flags)) {
      const idx = Math.min(G.hintStep, step.hints.length - 1);
      return step.hints[idx];
    }
  }
  return 'You are already out!';
}
