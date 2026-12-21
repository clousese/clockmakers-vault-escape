// panels.js — examine text, satchel rendering, and the three lock UIs
// (keypad, symbol dials, Elias's note).
'use strict';

let typewriterTimer = null;

function say(html) {
  const el = document.getElementById('examine-text');
  clearInterval(typewriterTimer);
  // Type out the plain text, then swap in the rich version with <b> marks.
  const plain = html.replace(/<[^>]+>/g, '');
  let shown = 0;
  el.textContent = '';
  typewriterTimer = setInterval(() => {
    shown += 3;
    el.textContent = plain.slice(0, shown);
    if (shown >= plain.length) {
      clearInterval(typewriterTimer);
      el.innerHTML = html;
    }
  }, 12);
}

function sayInstant(html) {
  clearInterval(typewriterTimer);
  document.getElementById('examine-text').innerHTML = html;
}

function renderInventory() {
  const box = document.getElementById('inventory');
  const slots = [];
  for (let i = 0; i < 5; i++) {
    const id = G.inventory[i];
    if (id) {
      slots.push(`<div class="slot filled${G.selectedItem === id ? ' selected' : ''}"
        data-item="${id}" role="button" tabindex="0" title="${ITEM_DEFS[id].name}"
        aria-label="${ITEM_DEFS[id].name}">${itemIconSVG(id)}
        <div class="slot-name">${ITEM_DEFS[id].name}</div></div>`);
    } else {
      slots.push('<div class="slot"></div>');
    }
  }
  box.innerHTML = slots.join('');
  box.querySelectorAll('.slot.filled').forEach((slot) => {
    const pick = () => onItemClicked(slot.dataset.item);
    slot.addEventListener('click', pick);
    slot.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  });
}

function closePanel() {
  G.openPanel = null;
  document.getElementById('panel-root').innerHTML = '';
}

function openKeypadPanel() {
  G.openPanel = 'keypad';
  G.keypadEntry = '';
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⏎'];
  document.getElementById('panel-root').innerHTML = `
    <div class="panel" id="keypad-panel" role="dialog" aria-label="Drawer keypad">
      <button class="close-x" data-close aria-label="Close">✕</button>
      <h2>DESK DRAWER</h2>
      <div class="panel-sub">Four digits. Elias never forgot them.</div>
      <div id="keypad-display">····</div>
      <div id="keypad-grid">
        ${keys.map((k) => `<button type="button" data-key="${k}"
          class="${k === '⏎' ? 'kp-enter' : k === 'C' ? 'kp-clear' : ''}">${k}</button>`).join('')}
      </div>
    </div>`;
  wirePanelClose();
  document.querySelectorAll('#keypad-grid button').forEach((btn) => {
    btn.addEventListener('click', () => pressKeypadKey(btn.dataset.key));
  });
}

function refreshKeypadDisplay() {
  const el = document.getElementById('keypad-display');
  if (el) el.textContent = (G.keypadEntry + '····').slice(0, 4);
}

function pressKeypadKey(key) {
  if (key === 'C') {
    G.keypadEntry = '';
    sfx.click();
  } else if (key === '⏎') {
    submitKeypadCode();
    return;
  } else if (G.keypadEntry.length < 4) {
    G.keypadEntry += key;
    sfx.keyBeep();
    if (G.keypadEntry.length === 4) {
      refreshKeypadDisplay();
      setTimeout(submitKeypadCode, 220);
      return;
    }
  }
  refreshKeypadDisplay();
}

function submitKeypadCode() {
  if (G.keypadEntry === KEYPAD_CODE) {
    closePanel();
    G.flags.drawerOpen = true;
    giveItem('screwdriver');
    giveItem('note');
    sfx.chime();
    setTimeout(() => sfx.clunk(), 260);
    renderRoom();
    renderInventory();
    updateObjective();
    say('The lock chirps and the drawer slides open: a <b>screwdriver</b> and a folded <b>note</b>. Both go into your satchel.');
  } else {
    sfx.buzz();
    const panel = document.getElementById('keypad-panel');
    if (panel) {
      panel.classList.remove('shake');
      void panel.offsetWidth;
      panel.classList.add('shake');
    }
    G.keypadEntry = '';
    refreshKeypadDisplay();
    say('A harsh buzz. Wrong code — the drawer stays shut. The answer is somewhere in this room.');
  }
}

