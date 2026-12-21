// main.js — game flow: hotspot interactions, item use, HUD, keyboard,
// title/ending screens, and deterministic ?shot= states for screenshots.
'use strict';

const EXAMINE_TEXT = {
  window: 'Moonlight over the rooftops. The window is painted shut — Elias feared drafts more than burglars.',
  bookshelf: 'Horology, escapements, tide tables… One spine is lettered in gold: <b>“The Hour the Light Died”</b>. A memoir, maybe. Or a reminder.',
  clock: 'The great wall clock has stopped. Both hands frozen: <b>four eighteen</b>. Even the pendulum hangs still, mid-swing.',
  painting: 'A small oil painting: a <b>sun</b> over rolling <b>waves</b>, green <b>leaves</b> along the shore. The plaque reads “As above, so below.”',
  papers: 'Half-finished letters in a spidery hand. One line is underlined twice: <b>“the hour the light died, I shall not forget.”</b>',
  lamp: 'A green-shaded banker’s lamp, still warm. Whatever happened here, it happened recently.',
  rug: 'A thick crimson rug. You lift a corner — dust, floorboards, and one very surprised moth. Nothing else.',
  plant: 'A lush fern in a terracotta pot. The soil is damp. Someone still waters it.',
};

function updateObjective() {
  document.getElementById('objective').textContent =
    G.phase === 'title' ? 'Find a way out of the clockmaker’s study.' : currentObjective();
}

