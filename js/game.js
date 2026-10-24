'use strict';
/* =====================================================================
   SHAADI HEIST — The Great Gulab Jamun Robbery
   ===================================================================== */

// ---------------------------------------------------------------- utils
const $ = (s) => document.querySelector(s);
const rand = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rand(a, b + 1));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const hyp = Math.hypot;
const now = () => performance.now() / 1000;
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function uid() { return Math.random().toString(36).slice(2, 10); }
function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// ---------------------------------------------------------------- the world
const W = 2000, H = 1300, WALL = 22;
const PR = 18;            // cousin radius
const PICK = 44;          // pickup reach
const MAX_CARRY = 8;
const SPEED = 232;
const ROUND = 180;
const EAT_T = 0.3;            // seconds to wolf down one jamun at a hideout
const SNITCH_CD = 7, SHOVE_CD = 0.9;
function carrySpeed(c) { return SPEED * Math.max(0.5, 1 - 0.065 * c); }

const RECTS = [
  { x: 790, y: WALL, w: 420, h: 170, kind: 'stage' },
  { x: 1742, y: 470, w: 70, h: 360, kind: 'dessert' },
  { x: 188, y: 470, w: 70, h: 360, kind: 'buffet' },
  { x: 935, y: 1062, w: 130, h: 44, kind: 'dj' },
];
const TABLES = [[400, 270], [620, 340], [1380, 340], [1600, 270], [430, 1010], [640, 890], [1360, 890], [1570, 1010], [560, 620], [1440, 620]]
  .map(([x, y]) => ({ x, y, r: 44 }));
const DANCE = { x: 760, y: 610, w: 480, h: 420 };
const HIDE = [
  { x: 112, y: 112, name: 'Generator ke peeche', icon: 'gen' },
  { x: 1888, y: 112, name: 'Joota Chupai spot', icon: 'shoes' },
  { x: 112, y: 1188, name: "Fufa ji ka scooter", icon: 'scooter' },
  { x: 1888, y: 1188, name: 'Washroom ki line', icon: 'loo' },
];
const HIDE_R = 96;
const COUNTER_SLOTS = []; for (let y = 492; y <= 812; y += 32) COUNTER_SLOTS.push({ x: 1758, y });
const WAYPOINTS = [[700, 470], [1000, 420], [1300, 470], [1200, 270], [800, 270], [1550, 470], [1600, 760], [1650, 640], [1250, 1150], [750, 1150], [480, 470], [400, 780], [350, 1140], [1650, 1140], [1050, 560], [1300, 720], [700, 760], [1520, 860], [480, 880], [1000, 1180], [270, 260], [1730, 250], [270, 1060], [1730, 1060], [1560, 1160], [440, 1170]];
const BUFFET_PT = { x: 310, y: 650 };
// the Minty Jamun stall at the end of the buffet: +3, but you get dizzy and every aunty comes for you
const MINT = { x: 286, y: 782 }, MINT_R = 46, DRINK_T = 1.0, DIZZY_T = 5, MINT_REFILL = 9, MINT_PTS = 3, REPORT_LOSS = 4;
const ENTRANCE = { x: 1000, y: 1255 };

const KURTA = ['#ffc93c', '#2ec4b6', '#7ed957', '#5ab0ff', '#ff7a6b', '#c49bff', '#f7f2e8', '#ff9fcf'];
const ACCS = ['shades', 'specs', 'pagdi', 'jhumke', 'mooch', 'clip', 'cap', 'specs'];
const TITLES = ['Canada wala cousin', 'Topper (allegedly)', 'Gym bro', 'Insta influencer', 'Engineering dropout', 'Chhota bhai', 'Startup founder, pre-revenue', 'UPSC aspirant, year 4', 'Always on the phone', 'Dance floor champion', 'MBA, very busy', 'The quiet one (dangerous)'];
const BOT_NAMES = ['Golu', 'Chintu', 'Pappu', 'Dolly', 'Rinku', 'Bablu', 'Tinku', 'Guddu', 'Sweety', 'Bittu'];
const AUNTY_NAMES = ['Sharma Aunty', 'Chaddha Aunty', 'Bua ji', 'Mausi No. 3', 'Gupta Aunty', 'Bade Mama ki Biwi', 'Tiwari Aunty', 'Nani ki Saheli'];
const SAREE = ['#e63946', '#f77f00', '#0fb38a', '#3a86ff', '#ef476f', '#8338ec', '#ff006e', '#1d9a8a'];

const QUESTIONS = [
  'Beta, shaadi kab kar rahe ho?',
  'Kitna package hai aajkal?',
  'Arre! Kitna mota ho gaya!',
  'Sharma ji ka beta toh Canada chala gaya…',
  'Pehchana? Main tumhari mummy ki cousin ki nanad.',
  'Engineering ke baad kya plan hai?',
  'Itne patle! Ghar pe khana nahi milta?',
  'Beta, ek photo khinch do na mera.',
  'Mera beta toh IIT mein hai. Tum?',
  'Phone pe hi lage rehte ho saara din!',
  'Beta, mera WhatsApp forward padha?',
  'Kaunsi class mein ho ab? Marks kitne aaye?',
  'Tumhari mummy kahan hai? Bulao zara.',
  'Rishta dekhein tumhare liye? Bahut achhi ladki hai.',
];
const EXCUSES = ['Aunty, mummy bula rahi hai!', 'Aunty, network nahi aa raha!', 'Washroom! Emergency!', 'Ji aunty, next year pakka!', 'Haan haan, Canada!', 'Aap toh bilkul nahi badle!', 'Aunty, ghodi bhaag gayi!', 'Aunty, aapka phone baj raha hai!'];
const CONFISCATE = ['Itna meetha? Sugar ho jayegi!', 'Ye main rakh leti hoon, beta.', 'Diet pe ho na tum?', 'Baratiyon ke liye hai ye!'];
const BANK_LINES = ['NOM.', 'Gulp.', 'Saboot mita diya.', 'Ek aur…', 'Aahhh.'];

const EVENTS = {
  power: { title: 'Light chali gayi!', sub: 'Generator wala so gaya. The aunties have phone torches.', dur: 9 },
  baraat: { title: 'Baraat aa gayi!', sub: 'The ghodi is coming through. Get out of the lane.', dur: 4.4 },
  dj: { title: 'DJ ne gaana badla!', sub: 'Jamuns on the dance floor. Your feet will not listen.', dur: 9 },
  buffet: { title: 'Khana lag gaya!', sub: 'Every aunty is in the buffet line. GO GO GO.', dur: 8 },
  rishta: { title: 'Rishta Aunty aa gayi!', sub: 'She has a biodata. She wants whoever is winning.', dur: 13 },
  photo: { title: 'Family photo!', sub: '“Sab log stage pe aao! Chhote log aage!”', dur: 5.2 },
};
const PHOTO_FLASH = 4.2;

// ---------------------------------------------------------------- collisions
function collide(e, r) {
  e.x = clamp(e.x, WALL + r, W - WALL - r);
  e.y = clamp(e.y, WALL + r, H - WALL - r);
  for (const t of TABLES) {
    const dx = e.x - t.x, dy = e.y - t.y, d = hyp(dx, dy), m = t.r + r;
    if (d < m) { if (d < 0.01) { e.x += m; } else { e.x = t.x + dx / d * m; e.y = t.y + dy / d * m; } }
  }
  for (const R of RECTS) {
    const cx = clamp(e.x, R.x, R.x + R.w), cy = clamp(e.y, R.y, R.y + R.h);
    const dx = e.x - cx, dy = e.y - cy, d = hyp(dx, dy);
    if (d < r) {
      if (d > 0.01) { e.x = cx + dx / d * r; e.y = cy + dy / d * r; }
      else {
        const l = e.x - R.x, rr = R.x + R.w - e.x, t = e.y - R.y, b = R.y + R.h - e.y, m = Math.min(l, rr, t, b);
        if (m === l) e.x = R.x - r; else if (m === rr) e.x = R.x + R.w + r; else if (m === t) e.y = R.y - r; else e.y = R.y + R.h + r;
      }
    }
  }
}
function inDance(x, y) { return x > DANCE.x && x < DANCE.x + DANCE.w && y > DANCE.y && y < DANCE.y + DANCE.h; }
function photoSpot(i) {
  // two rows in front of the stage
  const row = i < 5 ? 0 : 1, col = i < 5 ? i : i - 5, n = 5;
  return { x: 1000 + (col - (n - 1) / 2) * 62, y: 232 + row * 52 };
}

