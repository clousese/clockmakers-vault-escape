// room.js — draws the whole study as one SVG frame and declares its
// clickable hotspots. Re-rendered whenever a flag changes (drawer opens,
// handle appears on the door, and so on).
'use strict';

function symbolSVG(name, color) {
  const c = color || '#ffd97a';
  const paths = {
    sun: `<circle cx="50" cy="50" r="17" fill="${c}"/>` +
      [0, 45, 90, 135, 180, 225, 270, 315].map((a) =>
        `<line x1="50" y1="16" x2="50" y2="27" stroke="${c}" stroke-width="6" stroke-linecap="round" transform="rotate(${a} 50 50)"/>`).join(''),
    moon: `<path d="M68 18 A36 36 0 1 0 68 82 A28 28 0 1 1 68 18 Z" fill="${c}"/>`,
    wave: `<path d="M8 38 Q24 20 40 38 T72 38 T104 38" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/>
           <path d="M8 64 Q24 46 40 64 T72 64 T104 64" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" opacity=".65"/>`,
    leaf: `<path d="M50 88 C18 66 16 30 30 12 C58 14 84 30 82 58 C80 82 62 90 50 88 Z" fill="${c}"/>
           <path d="M34 80 C46 58 60 38 76 24" fill="none" stroke="#33240c" stroke-width="5" stroke-linecap="round"/>`,
    star: `<path d="M50 8 L61 38 L93 39 L67 59 L76 91 L50 72 L24 91 L33 59 L7 39 L39 38 Z" fill="${c}"/>`,
    key: `<circle cx="34" cy="50" r="19" fill="none" stroke="${c}" stroke-width="9"/>
          <line x1="50" y1="50" x2="92" y2="50" stroke="${c}" stroke-width="9" stroke-linecap="round"/>
          <line x1="76" y1="50" x2="76" y2="70" stroke="${c}" stroke-width="9" stroke-linecap="round"/>
          <line x1="92" y1="50" x2="92" y2="74" stroke="${c}" stroke-width="9" stroke-linecap="round"/>`,
  };
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${paths[name] || ''}</svg>`;
}

function itemIconSVG(id) {
  const icons = {
    screwdriver: `<svg viewBox="0 0 100 100"><rect x="42" y="52" width="16" height="38" rx="7" fill="#b0523f"/>
      <rect x="42" y="60" width="16" height="6" fill="#7a2e22"/><rect x="46" y="14" width="8" height="40" fill="#cfd6dd"/>
      <path d="M46 14 L54 14 L51 4 L49 4 Z" fill="#9aa6b1"/></svg>`,
    note: `<svg viewBox="0 0 100 100"><rect x="22" y="12" width="56" height="76" rx="3" fill="#f2e3ba" transform="rotate(-4 50 50)"/>
      <g stroke="#8a6a2f" stroke-width="4" stroke-linecap="round">
      <line x1="33" y1="34" x2="67" y2="31"/><line x1="33" y1="49" x2="67" y2="46"/><line x1="33" y1="64" x2="55" y2="62"/></g></svg>`,
    brasskey: `<svg viewBox="0 0 100 100"><circle cx="30" cy="50" r="19" fill="none" stroke="#e8b64c" stroke-width="9"/>
      <circle cx="30" cy="50" r="4" fill="#e8b64c"/>
      <line x1="47" y1="50" x2="92" y2="50" stroke="#e8b64c" stroke-width="9" stroke-linecap="round"/>
      <line x1="74" y1="50" x2="74" y2="70" stroke="#e8b64c" stroke-width="9" stroke-linecap="round"/>
      <line x1="90" y1="50" x2="90" y2="76" stroke="#e8b64c" stroke-width="9" stroke-linecap="round"/></svg>`,
    handle: `<svg viewBox="0 0 100 100"><rect x="16" y="30" width="16" height="44" rx="6" fill="#8a6a2f"/>
      <circle cx="24" cy="38" r="3.5" fill="#3d2b12"/><circle cx="24" cy="66" r="3.5" fill="#3d2b12"/>
      <path d="M32 46 L78 46 Q90 46 90 56 Q90 64 80 64 L44 64" fill="none" stroke="#e8b64c" stroke-width="11" stroke-linecap="round"/></svg>`,
  };
  return icons[id] || '';
}

function bookSpines(x, y, count, seed) {
  const palette = ['#7a2e22', '#274b5c', '#5c6e2e', '#6e3a5c', '#8a5f16', '#33526e', '#704214'];
  let out = '';
  let cx = x;
  for (let i = 0; i < count; i++) {
    const w = 13 + ((seed * (i + 3)) % 9);
    const h = 52 + ((seed * (i + 5)) % 16);
    const lean = i === count - 1 ? ` transform="rotate(9 ${cx} ${y})"` : '';
    out += `<g${lean}><rect x="${cx}" y="${y - h}" width="${w}" height="${h}" rx="2" fill="${palette[(seed + i) % palette.length]}"/>
      <rect x="${cx + 2}" y="${y - h + 7}" width="${w - 4}" height="3" fill="#e8d9ae" opacity=".75"/>
      <rect x="${cx + 2}" y="${y - 12}" width="${w - 4}" height="3" fill="#e8d9ae" opacity=".55"/></g>`;
    cx += w + 2.5;
  }
  return out;
}

function clockFace(cx, cy, r) {
  let ticks = '';
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 * Math.PI) / 180;
    const big = i % 3 === 0;
    ticks += `<line x1="${cx + Math.sin(a) * r * 0.8}" y1="${cy - Math.cos(a) * r * 0.8}"
      x2="${cx + Math.sin(a) * r * 0.92}" y2="${cy - Math.cos(a) * r * 0.92}"
      stroke="#3d2b12" stroke-width="${big ? 4.5 : 2.2}" stroke-linecap="round"/>`;
  }
  // Stopped at 4:18 — the keypad clue, hidden in plain sight.
  const hourA = ((4 + 18 / 60) * 30 * Math.PI) / 180;
  const minA = (18 * 6 * Math.PI) / 180;
  return `
    <circle cx="${cx}" cy="${cy}" r="${r + 9}" fill="#4d3717"/>
    <circle cx="${cx}" cy="${cy}" r="${r + 3}" fill="#a07c33"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#f2e3ba"/>
    ${ticks}
    <text x="${cx}" y="${cy - r * 0.52}" text-anchor="middle" font-family="Georgia" font-size="19" fill="#3d2b12">XII</text>
    <line x1="${cx}" y1="${cy}" x2="${cx + Math.sin(hourA) * r * 0.52}" y2="${cy - Math.cos(hourA) * r * 0.52}" stroke="#241708" stroke-width="7" stroke-linecap="round"/>
    <line x1="${cx}" y1="${cy}" x2="${cx + Math.sin(minA) * r * 0.78}" y2="${cy - Math.cos(minA) * r * 0.78}" stroke="#241708" stroke-width="4.5" stroke-linecap="round"/>
    <circle cx="${cx}" cy="${cy}" r="6" fill="#8a5f16"/>`;
}

function renderRoom() {
  const f = G.flags;
  const dust = Array.from({ length: 14 }, (_, i) => {
    const x = 120 + ((i * 173) % 1000);
    const y = 120 + ((i * 97) % 320);
    return `<circle class="dust" cx="${x}" cy="${y}" r="${1.6 + (i % 3)}" fill="#ffe9b0" style="animation-delay:${(i * 0.7).toFixed(1)}s"/>`;
  }).join('');

  const doorOpen = G.phase === 'escaped';
  const doorArt = doorOpen
    ? `<rect x="982" y="38" width="196" height="454" fill="#ffe9b0"/>
       <rect x="982" y="38" width="196" height="454" fill="url(#doorLight)"/>
       <polygon points="982,492 1178,492 1240,560 900,560" fill="#ffdf94" opacity=".35"/>
       <g transform="translate(982 38) scale(0.34 1)"><rect x="0" y="0" width="196" height="454" fill="#5a3d1a"/>
       <rect x="18" y="24" width="160" height="180" fill="none" stroke="#3d2b12" stroke-width="7"/>
       <rect x="18" y="240" width="160" height="180" fill="none" stroke="#3d2b12" stroke-width="7"/></g>`
    : `<rect x="982" y="38" width="196" height="454" fill="#5a3d1a"/>
       <rect x="1000" y="62" width="160" height="176" fill="#66471f" stroke="#3d2b12" stroke-width="6"/>
       <rect x="1000" y="278" width="160" height="176" fill="#66471f" stroke="#3d2b12" stroke-width="6"/>
       <rect x="994" y="238" width="34" height="64" rx="6" fill="#2e2110" stroke="#a07c33" stroke-width="2.5"/>
       <circle cx="1011" cy="258" r="7" fill="#0d0903" stroke="#c8a75a" stroke-width="2"/>
       <rect x="1008.5" y="258" width="5" height="13" fill="#0d0903"/>
       ${f.handleFitted
         ? `<path d="M1011 288 L1066 288 Q1078 288 1078 298 Q1078 306 1068 306 L1024 306" fill="none" stroke="#e8b64c" stroke-width="11" stroke-linecap="round"/>`
         : `<circle cx="1011" cy="292" r="9" fill="#171006" stroke="#6e5223" stroke-width="2.5"/>
            <text x="1011" y="332" text-anchor="middle" font-size="13" fill="#c8a75a" font-family="Georgia" font-style="italic">no handle</text>`}
       ${f.doorUnlocked ? '' : `<circle class="lock-glow" cx="1011" cy="258" r="17" fill="none" stroke="#ffd97a" stroke-width="2"/>`}`;

  const drawerArt = f.drawerOpen
    ? `<rect x="452" y="402" width="168" height="62" fill="#241708"/>
       <rect x="446" y="452" width="180" height="20" rx="3" fill="#6e4c20" stroke="#3d2b12" stroke-width="3"/>
       <text x="536" y="436" text-anchor="middle" font-size="15" fill="#cbb887" font-family="Georgia" font-style="italic">empty now</text>`
    : `<rect x="452" y="398" width="168" height="66" rx="4" fill="#6e4c20" stroke="#3d2b12" stroke-width="4"/>
       <rect x="580" y="408" width="30" height="44" rx="4" fill="#171006" stroke="#57a86e" stroke-width="2"/>
       ${[0, 1, 2].map((r) => [0, 1, 2].map((c) =>
         `<circle cx="${588 + c * 8}" cy="${417 + r * 11}" r="2.6" fill="#7dffb0" opacity="${0.45 + ((r + c) % 3) * 0.25}"/>`).join('')).join('')}
       <rect class="lock-glow" x="578" y="406" width="34" height="48" rx="5" fill="none" stroke="#7dffb0" stroke-width="2"/>
       <circle cx="500" cy="431" r="7" fill="#c8a75a"/>`;

  const safeArt = f.safeOpen
    ? `<rect x="612" y="302" width="178" height="148" rx="10" fill="#1d2b26" stroke="#0e1713" stroke-width="5"/>
       <rect x="628" y="318" width="146" height="116" rx="6" fill="#0a100d"/>
       <text x="701" y="382" text-anchor="middle" font-size="16" fill="#9db8a6" font-family="Georgia" font-style="italic">empty</text>
       <g transform="translate(612 302) scale(0.3 1)"><rect x="0" y="0" width="178" height="148" rx="10" fill="#2c4238" stroke="#c8a75a" stroke-width="4"/></g>`
    : `<rect x="612" y="302" width="178" height="148" rx="10" fill="#2c4238" stroke="#141f1a" stroke-width="5"/>
       <rect x="624" y="314" width="154" height="124" rx="7" fill="none" stroke="#c8a75a" stroke-width="2.5" opacity=".8"/>
       ${G.dial.map((symIdx, i) => {
         const cx = 658 + i * 43;
         return `<circle cx="${cx}" cy="362" r="19" fill="#1d2b26" stroke="#c8a75a" stroke-width="2.5"/>
           <g transform="translate(${cx - 15} 347) scale(0.3)">${symbolSVG(DIAL_SYMBOLS[symIdx], '#ffd97a').replace(/<\/?svg[^>]*>/g, '')}</g>`;
       }).join('')}
       <rect x="716" y="398" width="52" height="12" rx="6" fill="#c8a75a" transform="rotate(24 742 404)"/>
       <circle cx="716" cy="404" r="11" fill="#8a6a2f" stroke="#c8a75a" stroke-width="2.5"/>
       <text x="701" y="334" text-anchor="middle" font-size="13" letter-spacing="3" fill="#c8a75a" font-family="Georgia">E. VAULT &amp; SON</text>`;

  const ventArt = f.ventOpen
    ? `<rect x="884" y="398" width="74" height="58" fill="#0d0903" stroke="#3d2b12" stroke-width="4"/>
       <g transform="rotate(-24 884 456)"><rect x="884" y="398" width="74" height="58" fill="#4a4238" stroke="#241708" stroke-width="3"/>
       ${[0, 1, 2, 3].map((i) => `<rect x="894" y="${408 + i * 12}" width="54" height="5" rx="2" fill="#241708"/>`).join('')}</g>`
    : `<rect x="884" y="398" width="74" height="58" fill="#4a4238" stroke="#241708" stroke-width="4"/>
       ${[0, 1, 2, 3].map((i) => `<rect x="894" y="${408 + i * 12}" width="54" height="5" rx="2" fill="#241708"/>`).join('')}
       ${[[892, 406], [950, 406], [892, 448], [950, 448]].map(([x, y]) =>
         `<circle cx="${x}" cy="${y}" r="4.5" fill="#cfd6dd"/><line x1="${x - 3}" y1="${y}" x2="${x + 3}" y2="${y}" stroke="#4a4238" stroke-width="1.8"/>`).join('')}`;

  const hotspots = [
    ['window', 'Window', 44, 42, 176, 258],
    ['bookshelf', 'Bookshelf', 240, 66, 158, 378],
    ['clock', 'Wall clock', 408, 52, 140, 252],
    ['painting', 'Painting', 576, 40, 248, 176],
    ['papers', 'Papers on the desk', 336, 318, 120, 40],
    ['lamp', 'Desk lamp', 462, 268, 76, 92],
    ['drawer', f.drawerOpen ? 'Desk drawer (open)' : 'Desk drawer — keypad lock', 448, 394, 176, 76],
    ['safe', f.safeOpen ? 'Symbol safe (open)' : 'Symbol safe', 608, 298, 186, 156],
    ['rug', 'Rug', 470, 492, 330, 56],
    ['plant', 'Fern', 832, 318, 96, 140],
    ['vent', f.ventOpen ? 'Vent (open)' : 'Vent', 880, 394, 82, 66],
    ['door', 'The door', 978, 34, 204, 462],
  ].map(([action, label, x, y, w, h]) =>
    `<g class="hotspot" data-action="${action}" data-label="${label}" tabindex="0" role="button" aria-label="${label}">
       <rect class="hs-box" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/></g>`).join('');

  document.getElementById('room').innerHTML = `
  <svg viewBox="0 0 1240 560" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Elias the clockmaker's locked study">
    <defs>
      <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#1d4a4a"/><stop offset=".72" stop-color="#143636"/><stop offset="1" stop-color="#0f2b2b"/>
      </linearGradient>
      <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#5a3d1a"/><stop offset="1" stop-color="#33200c"/>
      </linearGradient>
      <radialGradient id="lampGlow" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#ffd97a" stop-opacity=".85"/>
        <stop offset=".45" stop-color="#ffb84c" stop-opacity=".32"/>
        <stop offset="1" stop-color="#ffb84c" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="moonGlow" cx=".5" cy=".4" r=".65">
        <stop offset="0" stop-color="#bcd6ff" stop-opacity=".5"/>
        <stop offset="1" stop-color="#bcd6ff" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="doorLight" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff6dd"/><stop offset="1" stop-color="#ffcf7a"/>
      </linearGradient>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#0a1830"/><stop offset="1" stop-color="#1d3a5c"/>
      </linearGradient>
    </defs>

    <rect x="0" y="0" width="1240" height="452" fill="url(#wall)"/>
    ${Array.from({ length: 16 }, (_, i) => `<rect x="${i * 80 + 18}" y="0" width="26" height="452" fill="#ffffff" opacity="0.028"/>`).join('')}
    <rect x="0" y="392" width="1240" height="60" fill="#2a1c0c"/>
    <rect x="0" y="392" width="1240" height="7" fill="#8a6a2f"/>
    <rect x="0" y="452" width="1240" height="108" fill="url(#floor)"/>
    ${Array.from({ length: 9 }, (_, i) => `<line x1="0" y1="${464 + i * 12}" x2="1240" y2="${464 + i * 12}" stroke="#241708" stroke-width="2" opacity=".55"/>`).join('')}

    <!-- window with moon -->
    <rect x="52" y="50" width="160" height="242" fill="url(#sky)" stroke="#3d2b12" stroke-width="9"/>
    <circle cx="164" cy="104" r="27" fill="#f4ecd2"/>
    <circle cx="153" cy="96" r="24" fill="#16283f" opacity=".28"/>
    ${[[78, 84], [104, 140], [84, 196], [188, 168], [140, 232], [70, 252]].map(([x, y]) =>
      `<circle cx="${x}" cy="${y}" r="2.2" fill="#e8f0ff"/>`).join('')}
    <line x1="132" y1="50" x2="132" y2="292" stroke="#3d2b12" stroke-width="7"/>
    <line x1="52" y1="171" x2="212" y2="171" stroke="#3d2b12" stroke-width="7"/>
    <path d="M44 42 h34 v258 q-17 12 -34 0 Z" fill="#6e2233"/>
    <path d="M186 42 h34 v258 q-17 12 -34 0 Z" fill="#6e2233"/>
    <rect x="44" y="42" width="176" height="258" fill="url(#moonGlow)"/>
    <polygon points="60,300 212,300 330,452 130,452" fill="#bcd6ff" opacity=".07"/>

    <!-- bookshelf -->
    <rect x="246" y="72" width="146" height="372" fill="#3d2b12"/>
    <rect x="256" y="82" width="126" height="352" fill="#241708"/>
    ${[168, 258, 348, 434].map((y, s) =>
      `${bookSpines(262, y - 6, 7, s * 3 + 2)}<rect x="256" y="${y - 6}" width="126" height="8" fill="#5a3d1a"/>`).join('')}
    <circle cx="352" cy="118" r="17" fill="#274b5c" stroke="#c8a75a" stroke-width="2.5"/>
    <path d="M338 106 Q352 118 366 106 M338 130 Q352 118 366 130" fill="none" stroke="#7db8d6" stroke-width="2"/>

    <!-- wall clock, stopped at 4:18 -->
    <rect x="452" y="182" width="52" height="118" rx="10" fill="#4d3717" stroke="#2a1c0c" stroke-width="3"/>
    <rect x="460" y="192" width="36" height="98" rx="7" fill="#1a2b2b"/>
    <g transform="translate(478 196)"><g class="pendulum">
      <line x1="0" y1="0" x2="0" y2="72" stroke="#c8a75a" stroke-width="3.5"/>
      <circle cx="0" cy="80" r="13" fill="#e8b64c" stroke="#8a5f16" stroke-width="3"/>
    </g></g>
    ${clockFace(478, 126, 58)}

    <!-- painting: Sun over Wave over Leaf -->
    <rect x="584" y="48" width="232" height="160" fill="#8a6a2f"/>
    <rect x="594" y="58" width="212" height="140" fill="#f7d98a"/>
    <rect x="594" y="58" width="212" height="66" fill="#f2a541"/>
    <g transform="translate(664 62) scale(0.72)">${symbolSVG('sun', '#fff3c4').replace(/<\/?svg[^>]*>/g, '')}</g>
    <rect x="594" y="124" width="212" height="40" fill="#2e6b8a"/>
    <g transform="translate(648 118) scale(1.05 0.5)">${symbolSVG('wave', '#dff2ff').replace(/<\/?svg[^>]*>/g, '')}</g>
    <rect x="594" y="164" width="212" height="34" fill="#4a6e2e"/>
    <g transform="translate(676 152) scale(0.5)">${symbolSVG('leaf', '#bfe08a').replace(/<\/?svg[^>]*>/g, '')}</g>
    <rect x="656" y="212" width="88" height="17" rx="3" fill="#c8a75a"/>
    <text x="700" y="224.5" text-anchor="middle" font-size="11.5" fill="#33240c" font-family="Georgia" font-style="italic">“As above, so below”</text>

    <!-- desk -->
    <rect x="326" y="356" width="316" height="18" rx="4" fill="#7a5526"/>
    <rect x="338" y="374" width="292" height="98" fill="#5a3d1a"/>
    <rect x="352" y="388" width="84" height="70" rx="4" fill="#66471f" stroke="#3d2b12" stroke-width="4"/>
    <circle cx="394" cy="423" r="7" fill="#c8a75a"/>
    ${drawerArt}
    <rect x="344" y="472" width="16" height="34" fill="#3d2b12"/>
    <rect x="612" y="472" width="16" height="34" fill="#3d2b12"/>
    <!-- papers + ink -->
    <g transform="rotate(-5 392 342)"><rect x="348" y="326" width="88" height="32" rx="2" fill="#f2e3ba"/>
      <g stroke="#8a6a2f" stroke-width="3" stroke-linecap="round">
      <line x1="358" y1="337" x2="424" y2="337"/><line x1="358" y1="347" x2="408" y2="347"/></g></g>
    <rect x="446" y="334" width="17" height="22" rx="3" fill="#171006"/>
    <path d="M454 334 q16 -26 30 -30 q-4 20 -22 32 Z" fill="#e8f0ff" opacity=".9"/>
    <!-- lamp -->
    <ellipse class="lamp-glow" cx="500" cy="300" rx="150" ry="105" fill="url(#lampGlow)"/>
    <path d="M500 356 v-44" stroke="#2a1c0c" stroke-width="7"/>
    <ellipse cx="500" cy="358" rx="24" ry="6" fill="#2a1c0c"/>
    <path d="M468 314 L486 272 h28 L532 314 Z" fill="#2e6b4a" stroke="#1c4728" stroke-width="3"/>
    <circle cx="500" cy="312" r="9" fill="#ffe9b0"/>

    <!-- safe -->
    ${safeArt}
    <rect x="622" y="450" width="158" height="12" fill="#141f1a"/>

    <!-- fern -->
    <path d="M852 452 h52 l-7 -52 h-38 Z" fill="#8a4a2a"/>
    <rect x="848" y="394" width="60" height="13" rx="4" fill="#a05a34"/>
    ${[-46, -26, -8, 12, 30, 48].map((dx, i) =>
      `<path d="M878 398 Q ${878 + dx} ${352 - (i % 3) * 14} ${878 + dx * 1.5} ${330 + (i % 2) * 22}"
        fill="none" stroke="#3f7a3a" stroke-width="6" stroke-linecap="round"/>
       <path d="M878 398 Q ${878 + dx} ${352 - (i % 3) * 14} ${878 + dx * 1.5} ${330 + (i % 2) * 22}"
        fill="none" stroke="#5ca653" stroke-width="2.4" stroke-linecap="round"/>`).join('')}

    <!-- vent -->
    ${ventArt}

    <!-- door -->
    <rect x="968" y="24" width="224" height="468" fill="#2a1c0c"/>
    ${doorArt}

    <!-- rug -->
    <ellipse cx="630" cy="520" rx="238" ry="34" fill="#6e2233"/>
    <ellipse cx="630" cy="520" rx="206" ry="26" fill="none" stroke="#c8a75a" stroke-width="3"/>
    <ellipse cx="630" cy="520" rx="120" ry="15" fill="none" stroke="#e8d9ae" stroke-width="2" opacity=".7"/>

    ${dust}
    <rect x="0" y="0" width="1240" height="560" fill="none" stroke="#000" stroke-width="2" opacity=".35"/>
    ${hotspots}
  </svg>`;
}