function formatTime(ms) {
  const total = Math.floor(ms / 1000);
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function refreshHud() {
  const elapsed = G.phase === 'playing' ? Date.now() - G.startedAt : G.elapsedMs;
  document.getElementById('timer').textContent = formatTime(elapsed);
  document.getElementById('clicks').textContent = `${G.clicks} clicks`;
}

function startGame() {
  const muted = G.muted;
  G = freshState();
  G.muted = muted;
  G.phase = 'playing';
  G.startedAt = Date.now();
  document.getElementById('title-screen').hidden = true;
  document.getElementById('end-screen').hidden = true;
  closePanel();
  renderRoom();
  renderInventory();
  updateObjective();
  refreshHud();
  say('The door clicks shut behind you. Three locks, one room, and a clock that stopped at <b>4:18</b>. Start looking.');
}

function escapeRoom() {
  G.phase = 'escaped';
  G.elapsedMs = Date.now() - G.startedAt;
  G.selectedItem = null;
  closePanel();
  renderRoom();
  renderInventory();
  updateObjective();
  refreshHud();
  sfx.creak();
  setTimeout(() => sfx.chime(), 650);
  const minutes = G.elapsedMs / 60000;
  let stars = 1;
  if (minutes < 6 && G.hintsUsed <= 2) stars = 3;
  else if (minutes < 12 && G.hintsUsed <= 5) stars = 2;
  document.getElementById('end-stars').textContent = '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars);
  document.getElementById('end-stats').textContent =
    `Out in ${formatTime(G.elapsedMs)} · ${G.clicks} clicks · ${G.hintsUsed} hint${G.hintsUsed === 1 ? '' : 's'} used`;
  setTimeout(() => { document.getElementById('end-screen').hidden = false; }, 900);
  say('The key turns, the handle dips, and lamplight spills into the hall. <b>You are out.</b>');
}

function onItemClicked(id) {
  if (G.phase !== 'playing') return;
  G.clicks++;
  if (id === 'note' && G.selectedItem === 'note') {
    G.selectedItem = null;
    renderInventory();
    openNotePanel();
    sfx.examine();
    refreshHud();
    return;
  }
  G.selectedItem = G.selectedItem === id ? null : id;
  sfx.click();
  renderInventory();
  if (G.selectedItem) {
    say(`${ITEM_DEFS[id].examine} <b>Now click where to use it.</b>`);
  } else {
    say('You put it back in the satchel.');
  }
  refreshHud();
}

function useItemOn(action) {
  const item = G.selectedItem;
  const f = G.flags;
  if (item === 'screwdriver' && action === 'vent' && !f.ventOpen) {
    f.ventOpen = true;
    giveItem('handle');
    G.selectedItem = null;
    sfx.ratchet();
    setTimeout(() => sfx.clunk(), 300);
    renderRoom();
    renderInventory();
    updateObjective();
    say('Four screws, one dusty vent — and inside, wrapped in cloth, the missing <b>door handle</b>. Elias, you sly old fox.');
    return true;
  }
  if (item === 'handle' && action === 'door' && !f.handleFitted) {
    f.handleFitted = true;
    G.inventory = G.inventory.filter((i) => i !== 'handle');
    G.selectedItem = null;
    sfx.ratchet();
    setTimeout(() => sfx.unlock(), 320);
    renderRoom();
    renderInventory();
    updateObjective();
    say('The handle seats with a satisfying click and the screws bite home. Now it only needs the <b>brass key</b>.');
    return true;
  }
  if (item === 'brasskey' && action === 'door') {
    if (!f.handleFitted) {
      sfx.buzz();
      say('The key fits and even turns — but with no handle, the latch has nothing to pull. Find the <b>handle</b> first.');
      return true;
    }
    f.doorUnlocked = true;
    G.selectedItem = null;
    sfx.unlock();
    renderRoom();
    renderInventory();
    updateObjective();
    say('The brass key turns with a deep, well-oiled <b>clunk</b>. The door is unlocked. One more click…');
    return true;
  }
  const nudges = {
    note: 'The note is for reading, not for using. Click it in the satchel to read it again.',
    screwdriver: 'The screwdriver finds nothing to bite on there. Look for screws.',
    brasskey: 'That is not the lock this key was cut for.',
    handle: 'The handle belongs on the door, nowhere else.',
  };
  sfx.click();
  say(nudges[item] || 'That does nothing here.');
  return true;
}

function onHotspot(action) {
  if (G.phase !== 'playing') return;
  G.clicks++;
  refreshHud();
  if (G.selectedItem && useItemOn(action)) return;
  const f = G.flags;
  switch (action) {
    case 'drawer':
      if (f.drawerOpen) { sfx.examine(); say('The open drawer holds only pencil stubs and a smell of cedar.'); }
      else { sfx.click(); openKeypadPanel(); say('A modern keypad on an antique drawer — Elias trusted numbers. <b>Four digits.</b>'); }
      break;
    case 'safe':
      if (f.safeOpen) { sfx.examine(); say('The safe stands open and empty, its green felt still holding the key’s outline.'); }
      else { sfx.click(); openDialPanel(); say('Three brass wheels, six symbols each. The order is the secret.'); }
      break;
    case 'vent':
      sfx.examine();
      say(f.ventOpen
        ? 'The vent hangs open. Nothing left inside but dust and warm air.'
        : 'A heating vent, held by <b>four ordinary screws</b>. Warm air sighs through the slats.');
      break;
    case 'door':
      if (f.doorUnlocked && f.handleFitted) escapeRoom();
      else if (!f.handleFitted) { sfx.clunk(); say('A stout oak door with a keyhole — and <b>no handle at all</b>. It cannot be pulled open like this.'); }
      else { sfx.clunk(); say('Handle fitted, but the bolt is still thrown. It wants its <b>brass key</b>.'); }
      break;
    case 'clock':
      f.sawClock = true;
      sfx.tick();
      say(EXAMINE_TEXT.clock);
      break;
    case 'painting':
      f.sawPainting = true;
      sfx.examine();
      say(EXAMINE_TEXT.painting);
      break;
    default:
      sfx.examine();
      say(EXAMINE_TEXT[action] || 'Nothing remarkable.');
  }
}

function wireRoomInteractions() {
  const room = document.getElementById('room');
  const wrap = document.getElementById('room-wrap');
  const tooltip = document.getElementById('tooltip');
  room.addEventListener('click', (e) => {
    const hs = e.target.closest('.hotspot');
    if (hs) onHotspot(hs.dataset.action);
  });
  room.addEventListener('keydown', (e) => {
    const hs = e.target.closest('.hotspot');
    if (hs && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onHotspot(hs.dataset.action); }
  });
  room.addEventListener('mousemove', (e) => {
    const hs = e.target.closest('.hotspot');
    if (!hs || G.phase !== 'playing') { tooltip.hidden = true; return; }
    const rect = wrap.getBoundingClientRect();
    tooltip.textContent = hs.dataset.label;
    tooltip.style.left = `${e.clientX - rect.left}px`;
    tooltip.style.top = `${e.clientY - rect.top}px`;
    tooltip.hidden = false;
  });
  room.addEventListener('mouseleave', () => { tooltip.hidden = true; });
}

function askHint() {
  if (G.phase !== 'playing') return;
  G.hintsUsed++;
  sfx.examine();
  say(`<b>Hint:</b> ${nextHint()}`);
  G.hintStep++;
}

function wireChrome() {
  document.getElementById('btn-start').addEventListener('click', () => { ensureAudio(); sfx.chime(); startGame(); });
  document.getElementById('btn-again').addEventListener('click', () => { sfx.click(); startGame(); });
  document.getElementById('btn-hint').addEventListener('click', askHint);
  document.getElementById('btn-restart').addEventListener('click', () => {
    if (G.phase === 'playing' && !window.confirm('Restart from the beginning?')) return;
    sfx.click();
    startGame();
  });
  document.getElementById('btn-mute').addEventListener('click', (e) => {
    G.muted = !G.muted;
    e.target.textContent = G.muted ? 'Sound: off' : 'Sound: on';
    if (!G.muted) sfx.click();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closePanel(); return; }
    if (G.openPanel === 'keypad' && G.phase === 'playing') {
      if (/^[0-9]$/.test(e.key)) { pressKeypadKey(e.key); return; }
      if (e.key === 'Enter') { pressKeypadKey('⏎'); return; }
      if (e.key === 'Backspace') { pressKeypadKey('C'); return; }
    }
    if (G.phase !== 'playing') return;
    if (e.key === 'h' || e.key === 'H') askHint();
    if (e.key === 'r' || e.key === 'R') document.getElementById('btn-restart').click();
  });
  setInterval(refreshHud, 500);
}