function openDialPanel() {
  G.openPanel = 'dial';
  document.getElementById('panel-root').innerHTML = `
    <div class="panel" id="dial-panel" role="dialog" aria-label="Symbol safe">
      <button class="close-x" data-close aria-label="Close">✕</button>
      <h2>THE SYMBOL SAFE</h2>
      <div class="panel-sub">Three wheels. Three symbols, in the right order.</div>
      <div class="wheels">
        ${G.dial.map((symIdx, i) => `
          <div class="wheel">
            <button type="button" data-wheel="${i}" data-dir="1" aria-label="Wheel ${i + 1} next symbol">▲</button>
            <div class="wheel-face" id="wheel-face-${i}">${symbolSVG(DIAL_SYMBOLS[symIdx])}</div>
            <button type="button" data-wheel="${i}" data-dir="-1" aria-label="Wheel ${i + 1} previous symbol">▼</button>
            <div class="wheel-name" id="wheel-name-${i}">${DIAL_SYMBOLS[symIdx]}</div>
          </div>`).join('')}
      </div>
      <button type="button" id="btn-dial-check">Try the handle</button>
    </div>`;
  wirePanelClose();
  document.querySelectorAll('[data-wheel]').forEach((btn) => {
    btn.addEventListener('click', () => turnWheel(Number(btn.dataset.wheel), Number(btn.dataset.dir)));
  });
  document.getElementById('btn-dial-check').addEventListener('click', checkDialSolution);
}

function turnWheel(index, dir) {
  const n = DIAL_SYMBOLS.length;
  G.dial[index] = (G.dial[index] + dir + n) % n;
  sfx.ratchet();
  const name = DIAL_SYMBOLS[G.dial[index]];
  document.getElementById(`wheel-face-${index}`).innerHTML = symbolSVG(name);
  document.getElementById(`wheel-name-${index}`).textContent = name;
  renderRoom(); // keep the little wheels on the safe in sync
}

function checkDialSolution() {
  const current = G.dial.map((i) => DIAL_SYMBOLS[i]);
  if (current.join() === DIAL_SOLUTION.join()) {
    closePanel();
    G.flags.safeOpen = true;
    giveItem('brasskey');
    sfx.unlock();
    setTimeout(() => sfx.creak(), 240);
    renderRoom();
    renderInventory();
    updateObjective();
    say('Sun, wave, leaf — the bolts thunk back and the safe swings open. Inside, on green felt: a heavy <b>brass key</b>.');
  } else {
    sfx.clunk();
    const panel = document.getElementById('dial-panel');
    if (panel) {
      panel.classList.remove('shake');
      void panel.offsetWidth;
      panel.classList.add('shake');
    }
    say('The handle barely budges. Wrong order — Elias painted the answer somewhere, surely.');
  }
}

function openNotePanel() {
  G.openPanel = 'note';
  document.getElementById('panel-root').innerHTML = `
    <div class="panel" id="note-panel" role="dialog" aria-label="Elias's note">
      <button class="close-x" data-close aria-label="Close">✕</button>
      <h2>ELIAS'S NOTE</h2>
      <div class="note-body">
        “If you're reading this, the drawer gave up its secret.<br>
        The safe is simpler than it looks: set it<br>
        <b>as the painting hangs</b> — first what shines,<br>
        then what flows, last what grows.<br>
        And mind the door: I hid its handle<br>
        where the warm air goes. — E.”
      </div>
    </div>`;
  wirePanelClose();
}

function wirePanelClose() {
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => { sfx.click(); closePanel(); });
  });
}