// ---------------------------------------------------------------- audio
const Snd = {
  ctx: null, on: true, master: null, drumT: 0, drumOn: false, step: 0,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.55; this.master.connect(this.ctx.destination);
      const n = this.ctx.sampleRate; this.noiseBuf = this.ctx.createBuffer(1, n, n);
      const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { this.ctx = null; }
  },
  tone(f, dur, type = 'sine', vol = 0.2, f2 = null, at = 0) {
    if (!this.ctx || !this.on) return;
    const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol = 0.2, freq = 1200, q = 1, at = 0) {
    if (!this.ctx || !this.on) return;
    const t = this.ctx.currentTime + at, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  },
  pick() { this.tone(660, 0.09, 'triangle', 0.16, 990); },
  chomp() { this.noise(0.06, 0.18, 900, 1.2); this.tone(260 + Math.random() * 60, 0.06, 'triangle', 0.1, 180); },
  bank() { this.tone(220, 0.12, 'sine', 0.3, 140); this.tone(180, 0.14, 'sine', 0.25, 110, 0.12); this.tone(880, 0.1, 'triangle', 0.12, 1320, 0.26); },
  shove() { this.noise(0.12, 0.45, 700, 0.8); this.tone(150, 0.12, 'square', 0.12, 70); },
  caught() { this.tone(110, 0.35, 'sine', 0.4, 55); this.noise(0.18, 0.2, 3000, 2); this.tone(520, 0.12, 'triangle', 0.14, 760, 0.08); },
  escape() { this.tone(440, 0.08, 'triangle', 0.15, 660); this.tone(660, 0.12, 'triangle', 0.15, 990, 0.08); },
  mash() { this.tone(300 + Math.random() * 200, 0.05, 'square', 0.05); },
  snitch() { this.tone(900, 0.08, 'sawtooth', 0.08, 600); this.tone(900, 0.08, 'sawtooth', 0.08, 600, 0.12); },
  sting() { this.tone(98, 0.5, 'sine', 0.45, 60); this.noise(0.3, 0.3, 200, 0.7); this.tone(196, 0.4, 'triangle', 0.15, 180, 0.05); },
  flash() { this.noise(0.25, 0.4, 5000, 0.5); this.tone(1800, 0.06, 'square', 0.06); },
  hoof() { this.noise(0.05, 0.25, 400, 2); },
  dhol(acc) { this.tone(acc ? 120 : 85, 0.22, 'sine', acc ? 0.32 : 0.22, 45); if (!acc) this.noise(0.05, 0.08, 2400, 1.5); },
  // tiny dhol loop while playing: dha . dhin dhin dha . dhin .
  tick(dt, playing) {
    if (!this.ctx || !this.on || !playing) return;
    this.drumT -= dt;
    if (this.drumT <= 0) {
      this.drumT += 0.16;
      const pat = [2, 0, 1, 1, 2, 0, 1, 0];
      const v = pat[this.step++ % 8];
      if (v === 2) this.dhol(true); else if (v === 1) this.dhol(false);
    }
  },
};

const Voice = {
  voice: null, ready: false,
  init() {
    if (!('speechSynthesis' in window)) return;
    const choose = () => {
      const vs = speechSynthesis.getVoices();
      this.voice = vs.find((v) => /en[-_]IN/i.test(v.lang)) || vs.find((v) => /hi[-_]IN/i.test(v.lang)) || vs.find((v) => /^en/i.test(v.lang)) || null;
      this.ready = true;
    };
    choose(); speechSynthesis.onvoiceschanged = choose;
  },
  say(text, kind = 'aunty') {
    if (!Snd.on || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/…/g, '...'));
      if (this.voice) u.voice = this.voice;
      u.lang = this.voice ? this.voice.lang : 'en-IN';
      if (kind === 'aunty') { u.pitch = 1.65; u.rate = 1.08; }
      else if (kind === 'me') { u.pitch = 1.2; u.rate = 1.2; }
      else { u.pitch = 0.6; u.rate = 0.95; }
      u.volume = 0.9;
      speechSynthesis.speak(u);
    } catch (e) {}
  },
};

// ================================================================ HOST SIMULATION
const Host = {
  players: new Map(), aunties: [], jamuns: [], jid: 1, fx: [], fxSeq: 0,
  phase: 'lobby', tPlay: 0, cdEnd: 0, ev: null, evQueue: [], rosterV: 1,
  nextSnap: 0, nextLobby: 0, nextCounter: 0, nextStray: 0, lastTick: 0, results: null,
  faces: {}, faceSync: {}, nextFace: 0, faceRR: 0,
};

function hFx(...data) { Host.fx.push({ seq: ++Host.fxSeq, t: now(), d: data }); }
function hRoster() {
  const r = {};
  for (const p of Host.players.values()) r[p.id] = { n: p.name, c: p.color, t: p.title, a: p.acc, b: p.bot ? 1 : 0 };
  return r;
}
function hAddPlayer(id, name, bot) {
  const ex = Host.players.get(id);
  if (ex) { ex.lastSeen = now(); return ex; }
  if (Host.players.size >= 8) return null;
  const humans = [...Host.players.values()].filter((p) => !p.bot).length;
  if (!bot && humans >= 6) return null;
  const usedC = new Set([...Host.players.values()].map((p) => p.color));
  const usedT = new Set([...Host.players.values()].map((p) => p.title));
  const color = KURTA.find((c) => !usedC.has(c)) || pick(KURTA);
  const title = shuffle(TITLES.slice()).find((t) => !usedT.has(t)) || pick(TITLES);
  const p = {
    id, name: String(name || 'Cousin').slice(0, 14), bot: !!bot, color, title, acc: ACCS[Host.players.size % ACCS.length],
    x: ENTRANCE.x, y: ENTRANCE.y - 40, f: -Math.PI / 2, carry: 0, score: 0, st: 0, aunty: -1, need: 0, mash: 0, confT: 0,
    eatT: 0, eatN: 0, lastHide: 0, drinkT: 0, dizzyUntil: 0, ms0: 0, ss0: 0, ns0: 0, lastShove: 0, lastSnitch: -99, immune: 0, kbSeq: 0, kbx: 0, kby: 0, lastSeen: now(),
    stats: { caught: 0, shoves: 0, snitches: 0, horse: 0, lost: 0, drinks: 0, reported: 0 },
    // bot brain
    bvx: 0, bvy: 0, goal: null, think: 0, want: ri(3, 6), stuckT: 0, lx: 0, ly: 0, mashT: 0, horseHit: -1,
  };
  if (Host.phase === 'play' || Host.phase === 'count') { const s = spawnPoint(Host.players.size); p.x = s.x; p.y = s.y; }
  Host.players.set(id, p);
  Host.rosterV++;
  if (!bot) hFx('join', id);
  return p;
}
function spawnPoint(i) { return { x: ENTRANCE.x + ((i % 8) - 3.5) * 46, y: ENTRANCE.y - 40 - Math.floor(i / 8) * 40 }; }