// Deterministic states for screenshots: ?shot=cover|start|play|dial|end
function applyShotMode(shot) {
  if (!shot) return;
  if (shot === 'start') return; // title screen over the room
  startGame();
  G.startedAt = Date.now() - 161000; // 02:41 on the clock
  G.clicks = 23;
  if (shot === 'cover') {
    // Richest frame: keypad open with two digits entered, stopped-clock
    // clue in view, satchel holding screwdriver, note and brass key.
    G.flags.sawClock = true;
    giveItem('screwdriver');
    giveItem('note');
    giveItem('brasskey');
    G.selectedItem = 'screwdriver';
    renderRoom();
    renderInventory();
    updateObjective();
    openKeypadPanel();
    G.keypadEntry = '04';
    refreshKeypadDisplay();
    sayInstant('The great wall clock has stopped: <b>four eighteen</b>. Four digits for the drawer — <b>0, 4, 1, 8</b>.');
  } else if (shot === 'play') {
    // Later in the escape: drawer and safe open, handle just found in
    // the vent, door still waiting for its handle and key.
    G.flags.drawerOpen = true;
    G.flags.safeOpen = true;
    G.flags.ventOpen = true;
    giveItem('screwdriver');
    giveItem('note');
    giveItem('brasskey');
    giveItem('handle');
    G.selectedItem = 'handle';
    G.clicks = 34;
    G.startedAt = Date.now() - 203000;
    renderRoom();
    renderInventory();
    updateObjective();
    sayInstant('Inside the vent, wrapped in cloth: the missing <b>door handle</b>. Select it, then click the door.');
  } else if (shot === 'dial') {
    G.flags.drawerOpen = true;
    giveItem('screwdriver');
    giveItem('note');
    G.dial = [0, 2, 4]; // sun, wave, star — one wheel away
    renderRoom();
    renderInventory();
    updateObjective();
    openDialPanel();
    sayInstant('The painting hangs <b>sun over waves over leaves</b>. Set the safe wheels the same way.');
  } else if (shot === 'end') {
    G.flags.drawerOpen = true;
    G.flags.safeOpen = true;
    G.flags.ventOpen = true;
    G.flags.handleFitted = true;
    G.flags.doorUnlocked = true;
    giveItem('screwdriver');
    giveItem('note');
    giveItem('brasskey');
    G.clicks = 41;
    G.hintsUsed = 1;
    G.startedAt = Date.now() - 247000;
    escapeRoom();
    document.getElementById('end-screen').hidden = false;
  }
  refreshHud();
}

function boot() {
  renderRoom();
  renderInventory();
  updateObjective();
  refreshHud();
  sayInstant('A locked study, three locks, and a clock that stopped at <b>4:18</b>.');
  wireRoomInteractions();
  wireChrome();
  const shot = new URLSearchParams(location.search).get('shot');
  applyShotMode(shot);
  window.__game = { get state() { return G; }, startGame, onHotspot, onItemClicked };
}

document.addEventListener('DOMContentLoaded', boot);