function hStartRound() {
  const list = [...Host.players.values()];
  list.forEach((p, i) => {
    const s = spawnPoint(i);
    Object.assign(p, { x: s.x, y: s.y, carry: 0, score: 0, eatT: 0, eatN: 0, st: 0, aunty: -1, need: 0, mash: 0, immune: 0, kbx: 0, kby: 0, goal: null, want: ri(3, 6), horseHit: -1, f: -Math.PI / 2 });
    p.stats = { caught: 0, shoves: 0, snitches: 0, horse: 0, lost: 0, drinks: 0, reported: 0 }; p.drinkT = 0; p.dizzyUntil = 0;
  });
  const nA = clamp(4 + Math.floor(list.length / 2), 4, 7);
  const names = shuffle(AUNTY_NAMES.slice());
  Host.aunties = [mkAunty(M_POST.x, M_POST.y, 'Bade Mama', '#f1e2c2', 'm')];
  Host.lateSent = false; Host.late = 1; Host.mintReady = true; Host.mintAt = 0;
  for (let i = 0; i < nA; i++) {
    const wp = WAYPOINTS[(i * 5 + 2) % WAYPOINTS.length];
    Host.aunties.push(mkAunty(wp[0], wp[1], names[i], SAREE[i % SAREE.length], 'n'));
  }
  Host.jamuns = [];
  COUNTER_SLOTS.forEach((s, i) => { if (i % 2 === 0) Host.jamuns.push({ id: Host.jid++, x: s.x, y: s.y, slot: i }); });
  const bag = shuffle(['power', 'baraat', 'dj', 'buffet', 'rishta']);
  Host.evQueue = [
    { at: 155, k: bag[0] }, { at: 130, k: bag[1] }, { at: 105, k: 'photo' },
    { at: 80, k: bag[2] }, { at: 55, k: bag[3] }, { at: 30, k: bag[4] },
  ];
  Host.ev = null; Host.fx = []; Host.results = null;
  Host.phase = 'count'; Host.cdEnd = now() + 3.6;
  Host.rosterV++;
  net.sendMain({ t: 'start', r: hRoster(), rv: Host.rosterV });
  onStart();
}

function mkAunty(x, y, name, color, kind) {
  return { x, y, dir: rand(-3, 3), st: 0, tgt: null, timer: 0, wp: null, kind, name, color, ate: 0, line: 0, lineT: 0, look: 0, life: 0, hx: 0 };
}
// aunty states: 0 patrol,1 spot,2 chase,3 talk,4 cool,5 hunt,6 buffet,7 leave,8 photo
// kinds: n = regular aunty, r = Rishta Aunty, m = Bade Mama (guards the mithai counter)
const A_RANGE = 245, A_HALF = 0.64, A_PATROL = 92, A_CHASE = 212;
const M_POST = { x: 1702, y: 418 }, M_BASE = Math.PI / 2 + 0.32, M_SWEEP = 0.62, M_RANGE = 285, M_HALF = 0.36;
function coneOf(kind) { return kind === 'm' ? [M_RANGE, M_HALF] : [A_RANGE, A_HALF]; }
function auntyR(kind) { return kind === 'r' ? 32 : kind === 'm' ? 30 : 25; }

function hTick() {
  const t = now(); let dt = t - (Host.lastTick || t); Host.lastTick = t; dt = Math.min(dt, 0.1);
  // drop silent humans
  for (const p of [...Host.players.values()]) {
    if (!p.bot && p.id !== me.id && t - p.lastSeen > 25) { Host.players.delete(p.id); Host.rosterV++; hFx('left', p.id, p.name); }
  }
  // faces trickle out one at a time so late joiners catch up without a burst
  if (t >= Host.nextFace) {
    Host.nextFace = t + 5;
    const ids = Object.keys(Host.faces).filter((id) => Host.players.has(id));
    if (ids.length) { const id = ids[(Host.faceRR++) % ids.length]; net.sendMain({ t: 'fc', f: { [id]: Host.faces[id] } }); }
  }
  if (Host.phase === 'lobby') {
    if (t >= Host.nextLobby) { Host.nextLobby = t + 1; net.sendMain({ t: 'l', ph: 'lobby', r: hRoster(), rv: Host.rosterV, host: me.id }); }
    return;
  }
  if (Host.phase === 'count') {
    if (t >= Host.cdEnd) { Host.phase = 'play'; Host.tPlay = t; Host.nextCounter = t + 1; Host.nextStray = t + 4; }
  }
  if (Host.phase === 'play') {
    const tl = ROUND - (t - Host.tPlay);
    if (tl <= 0) { hEnd(); return; }
    Host.late = tl < 60 ? 1.06 : 1;
    if (tl < 60 && !Host.lateSent) { Host.lateSent = true; hFx('late'); }
    hEvents(t, tl, dt);
    hJamunSpawns(t);
    for (const p of Host.players.values()) hPlayer(p, t, dt);
    Host.aunties.forEach((a, i) => hAunty(a, i, t, dt));
    Host.aunties = Host.aunties.filter((a) => !a.gone);
  }
  if (Host.phase === 'end') {
    if (t >= Host.nextLobby) { Host.nextLobby = t + 1.5; net.sendMain({ t: 'end', res: Host.results }); }
    return;
  }
  // snapshot
  if (t >= Host.nextSnap) {
    Host.nextSnap = t + 0.125;
    const snap = hSnapshot(t);
    net.sendMain(snap);
    applySnapshot(snap, true);
  }
}

function hSnapshot(t) {
  const tl = Host.phase === 'play' ? ROUND - (t - Host.tPlay) : ROUND;
  Host.fx = Host.fx.filter((f) => t - f.t < 1.6);
  const s = {
    t: 's', ph: Host.phase, tm: Math.round(tl * 10) / 10, cd: Host.phase === 'count' ? Math.max(0, Host.cdEnd - t) : 0,
    ev: Host.ev ? { k: Host.ev.k, e: Math.round((t - Host.ev.t0) * 100) / 100, y: Host.ev.y | 0, hx: Host.ev.hx | 0 } : null,
    mt: Host.mintReady ? 1 : 0, P: [], A: [], J: [], fx: Host.fx.map((f) => [f.seq, ...f.d]), rv: Host.rosterV,
  };
  for (const p of Host.players.values()) {
    s.P.push([p.id, p.x | 0, p.y | 0, p.carry, p.score, p.st, p.kbSeq, p.kbx | 0, p.kby | 0, p.need, p.mash, t < p.immune ? 1 : 0, Math.round(p.f * 100), p.aunty, t < p.dizzyUntil ? 1 : 0, Math.round(p.drinkT * 10)]);
  }
  for (const a of Host.aunties) {
    s.A.push([a.x | 0, a.y | 0, Math.round(a.dir * 100), a.st, a.kind === 'r' ? 1 : a.kind === 'm' ? 2 : 0, a.ate, a.line, AUNTY_NAMES.indexOf(a.name), SAREE.indexOf(a.color)]);
  }
  for (const j of Host.jamuns) s.J.push(j.x | 0, j.y | 0);
  // roster rides along every ~2s, and whenever it changes
  if (!Host._lastRV || Host._lastRV !== Host.rosterV || (Host._rCount = (Host._rCount || 0) + 1) % 16 === 0) { s.r = hRoster(); Host._lastRV = Host.rosterV; }
  return s;
}

function hJamunSpawns(t) {
  if (!Host.mintReady && t >= Host.mintAt) Host.mintReady = true;
  if (t >= Host.nextCounter) {
    Host.nextCounter = t + 1.4;
    const used = new Set(Host.jamuns.filter((j) => j.slot != null).map((j) => j.slot));
    const free = COUNTER_SLOTS.map((_, i) => i).filter((i) => !used.has(i));
    if (free.length) { const i = pick(free); Host.jamuns.push({ id: Host.jid++, x: COUNTER_SLOTS[i].x, y: COUNTER_SLOTS[i].y, slot: i }); }
  }
  if (t >= Host.nextStray) {
    Host.nextStray = t + 4.5;
    const strays = Host.jamuns.filter((j) => j.slot == null).length;
    if (strays < 6) {
      const tb = pick(TABLES), a = rand(0, Math.PI * 2), e = { x: tb.x + Math.cos(a) * 66, y: tb.y + Math.sin(a) * 66 };
      collide(e, 8); Host.jamuns.push({ id: Host.jid++, x: e.x, y: e.y });
    }
  }
}

function scatter(p, n, dirx = 0, diry = 0, spread = 70) {
  n = Math.min(n, p.carry); p.carry -= n; p.stats.lost += n;
  for (let i = 0; i < n; i++) {
    const a = Math.atan2(diry, dirx) + rand(-1.3, 1.3), d = rand(40, spread + 30);
    const e = { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d }; collide(e, 8);
    Host.jamuns.push({ id: Host.jid++, x: e.x, y: e.y, blk: p.id, blkT: now() + 0.9 });
  }
  return n;
}

function hPlayer(p, t, dt) {
  const ev = Host.ev;
  // bots move themselves; humans report positions
  if (p.bot) hBot(p, t, dt);
  if (p.st === 1) {
    const a = Host.aunties[p.aunty];
    p.confT -= dt;
    if (p.confT <= 0 && p.carry > 0) { p.confT = 1.15; p.carry--; p.stats.lost++; if (a) { a.ate++; } hFx('conf', p.id, ri(0, CONFISCATE.length - 1)); }
    if (a && p.confT <= 0 && p.carry === 0) p.confT = 1.15;
    if (p.mash >= p.need || !a) {
      p.st = 0; p.immune = t + 1.6; p.aunty = -1;
      if (a) { a.st = 4; a.timer = 2.0; a.tgt = null; }
      hFx('esc', p.id, ri(0, EXCUSES.length - 1));
    }
    return;
  }
  // pickups
  if (p.carry < MAX_CARRY) {
    for (let i = Host.jamuns.length - 1; i >= 0; i--) {
      const j = Host.jamuns[i];
      if (j.blk === p.id && t < j.blkT) continue;
      if (hyp(j.x - p.x, j.y - p.y) < PICK) {
        Host.jamuns.splice(i, 1); p.carry++; hFx('pick', p.id);
        if (p.carry >= MAX_CARRY) break;
      }
    }
  }
  // eat at a hideout: one jamun at a time, and you have to stay put-ish
  let inHide = -1;
  for (let h = 0; h < HIDE.length; h++) if (hyp(HIDE[h].x - p.x, HIDE[h].y - p.y) < HIDE_R) { inHide = h; break; }
  if (inHide >= 0 && p.carry > 0) {
    p.lastHide = inHide; p.eatT += dt;
    if (p.eatT >= EAT_T) { p.eatT -= EAT_T; p.carry--; p.score++; p.eatN++; hFx('eat', p.id); }
    if (p.carry === 0) hFlushEat(p);
  } else { hFlushEat(p); p.eatT = 0; }
  hDrink(p, t, dt);
  // baraat horse
  if (ev && ev.k === 'baraat' && ev.hx > -200 && p.horseHit !== ev.t0) {
    if (Math.abs(p.y - ev.y) < 58 && Math.abs(p.x - ev.hx) < 80) {
      p.horseHit = ev.t0; p.stats.horse++;
      const dir = p.y < ev.y ? -1 : 1;
      knock(p, 380, dir * 820);
      scatter(p, p.carry, 1, dir * 0.5, 140);
      hFx('horse', p.id);
    }
  }
}

function hDrink(p, t, dt) {
  if (!Host.mintReady || t < p.dizzyUntil || Host.phase !== 'play' || hyp(MINT.x - p.x, MINT.y - p.y) > MINT_R) { p.drinkT = 0; return; }
  if (p.drinkT === 0) hFx('sip', p.id);
  p.drinkT += dt;
  // an aunty who sees you sipping calls your mummy
  for (let i = 0; i < Host.aunties.length; i++) {
    const a = Host.aunties[i];
    if (a.kind === 'r' || !(a.st === 0 || a.st === 1 || a.st === 2 || a.st === 5)) continue;
    const [cr, ch] = coneOf(a.kind), dx = p.x - a.x, dy = p.y - a.y, d = hyp(dx, dy);
    if (d < 90 || (d < cr && Math.abs(angDiff(Math.atan2(dy, dx), a.dir)) < ch)) {
      const lost = Math.min(REPORT_LOSS, p.score);
      p.score -= lost; p.drinkT = 0; p.stats.reported++;
      Host.mintReady = false; Host.mintAt = t + MINT_REFILL;
      a.st = 2; a.tgt = p.id; a.timer = 5;
      hFx('report', p.id, i, lost);
      return;
    }
  }
  if (p.drinkT >= DRINK_T) {
    p.drinkT = 0; p.score += MINT_PTS; p.dizzyUntil = t + DIZZY_T; p.stats.drinks++;
    Host.mintReady = false; Host.mintAt = t + MINT_REFILL;
    // all eyes on you
    for (const a of Host.aunties) { if (a.kind === 'r' || a.st === 3 || a.st === 7 || a.st === 8) continue; a.st = 5; a.tgt = p.id; a.timer = 4.5; }
    hFx('drink', p.id);
  }
}

function hFlushEat(p) { if (p.eatN > 0) hFx('bank', p.id, p.eatN, p.lastHide); p.eatN = 0; }

function knock(p, vx, vy) {
  p.kbSeq++; p.kbx = vx; p.kby = vy;
  if (p.bot) { p.bvx += vx; p.bvy += vy; }
}

function hInput(id, pk) {
  const p = Host.players.get(id);
  if (!p) return;
  const t = now(); p.lastSeen = t;
  if (pk.x != null && p.st !== 1 && (Host.phase === 'play' || Host.phase === 'count')) {
    const e = { x: +pk.x || 0, y: +pk.y || 0 }; collide(e, PR); p.x = e.x; p.y = e.y; p.f = +pk.f || 0;
  }
  if (pk.ms > p.ms0) { if (p.st === 1) p.mash += Math.min(6, pk.ms - p.ms0); p.ms0 = pk.ms; }
  if (pk.ss > p.ss0) { p.ss0 = pk.ss; if (p.st !== 1 && Host.phase === 'play') hShove(p, t); }
  if (pk.ns > p.ns0) { p.ns0 = pk.ns; if (Host.phase === 'play') hSnitch(p, t); }
}

function hShove(p, t) {
  if (t - p.lastShove < SHOVE_CD) return;
  p.lastShove = t;
  let best = null, bd = 66;
  for (const o of Host.players.values()) {
    if (o === p || o.st === 1) continue;
    const d = hyp(o.x - p.x, o.y - p.y); if (d < bd) { bd = d; best = o; }
  }
  hFx('swing', p.id);
  if (!best) return;
  const nx = (best.x - p.x) / (bd || 1), ny = (best.y - p.y) / (bd || 1);
  knock(best, nx * 560, ny * 560);
  const lost = scatter(best, 2, nx, ny);
  p.stats.shoves++;
  hFx('shove', p.id, best.id, lost);
}

function hSnitch(p, t) {
  if (t - p.lastSnitch < SNITCH_CD) return;
  let tgt = null;
  for (const o of Host.players.values()) {
    if (o === p || o.st === 1) continue;
    if (!tgt || o.carry > tgt.carry || (o.carry === tgt.carry && hyp(o.x - p.x, o.y - p.y) < hyp(tgt.x - p.x, tgt.y - p.y))) tgt = o;
  }
  if (!tgt) return;
  let ai = -1, ad = 1e9;
  Host.aunties.forEach((a, i) => { if (a.st === 3 || a.st === 7 || a.st === 8) return; const d = hyp(a.x - tgt.x, a.y - tgt.y); if (d < ad) { ad = d; ai = i; } });
  p.lastSnitch = t; p.stats.snitches++;
  if (ai >= 0) { const a = Host.aunties[ai]; a.st = 5; a.tgt = tgt.id; a.timer = 6.5; }
  hFx('snitch', p.id, tgt.id, ai);
}

function auntySpeed(a) { return a.kind === 'r' ? 224 : a.kind === 'm' ? 188 * Host.late : A_CHASE * Host.late; }

function moveTo(a, x, y, sp, dt, r) {
  const dx = x - a.x, dy = y - a.y, d = hyp(dx, dy);
  if (d < 2) return d;
  let vx = dx / d, vy = dy / d;
  // steer around tables in the way
  for (const tb of TABLES) {
    const tx = tb.x - a.x, ty = tb.y - a.y, td = hyp(tx, ty);
    if (td > 1 && td < tb.r + r + 45 && (tx * vx + ty * vy) / td > 0.5 && td < d + tb.r) {
      // table is ahead: slide to the side away from it
      const s = (tx * vy - ty * vx) > 0 ? 1 : -1;
      const nx = vx - vy * s * 0.9, ny = vy + vx * s * 0.9, n = hyp(nx, ny);
      vx = nx / n; vy = ny / n;
    }
  }
  a.x += vx * Math.min(sp * dt, d); a.y += vy * Math.min(sp * dt, d);
  collide(a, r);
  a.dir = Math.atan2(vy, vx);
  return d;
}

function hAunty(a, i, t, dt) {
  const r = auntyR(a.kind);
  const ev = Host.ev;
  const pl = (id) => Host.players.get(id);
  if (a.st === 3) {
    const p = pl(a.tgt);
    if (!p || p.st !== 1) { a.st = 4; a.timer = 2.6; a.tgt = null; return; }
    a.lineT -= dt; if (a.lineT <= 0) { a.lineT = 3.2; a.line = ri(0, QUESTIONS.length - 1); }
    a.dir = Math.atan2(p.y - a.y, p.x - a.x);
    return;
  }
  if (ev && ev.k === 'photo' && a.kind !== 'r') {
    const s = { x: i % 2 ? 1290 : 710, y: 230 + Math.floor(i / 2) * 40 };
    a.st = 8; moveTo(a, s.x, s.y, 240, dt, r); if (ev && now() - ev.t0 > PHOTO_FLASH - 0.6) a.dir = Math.PI / 2; return;
  }
  if (ev && ev.k === 'buffet' && a.kind !== 'r' && a.st !== 5) {
    a.st = 6; const s = { x: BUFFET_PT.x + 40 + (i % 3) * 36, y: BUFFET_PT.y - 120 + i * 50 };
    if (moveTo(a, s.x, s.y, 150, dt, r) < 6) a.dir = Math.PI; return;
  }
  if (a.st === 6 || a.st === 8) { a.st = 4; a.timer = 0.6; }

  const catchR = r + PR + 5;
  if (a.kind === 'r') {
    a.life -= dt;
    if (a.life <= 0) { a.st = 7; }
    if (a.st === 7) { if (moveTo(a, ENTRANCE.x, H + 10, 170, dt, r) < 40 || a.y > H - WALL - r - 2) a.gone = true; return; }
    // hunt the leader
    let lead = null;
    for (const p of Host.players.values()) { if (p.st === 1 || t < p.immune) continue; if (!lead || p.score + p.carry * 0.5 > lead.score + lead.carry * 0.5) lead = p; }
    if (!lead) { moveTo(a, 1000, 600, 90, dt, r); return; }
    a.st = 5; a.tgt = lead.id;
    const d = moveTo(a, lead.x, lead.y, auntySpeed(a), dt, r);
    if (d < catchR) hCatch(lead, a, i, t);
    return;
  }

  if (a.st === 1) { // spotted
    const p = pl(a.tgt);
    if (!p || p.st === 1) { a.st = 0; return; }
    a.dir = Math.atan2(p.y - a.y, p.x - a.x); a.timer -= dt;
    if (a.timer <= 0) { a.st = 2; a.timer = a.kind === 'm' ? 3.0 : 5.0; }
    return;
  }
  if (a.st === 2 || a.st === 5) {
    const p = pl(a.tgt);
    if (!p || p.st === 1 || t < p.immune) { a.st = 4; a.timer = 1.2; a.tgt = null; return; }
    const d = moveTo(a, p.x, p.y, auntySpeed(a) * (a.st === 5 ? 1.06 : 1), dt, r);
    a.timer -= dt;
    if (d < catchR) { hCatch(p, a, i, t); return; }
    if (a.timer <= 0 || (a.st === 2 && d > A_RANGE * 1.7)) { a.st = 4; a.timer = 1.6; a.tgt = null; }
    return;
  }
  // patrol / cool
  if (a.st === 4) { a.timer -= dt; if (a.timer <= 0) a.st = 0; }
  if (a.kind === 'm') {
    // Bade Mama goes back to his post and sweeps the counter like a lighthouse
    if (hyp(M_POST.x - a.x, M_POST.y - a.y) > 6) moveTo(a, M_POST.x, M_POST.y, 130, dt, r);
    else { a.sw = (a.sw || 0) + dt * 1.15 * (Host.late > 1 ? 1.3 : 1); a.dir = M_BASE + Math.sin(a.sw) * M_SWEEP; }
  } else if (a.look > 0) { a.look -= dt; a.dir += dt * 1.6 * (a.lookDir || 1); }
  else {
    if (!a.wp || hyp(a.wp.x - a.x, a.wp.y - a.y) < 10) {
      const w = pick(WAYPOINTS); a.wp = { x: w[0] + rand(-30, 30), y: w[1] + rand(-30, 30) };
      if (Math.random() < 0.45) { a.look = rand(0.8, 1.8); a.lookDir = Math.random() < 0.5 ? -1 : 1; }
    }
    const ox = a.x, oy = a.y; moveTo(a, a.wp.x, a.wp.y, A_PATROL, dt, r);
    if (hyp(a.x - ox, a.y - oy) < A_PATROL * dt * 0.2) { a.stuck = (a.stuck || 0) + dt; if (a.stuck > 1) { a.wp = null; a.stuck = 0; } } else a.stuck = 0;
  }
  if (a.st === 0) {
    const [cr, ch] = coneOf(a.kind);
    const range = ev && ev.k === 'power' ? cr * 0.85 : cr;
    for (const p of Host.players.values()) {
      if (p.st === 1 || t < p.immune) continue;
      const dx = p.x - a.x, dy = p.y - a.y, d = hyp(dx, dy);
      // a loaded plate clinks: aunties hear you from further away. Bade Mama is half deaf from the DJ.
      const hear = a.kind === 'm' ? 38 : p.carry > 0 ? 84 : 44;
      if (d < hear || (d < range && Math.abs(angDiff(Math.atan2(dy, dx), a.dir)) < ch)) {
        a.st = 1; a.tgt = p.id; a.timer = 0.26; a.look = 0; hFx('spot', i, p.id); break;
      }
    }
  }
}

function hCatch(p, a, ai, t) {
  hFlushEat(p); p.eatT = 0; p.drinkT = 0;
  p.st = 1; p.aunty = ai; p.need = Math.min(26, 9 + Math.round(p.carry * 1.6) + (a.kind === 'r' ? 6 : a.kind === 'm' ? 3 : 0) + (t < p.dizzyUntil ? 4 : 0)); p.mash = 0; p.confT = 1.1;
  p.kbx = 0; p.kby = 0; p.stats.caught++;
  a.st = 3; a.tgt = p.id; a.line = ri(0, QUESTIONS.length - 1); a.lineT = 3.2;
  hFx('catch', p.id, ai, a.line);
}

function hEvents(t, tl, dt) {
  const ev = Host.ev;
  if (ev) {
    const e = t - ev.t0;
    if (ev.k === 'baraat') {
      if (e > 1.7) ev.hx = -180 + (e - 1.7) * 900;
    }
    if (e > EVENTS[ev.k].dur) {
      Host.ev = null;
    }
  }
  if (!Host.ev && Host.evQueue.length && tl <= Host.evQueue[0].at) {
    const k = Host.evQueue.shift().k;
    const nev = { k, t0: t, y: 0, hx: -400 };
    if (k === 'baraat') {
      // pick the lane with the most cousins in it, for maximum comedy
      let bestY = 600, bestN = -1;
      for (let y = 280; y <= 1140; y += 40) {
        if (y > 440 && y < 470) continue;
        let n = 0; for (const p of Host.players.values()) if (Math.abs(p.y - y) < 80) n++;
        n += Math.random() * 0.8;
        if (n > bestN) { bestN = n; bestY = y; }
      }
      nev.y = bestY;
    }
    if (k === 'dj') {
      for (let i = 0; i < 11; i++) Host.jamuns.push({ id: Host.jid++, x: rand(DANCE.x + 30, DANCE.x + DANCE.w - 30), y: rand(DANCE.y + 30, DANCE.y + DANCE.h - 60) });
    }
    if (k === 'rishta') {
      const a = mkAunty(ENTRANCE.x, H - WALL - 34, 'Rishta Aunty', '#7b2cbf', 'r'); a.life = EVENTS.rishta.dur; Host.aunties.push(a);
    }
    Host.ev = nev;
    hFx('event', k);
  }
}

function hEnd() {
  Host.phase = 'end';
  const ps = [...Host.players.values()];
  const rank = ps.slice().sort((a, b) => b.score - a.score).map((p) => ({ id: p.id, n: p.name, c: p.color, a: p.acc, s: p.score }));
  const awards = [];
  const top = (key) => ps.slice().sort((a, b) => b.stats[key] - a.stats[key])[0];
  if (rank[0] && rank[0].s > 0) awards.push({ k: 'Sharma ji ka Beta', n: rank[0].n, d: `Ate ${rank[0].s} jamuns. Mummy is finally proud.` });
  let p = top('caught'); if (p && p.stats.caught > 0) awards.push({ k: 'Aunty ki Favourite', n: p.name, d: `Got cornered ${p.stats.caught} times. Now has 3 rishtas pending.` });
  p = top('snitches'); if (p && p.stats.snitches > 0) awards.push({ k: 'Gaddaar of the Year', n: p.name, d: `Snitched ${p.stats.snitches} times. Will not be invited to the next shaadi.` });
  p = top('shoves'); if (p && p.stats.shoves > 0) awards.push({ k: 'Dhakka Master', n: p.name, d: `${p.stats.shoves} cousin${p.stats.shoves > 1 ? 's' : ''} shoved into the dal makhani.` });
  p = top('horse'); if (p && p.stats.horse > 0) awards.push({ k: 'Ghodi se Takkar', n: p.name, d: `Run over by the baraat ${p.stats.horse} time${p.stats.horse > 1 ? 's' : ''}.` });
  p = top('drinks'); if (p && p.stats.drinks > 0) awards.push({ k: 'Minty Mood', n: p.name, d: `Drank ${p.stats.drinks} Minty Jamun${p.stats.drinks > 1 ? 's' : ''}. Saw two Bade Mamas.` });
  p = top('reported'); if (p && p.stats.reported > 0) awards.push({ k: 'Mummy ko Pata Hai', n: p.name, d: `Reported to mummy ${p.stats.reported} time${p.stats.reported > 1 ? 's' : ''}. Grounded till Diwali.` });
  const last = rank[rank.length - 1];
  if (rank.length > 1 && last) awards.push({ k: 'Diet pe Hai', n: last.n, d: `${last.s} jamun${last.s === 1 ? '' : 's'}. Very disciplined. Very sad.` });
  const auntyAte = Host.aunties.reduce((s, a) => s + a.ate, 0);
  Host.results = { rank, awards, auntyAte };
  Host.nextLobby = 0;
  net.sendMain({ t: 'end', res: Host.results });
  showResults(Host.results);
  logPlay({
    room: roomCode,
    player_count: ps.length,
    winner: rank[0] && rank[0].s > 0 ? rank[0].n : null,
    players: ps.slice().sort((a, b) => b.score - a.score).map((q) => ({ name: q.name, score: q.score, bot: q.bot })),
  });
}

function hBackToLobby() {
  Host.phase = 'lobby'; Host.aunties = []; Host.jamuns = []; Host.ev = null; Host.nextLobby = 0;
  net.sendMain({ t: 'l', ph: 'lobby', r: hRoster(), rv: Host.rosterV, host: me.id });
  showLobby();
}

// ---------------------------------------------------------------- bots
function hBot(p, t, dt) {
  const ev = Host.ev;
  if (p.st === 1) { p.mashT -= dt; if (p.mashT <= 0) { p.mashT = rand(0.12, 0.3); p.mash++; } return; }
  if (Host.phase !== 'play') return;
  let gx = p.x, gy = p.y, sp = carrySpeed(p.carry) * 0.9 * (t < p.dizzyUntil ? 0.3 : 1);
  if (ev && ev.k === 'photo' && t - ev.t0 < PHOTO_FLASH) {
    const idx = [...Host.players.keys()].indexOf(p.id); const s = photoSpot(idx); gx = s.x; gy = s.y; sp = 270;
  } else {
    p.think -= dt;
    if (p.think <= 0 || !p.goal) {
      p.think = rand(0.25, 0.5);
      const tl = ROUND - (t - Host.tPlay);
      const inH = HIDE.some((h) => hyp(h.x - p.x, h.y - p.y) < HIDE_R - 14);
      if (p.carry > 0 && inH) { p.goal = { x: p.x, y: p.y }; }
      else if (Host.mintReady && t >= p.dizzyUntil && (p.drinkT > 0 || (p.carry === 0 && Math.random() < 0.012))) { p.goal = { x: MINT.x + 8, y: MINT.y }; }
      else if (p.carry >= p.want || (p.carry > 0 && tl < 12) || p.carry >= MAX_CARRY) {
        let best = HIDE[0], bd = 1e9; for (const h of HIDE) { const d = hyp(h.x - p.x, h.y - p.y); if (d < bd) { bd = d; best = h; } }
        p.goal = { x: best.x, y: best.y };
      } else {
        let best = null, bd = 1e9;
        for (const j of Host.jamuns) { const d = hyp(j.x - p.x, j.y - p.y) + (inDance(j.x, j.y) ? 120 : 0); if (d < bd) { bd = d; best = j; } }
        p.goal = best ? { x: best.x - (best.slot != null ? 24 : 0), y: best.y } : { x: 1000, y: 650 };
      }
      if (p.carry === 0 && Math.random() < 0.1) p.want = ri(3, 6);
    }
    gx = p.goal.x; gy = p.goal.y;
    // avoid aunty cones
    for (const a of Host.aunties) {
      const dx = p.x - a.x, dy = p.y - a.y, d = hyp(dx, dy);
      if (d < 240 && (a.st === 2 || a.st === 5 || Math.abs(angDiff(Math.atan2(dy, dx), a.dir)) < 0.9)) {
        const k = (240 - d) / 240 * 2.2; gx = p.x + (dx / d) * 200 * k + (gx - p.x) * 0.4; gy = p.y + (dy / d) * 200 * k + (gy - p.y) * 0.4;
      }
    }
    // occasional sabotage
    for (const o of Host.players.values()) {
      if (o !== p && o.carry >= 2 && hyp(o.x - p.x, o.y - p.y) < 58 && Math.random() < dt * 1.4) hShove(p, t);
    }
    if (Math.random() < dt * 0.02) hSnitch(p, t);
  }
  let dx = gx - p.x, dy = gy - p.y; const d = hyp(dx, dy);
  if (d > 4) { dx /= d; dy /= d; } else { dx = 0; dy = 0; }
  if (ev && ev.k === 'dj' && inDance(p.x, p.y)) { dx += Math.sin(t * 7 + p.x) * 0.9; dy += Math.cos(t * 5) * 0.9; }
  p.x += (dx * sp + p.bvx) * dt; p.y += (dy * sp + p.bvy) * dt;
  const dec = Math.exp(-5 * dt); p.bvx *= dec; p.bvy *= dec;
  collide(p, PR);
  if (dx || dy) p.f = Math.atan2(dy, dx);
  // unstick
  if (hyp(p.x - p.lx, p.y - p.ly) < 20 * dt && d > 20) { p.stuckT += dt; if (p.stuckT > 0.7) { p.goal = { x: p.x + rand(-160, 160), y: p.y + rand(-160, 160) }; p.think = 0.8; p.stuckT = 0; } } else p.stuckT = 0;
  p.lx = p.x; p.ly = p.y;
}

// ================================================================ CLIENT STATE
// one identity per tab, so two tabs in the same browser are two different cousins
let _sid = null; try { _sid = sessionStorage.getItem('sh_id'); } catch (e) {}
const me = { id: _sid || uid(), name: '', face: null };
const FACE_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
function validFace(d) { return typeof d === 'string' && d.length < 16000 && FACE_RE.test(d); }
try { const f = localStorage.getItem('sh_face'); if (validFace(f)) me.face = f; } catch (e) {}
// a cousin's selfie, shown on their avatar
function setFace(id, d) {
  if (!d) { delete V.faces[id]; delete V.faceImg[id]; }
  else {
    if (V.faces[id] === d) return;
    V.faces[id] = d;
    const im = new Image();
    im.onload = () => { lastLobbyHtml = ''; lastBoard = ''; if (screen === 'lobby') renderLobby(); };
    im.src = d; V.faceImg[id] = im;
  }
  lastLobbyHtml = ''; lastBoard = '';
  if (screen === 'lobby') renderLobby();
}
function faceOf(id) { const im = V.faceImg[id]; return im && im.complete && im.naturalWidth ? im : null; }
try { sessionStorage.setItem('sh_id', me.id); } catch (e) {}
let net = null, isHost = false, roomCode = '', screen = 'title';

const V = { // what this client sees
  ph: 'lobby', tm: ROUND, cd: 0, ev: null, evStart: 0, roster: {}, rv: 0,
  players: {}, aunties: [], jamuns: [], lastFx: 0, lastSnapAt: 0, bubbles: {}, photo: null, flashA: 0,
  shake: 0, popups: [], jBirth: new Map(), faces: {}, faceImg: {},
};
const L = { // my local avatar
  x: ENTRANCE.x, y: ENTRANCE.y - 40, f: -Math.PI / 2, kbx: 0, kby: 0, vx: 0, vy: 0, lastKb: -1, init: false,
  ms: 0, ss: 0, ns: 0, shoveCd: 0, snitchCd: 0, sentAt: 0, lastSent: '', moving: false, walkT: 0,
};

function onStart() {
  L.init = false; L.lastKb = -1; V.lastFx = 0; V.photo = null; V.ev = null; V.bubbles = {}; V.aunties = []; V.jamuns = [];
  hudFeedClear();
  showGame();
}

function applySnapshot(s, local) {
  V.lastSnapAt = now();
  if (s.r) { V.roster = s.r; V.rv = s.rv; }
  if (s.ph === 'lobby') return;
  if (screen !== 'game' && (s.ph === 'play' || s.ph === 'count')) { onStart(); }
  V.ph = s.ph; V.tm = s.tm; V.cd = s.cd; V.mint = s.mt;
  // events
  const prevK = V.ev && V.ev.k;
  V.ev = s.ev;
  if (s.ev && (!prevK || prevK !== s.ev.k)) V.evStart = now() - s.ev.e;
  // players
  const seen = new Set();
  for (const a of s.P) {
    const [id, x, y, carry, score, st, kbSeq, kbx, kby, need, mash, imm, f, ai, dz, dr] = a;
    seen.add(id);
    let p = V.players[id];
    if (!p) p = V.players[id] = { id, x, y, tx: x, ty: y, f: f / 100, walk: Math.random() * 6, carry: 0, wob: 0 };
    p.tx = x; p.ty = y; p.carry = carry; p.score = score; p.st = st; p.need = need; p.mash = mash; p.imm = imm; p.tf = f / 100; p.ai = ai; p.dz = dz; p.dr = dr;
    if (id === me.id) {
      if (!L.init) { L.x = x; L.y = y; L.init = true; }
      if (st === 1) { L.x = x; L.y = y; L.kbx = 0; L.kby = 0; }
      if (L.lastKb < 0) L.lastKb = kbSeq;
      else if (kbSeq > L.lastKb) { L.lastKb = kbSeq; L.kbx = kbx; L.kby = kby; V.shake = 0.35; }
    }
  }
  for (const id in V.players) if (!seen.has(id)) delete V.players[id];
  // aunties
  V.aunties = s.A.map((a, i) => {
    const prev = V.aunties[i];
    const kind = a[4] === 1 ? 'r' : a[4] === 2 ? 'm' : 'n';
    const o = { tx: a[0], ty: a[1], tdir: a[2] / 100, st: a[3], kind, ate: a[5], line: a[6], name: kind === 'r' ? 'Rishta Aunty' : kind === 'm' ? 'Bade Mama' : AUNTY_NAMES[a[7]], color: kind === 'r' ? '#7b2cbf' : kind === 'm' ? '#f1e2c2' : SAREE[a[8]] };
    if (prev && prev.kind === o.kind) { o.x = prev.x; o.y = prev.y; o.dir = prev.dir; o.bob = prev.bob; o.walk = prev.walk; o.stT = prev.st === o.st ? prev.stT : now(); }
    else { o.x = o.tx; o.y = o.ty; o.dir = o.tdir; o.bob = Math.random() * 6; o.walk = 0; o.stT = now(); }
    if (local) { o.x = o.tx; o.y = o.ty; o.dir = o.tdir; }
    return o;
  });
  // jamuns
  // remember when each jamun first appeared so it can pop in
  const prevB = V.jBirth, nb = new Map(), tN = now(), J = [];
  for (let i = 0; i < s.J.length; i += 2) {
    const key = s.J[i] * 4096 + s.J[i + 1], b = prevB.get(key), birth = b != null ? b : tN;
    nb.set(key, birth); J.push({ x: s.J[i], y: s.J[i + 1], b: birth });
  }
  V.jBirth = nb; V.jamuns = J;
  // fx
  for (const f of s.fx) { if (f[0] > V.lastFx) { V.lastFx = f[0]; handleFx(f.slice(1)); } }
}

function nameOf(id) { return (V.roster[id] && V.roster[id].n) || 'Someone'; }
function bubble(id, text, dur = 2.2, kind = 'me') { V.bubbles[id] = { text, until: now() + dur, dur, kind }; }

function handleFx(d) {
  const [type, a, b, c] = d;
  const mine = a === me.id, onMe = b === me.id;
  switch (type) {
    case 'pick': if (mine) Snd.pick(); fxAt(a, 'pick'); break;
    case 'eat': {
      const p = V.players[a]; if (p) p.lastEat = now();
      fxAt(a, 'eat');
      if (mine) { Snd.chomp(); popup('+1', L.x + rand(-10, 10), L.y - 44); }
      break;
    }
    case 'bank': {
      bubble(a, pick(BANK_LINES), 1.4);
      fxAt(a, 'bank');
      if (mine) Snd.bank();
      feed(`<b>${esc(nameOf(a))}</b> ate ${b} at ${esc((HIDE[c] || HIDE[0]).name)}`);
      break;
    }
    case 'sip': bubble(a, pick(['Bas ek sip…', 'Sirf taste kar raha hoon', 'Ye toh jaljeera hai na?']), 1.2); if (mine) Snd.tone(520, 0.12, 'sine', 0.12, 260); break;
    case 'drink': {
      fxAt(a, 'mint'); bubble(a, pick(['Sab ghoom raha hai…', 'Main bilkul theek hoon', 'Mujhe do Bade Mama dikh rahe hain']), 2.4);
      feed(`<b>${esc(nameOf(a))}</b> drank a Minty Jamun. +${MINT_PTS}, and the room is spinning.`);
      if (mine) { showBanner('Minty Jamun!', `+${MINT_PTS}. You are dizzy and every aunty is coming for you.`); popup(`+${MINT_PTS}`, L.x, L.y - 50); Snd.sting(); V.shake = 0.4; }
      break;
    }
    case 'report': {
      const an = (V.aunties[b] && V.aunties[b].name) || 'An aunty';
      feed(`<b>${esc(an)}</b> saw <b>${esc(nameOf(a))}</b> drinking. Mummy has been informed.${c ? ` −${c}` : ''}`);
      bubble(a, 'Aunty please mummy ko mat batana!', 2.2);
      if (mine) { showBanner('Mummy ko pata chal gaya!', `${an} called your mummy.${c ? ` You lost ${c} from your score.` : ''}`); Voice.say('Ruko, main abhi tumhari mummy ko phone karti hoon!', 'aunty'); Snd.caught(); V.shake = 0.3; }
      break;
    }
    case 'late': {
      showBanner('Chai break khatam!', 'Last minute. Aunties walk faster. Bade Mama sweeps faster.');
      Snd.sting();
      break;
    }
    case 'swing': if (mine) Snd.mash(); break;
    case 'shove': {
      if (mine || onMe) Snd.shove();
      fxAt(b, 'hit');
      bubble(b, c ? 'OYE!' : 'Oye!', 1.2);
      if (c) feed(`<b>${esc(nameOf(a))}</b> shoved <b>${esc(nameOf(b))}</b> — ${c} jamun${c > 1 ? 's' : ''} on the floor`);
      break;
    }
    case 'snitch': {
      bubble(a, 'AUNTY! YE RAHA!', 2);
      if (onMe) { Snd.snitch(); Voice.say('Kahaan hai woh?', 'aunty'); }
      else if (mine) Snd.snitch();
      feed(`<b>${esc(nameOf(a))}</b> snitched on <b>${esc(nameOf(b))}</b>. Gaddaar.`);
      break;
    }
    case 'spot': if (b === me.id) { Snd.tone(1200, 0.08, 'square', 0.08); Snd.tone(1500, 0.1, 'square', 0.08, null, 0.09); } break;
    case 'catch': {
      if (mine) { Snd.caught(); Voice.say(QUESTIONS[c], 'aunty'); V.shake = 0.3; }
      fxAt(a, 'caught');
      feed(`<b>${esc((V.aunties[b] && V.aunties[b].name) || 'An aunty')}</b> caught <b>${esc(nameOf(a))}</b>`);
      break;
    }
    case 'conf': bubble('conf-' + a, CONFISCATE[b], 1.6, 'aunty'); if (mine) Snd.tone(300, 0.15, 'sine', 0.2, 180); break;
    case 'esc': bubble(a, EXCUSES[b], 2.2); if (mine) { Snd.escape(); Voice.say(EXCUSES[b], 'me'); } break;
    case 'horse': {
      bubble(a, 'AAAAA!', 1.5);
      if (mine) { Snd.shove(); V.shake = 0.6; }
      fxAt(a, 'hit');
      feed(`<b>${esc(nameOf(a))}</b> got run over by the baraat`);
      break;
    }
    case 'event': {
      const E = EVENTS[a];
      showBanner(E.title, E.sub);
      Snd.sting();
      Voice.say(E.title.replace('!', ''), 'mc');
      break;
    }
    case 'join': feed(`<b>${esc(nameOf(a))}</b> arrived at the shaadi`); break;
    case 'left': feed(`<b>${esc(b)}</b> left. Probably went home with the leftovers.`); break;
  }
}

// ---------------------------------------------------------------- input
const keys = {};
const touchVec = { x: 0, y: 0, on: false };
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  keys[e.code] = true;
  if (screen === 'game') {
    if (e.code === 'Space') { e.preventDefault(); actPrimary(); }
    if (e.code === 'KeyE' || e.code === 'KeyQ') { actSnitch(); }
    if (/^(Arrow|Key[WASD])/.test(e.code)) { e.preventDefault(); $('#keysHint').classList.add('gone'); }
  }
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

function myView() { return V.players[me.id]; }
function actPrimary() {
  Snd.init();
  const mp = myView();
  if (mp && mp.st === 1) { L.ms++; Snd.mash(); pulseMash(); return; }
  if (V.ph !== 'play' || L.shoveCd > 0) return;
  L.shoveCd = SHOVE_CD; L.ss++;
}
function actSnitch() {
  Snd.init();
  if (V.ph !== 'play' || L.snitchCd > 0) return;
  L.snitchCd = SNITCH_CD; L.ns++;
}

function inputVec() {
  let x = 0, y = 0;
  if (keys.KeyA || keys.ArrowLeft) x -= 1;
  if (keys.KeyD || keys.ArrowRight) x += 1;
  if (keys.KeyW || keys.ArrowUp) y -= 1;
  if (keys.KeyS || keys.ArrowDown) y += 1;
  if (touchVec.on) { x = touchVec.x; y = touchVec.y; }
  const m = hyp(x, y); if (m > 1) { x /= m; y /= m; }
  return { x, y };
}

function localUpdate(dt) {
  L.shoveCd = Math.max(0, L.shoveCd - dt); L.snitchCd = Math.max(0, L.snitchCd - dt);
  const mp = myView();
  if (!mp || !L.init) return;
  const canMove = V.ph === 'play' && mp.st !== 1;
  let { x: ix, y: iy } = inputVec();
  const ev = V.ev, evE = ev ? now() - V.evStart : 0;
  let sp = carrySpeed(mp.carry || 0);
  if (ev && ev.k === 'photo' && evE < PHOTO_FLASH && mp.st !== 1) {
    const idx = Object.keys(V.roster).indexOf(me.id); const s = photoSpot(Math.max(0, idx));
    const dx = s.x - L.x, dy = s.y - L.y, d = hyp(dx, dy);
    if (d > 6) { ix = dx / d; iy = dy / d; sp = 280; } else { ix = 0; iy = 0; }
  } else if (ev && ev.k === 'dj' && inDance(L.x, L.y)) {
    ix = -ix + Math.sin(now() * 6) * 0.35; iy = -iy + Math.cos(now() * 4.3) * 0.35;
  }
  if (mp.dz) { const tt = now(); sp *= 0.3; ix += Math.sin(tt * 2.3) * 0.7; iy += Math.cos(tt * 1.7) * 0.7; }
  if (!canMove) { ix = 0; iy = 0; }
  L.x += (ix * sp + L.kbx) * dt; L.y += (iy * sp + L.kby) * dt;
  const dec = Math.exp(-5.5 * dt); L.kbx *= dec; L.kby *= dec;
  collide(L, PR);
  L.moving = hyp(ix, iy) > 0.1; L.vx = ix * sp; L.vy = iy * sp;
  if (L.moving) { L.f = Math.atan2(iy, ix); L.walkT += dt * 10; }
  // report
  const t = now();
  const pk = { t: 'p', id: me.id, x: Math.round(L.x), y: Math.round(L.y), f: Math.round(L.f * 100) / 100, ms: L.ms, ss: L.ss, ns: L.ns };
  if (isHost) { hInput(me.id, pk); return; }
  const sig = `${pk.x},${pk.y},${pk.ms},${pk.ss},${pk.ns}`;
  const due = sig !== L.lastSent ? 0.14 : 1.0;
  if (t - L.sentAt >= due) {
    if (net.sendIn(pk)) { L.sentAt = t; L.lastSent = sig; }
  }
}

// touch controls
(function setupTouch() {
  const zone = $('#stickZone'), stick = $('#stick'), knob = stick.querySelector('i');
  let tid = null, ox = 0, oy = 0;
  zone.addEventListener('touchstart', (e) => {
    Snd.init();
    if (tid !== null) return;
    const tc = e.changedTouches[0]; tid = tc.identifier; ox = tc.clientX; oy = tc.clientY;
    stick.style.left = ox + 'px'; stick.style.top = oy + 'px'; stick.classList.add('on'); knob.style.transform = '';
    touchVec.on = true; touchVec.x = 0; touchVec.y = 0; e.preventDefault();
  }, { passive: false });
  zone.addEventListener('touchmove', (e) => {
    for (const tc of e.changedTouches) {
      if (tc.identifier !== tid) continue;
      let dx = tc.clientX - ox, dy = tc.clientY - oy; const d = hyp(dx, dy), m = 50;
      if (d > m) { dx = dx / d * m; dy = dy / d * m; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      touchVec.x = dx / m; touchVec.y = dy / m;
    }
    e.preventDefault();
  }, { passive: false });
  const end = (e) => { for (const tc of e.changedTouches) if (tc.identifier === tid) { tid = null; touchVec.on = false; stick.classList.remove('on'); } };
  zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);
  const btn = (el, fn) => {
    el.addEventListener('touchstart', (e) => { e.preventDefault(); el.classList.add('down'); fn(); }, { passive: false });
    el.addEventListener('touchend', () => el.classList.remove('down'));
    el.addEventListener('click', fn);
  };
  btn($('#tShove'), actPrimary); btn($('#tSnitch'), actSnitch);
  if (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) document.body.classList.add('touchy');
})();

