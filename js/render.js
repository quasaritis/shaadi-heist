'use strict';
/* =====================================================================
   RENDERING — a night wedding: dim shamiana, chandelier pools, fairy
   lights, aunty phone torches. Everything is drawn in code.
   ===================================================================== */
const cv = $('#cv'), cx = cv.getContext('2d');
const COARSE = matchMedia('(pointer: coarse)').matches;
let DPR = 1, VW = 0, VH = 0, vignetteCv = null;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, COARSE ? 1.75 : 2);
  VW = innerWidth; VH = innerHeight;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
  vignetteCv = null;
}
addEventListener('resize', resize); resize();

const cam = { x: 1000, y: 650, z: 1, lx: 0, ly: 0 };
let staticLayer = null;
const SL = COARSE ? 1.1 : 1.5;   // static layer resolution
const MG = 90;                   // margin of tent drawn outside the hall
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- helpers
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const SKIN = ['#f2c69a', '#e0a676', '#c4844f', '#93603a'];
function skinOf(id) { return SKIN[hashStr(String(id)) % SKIN.length]; }
const _sh = new Map();
function sh(hex, amt) {
  const k = hex + amt; let v = _sh.get(k); if (v) return v;
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (amt < 0) { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; } else { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
  v = `rgb(${r | 0},${g | 0},${b | 0})`; _sh.set(k, v); return v;
}
function rgbOf(hex) { const n = parseInt(hex.slice(1), 16); return `${n >> 16},${(n >> 8) & 255},${n & 255}`; }
const easeOutBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

const SPR = new Map();
function sprite(key, w, h, draw, scale = 2) {
  let c = SPR.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale);
  const g = c.getContext('2d'); g.scale(scale, scale); draw(g, w, h); c.w = w; c.h = h; SPR.set(key, c); return c;
}
function glowSpr(rgb) {
  return sprite('g' + rgb, 64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.22, `rgba(${rgb},.6)`); gr.addColorStop(0.55, `rgba(${rgb},.16)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  }, 1);
}
function lightSpr(rgb) {
  return sprite('l' + rgb, 128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.3, `rgba(${rgb},.78)`); gr.addColorStop(0.62, `rgba(${rgb},.3)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }, 1);
}
function glow(g, x, y, r, rgb, a = 1) { g.globalAlpha = a; g.drawImage(glowSpr(rgb), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; }

function jamunSpr(r) {
  return sprite('j' + r, r * 3, r * 3, (g, w) => {
    const x = w / 2, y = w / 2;
    const pg = g.createRadialGradient(x + r * 0.2, y + r * 0.6, 0, x + r * 0.2, y + r * 0.6, r * 1.4);
    pg.addColorStop(0, 'rgba(200,110,30,.5)'); pg.addColorStop(1, 'rgba(200,110,30,0)');
    g.fillStyle = pg; g.beginPath(); g.ellipse(x + r * 0.2, y + r * 0.6, r * 1.45, r * 0.85, 0, 0, TAU); g.fill();
    const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    gr.addColorStop(0, '#b8652c'); gr.addColorStop(0.45, '#702b10'); gr.addColorStop(1, '#2a0a03');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,170,80,.4)'; g.lineWidth = r * 0.14; g.beginPath(); g.arc(x, y, r * 0.84, 0.4, Math.PI - 0.4); g.stroke();
    g.fillStyle = 'rgba(255,236,200,.85)'; g.beginPath(); g.ellipse(x - r * 0.36, y - r * 0.42, r * 0.32, r * 0.17, -0.65, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x - r * 0.52, y - r * 0.5, r * 0.08, 0, TAU); g.fill();
  }, 3);
}
function drawJamun(g, x, y, r = 7.5, s = 1) { const sp = jamunSpr(r); const w = sp.w * s; g.drawImage(sp, x - w / 2, y - w / 2, w, w); }

function plateSpr() {
  return sprite('plate', 46, 20, (g) => {
    g.fillStyle = 'rgba(10,0,4,.35)'; g.beginPath(); g.ellipse(23, 12, 21, 7, 0, 0, TAU); g.fill();
    const gr = g.createLinearGradient(0, 2, 0, 18); gr.addColorStop(0, '#f4f6fa'); gr.addColorStop(0.5, '#b9bfca'); gr.addColorStop(1, '#7c8290');
    g.fillStyle = gr; g.beginPath(); g.ellipse(23, 10, 21, 7.5, 0, 0, TAU); g.fill();
    g.fillStyle = '#d7dbe3'; g.beginPath(); g.ellipse(23, 9.5, 15, 4.8, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(23, 10, 20, 7, 0, Math.PI * 1.1, Math.PI * 1.6); g.stroke();
  }, 3);
}

// ---------------------------------------------------------------- characters
// a cousin, three-quarter top-down. s=1 is gameplay size (collision radius 18)
function drawCousin(g, x, y, o) {
  const s = o.s || 1, f = o.face == null ? Math.PI / 2 : o.face;
  const fx = Math.cos(f), fy = Math.sin(f), back = fy < -0.6;
  const mv = o.moving ? 1 : 0, w = o.walk || 0;
  const step = Math.sin(w) * mv, bob = Math.abs(Math.sin(w)) * 2.4 * mv;
  const col = o.c || '#ffc93c', skin = o.skin || SKIN[1];
  g.save(); g.translate(x, y); g.scale(s, s);
  if (!o.noShadow) { g.fillStyle = 'rgba(10,0,5,.42)'; g.beginPath(); g.ellipse(0, 15, 15 - bob * 0.8, 5.4, 0, 0, TAU); g.fill(); }
  g.fillStyle = '#2b150a';
  g.beginPath(); g.ellipse(-5.5, 13.5 + step * 2.6, 3.8, 2.7, 0, 0, TAU); g.ellipse(5.5, 13.5 - step * 2.6, 3.8, 2.7, 0, 0, TAU); g.fill();
  g.translate(0, -bob);
  if (o.squash) g.scale(1 + o.squash, 1 - o.squash);
  if (o.lean) g.rotate(o.lean);
  // kurta
  g.beginPath();
  g.moveTo(-9.5, -9); g.quadraticCurveTo(-13.5, -8.5, -14, -2); g.lineTo(-15.5, 11); g.quadraticCurveTo(-15.5, 14.5, -12, 14.5);
  g.lineTo(12, 14.5); g.quadraticCurveTo(15.5, 14.5, 15.5, 11); g.lineTo(14, -2); g.quadraticCurveTo(13.5, -8.5, 9.5, -9); g.closePath();
  const bg = g.createLinearGradient(-14, -10, 12, 15); bg.addColorStop(0, sh(col, 0.3)); bg.addColorStop(0.5, col); bg.addColorStop(1, sh(col, -0.35));
  g.fillStyle = bg; g.fill(); g.lineWidth = 1.7; g.strokeStyle = 'rgba(30,4,12,.72)'; g.stroke();
  g.fillStyle = 'rgba(255,212,105,.9)'; g.fillRect(-15, 10.6, 30, 2.3);
  if (!back) {
    g.strokeStyle = 'rgba(255,212,105,.95)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -8); g.lineTo(0, 7); g.stroke();
    g.fillStyle = '#fff0c2'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, -4 + i * 4, 1.15, 0, TAU); g.fill(); }
  }
  // hands
  const sw = step * 3.8;
  g.fillStyle = skin; g.strokeStyle = 'rgba(30,4,12,.6)'; g.lineWidth = 1.2;
  if (o.armsUp) { for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * 13, -14 + Math.sin(o.armsUp + sd) * 2, 3.7, 0, TAU); g.fill(); g.stroke(); } }
  else for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * 15.6, 4 + sd * sw, 3.7, 0, TAU); g.fill(); g.stroke(); }
  // head
  const hx = fx * 1.7, hy = -18.5 + (back ? 0 : fy * 0.6);
  if (o.faceImg) {
    // their actual face, in a little photo frame
    const R = 14;
    g.fillStyle = '#fff6e0'; g.beginPath(); g.arc(hx, hy, R + 1.8, 0, TAU); g.fill();
    g.save(); g.beginPath(); g.arc(hx, hy, R, 0, TAU); g.clip();
    g.drawImage(o.faceImg, hx - R, hy - R, R * 2, R * 2);
    if (back) { g.fillStyle = 'rgba(20,6,2,.3)'; g.fillRect(hx - R, hy - R, R * 2, R * 2); }
    g.restore();
    g.lineWidth = 1.6; g.strokeStyle = 'rgba(30,4,12,.75)'; g.beginPath(); g.arc(hx, hy, R + 1.8, 0, TAU); g.stroke();
    if (o.scared) { g.fillStyle = '#9fd8ff'; g.beginPath(); g.ellipse(hx + R + 2, hy - 6, 1.8, 3, 0, 0, TAU); g.fill(); }
    if (o.chew != null && Math.sin(o.chew) > 0) { g.fillStyle = '#7a2e10'; g.beginPath(); g.arc(hx + 4, hy + R - 1, 1.6, 0, TAU); g.arc(hx - 3, hy + R + 1, 1.2, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(255,236,190,.65)'; g.lineWidth = 1.3; g.beginPath(); g.arc(hx, hy, R + 0.4, Math.PI * 1.1, Math.PI * 1.5); g.stroke();
    g.restore(); return;
  }
  const acc = o.acc, longHair = acc === 'jhumke' || acc === 'clip';
  if (longHair) { g.fillStyle = '#1e0f07'; g.beginPath(); g.ellipse(hx, hy + 5, 11.6, 12.5, 0, 0, TAU); g.fill(); }
  const hg = g.createRadialGradient(hx - 3.5, hy - 4, 1, hx, hy, 12); hg.addColorStop(0, sh(skin, 0.16)); hg.addColorStop(1, sh(skin, -0.2));
  g.fillStyle = hg; g.beginPath(); g.arc(hx, hy, 11, 0, TAU); g.fill(); g.lineWidth = 1.7; g.strokeStyle = 'rgba(30,4,12,.72)'; g.stroke();
  // hair
  g.save(); g.beginPath(); g.arc(hx, hy, 11.2, 0, TAU); g.clip();
  g.fillStyle = '#1e0f07';
  if (back) { g.fillRect(hx - 12, hy - 12, 24, 20); }
  else if (acc !== 'pagdi') {
    g.beginPath(); g.moveTo(hx - 12, hy - 12); g.lineTo(hx + 12, hy - 12); g.lineTo(hx + 12, hy - 1);
    if (acc === 'shades' || acc === 'mooch') { for (let i = 0; i < 5; i++) g.lineTo(hx + 10 - i * 5 - 2.5, hy - 5.5 + (i % 2) * 2.6); g.lineTo(hx - 12, hy - 2); }
    else if (longHair) { g.quadraticCurveTo(hx + 5, hy - 9, hx, hy - 6.5); g.quadraticCurveTo(hx - 5, hy - 9, hx - 12, hy - 1); }
    else { g.quadraticCurveTo(hx + 2, hy - 8, hx - 4, hy - 5); g.quadraticCurveTo(hx - 9, hy - 4, hx - 12, hy - 2); }
    g.closePath(); g.fill();
  }
  g.restore();
  if (!back) cousinFace(g, hx, hy, fx, fy, o);
  // headwear + accessories
  if (acc === 'pagdi') {
    const pg = g.createLinearGradient(hx - 10, hy - 16, hx + 10, hy - 2); pg.addColorStop(0, '#ffb547'); pg.addColorStop(1, '#e0620e');
    g.fillStyle = pg; g.beginPath(); g.ellipse(hx, hy - 6.5, 12.4, 8.4, 0, Math.PI, 0); g.quadraticCurveTo(hx + 12, hy - 2, hx, hy - 3); g.quadraticCurveTo(hx - 12, hy - 2, hx - 12.4, hy - 6.5); g.fill();
    g.strokeStyle = 'rgba(120,40,0,.55)'; g.lineWidth = 1.1;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(hx, hy - 6 - i * 2.4, 11 - i * 2, 4 - i * 0.6, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); }
    g.fillStyle = '#e8295f'; g.beginPath(); g.arc(hx + 3, hy - 11, 2.2, 0, TAU); g.fill();
    g.fillStyle = '#fff6e0'; g.beginPath(); g.ellipse(hx + 6, hy - 16, 1.8, 4.5, 0.5, 0, TAU); g.fill();
  } else if (acc === 'cap') {
    g.fillStyle = '#211c3b'; g.beginPath(); g.ellipse(hx, hy - 6, 11.6, 7.4, 0, Math.PI, 0); g.lineTo(hx - 11.6, hy - 6); g.fill();
    g.fillStyle = '#ff5d73'; g.fillRect(hx - 11, hy - 7.5, 22, 2);
    if (!back) { g.fillStyle = '#211c3b'; g.beginPath(); g.ellipse(hx, hy - 15.5, 7, 3.4, 0, 0, TAU); g.fill(); }
  } else if (acc === 'clip') {
    g.fillStyle = '#ff7fbf'; g.beginPath(); g.moveTo(hx + 5, hy - 9); g.lineTo(hx + 10, hy - 6); g.lineTo(hx + 5, hy - 3.5); g.closePath(); g.fill();
  }
  if (acc === 'jhumke' && !back) { g.fillStyle = '#ffcf4a'; for (const sd of [-1, 1]) { g.beginPath(); g.arc(hx + sd * 11, hy + 3.5, 2.3, 0, TAU); g.fill(); } }
  // rim light from the chandeliers
  g.strokeStyle = 'rgba(255,236,190,.6)'; g.lineWidth = 1.3; g.beginPath(); g.arc(hx, hy, 9.6, Math.PI * 1.1, Math.PI * 1.5); g.stroke();
  g.strokeStyle = 'rgba(255,236,190,.35)'; g.beginPath(); g.moveTo(-12.5, -3); g.lineTo(-13.8, 8); g.stroke();
  g.restore();
}

function cousinFace(g, hx, hy, fx, fy, o) {
  const ex = hx + fx * 2.4, ey = hy + 1.5 + fy * 1.3;
  const big = o.scared ? 1.25 : 1;
  for (const sd of [-1, 1]) {
    const x = ex + sd * 4.2;
    if (o.blink && !o.scared) { g.strokeStyle = '#1b0710'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 2.4, ey); g.lineTo(x + 2.4, ey); g.stroke(); continue; }
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, ey, 2.7 * big, 3.1 * big, 0, 0, TAU); g.fill();
    g.fillStyle = '#1b0710'; g.beginPath(); g.arc(x + fx * 1.1, ey + fy * 1, o.scared ? 1.1 : 1.7, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + fx * 1.1 - 0.6, ey + fy - 0.7, 0.55, 0, TAU); g.fill();
  }
  g.fillStyle = 'rgba(255,90,110,.32)'; g.beginPath(); g.arc(ex - 7, ey + 4, 2.2, 0, TAU); g.arc(ex + 7, ey + 4, 2.2, 0, TAU); g.fill();
  const my = ey + 5.5;
  g.strokeStyle = '#3a0d14'; g.lineWidth = 1.5; g.lineCap = 'round';
  if (o.scared) { g.fillStyle = '#3a0d14'; g.beginPath(); g.ellipse(ex, my + 0.5, 2, 2.6, 0, 0, TAU); g.fill(); g.fillStyle = '#9fd8ff'; g.beginPath(); g.ellipse(hx + 9, hy - 6, 1.6, 2.6, 0, 0, TAU); g.fill(); }
  else if (o.chew != null) { const op = Math.abs(Math.sin(o.chew)); g.fillStyle = '#3a0d14'; g.beginPath(); g.ellipse(ex, my, 2.6, 0.6 + op * 2, 0, 0, TAU); g.fill(); }
  else if (o.happy) { g.beginPath(); g.arc(ex, my - 1.8, 3, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
  else { g.beginPath(); g.moveTo(ex - 2, my); g.lineTo(ex + 2, my); g.stroke(); }
  const acc = o.acc;
  if (acc === 'shades') {
    g.fillStyle = '#121016'; rr(g, ex - 8.2, ey - 2.8, 7, 5.2, 2); g.fill(); rr(g, ex + 1.2, ey - 2.8, 7, 5.2, 2); g.fill(); g.fillRect(ex - 1.5, ey - 1.6, 3, 1.4);
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(ex - 7, ey - 1.5); g.lineTo(ex - 5, ey - 1.5); g.moveTo(ex + 2.4, ey - 1.5); g.lineTo(ex + 4.4, ey - 1.5); g.stroke();
  }
  if (acc === 'specs') { g.strokeStyle = '#2a1408'; g.lineWidth = 1.2; for (const sd of [-1, 1]) { g.beginPath(); g.arc(ex + sd * 4.2, ey, 3.8, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(ex - 0.4, ey); g.lineTo(ex + 0.4, ey); g.stroke(); }
  if (acc === 'mooch') { g.fillStyle = '#1e0f07'; g.beginPath(); g.ellipse(ex - 2.4, my - 2, 2.9, 1.2, -0.3, 0, TAU); g.ellipse(ex + 2.4, my - 2, 2.9, 1.2, 0.3, 0, TAU); g.fill(); }
}

// aunties: s=1 is the base "cousin unit"; regular aunties are drawn bigger
function drawAuntyFig(g, x, y, o) {
  const kind = o.kind, s = o.s || (kind === 'r' ? 1.62 : kind === 'm' ? 1.55 : 1.36);
  const f = o.face == null ? Math.PI / 2 : o.face, fx = Math.cos(f), fy = Math.sin(f), back = fy < -0.62;
  const mv = o.moving ? 1 : 0, w = o.walk || 0, step = Math.sin(w) * mv, bob = Math.abs(Math.sin(w)) * 1.6 * mv;
  const col = o.c, skin = kind === 'm' ? '#d39a68' : o.skin || '#e3a877', st = o.st, t = o.t || 0;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(10,0,5,.42)'; g.beginPath(); g.ellipse(0, 15.5, 17.5, 6, 0, 0, TAU); g.fill();
  g.translate(0, -bob);
  if (kind === 'm') {
    // sherwani with a belly that enters the room before he does
    g.beginPath(); g.moveTo(-10, -9); g.quadraticCurveTo(-17, -6, -17.5, 3); g.quadraticCurveTo(-17.5, 15, -10, 15.5); g.lineTo(10, 15.5); g.quadraticCurveTo(17.5, 15, 17.5, 3); g.quadraticCurveTo(17, -6, 10, -9); g.closePath();
    const bg = g.createLinearGradient(-16, -9, 14, 16); bg.addColorStop(0, '#fff7e4'); bg.addColorStop(0.55, col); bg.addColorStop(1, '#b99b6a');
    g.fillStyle = bg; g.fill(); g.lineWidth = 1.7; g.strokeStyle = 'rgba(30,4,12,.72)'; g.stroke();
    if (!back) { g.fillStyle = '#c99a2e'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(0, -6 + i * 4.4, 1.3, 0, TAU); g.fill(); } g.strokeStyle = '#c99a2e'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-6, -9); g.lineTo(0, -4); g.lineTo(6, -9); g.stroke(); }
    g.fillStyle = '#7a1630'; g.save(); g.rotate(-0.5); rr(g, -14, -4, 4, 18, 2); g.fill(); g.restore();  // stole
  } else {
    // saree
    g.beginPath(); g.moveTo(-11, -10); g.quadraticCurveTo(-15, -9, -15.5, -2); g.lineTo(-18.5, 12); g.quadraticCurveTo(-18.5, 15.8, -14, 15.8); g.lineTo(14, 15.8); g.quadraticCurveTo(18.5, 15.8, 18.5, 12); g.lineTo(15.5, -2); g.quadraticCurveTo(15, -9, 11, -10); g.closePath();
    const bg = g.createLinearGradient(-16, -10, 14, 16); bg.addColorStop(0, sh(col, 0.3)); bg.addColorStop(0.5, col); bg.addColorStop(1, sh(col, -0.38));
    g.fillStyle = bg; g.fill(); g.lineWidth = 1.7; g.strokeStyle = 'rgba(30,4,12,.72)'; g.stroke();
    g.save(); g.clip();
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-2 + i * 2.6, 3); g.lineTo(-3 + i * 3.2, 16); g.stroke(); }
    g.fillStyle = '#f2c14e'; g.fillRect(-19, 12.2, 38, 3.6);
    g.fillStyle = sh(col, -0.45); for (let i = -16; i < 18; i += 4) { g.beginPath(); g.arc(i, 14, 0.9, 0, TAU); g.fill(); }
    // pallu over the shoulder
    g.fillStyle = sh(col, 0.2);
    if (back) { g.fillRect(-12, -9, 8, 26); g.fillStyle = '#f2c14e'; g.fillRect(-12, -9, 1.6, 26); g.fillRect(-5.6, -9, 1.6, 26); }
    else {
      g.beginPath(); g.moveTo(-12, -9); g.lineTo(-5, -10); g.lineTo(17, 9); g.lineTo(17, 15); g.closePath(); g.fill();
      g.strokeStyle = '#f2c14e'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-12, -9); g.lineTo(17, 15); g.moveTo(-5, -10); g.lineTo(17, 9); g.stroke();
    }
    g.restore();
    if (kind === 'r') { g.fillStyle = '#fbf3ea'; for (let i = 0; i < 9; i++) { const a = Math.PI * (0.2 + i * 0.075); g.beginPath(); g.arc(Math.cos(a) * 9, -10 + Math.sin(a) * 7, 1.2, 0, TAU); g.fill(); } }
  }
  // hands + props
  const sw = step * 3;
  g.fillStyle = skin; g.strokeStyle = 'rgba(30,4,12,.6)'; g.lineWidth = 1.2;
  const talking = st === 3;
  if (kind !== 'm') {
    const lh = talking ? { x: -16, y: -8 + Math.sin(t * 9) * 3 } : { x: -17, y: 4 - sw };
    g.beginPath(); g.arc(lh.x, lh.y, 3.6, 0, TAU); g.fill(); g.stroke();
    g.beginPath(); g.arc(17, 3 + sw, 3.6, 0, TAU); g.fill(); g.stroke();
    if (kind === 'r') { // biodata file
      g.save(); g.translate(-20, 2); g.rotate(-0.25); g.fillStyle = '#f1d9a7'; rr(g, -6, -8, 12, 16, 1.5); g.fill(); g.strokeStyle = '#8a6a2c'; g.lineWidth = 0.8; g.stroke();
      g.fillStyle = '#d21f5a'; g.fillRect(-4, -5, 8, 1.2); g.fillRect(-4, -2, 6, 1.2); g.fillRect(-4, 1, 7, 1.2); g.restore();
    } else if (st === 6) { // a full plate from the buffet
      g.fillStyle = '#d7dbe3'; g.beginPath(); g.ellipse(-17, 0, 7, 4, 0, 0, TAU); g.fill(); g.fillStyle = '#e9a23b'; g.beginPath(); g.arc(-18, -0.5, 2.6, 0, TAU); g.fill(); g.fillStyle = '#f1e2b4'; g.beginPath(); g.arc(-15, 0.5, 2.2, 0, TAU); g.fill();
    }
    // purse on a strap, swinging
    const pw = Math.sin(t * 5 + (o.bob || 0)) * (mv ? 2.4 : 0.6);
    g.strokeStyle = '#a2781f'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(14, -7); g.lineTo(20 + pw, 6); g.stroke();
    const pg = g.createLinearGradient(16, 5, 25, 12); pg.addColorStop(0, '#ffe08a'); pg.addColorStop(1, '#c48a1c');
    g.fillStyle = pg; rr(g, 16 + pw, 5, 9, 7, 2); g.fill(); g.strokeStyle = 'rgba(80,40,0,.7)'; g.stroke();
  }
  // head
  const hx = fx * 1.6, hy = -19 + (back ? 0 : fy * 0.5);
  if (kind !== 'm' && !back) { // bun with gajra peeking over the head
    g.fillStyle = '#1b0d07'; g.beginPath(); g.arc(hx, hy - 10, 5.6, 0, TAU); g.fill();
    g.fillStyle = '#fffaf0'; for (let i = 0; i < 9; i++) { const a = Math.PI * (1 + i / 8); g.beginPath(); g.arc(hx + Math.cos(a) * 6.6, hy - 10 + Math.sin(a) * 5, 1.4, 0, TAU); g.fill(); }
  }
  const hg = g.createRadialGradient(hx - 3.5, hy - 4, 1, hx, hy, 12.5); hg.addColorStop(0, sh(skin, 0.15)); hg.addColorStop(1, sh(skin, -0.22));
  g.fillStyle = hg; g.beginPath(); g.arc(hx, hy, 11.5, 0, TAU); g.fill(); g.lineWidth = 1.7; g.strokeStyle = 'rgba(30,4,12,.75)'; g.stroke();
  g.save(); g.beginPath(); g.arc(hx, hy, 11.7, 0, TAU); g.clip(); g.fillStyle = kind === 'm' ? '#6b6560' : '#1b0d07';
  if (back) g.fillRect(hx - 13, hy - 13, 26, 22);
  else if (kind !== 'm') { g.beginPath(); g.moveTo(hx - 13, hy - 13); g.lineTo(hx + 13, hy - 13); g.lineTo(hx + 13, hy + 1); g.quadraticCurveTo(hx + 6, hy - 8, hx, hy - 7); g.quadraticCurveTo(hx - 6, hy - 8, hx - 13, hy + 1); g.closePath(); g.fill(); g.strokeStyle = '#d21f3a'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(hx, hy - 12); g.lineTo(hx, hy - 7.2); g.stroke(); }
  else { g.fillRect(hx - 13, hy - 4, 3.5, 8); g.fillRect(hx + 9.5, hy - 4, 3.5, 8); }
  g.restore();
  if (back && kind !== 'm') { g.fillStyle = '#1b0d07'; g.beginPath(); g.arc(hx, hy + 2, 5.6, 0, TAU); g.fill(); g.fillStyle = '#fffaf0'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.arc(hx + Math.cos(a) * 6.4, hy + 2 + Math.sin(a) * 6.4, 1.4, 0, TAU); g.fill(); } }
  if (!back) auntyFace(g, hx, hy, fx, fy, o);
  if (kind === 'm') { // safa turban with a kalgi
    const tg = g.createLinearGradient(hx - 12, hy - 18, hx + 12, hy - 4); tg.addColorStop(0, '#ff9b3d'); tg.addColorStop(0.5, '#e8452c'); tg.addColorStop(1, '#a8241c');
    g.fillStyle = tg; g.beginPath(); g.ellipse(hx, hy - 6, 13, 9.5, 0, Math.PI, 0); g.quadraticCurveTo(hx + 13, hy - 1.5, hx, hy - 3); g.quadraticCurveTo(hx - 13, hy - 1.5, hx - 13, hy - 6); g.fill();
    g.strokeStyle = 'rgba(255,220,150,.55)'; g.lineWidth = 1.1; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(hx, hy - 6 - i * 2.6, 12 - i * 2.4, 4.5 - i * 0.8, 0.12, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); }
    g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(hx, hy - 12, 2.2, 0, TAU); g.fill();
    g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(hx + 2, hy - 18, 2, 5.5, 0.35, 0, TAU); g.fill();
    g.fillStyle = '#e8452c'; g.beginPath(); g.moveTo(hx + 9, hy - 3); g.quadraticCurveTo(hx + 18, hy + 4 + Math.sin(t * 3) * 2, hx + 14, hy + 14); g.lineTo(hx + 11, hy + 13); g.quadraticCurveTo(hx + 14, hy + 4, hx + 7, hy - 2); g.fill();
  }
  g.strokeStyle = 'rgba(255,236,190,.55)'; g.lineWidth = 1.3; g.beginPath(); g.arc(hx, hy, 10.2, Math.PI * 1.1, Math.PI * 1.5); g.stroke();
  g.restore();
}

function auntyFace(g, hx, hy, fx, fy, o) {
  const st = o.st, kind = o.kind, t = o.t || 0;
  const ex = hx + fx * 2.2, ey = hy + 1.5 + fy * 1.2;
  const wide = st === 1, angry = st === 1 || st === 2 || st === 5, happy = st === 6 || st === 8 || st === 4;
  for (const sd of [-1, 1]) {
    const x = ex + sd * 4.4;
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, ey, 2.9, wide ? 3.6 : happy ? 1.6 : 2.6, 0, 0, TAU); g.fill();
    g.strokeStyle = '#140608'; g.lineWidth = 1.4; g.stroke();
    if (!happy || wide) { g.fillStyle = '#140608'; g.beginPath(); g.arc(x + fx * 1.2, ey + fy * 0.9, 1.5, 0, TAU); g.fill(); }
    g.strokeStyle = kind === 'm' ? '#e9e4dc' : '#140608'; g.lineWidth = kind === 'm' ? 2.2 : 1.5; g.beginPath();
    if (angry) { g.moveTo(x - sd * 3.4, ey - 6.5); g.lineTo(x + sd * 3, ey - 4); }
    else if (st === 3) { g.moveTo(x - 3, ey - 6.5); g.quadraticCurveTo(x, ey - 8.5, x + 3, ey - 6.5); }
    else { g.moveTo(x - 3, ey - 5.5); g.lineTo(x + 3, ey - (sd > 0 ? 6.5 : 5.2)); }
    g.stroke();
  }
  if (kind !== 'm') { g.fillStyle = '#d4142e'; g.beginPath(); g.arc(ex, ey - 6.5, 1.7, 0, TAU); g.fill(); }
  const my = ey + 6;
  if (kind === 'm') {
    g.fillStyle = '#e9e4dc'; g.beginPath(); g.moveTo(ex, my - 2); g.quadraticCurveTo(ex - 6, my - 4, ex - 9, my - 1); g.quadraticCurveTo(ex - 10.5, my - 4, ex - 8, my - 5); g.quadraticCurveTo(ex - 4, my - 4.5, ex, my - 3);
    g.quadraticCurveTo(ex + 4, my - 4.5, ex + 8, my - 5); g.quadraticCurveTo(ex + 10.5, my - 4, ex + 9, my - 1); g.quadraticCurveTo(ex + 6, my - 4, ex, my - 2); g.fill();
    if (angry) { g.fillStyle = '#3a0d14'; g.beginPath(); g.ellipse(ex, my + 1, 2.4, 1.6, 0, 0, TAU); g.fill(); }
  } else if (st === 3 || angry) {
    const op = st === 3 ? 0.8 + Math.abs(Math.sin(t * 13)) * 2.2 : 2.2;
    g.fillStyle = '#7a0b22'; g.beginPath(); g.ellipse(ex, my, 2.8, op, 0, 0, TAU); g.fill();
    g.strokeStyle = '#d4142e'; g.lineWidth = 1.2; g.stroke();
  } else {
    g.strokeStyle = '#c4122c'; g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath();
    if (happy) g.arc(ex, my - 2, 3.2, 0.15 * Math.PI, 0.85 * Math.PI); else { g.moveTo(ex - 2.6, my); g.quadraticCurveTo(ex + 0.5, my + 1, ex + 2.8, my - 1); }
    g.stroke();
  }
  if (kind !== 'm') { g.fillStyle = '#ffcf4a'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(hx + sd * 11.5, hy + 1); g.lineTo(hx + sd * 13.3, hy + 6.5); g.lineTo(hx + sd * 9.7, hy + 6.5); g.closePath(); g.fill(); g.beginPath(); g.arc(hx + sd * 11.5, hy + 7.3, 1.2, 0, TAU); g.fill(); } }
  if (kind === 'r') {
    g.fillStyle = '#1a1020'; g.beginPath(); g.moveTo(ex - 10, ey - 3.5); g.lineTo(ex - 1, ey - 2.5); g.lineTo(ex - 2, ey + 3); g.lineTo(ex - 8.5, ey + 2.5); g.closePath(); g.moveTo(ex + 10, ey - 3.5); g.lineTo(ex + 1, ey - 2.5); g.lineTo(ex + 2, ey + 3); g.lineTo(ex + 8.5, ey + 2.5); g.closePath(); g.fill();
    g.strokeStyle = '#f7f2ff'; g.lineWidth = 1.3; g.stroke();
  }
}

// ---------------------------------------------------------------- the hall (static)
function buildStatic() {
  const c = document.createElement('canvas'); c.width = Math.round((W + 2 * MG) * SL); c.height = Math.round((H + 2 * MG) * SL);
  const g = c.getContext('2d'); g.scale(SL, SL); g.translate(MG, MG);
  const R = mulberry(7);
  // shamiana outside the hall: rani and ivory stripes
  g.fillStyle = '#3a0716'; g.fillRect(-MG, -MG, W + 2 * MG, H + 2 * MG);
  const stripes = (x, y, w, h, vertical) => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const n = Math.ceil((vertical ? w : h) / 26) + 1;
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? '#b0164f' : '#f3e2c6';
      if (vertical) g.fillRect(x + i * 26, y, 26, h); else g.fillRect(x, y + i * 26, w, 26);
    }
    const gr = vertical ? g.createLinearGradient(0, y, 0, y + h) : g.createLinearGradient(x, 0, x + w, 0);
    const inner = vertical ? (y < 0 ? 1 : 0) : (x < 0 ? 1 : 0);
    gr.addColorStop(inner ? 0 : 1, 'rgba(20,0,8,.75)'); gr.addColorStop(inner ? 1 : 0, 'rgba(20,0,8,.15)');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.restore();
  };
  stripes(-MG, -MG, W + 2 * MG, MG, true); stripes(-MG, H, W + 2 * MG, MG, true);
  stripes(-MG, 0, MG, H, false); stripes(W, 0, MG, H, false);

  // carpet
  const tile = document.createElement('canvas'); tile.width = tile.height = 96; const tg = tile.getContext('2d');
  tg.fillStyle = '#5c0d2c'; tg.fillRect(0, 0, 96, 96);
  tg.strokeStyle = 'rgba(232,182,73,.22)'; tg.lineWidth = 1.4;
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; tg.beginPath(); tg.ellipse(48 + Math.cos(a) * 10, 48 + Math.sin(a) * 10, 9, 4, a, 0, TAU); tg.stroke(); }
  tg.fillStyle = 'rgba(255,190,90,.22)'; tg.beginPath(); tg.arc(48, 48, 3.5, 0, TAU); tg.fill();
  tg.strokeStyle = 'rgba(255,140,190,.12)'; tg.lineWidth = 1; tg.beginPath(); tg.moveTo(0, 0); tg.quadraticCurveTo(24, 10, 48, 28); tg.moveTo(96, 0); tg.quadraticCurveTo(72, 10, 48, 28); tg.moveTo(0, 96); tg.quadraticCurveTo(24, 86, 48, 68); tg.moveTo(96, 96); tg.quadraticCurveTo(72, 86, 48, 68); tg.stroke();
  for (const [x, y] of [[0, 0], [96, 0], [0, 96], [96, 96]]) { tg.fillStyle = 'rgba(232,182,73,.2)'; tg.beginPath(); tg.moveTo(x, y - 6); tg.lineTo(x + 6, y); tg.lineTo(x, y + 6); tg.lineTo(x - 6, y); tg.closePath(); tg.fill(); }
  g.fillStyle = g.createPattern(tile, 'repeat'); g.fillRect(0, 0, W, H);
  // weave noise
  for (let i = 0; i < 9000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(255,220,230,.05)' : 'rgba(0,0,0,.08)'; g.fillRect(R() * W, R() * H, 1.6, 1.6); }
  // carpet border band
  const B = 46, BW = 22;
  g.strokeStyle = '#2d0614'; g.lineWidth = BW; g.strokeRect(B, B, W - 2 * B, H - 2 * B);
  g.strokeStyle = 'rgba(232,182,73,.6)'; g.lineWidth = 1.6; g.strokeRect(B - BW / 2, B - BW / 2, W - 2 * B + BW, H - 2 * B + BW); g.strokeRect(B + BW / 2, B + BW / 2, W - 2 * B - BW, H - 2 * B - BW);
  g.fillStyle = 'rgba(232,182,73,.55)';
  const edgeDots = (x1, y1, x2, y2) => { const n = Math.floor(hyp(x2 - x1, y2 - y1) / 24); for (let i = 0; i <= n; i++) { const x = x1 + (x2 - x1) * i / n, y = y1 + (y2 - y1) * i / n; g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x + 4, y); g.lineTo(x, y + 4); g.lineTo(x - 4, y); g.closePath(); g.fill(); } };
  edgeDots(B, B, W - B, B); edgeDots(B, H - B, W - B, H - B); edgeDots(B, B, B, H - B); edgeDots(W - B, B, W - B, H - B);

  // aisle runner with petals
  const aisle = (y1, y2) => {
    g.fillStyle = '#f0dcb8'; g.fillRect(955, y1, 90, y2 - y1);
    g.fillStyle = '#b0164f'; g.fillRect(955, y1, 8, y2 - y1); g.fillRect(1037, y1, 8, y2 - y1);
    g.fillStyle = '#e8b649'; g.fillRect(963, y1, 2, y2 - y1); g.fillRect(1035, y1, 2, y2 - y1);
    for (let i = 0; i < (y2 - y1) / 5; i++) { const px = 968 + R() * 64, py = y1 + R() * (y2 - y1); g.fillStyle = R() < 0.6 ? '#ff9f1c' : R() < 0.5 ? '#ffc93c' : '#e8295f'; g.save(); g.translate(px, py); g.rotate(R() * 6); g.beginPath(); g.ellipse(0, 0, 3.2, 1.8, 0, 0, TAU); g.fill(); g.restore(); }
  };
  aisle(192, 598); aisle(1042, H - WALL);
  // entrance rangoli
  rangoli(g, 1000, 1196, 56, ['#ff9f1c', '#e8295f', '#ffc93c', '#2ec4b6', '#fff6e0'], R);

  // ambient occlusion along the walls
  const ao = (x, y, w, h, x0, y0, x1, y1) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(15,0,6,.6)'); gr.addColorStop(1, 'rgba(15,0,6,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h); };
  ao(0, 0, W, 80, 0, 0, 0, 80); ao(0, H - 80, W, 80, 0, H, 0, H - 80); ao(0, 0, 80, H, 0, 0, 80, 0); ao(W - 80, 0, 80, H, W, 0, W - 80, 0);

  // hideouts
  HIDE.forEach((h) => {
    const gr = g.createRadialGradient(h.x, h.y, 10, h.x, h.y, HIDE_R);
    gr.addColorStop(0, 'rgba(36,140,86,.45)'); gr.addColorStop(1, 'rgba(36,140,86,.1)');
    g.fillStyle = gr; g.beginPath(); g.arc(h.x, h.y, HIDE_R, 0, TAU); g.fill();
    rangoli(g, h.x, h.y, HIDE_R - 4, ['#2f9e5f', '#7ee0a1', '#e9fff1', '#ffc93c', '#1f7a4d'], R, true);
    drawHideProp(g, h);
  });

  // dance floor base
  g.fillStyle = 'rgba(0,0,0,.45)'; rr(g, DANCE.x - 6, DANCE.y + 2, DANCE.w + 20, DANCE.h + 20, 12); g.fill();
  g.fillStyle = '#0d0408'; rr(g, DANCE.x - 12, DANCE.y - 12, DANCE.w + 24, DANCE.h + 24, 12); g.fill();
  const fr = g.createLinearGradient(DANCE.x, DANCE.y - 12, DANCE.x + DANCE.w, DANCE.y + DANCE.h + 12); fr.addColorStop(0, '#fff1c2'); fr.addColorStop(0.3, '#c99a2e'); fr.addColorStop(0.6, '#ffe08a'); fr.addColorStop(1, '#8f6a1c');
  g.strokeStyle = fr; g.lineWidth = 5; rr(g, DANCE.x - 10, DANCE.y - 10, DANCE.w + 20, DANCE.h + 20, 11); g.stroke();
  g.fillStyle = '#16070d'; g.fillRect(DANCE.x, DANCE.y, DANCE.w, DANCE.h);

  // tables
  TABLES.forEach((t, i) => drawTable(g, t, i, R));
  // counters, stage, dj
  RECTS.forEach((Rc) => {
    if (Rc.kind === 'stage') return drawStage(g, Rc);
    if (Rc.kind === 'dj') return drawDJBase(g, Rc);
    drawCounter(g, Rc);
  });

  // wall skirting with marigold garland
  g.fillStyle = '#240512';
  g.fillRect(-4, -4, W + 8, WALL + 4); g.fillRect(-4, H - WALL, W + 8, WALL + 4); g.fillRect(-4, -4, WALL + 4, H + 8); g.fillRect(W - WALL, -4, WALL + 4, H + 8);
  g.strokeStyle = '#c99a2e'; g.lineWidth = 2; g.strokeRect(WALL, WALL, W - 2 * WALL, H - 2 * WALL);
  g.fillStyle = '#16030b'; g.fillRect(900, H - WALL - 1, 200, WALL + 6);
  const garland = (x1, y1, x2, y2) => {
    const n = Math.floor(hyp(x2 - x1, y2 - y1) / 11);
    for (let i = 0; i <= n; i++) {
      const tt = i / n, x = x1 + (x2 - x1) * tt, y = y1 + (y2 - y1) * tt, cc = i % 7 === 0 ? '#fff6e0' : i % 3 === 0 ? '#ffc93c' : '#ff8c1a';
      g.fillStyle = sh(cc, -0.35); g.beginPath(); g.arc(x + 0.8, y + 1, 6, 0, TAU); g.fill();
      g.fillStyle = cc; g.beginPath(); g.arc(x, y, 5.6, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(x - 1.6, y - 1.6, 1.8, 0, TAU); g.fill();
    }
  };
  garland(WALL, WALL / 2, W - WALL, WALL / 2); garland(WALL, H - WALL / 2, 900, H - WALL / 2); garland(1100, H - WALL / 2, W - WALL, H - WALL / 2);
  garland(WALL / 2, WALL, WALL / 2, H - WALL); garland(W - WALL / 2, WALL, W - WALL / 2, H - WALL);
  // toran leaves hanging in from the top wall
  for (let x = WALL + 24; x < W - WALL; x += 44) {
    if (x > 780 && x < 1220) continue;
    g.fillStyle = '#1f7a4d'; g.beginPath(); g.moveTo(x, WALL); g.quadraticCurveTo(x - 9, WALL + 12, x, WALL + 24); g.quadraticCurveTo(x + 9, WALL + 12, x, WALL); g.fill();
    g.strokeStyle = '#14583a'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, WALL + 2); g.lineTo(x, WALL + 21); g.stroke();
  }
  // entrance flower pillars
  for (const px of [892, 1108]) { for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; g.fillStyle = k % 2 ? '#ff8c1a' : '#fff6e0'; g.beginPath(); g.arc(px + Math.cos(a) * 11, H - WALL / 2 + Math.sin(a) * 11, 5, 0, TAU); g.fill(); } g.fillStyle = '#e8295f'; g.beginPath(); g.arc(px, H - WALL / 2, 6, 0, TAU); g.fill(); }
  g.font = '30px "Yatra One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd36b'; g.fillText('Swagatam', 1000, H + 44);
  g.textBaseline = 'alphabetic';
  return c;
}

function rangoli(g, x, y, r, cols, R, ring) {
  g.save(); g.translate(x, y);
  const [c1, c2, c3, c4, c5] = cols;
  g.fillStyle = c3; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, r * 0.035 + 0.6, 0, TAU); g.fill(); }
  g.strokeStyle = c1; g.lineWidth = r * 0.05; g.beginPath(); g.arc(0, 0, r * 0.9, 0, TAU); g.stroke();
  const n = ring ? 16 : 12;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU;
    g.save(); g.rotate(a);
    g.fillStyle = i % 2 ? c1 : c5; g.beginPath(); g.moveTo(r * 0.4, 0); g.quadraticCurveTo(r * 0.62, -r * 0.13, r * 0.82, 0); g.quadraticCurveTo(r * 0.62, r * 0.13, r * 0.4, 0); g.fill();
    g.strokeStyle = c3; g.lineWidth = 1; g.beginPath(); g.moveTo(r * 0.45, 0); g.lineTo(r * 0.76, 0); g.stroke();
    g.restore();
  }
  if (!ring) {
    g.fillStyle = c2; g.beginPath(); g.arc(0, 0, r * 0.36, 0, TAU); g.fill();
    g.fillStyle = c4; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.ellipse(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2, r * 0.12, r * 0.06, a, 0, TAU); g.fill(); }
    g.fillStyle = c3; g.beginPath(); g.arc(0, 0, r * 0.08, 0, TAU); g.fill();
  }
  g.restore();
}

function drawTable(g, t, i, R) {
  const sg = g.createRadialGradient(t.x + 6, t.y + 12, t.r * 0.4, t.x + 6, t.y + 12, t.r + 26);
  sg.addColorStop(0, 'rgba(10,0,4,.55)'); sg.addColorStop(1, 'rgba(10,0,4,0)');
  g.fillStyle = sg; g.beginPath(); g.arc(t.x + 6, t.y + 12, t.r + 26, 0, TAU); g.fill();
  // chiavari chairs facing the table
  const nCh = 4 + (i % 3);
  for (let k = 0; k < nCh; k++) {
    const a = k / nCh * TAU + i * 0.7 + (R() - 0.5) * 0.35, d = t.r + 15 + R() * 8, cxp = t.x + Math.cos(a) * d, cyp = t.y + Math.sin(a) * d;
    g.save(); g.translate(cxp, cyp); g.rotate(a + Math.PI / 2 + (R() - 0.5) * 0.5);
    g.fillStyle = 'rgba(10,0,4,.4)'; g.beginPath(); g.arc(2, 3, 9.5, 0, TAU); g.fill();
    g.fillStyle = '#b8862a'; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill();
    g.fillStyle = '#fbf1de'; g.beginPath(); g.arc(0, -0.5, 6.6, 0, TAU); g.fill();
    g.strokeStyle = '#ffe08a'; g.lineWidth = 3.2; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 9.5, 0.25 * Math.PI, 0.75 * Math.PI); g.stroke();
    g.fillStyle = '#c2185b'; g.beginPath(); g.ellipse(-2.8, 11, 2.8, 1.8, -0.5, 0, TAU); g.ellipse(2.8, 11, 2.8, 1.8, 0.5, 0, TAU); g.fill();
    g.restore();
  }
  // cloth with scalloped drape
  g.fillStyle = '#cdb894'; g.beginPath(); g.arc(t.x + 1, t.y + 3, t.r + 7, 0, TAU); g.fill();
  const cg = g.createRadialGradient(t.x - 12, t.y - 14, 4, t.x, t.y, t.r + 6); cg.addColorStop(0, '#fffaf0'); cg.addColorStop(0.75, '#f3e7d2'); cg.addColorStop(1, '#d6c3a5');
  g.fillStyle = cg; g.beginPath(); g.arc(t.x, t.y, t.r + 4, 0, TAU); g.fill();
  g.strokeStyle = '#c2185b'; g.lineWidth = 7; g.beginPath(); g.arc(t.x, t.y, t.r - 6, 0, TAU); g.stroke();
  g.strokeStyle = '#e8b649'; g.lineWidth = 1.2; g.beginPath(); g.arc(t.x, t.y, t.r - 2.2, 0, TAU); g.stroke(); g.beginPath(); g.arc(t.x, t.y, t.r - 9.8, 0, TAU); g.stroke();
  // plates with dinner remains
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * TAU + i, px = t.x + Math.cos(a) * 25, py = t.y + Math.sin(a) * 25;
    g.fillStyle = '#c3c8d1'; g.beginPath(); g.arc(px, py, 7.4, 0, TAU); g.fill(); g.fillStyle = '#eef0f4'; g.beginPath(); g.arc(px - 0.6, py - 0.6, 5.6, 0, TAU); g.fill();
    const food = ['#e9a23b', '#c0581c', '#f1e2b4', '#7a9a3a'];
    for (let q = 0; q < 2; q++) { g.fillStyle = food[(k + q + i) % 4]; g.beginPath(); g.arc(px + (q ? 2 : -2), py + (q ? 1 : -1), 2.2, 0, TAU); g.fill(); }
  }
  // brass urli with floating flowers + candles
  const ug = g.createRadialGradient(t.x - 3, t.y - 3, 1, t.x, t.y, 11); ug.addColorStop(0, '#ffe08a'); ug.addColorStop(1, '#9a6d17');
  g.fillStyle = ug; g.beginPath(); g.arc(t.x, t.y, 11, 0, TAU); g.fill(); g.fillStyle = '#5a1d2a'; g.beginPath(); g.arc(t.x, t.y, 8, 0, TAU); g.fill();
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + i; g.fillStyle = k % 2 ? '#ff8c1a' : '#fff6e0'; g.beginPath(); g.arc(t.x + Math.cos(a) * 4, t.y + Math.sin(a) * 4, 2.6, 0, TAU); g.fill(); }
}

function drawHideProp(g, h) {
  g.save(); g.translate(h.x, h.y);
  g.fillStyle = 'rgba(10,0,4,.45)'; g.beginPath(); g.ellipse(4, 22, 36, 10, 0, 0, TAU); g.fill();
  if (h.icon === 'gen') {
    const gg = g.createLinearGradient(-30, -24, 30, 24); gg.addColorStop(0, '#ffe066'); gg.addColorStop(1, '#c88a00');
    g.fillStyle = gg; rr(g, -32, -24, 64, 46, 6); g.fill(); g.strokeStyle = '#3a2400'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#2a1a06'; for (let k = -22; k < 26; k += 8) rr(g, k, -14, 4, 26, 2), g.fill();
    g.fillStyle = '#d62839'; rr(g, -32, -32, 16, 9, 2); g.fill();
    g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.moveTo(32, 6); g.bezierCurveTo(52, 10, 40, 34, 58, 38); g.stroke();
    g.fillStyle = '#333'; g.beginPath(); g.arc(24, -28, 5, 0, TAU); g.fill();
  } else if (h.icon === 'shoes') {
    const cols = ['#2a0613', '#8b3a1a', '#c2185b', '#f7f2e8', '#ffc93c', '#3a86ff', '#1b1b1b', '#e07a00'];
    for (let k = 0; k < 13; k++) { g.save(); g.rotate(k * 0.85); g.translate((k % 4) * 6 - 6, (k % 3) * 7 - 10); g.fillStyle = cols[k % cols.length]; rr(g, -13, -5, 26, 10, 5); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; rr(g, -11, -4, 10, 3, 1.5); g.fill(); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; rr(g, -13, -5, 26, 10, 5); g.stroke(); g.restore(); }
  } else if (h.icon === 'scooter') {
    g.rotate(-0.25);
    g.fillStyle = '#16070d'; g.beginPath(); g.arc(-26, 14, 11, 0, TAU); g.arc(26, 14, 11, 0, TAU); g.fill(); g.fillStyle = '#888'; g.beginPath(); g.arc(-26, 14, 4, 0, TAU); g.arc(26, 14, 4, 0, TAU); g.fill();
    const sg2 = g.createLinearGradient(0, -20, 0, 16); sg2.addColorStop(0, '#9ed2ff'); sg2.addColorStop(1, '#2e6fb5');
    g.fillStyle = sg2; g.beginPath(); g.moveTo(-38, 8); g.quadraticCurveTo(-36, -14, -10, -14); g.lineTo(14, -14); g.lineTo(30, 4); g.lineTo(30, 12); g.lineTo(-38, 12); g.closePath(); g.fill(); g.strokeStyle = '#123'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#1b1b1b'; rr(g, -30, -22, 30, 9, 4); g.fill();
    g.strokeStyle = '#cfd4dc'; g.lineWidth = 3; g.beginPath(); g.moveTo(22, -12); g.lineTo(26, -30); g.moveTo(18, -30); g.lineTo(34, -30); g.stroke();
    g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(32, -18, 3.5, 0, TAU); g.fill();
  } else {
    g.fillStyle = '#d9dde4'; rr(g, -26, -36, 52, 62, 4); g.fill(); g.strokeStyle = '#6d7480'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#5ab0ff'; rr(g, -18, -28, 36, 16, 3); g.fill(); g.fillStyle = '#fff'; g.font = '700 13px "Baloo 2", sans-serif'; g.textAlign = 'center'; g.fillText('WC', 0, -16);
    g.fillStyle = '#9aa0aa'; g.beginPath(); g.arc(16, 2, 3, 0, TAU); g.fill();
    // the queue
    const q = [['#ff7a6b', '#e0a676'], ['#2ec4b6', '#c4844f'], ['#c49bff', '#f2c69a']];
    q.forEach(([cc, sk], k) => drawCousin(g, -44 - k * 4, 34 - k * 26, { c: cc, skin: sk, acc: k === 1 ? 'specs' : 'mooch', face: -Math.PI / 2 + 0.4, s: 0.75 }));
  }
  g.restore();
  // a hand-painted board sign, pointing into the hall
  const tx = h.x + (h.x < 1000 ? 52 : -52), ty = h.y + (h.y < 600 ? 70 : -66);
  g.font = '700 16px Kalam, sans-serif'; g.textAlign = 'center';
  const tw = g.measureText(h.name).width + 24;
  g.fillStyle = 'rgba(10,0,4,.45)'; rr(g, tx - tw / 2 + 3, ty - 16, tw, 30, 5); g.fill();
  const bgd = g.createLinearGradient(0, ty - 18, 0, ty + 12); bgd.addColorStop(0, '#a26a3c'); bgd.addColorStop(1, '#6e4220');
  g.fillStyle = bgd; rr(g, tx - tw / 2, ty - 19, tw, 30, 5); g.fill(); g.strokeStyle = '#3a1f0c'; g.lineWidth = 1.5; g.stroke();
  g.fillStyle = '#d8b07a'; g.beginPath(); g.arc(tx - tw / 2 + 6, ty - 13, 1.6, 0, TAU); g.arc(tx + tw / 2 - 6, ty - 13, 1.6, 0, TAU); g.fill();
  g.fillStyle = '#fff4dc'; g.fillText(h.name, tx, ty + 1);
  g.font = '700 12px "Baloo 2", sans-serif'; g.lineWidth = 3; g.strokeStyle = 'rgba(10,0,4,.8)'; g.strokeText('eat here, quietly', tx, ty + 27); g.fillStyle = '#9ff0bf'; g.fillText('eat here, quietly', tx, ty + 27);
}

function drawCounter(g, Rc) {
  const dessert = Rc.kind === 'dessert', front = dessert ? Rc.x : Rc.x + Rc.w;
  g.fillStyle = 'rgba(10,0,4,.5)'; rr(g, Rc.x + 6, Rc.y + 10, Rc.w, Rc.h, 8); g.fill();
  // pleated skirt on the side facing the hall
  const sx = dessert ? Rc.x - 10 : Rc.x + Rc.w;
  for (let y = Rc.y; y < Rc.y + Rc.h; y += 8) { g.fillStyle = ((y - Rc.y) / 8) % 2 ? '#a31349' : '#c2185b'; g.fillRect(sx, y, 10, 8); }
  g.fillStyle = '#e8b649'; g.fillRect(dessert ? sx : sx + 8, Rc.y, 2, Rc.h);
  for (let y = Rc.y + 12; y < Rc.y + Rc.h; y += 24) { g.strokeStyle = '#ffc93c'; g.lineWidth = 2; g.beginPath(); g.arc(dessert ? sx + 4 : sx + 6, y, 9, dessert ? Math.PI * 0.55 : -Math.PI * 0.45, dessert ? Math.PI * 1.45 : Math.PI * 0.45); g.stroke(); g.fillStyle = '#ff8c1a'; g.beginPath(); g.arc(dessert ? sx - 4 : sx + 14, y, 3, 0, TAU); g.fill(); }
  const tg = g.createLinearGradient(Rc.x, 0, Rc.x + Rc.w, 0); tg.addColorStop(0, '#f8efe0'); tg.addColorStop(1, '#e7d8c0');
  g.fillStyle = tg; rr(g, Rc.x, Rc.y, Rc.w, Rc.h, 6); g.fill(); g.strokeStyle = '#c99a2e'; g.lineWidth = 2; g.stroke();
  if (dessert) {
    COUNTER_SLOTS.forEach((s) => {
      const mg = g.createRadialGradient(s.x + 1, s.y - 3, 1, s.x + 4, s.y, 15); mg.addColorStop(0, '#ffffff'); mg.addColorStop(0.6, '#c9ced8'); mg.addColorStop(1, '#7d8492');
      g.fillStyle = 'rgba(10,0,4,.25)'; g.beginPath(); g.ellipse(s.x + 6, s.y + 3, 14, 11, 0, 0, TAU); g.fill();
      g.fillStyle = mg; g.beginPath(); g.ellipse(s.x + 4, s.y, 14, 11.5, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(201,120,40,.35)'; g.beginPath(); g.ellipse(s.x + 4, s.y + 1, 9, 7, 0, 0, TAU); g.fill();
    });
    // laddoo pyramids on the ends (decoration, not loot)
    for (const yy of [Rc.y + 8, Rc.y + Rc.h - 26]) for (let row = 0; row < 3; row++) for (let k = 0; k <= 2 - row; k++) { const lx = Rc.x + 22 + k * 11 + row * 5.5, ly = yy + 10 - row * 6; g.fillStyle = '#e88a17'; g.beginPath(); g.arc(lx, ly, 5.4, 0, TAU); g.fill(); g.fillStyle = '#ffc65c'; g.beginPath(); g.arc(lx - 1.6, ly - 1.6, 2, 0, TAU); g.fill(); }
  } else {
    for (let y = Rc.y + 38; y < Rc.y + 260; y += 62) {
      const hg = g.createRadialGradient(Rc.x + 30, y - 6, 2, Rc.x + 35, y, 24); hg.addColorStop(0, '#ffcf9a'); hg.addColorStop(0.5, '#c46a2c'); hg.addColorStop(1, '#6e300d');
      g.fillStyle = 'rgba(10,0,4,.3)'; g.beginPath(); g.arc(Rc.x + 38, y + 4, 22, 0, TAU); g.fill();
      g.fillStyle = hg; g.beginPath(); g.arc(Rc.x + 35, y, 22, 0, TAU); g.fill();
      g.fillStyle = ['#e2a33a', '#7a2e12', '#f3d07a', '#6e9a3a', '#c0392b'][((y / 62) | 0) % 5]; g.beginPath(); g.arc(Rc.x + 35, y, 15, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(Rc.x + 30, y - 5, 6, 3, -0.6, 0, TAU); g.fill();
    }
  }
  if (!dessert) drawMintStall(g, Rc);
  g.save(); g.translate(dessert ? Rc.x + Rc.w - 12 : Rc.x + 12, dessert ? Rc.y + Rc.h / 2 : Rc.y + 150); g.rotate(dessert ? Math.PI / 2 : -Math.PI / 2);
  g.font = '17px "Yatra One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#7a0f35'; g.fillText(dessert ? 'Mithai  •  reserved for baraatis' : 'Buffet  •  dal makhani', 0, 0);
  g.restore();
}

function drawMintStall(g, Rc) {
  const y0 = Rc.y + 270, y1 = Rc.y + Rc.h - 6;
  // mint-green runner + a jug of the suspicious stuff
  g.fillStyle = '#d8f5e3'; rr(g, Rc.x + 6, y0, Rc.w - 12, y1 - y0, 6); g.fill();
  g.strokeStyle = '#1f7a4d'; g.lineWidth = 2; g.setLineDash([4, 4]); rr(g, Rc.x + 9, y0 + 3, Rc.w - 18, y1 - y0 - 6, 5); g.stroke(); g.setLineDash([]);
  const jx = Rc.x + 24, jy = y0 + 22;
  g.fillStyle = 'rgba(10,0,4,.3)'; g.beginPath(); g.ellipse(jx + 3, jy + 4, 15, 13, 0, 0, TAU); g.fill();
  const jg = g.createRadialGradient(jx - 4, jy - 4, 2, jx, jy, 14); jg.addColorStop(0, '#d6ffe9'); jg.addColorStop(0.45, '#4fd39a'); jg.addColorStop(0.8, '#6a2a8a'); jg.addColorStop(1, '#2e0f40');
  g.fillStyle = jg; g.beginPath(); g.arc(jx, jy, 14, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5; g.stroke();
  for (let k = 0; k < 4; k++) { const a = k * 1.7; g.fillStyle = '#2fae5f'; g.beginPath(); g.ellipse(jx + Math.cos(a) * 6, jy + Math.sin(a) * 6, 3.6, 1.8, a, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,.8)'; rr(g, jx + 4, jy - 7, 4, 4, 1); g.fill(); rr(g, jx - 8, jy + 2, 4, 4, 1); g.fill();
  // chalkboard on the floor
  const bx = Rc.x + Rc.w + 26, by = y0 - 10;
  g.save(); g.translate(bx, by); g.rotate(-0.08);
  g.fillStyle = 'rgba(10,0,4,.4)'; rr(g, -26, -16, 56, 38, 4); g.fill();
  g.fillStyle = '#7a4b22'; rr(g, -28, -19, 56, 38, 4); g.fill();
  g.fillStyle = '#1c2a22'; rr(g, -24, -15, 48, 30, 2); g.fill();
  g.fillStyle = '#9ff0bf'; g.font = '700 10px Kalam, sans-serif'; g.textAlign = 'center'; g.fillText('Minty', 0, -3); g.fillText('Jamun', 0, 8);
  g.restore();
}

function drawMintLive(g, t) {
  const ready = V.mint, gx = MINT.x - 52, gy = MINT.y;
  // where to stand
  g.strokeStyle = ready ? `rgba(126,240,180,${0.45 + 0.25 * Math.sin(t * 4)})` : 'rgba(126,240,180,.15)';
  g.lineWidth = 2.5; g.setLineDash([7, 7]); g.lineDashOffset = -t * 20; g.beginPath(); g.arc(MINT.x, MINT.y, MINT_R, 0, TAU); g.stroke(); g.setLineDash([]);
  // the glass
  g.fillStyle = 'rgba(10,0,4,.35)'; g.beginPath(); g.ellipse(gx + 2, gy + 9, 9, 4, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(230,255,245,.5)'; rr(g, gx - 7, gy - 16, 14, 24, 3); g.fill();
  if (ready) {
    const lg2 = g.createLinearGradient(0, gy - 13, 0, gy + 7); lg2.addColorStop(0, '#8dffc4'); lg2.addColorStop(0.5, '#3fc98a'); lg2.addColorStop(1, '#5b1f7a');
    g.fillStyle = lg2; rr(g, gx - 5.5, gy - 12, 11, 19, 2); g.fill();
    for (let k = 0; k < 3; k++) { const by = gy + 4 - ((t * 14 + k * 6) % 15); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(gx - 2 + k * 2, by, 1, 0, TAU); g.fill(); }
    g.fillStyle = '#2fae5f'; g.beginPath(); g.ellipse(gx + 4, gy - 15, 4, 2, -0.5, 0, TAU); g.fill();
    g.strokeStyle = '#ff7fbf'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(gx + 2, gy - 4); g.lineTo(gx + 6, gy - 22); g.stroke();
  }
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.2; rr(g, gx - 7, gy - 16, 14, 24, 3); g.stroke();
}

function drawStage(g, Rc) {
  g.fillStyle = 'rgba(10,0,4,.5)'; rr(g, Rc.x + 6, Rc.y + 12, Rc.w, Rc.h, 10); g.fill();
  const sg = g.createLinearGradient(0, Rc.y, 0, Rc.y + Rc.h); sg.addColorStop(0, '#f6d27a'); sg.addColorStop(1, '#a57422');
  g.fillStyle = sg; rr(g, Rc.x, Rc.y, Rc.w, Rc.h, 10); g.fill();
  for (let k = 0; k < 3; k++) { g.fillStyle = k % 2 ? '#c99a2e' : '#e8c262'; g.fillRect(Rc.x + 40, Rc.y + Rc.h - 8 + k * 0, Rc.w - 80, 3); }
  g.fillStyle = '#9e1046'; rr(g, Rc.x + 10, Rc.y + 8, Rc.w - 20, Rc.h - 30, 8); g.fill();
  // flower curtain: strings of marigold and mogra
  for (let x = Rc.x + 20; x < Rc.x + Rc.w - 14; x += 12) {
    const len = 48 + Math.sin(x * 0.07) * 10;
    for (let y = Rc.y + 12; y < Rc.y + 12 + len; y += 6.5) { g.fillStyle = ((x / 12) | 0) % 3 === 0 ? '#fff6e0' : (((y / 6.5) | 0) % 2 ? '#ff9f1c' : '#ffc93c'); g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); }
  }
  // sofa
  const so = { x: Rc.x + 120, y: Rc.y + 66, w: 180, h: 66 };
  g.fillStyle = 'rgba(10,0,4,.35)'; rr(g, so.x + 3, so.y + 6, so.w, so.h, 22); g.fill();
  const fg = g.createLinearGradient(so.x, so.y, so.x + so.w, so.y); fg.addColorStop(0, '#ffe08a'); fg.addColorStop(0.5, '#c99a2e'); fg.addColorStop(1, '#ffe08a');
  g.fillStyle = fg; rr(g, so.x, so.y, so.w, so.h, 22); g.fill();
  g.fillStyle = '#8c0d2f'; rr(g, so.x + 7, so.y + 8, so.w - 14, so.h - 14, 16); g.fill();
  g.fillStyle = '#b3123f'; rr(g, so.x + 14, so.y + 24, so.w - 28, so.h - 32, 12); g.fill();
  drawCousin(g, so.x + 64, so.y + 40, { c: '#d7263d', skin: '#e0a676', acc: 'jhumke', face: Math.PI / 2, happy: true, s: 0.95 });
  drawCousin(g, so.x + 118, so.y + 40, { c: '#fff1dc', skin: '#c4844f', acc: 'pagdi', face: Math.PI / 2, happy: true, s: 0.95 });
  // bride's chunni
  g.fillStyle = 'rgba(215,38,61,.55)'; g.beginPath(); g.arc(so.x + 65, so.y + 20, 13, Math.PI, 0); g.fill(); g.strokeStyle = '#ffc93c'; g.lineWidth = 1.6; g.stroke();
  // flower vases on the corners
  for (const vx of [Rc.x + 34, Rc.x + Rc.w - 34]) { for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; g.fillStyle = k % 2 ? '#e8295f' : '#fff6e0'; g.beginPath(); g.arc(vx + Math.cos(a) * 12, Rc.y + 118 + Math.sin(a) * 12, 6, 0, TAU); g.fill(); } g.fillStyle = '#ffc93c'; g.beginPath(); g.arc(vx, Rc.y + 118, 7, 0, TAU); g.fill(); }
  g.font = '22px "Yatra One", sans-serif'; g.textAlign = 'center'; g.fillStyle = '#4a0718'; g.fillText('Pinky  ♥  Bunty', Rc.x + Rc.w / 2, Rc.y + Rc.h - 10);
}

function drawDJBase(g, Rc) {
  g.fillStyle = 'rgba(10,0,4,.5)'; rr(g, Rc.x + 5, Rc.y + 8, Rc.w, Rc.h, 6); g.fill();
  const dg = g.createLinearGradient(0, Rc.y, 0, Rc.y + Rc.h); dg.addColorStop(0, '#2d2a35'); dg.addColorStop(1, '#0d0b12');
  g.fillStyle = dg; rr(g, Rc.x, Rc.y, Rc.w, Rc.h, 6); g.fill();
  for (const sx of [Rc.x - 22, Rc.x + Rc.w + 22]) {
    g.fillStyle = '#121016'; rr(g, sx - 18, Rc.y - 4, 36, 52, 4); g.fill();
    for (const [yy, rad] of [[Rc.y + 10, 9], [Rc.y + 32, 13]]) { const sg2 = g.createRadialGradient(sx, yy, 1, sx, yy, rad); sg2.addColorStop(0, '#555'); sg2.addColorStop(0.7, '#222'); sg2.addColorStop(1, '#000'); g.fillStyle = sg2; g.beginPath(); g.arc(sx, yy, rad, 0, TAU); g.fill(); }
  }
  for (const tx of [Rc.x + 26, Rc.x + Rc.w - 26]) { g.fillStyle = '#1b1b22'; g.beginPath(); g.arc(tx, Rc.y + 22, 14, 0, TAU); g.fill(); g.strokeStyle = '#444'; g.lineWidth = 1; for (let k = 4; k < 14; k += 3) { g.beginPath(); g.arc(tx, Rc.y + 22, k, 0, TAU); g.stroke(); } }
  g.fillStyle = '#c9ced8'; rr(g, Rc.x + 52, Rc.y + 8, 26, 18, 2); g.fill();
}

// ---------------------------------------------------------------- particles
const PARTS = [];
function addPart(p) { if (PARTS.length < 420) PARTS.push(p); }
function burst(x, y, kind) {
  const n = { pick: 7, eat: 5, bank: 26, hit: 10, caught: 12, dust: 1, mint: 22 }[kind] || 6;
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), v = rand(40, 140);
    if (kind === 'pick') addPart({ k: 'star', x, y: y - 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0.55, t: 0, s: rand(3, 5), c: '#ffe08a' });
    else if (kind === 'eat') addPart({ k: 'crumb', x: x + rand(-6, 6), y: y - 14, vx: Math.cos(a) * 60, vy: -rand(40, 110), g: 320, life: 0.5, t: 0, s: rand(1.6, 2.8), c: pick(['#7a2e10', '#c0702c', '#ffd28a']) });
    else if (kind === 'bank') addPart({ k: 'conf', x, y: y - 20, vx: Math.cos(a) * v * 1.4, vy: -rand(120, 280), g: 420, life: 1.1, t: 0, s: rand(3, 5), r: rand(0, 6), vr: rand(-12, 12), c: pick(['#ffc93c', '#ff9f1c', '#e8295f', '#7ee0a1', '#fff6e0', '#5ab0ff']) });
    else if (kind === 'hit') addPart({ k: 'star', x, y: y - 10, vx: Math.cos(a) * v * 1.5, vy: Math.sin(a) * v * 1.5, life: 0.4, t: 0, s: rand(3, 6), c: '#fff6e0' });
    else if (kind === 'mint') addPart({ k: 'star', x, y: y - 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 0.8, t: 0, s: rand(3, 6), c: pick(['#9ff0bf', '#c49bff', '#ffffff']) });
    else if (kind === 'caught') addPart({ k: 'conf', x, y: y - 30, vx: Math.cos(a) * v, vy: -rand(60, 160), g: 300, life: 0.9, t: 0, s: rand(3, 4), r: 0, vr: rand(-8, 8), c: pick(['#ff5a5a', '#ffc93c', '#fff6e0']) });
  }
  if (kind === 'hit' || kind === 'caught') addPart({ k: 'ring', x, y: y - 6, life: 0.4, t: 0, s: 10, c: kind === 'hit' ? '#fff6e0' : '#ff5a5a' });
}
function fxAt(id, kind) { const p = V.players[id]; if (p) burst(p.x, p.y, kind); }
function updParts(dt) {
  for (let i = PARTS.length - 1; i >= 0; i--) {
    const p = PARTS[i]; p.t += dt;
    if (p.t >= p.life) { PARTS.splice(i, 1); continue; }
    if (p.vx != null) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy += p.g * dt; else { p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt; } }
    if (p.vr) p.r += p.vr * dt;
  }
}
function drawParts(g, layer) {
  for (const p of PARTS) {
    const k = p.t / p.life, a = 1 - k;
    if (layer === 0 && p.k !== 'dust') continue;
    if (layer === 1 && p.k === 'dust') continue;
    if (p.k === 'dust') { g.fillStyle = `rgba(240,210,190,${0.28 * a})`; g.beginPath(); g.arc(p.x, p.y, p.s + k * 6, 0, TAU); g.fill(); }
    else if (p.k === 'star') { g.fillStyle = p.c; g.globalAlpha = a; star(g, p.x, p.y, p.s * (1 - k * 0.5)); g.globalAlpha = 1; }
    else if (p.k === 'crumb') { g.fillStyle = p.c; g.globalAlpha = a; g.beginPath(); g.arc(p.x, p.y, p.s, 0, TAU); g.fill(); g.globalAlpha = 1; }
    else if (p.k === 'conf') { g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.min(1, a * 2); g.fillStyle = p.c; g.fillRect(-p.s, -p.s * 0.45, p.s * 2, p.s * 0.9); g.restore(); }
    else if (p.k === 'ring') { g.strokeStyle = p.c; g.globalAlpha = a; g.lineWidth = 3 * a + 1; g.beginPath(); g.arc(p.x, p.y, p.s + easeOut(k) * 34, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    else if (p.k === 'petal') { g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.min(1, Math.min(k, a) * 4) * 0.85; g.fillStyle = p.c; g.beginPath(); g.ellipse(0, 0, p.s, p.s * 0.55, 0, 0, TAU); g.fill(); g.restore(); }
    else if (p.k === 'steam') { g.fillStyle = `rgba(255,240,230,${0.16 * Math.sin(k * Math.PI)})`; g.beginPath(); g.arc(p.x, p.y, p.s + k * 8, 0, TAU); g.fill(); }
  }
}
function star(g, x, y, r) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, rr2 = i % 2 ? r * 0.38 : r; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } g.closePath(); g.fill(); }

let ambientT = 0;
function ambientParts(dt, t) {
  ambientT -= dt;
  if (ambientT > 0) return;
  ambientT = 0.12;
  // marigold petals drifting down from the canopy, near the camera
  const hw = VW / 2 / cam.z, hh = VH / 2 / cam.z;
  if (Math.random() < 0.55) addPart({ k: 'petal', x: cam.x + rand(-hw, hw), y: cam.y + rand(-hh, hh), vx: rand(-14, 14), vy: rand(10, 26), life: rand(3, 5), t: 0, s: rand(2.6, 4), r: rand(0, 6), vr: rand(-1.5, 1.5), c: pick(['#ff9f1c', '#ffc93c', '#ff9f1c', '#fff6e0', '#e8295f']) });
  // buffet steam
  if (Math.random() < 0.5) { const yy = 508 + ri(0, 4) * 62; addPart({ k: 'steam', x: 223 + rand(-6, 6), y: yy, vx: rand(-5, 5), vy: -rand(14, 24), life: 1.6, t: 0, s: rand(4, 7) }); }
}

// ---------------------------------------------------------------- dynamic world pieces
function drawDanceFloor(g, t, djOn) {
  const nx = 8, ny = 7, tw = DANCE.w / nx, th = DANCE.h / ny;
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const h = (i * 37 + j * 53 + t * (djOn ? 220 : 40)) % 360;
    const wave = Math.sin(t * (djOn ? 7 : 2) - (i + j) * 0.7);
    const on = wave > (djOn ? 0.1 : 0.55);
    const L2 = on ? (djOn ? 58 : 46) : 18, A = on ? (djOn ? 0.85 : 0.5) : 0.35;
    const x = DANCE.x + i * tw + 3, y = DANCE.y + j * th + 3;
    const gr = g.createRadialGradient(x + tw / 2, y + th / 2, 2, x + tw / 2, y + th / 2, tw * 0.75);
    gr.addColorStop(0, `hsla(${h},95%,${L2 + 8}%,${A})`); gr.addColorStop(1, `hsla(${h},95%,${L2 - 10}%,${A * 0.5})`);
    g.fillStyle = gr; g.fillRect(x, y, tw - 6, th - 6);
  }
  g.globalCompositeOperation = 'source-over';
  // glass reflection streak
  const rg = g.createLinearGradient(DANCE.x, DANCE.y, DANCE.x + DANCE.w, DANCE.y + DANCE.h);
  rg.addColorStop(0.3, 'rgba(255,255,255,0)'); rg.addColorStop(0.42, 'rgba(255,255,255,.08)'); rg.addColorStop(0.5, 'rgba(255,255,255,0)');
  g.fillStyle = rg; g.fillRect(DANCE.x, DANCE.y, DANCE.w, DANCE.h);
  // marquee bulbs around the frame
  const per = 2 * (DANCE.w + DANCE.h) + 80, n = 44;
  for (let k = 0; k < n; k++) {
    let d = k / n * per, x, y; const x0 = DANCE.x - 10, y0 = DANCE.y - 10, w2 = DANCE.w + 20, h2 = DANCE.h + 20;
    if (d < w2) { x = x0 + d; y = y0; } else if ((d -= w2) < h2) { x = x0 + w2; y = y0 + d; } else if ((d -= h2) < w2) { x = x0 + w2 - d; y = y0 + h2; } else { d -= w2; x = x0; y = y0 + h2 - Math.min(d, h2); }
    const on = (k + Math.floor(t * (djOn ? 12 : 4))) % 3 === 0;
    g.fillStyle = on ? '#fff3c4' : '#7a5a20'; g.beginPath(); g.arc(x, y, 2.6, 0, TAU); g.fill();
  }
}

function drawDJLive(g, t, djOn) {
  const Rc = RECTS[3];
  for (let k = 0; k < 10; k++) { const lv = Math.abs(Math.sin(t * (djOn ? 9 : 3) + k * 0.8)); g.fillStyle = `hsl(${(k * 30 + t * 80) % 360},90%,${40 + lv * 25}%)`; g.fillRect(Rc.x + 44 + k * 4.2, Rc.y + Rc.h - 9 - lv * 6, 3, 3 + lv * 6); }
  g.font = '700 13px "Baloo 2", sans-serif'; g.textAlign = 'center';
  const glowA = 0.6 + 0.4 * Math.sin(t * (djOn ? 12 : 3));
  g.fillStyle = `rgba(110,200,255,${glowA})`; g.fillText('DJ SONU', Rc.x + Rc.w / 2, Rc.y - 8);
  // DJ Sonu himself, nodding
  drawCousin(g, Rc.x + Rc.w / 2, Rc.y + Rc.h + 16, { c: '#1b1b22', skin: '#c4844f', acc: 'cap', face: -Math.PI / 2 + Math.sin(t * (djOn ? 10 : 4)) * 0.3, s: 0.92, armsUp: djOn ? t * 12 : 0 });
}

function drawCone(g, a, t) {
  if (a.kind === 'r' || a.st === 3 || a.st === 6 || a.st === 7 || a.st === 8) return;
  const [cr, ch] = coneOf(a.kind);
  const range = cr * (V.ev && V.ev.k === 'power' ? 0.85 : 1);
  const alert = a.st === 1 || a.st === 2 || a.st === 5, cool = a.st === 4;
  const c = alert ? '255,72,72' : a.kind === 'm' ? '255,180,90' : '255,226,140';
  const gr = g.createRadialGradient(a.x, a.y, 14, a.x, a.y, range);
  const base = cool ? 0.05 : alert ? 0.34 : 0.2;
  gr.addColorStop(0, `rgba(${c},${base})`); gr.addColorStop(0.7, `rgba(${c},${base * 0.55})`); gr.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = gr; g.beginPath(); g.moveTo(a.x, a.y); g.arc(a.x, a.y, range, a.dir - ch, a.dir + ch); g.closePath(); g.fill();
  if (!cool) {
    g.strokeStyle = `rgba(${c},${alert ? 0.55 : 0.28})`; g.lineWidth = 1.5; g.setLineDash([6, 8]); g.lineDashOffset = -t * 30;
    g.beginPath(); g.arc(a.x, a.y, range - 2, a.dir - ch, a.dir + ch); g.stroke(); g.setLineDash([]);
  }
}

function drawHorse(g, ev, t) {
  const e = now() - V.evStart, y = ev.y;
  if (e < 1.7) {
    const a = 0.22 + 0.16 * Math.sin(t * 16);
    g.fillStyle = `rgba(255,70,70,${a})`; g.fillRect(WALL, y - 58, W - 2 * WALL, 116);
    g.strokeStyle = 'rgba(255,201,60,.9)'; g.setLineDash([22, 14]); g.lineDashOffset = -t * 120; g.lineWidth = 3;
    g.beginPath(); g.moveTo(WALL, y - 58); g.lineTo(W - WALL, y - 58); g.moveTo(WALL, y + 58); g.lineTo(W - WALL, y + 58); g.stroke(); g.setLineDash([]);
    g.font = '20px "Yatra One", sans-serif'; g.textAlign = 'center';
    for (let x = 120; x < W; x += 340) { const xx = x + ((t * 300) % 340); g.lineWidth = 5; g.strokeStyle = 'rgba(30,0,10,.85)'; g.strokeText('Baraat aa rahi hai  →', xx, y + 7); g.fillStyle = '#ffd36b'; g.fillText('Baraat aa rahi hai  →', xx, y + 7); }
    return;
  }
  const hx = -180 + (e - 1.7) * 900;
  if (Math.random() < 0.7) addPart({ k: 'dust', x: hx - 60 + rand(-10, 10), y: y + 24 + rand(-8, 8), vx: -40, vy: -10, life: 0.7, t: 0, s: rand(5, 9) });
  // the band
  for (let i = 0; i < 5; i++) {
    const bx = hx - 130 - i * 44, by = y + Math.sin(t * 12 + i) * 5 + (i % 2 ? -24 : 24);
    drawCousin(g, bx, by, { c: '#d62828', skin: SKIN[i % 4], acc: 'cap', face: 0, happy: true, moving: true, walk: t * 14 + i, s: 0.9 });
    g.fillStyle = '#ffd36b'; g.beginPath(); g.moveTo(bx + 10, by - 16); g.lineTo(bx + 30, by - 24); g.lineTo(bx + 30, by - 8); g.closePath(); g.fill();
  }
  g.save(); g.translate(hx, y);
  const gal = Math.sin(t * 22);
  g.fillStyle = 'rgba(10,0,4,.4)'; g.beginPath(); g.ellipse(0, 28, 72, 16, 0, 0, TAU); g.fill();
  g.strokeStyle = '#cfc6b8'; g.lineWidth = 9; g.lineCap = 'round';
  [[-38, 1], [-24, -1], [28, -1], [42, 1]].forEach(([lx, s]) => { g.beginPath(); g.moveTo(lx, 6); g.lineTo(lx + gal * 14 * s, 30); g.stroke(); });
  const hg = g.createLinearGradient(0, -24, 0, 24); hg.addColorStop(0, '#ffffff'); hg.addColorStop(1, '#cfc6b8');
  g.fillStyle = hg; g.beginPath(); g.ellipse(0, 0, 58, 24, 0, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(58, -20, 26, 14, -0.6, 0, TAU); g.fill();
  g.fillStyle = '#1b0710'; g.beginPath(); g.arc(70, -26, 3, 0, TAU); g.fill();
  g.fillStyle = '#c2185b'; rr(g, -34, -24, 62, 40, 8); g.fill();
  g.fillStyle = '#ffc93c'; for (let i = -28; i < 26; i += 9) { g.beginPath(); g.arc(i, 14, 3.4, 0, TAU); g.fill(); }
  g.fillStyle = '#ff9f1c'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(44 + i * 4, -36 + Math.sin(i) * 3, 4, 0, TAU); g.fill(); }
  g.strokeStyle = '#f4f0ea'; g.lineWidth = 7; g.beginPath(); g.moveTo(-56, -4); g.quadraticCurveTo(-80, -10 + gal * 8, -90, 6); g.stroke();
  g.restore();
  drawCousin(g, hx - 4, y - 22, { c: '#fff1dc', skin: '#c4844f', acc: 'pagdi', face: 0, noShadow: true, s: 1 });
  // sehra strings over the dulha's face
  g.strokeStyle = 'rgba(255,214,110,.9)'; g.lineWidth = 1.2; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(hx - 2 + i * 3, y - 46); g.lineTo(hx - 2 + i * 3, y - 32); g.stroke(); }
}

// ---------------------------------------------------------------- name tags + speech
function nameTag(g, x, y, text, dot, isMe, bot) {
  g.font = `700 ${isMe ? 13 : 12}px "Baloo 2", sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle';
  const tw = g.measureText(text).width, bw = bot ? 26 : 0, w = tw + 22 + bw, h = 19;
  g.fillStyle = isMe ? 'rgba(60,12,4,.86)' : 'rgba(22,3,11,.74)'; rr(g, x - w / 2, y - h / 2, w, h, h / 2); g.fill();
  if (isMe) { g.strokeStyle = 'rgba(255,201,60,.9)'; g.lineWidth = 1.4; g.stroke(); }
  g.fillStyle = dot; g.beginPath(); g.arc(x - w / 2 + 10, y, 4, 0, TAU); g.fill();
  g.fillStyle = isMe ? '#ffd36b' : '#fff1dc'; g.fillText(text, x - w / 2 + 18, y + 0.5);
  if (bot) { g.font = '600 10px "Baloo 2", sans-serif'; g.fillStyle = '#d9a7bc'; g.fillText('bot', x - w / 2 + 22 + tw, y + 1); }
  g.textBaseline = 'alphabetic';
}
function speech(g, x, y, text, kind, age = 1) {
  g.font = '700 15px Kalam, sans-serif';
  const maxW = 230, words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { const t2 = cur ? cur + ' ' + w : w; if (g.measureText(t2).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t2; }
  if (cur) lines.push(cur);
  const lh = 18, w = Math.max(...lines.map((l) => g.measureText(l).width)) + 24, h = lines.length * lh + 13;
  const sc = 0.92 + 0.08 * easeOut(Math.min(1, age / 0.16));
  g.save(); g.translate(x, y); g.scale(sc, sc); g.globalAlpha = Math.min(1, age / 0.1);
  const bx = -w / 2, by = -h - 12;
  g.fillStyle = 'rgba(10,0,4,.32)'; rr(g, bx + 2, by + 4, w, h, 11); g.fill();
  const aunty = kind === 'aunty';
  g.fillStyle = aunty ? '#fff4e2' : '#ffd24d'; rr(g, bx, by, w, h, 11); g.fill();
  g.beginPath(); g.moveTo(-8, by + h - 1); g.lineTo(6, by + h - 1); g.lineTo(-3, by + h + 10); g.closePath(); g.fill();
  if (aunty) { g.strokeStyle = '#e04a86'; g.lineWidth = 1.5; rr(g, bx, by, w, h, 11); g.stroke(); }
  g.fillStyle = '#2b0a16'; g.textAlign = 'center';
  lines.forEach((l, i) => g.fillText(l, 0, by + 21 + i * lh));
  g.restore();
}
function popup(s, x, y) { V.popups.push({ s, x, y, t0: now() }); }

// ---------------------------------------------------------------- characters in the world
function drawPlayer(g, p, t, isMe) {
  const ro = V.roster[p.id] || { n: '?', c: '#ccc', a: 'specs' };
  const moving = hyp(p.vx || 0, p.vy || 0) > 20;
  const fade = p.imm && Math.floor(t * 10) % 2 === 0;
  if (fade) g.globalAlpha = 0.5;
  if (!p.skin) p.skin = skinOf(p.id);
  if (!p.blinkAt || t > p.blinkAt + 0.13) p.blinkAt = t + rand(1.5, 4.5) * (p.blinkAt ? 1 : 0.5);
  const blink = t > p.blinkAt && t < p.blinkAt + 0.13;
  const eating = p.lastEat && t - p.lastEat < 0.5;
  // a little hop on pickup is handled by squash
  drawCousin(g, p.x, p.y, {
    c: ro.c, acc: ro.a, skin: p.skin, face: p.f, walk: p.walk, moving, blink, faceImg: faceOf(p.id),
    scared: p.st === 1, happy: p.carry > 0 && p.st !== 1, chew: eating ? t * 18 : null,
    squash: moving ? Math.sin(p.walk * 2) * 0.035 : Math.sin(t * 2.4 + p.x) * 0.012,
    lean: p.dz ? Math.sin(t * 3 + p.x * 0.01) * 0.16 : moving ? clamp((p.vx || 0) / 2400, -0.08, 0.08) : 0,
  });
  if (p.dz) for (let k = 0; k < 3; k++) { const a = t * 4 + k * TAU / 3; g.fillStyle = k === 1 ? '#c49bff' : '#9ff0bf'; star(g, p.x + Math.cos(a) * 15, p.y - 32 + Math.sin(a) * 5, 4.2); }
  if (p.carry > 0) {
    const bob = moving ? Math.abs(Math.sin(p.walk)) * 2.4 : 0;
    const px = p.x + 15, py = p.y - bob - 2;
    const wob = Math.sin(t * 9 + p.walk) * Math.min(1, p.carry / 4) * (moving ? 3.2 : 1);
    const ps = plateSpr(); g.drawImage(ps, px - 23, py - 10, 46, 20);
    const rows = [4, 3, 1]; let n = 0;
    for (let row = 0; row < 3 && n < p.carry; row++) {
      const k = Math.min(rows[row], p.carry - n);
      for (let i = 0; i < k; i++) { drawJamun(g, px + (i - (k - 1) / 2) * 9.2 + wob * row * 0.8, py - 1 - row * 7.5, 5.4); n++; }
    }
    if (p.carry >= 8) drawJamun(g, px + wob * 3, py - 23, 5.4);
    if (p.carry >= 6 && moving) { g.fillStyle = '#9fd8ff'; g.beginPath(); g.ellipse(p.x - 12, p.y - 30 - (t * 30 % 8), 1.6, 2.6, 0, 0, TAU); g.fill(); }
  }
  g.globalAlpha = 1;
}

function drawAunty(g, a, t) {
  const moving = a.st !== 3 && a.st !== 1 && hyp(a.tx - a.x, a.ty - a.y) > 1.5;
  if (moving) a.walk = (a.walk || 0) + 0.16;
  drawAuntyFig(g, a.x, a.y, { kind: a.kind, c: a.color, face: a.dir, walk: a.walk, moving, st: a.st, t, bob: a.bob, skin: a.kind === 'r' ? '#c4844f' : SKIN[(a.bob * 10 | 0) % 3] });
  const r = auntyR(a.kind), top = a.y - r - (a.kind === 'n' ? 34 : 44);
  const age = t - (a.stT || 0);
  if (a.st === 1) bigMark(g, a.x, top, '!', '#ffc93c', age);
  else if (a.st === 2 || a.st === 5) bigMark(g, a.x, top, a.st === 5 ? '!!' : '!', '#ff5a5a', age);
  else if (a.st === 6) smallTag(g, a.x, top + 8, 'paneer…');
  else if (a.st === 4 && age < 1.5) smallTag(g, a.x, top + 8, 'hmph.');
}
function bigMark(g, x, y, s, col, age) {
  const k = Math.min(1, age / 0.22), sc = 0.4 + 0.6 * easeOutBack(k);
  g.save(); g.translate(x, y + Math.sin(now() * 10) * 1.5); g.scale(sc, sc);
  g.fillStyle = 'rgba(10,0,4,.4)'; g.beginPath(); g.arc(1, 3, 15, 0, TAU); g.fill();
  g.fillStyle = col; g.beginPath(); g.arc(0, 0, 15, 0, TAU); g.fill(); g.strokeStyle = '#1b0710'; g.lineWidth = 2.5; g.stroke();
  g.font = '24px "Yatra One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1b0710'; g.fillText(s, 0, 2);
  g.restore(); g.textBaseline = 'alphabetic';
}
function smallTag(g, x, y, s) {
  g.font = '700 14px Kalam, sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(20,3,10,.85)'; g.strokeText(s, x, y); g.fillStyle = '#fff1dc'; g.fillText(s, x, y);
}

// ---------------------------------------------------------------- lighting
let lightCv = null, lg = null, staticLight = null;
const LS = COARSE ? 0.3 : 0.4, SLS = 0.125;
function buildStaticLight() {
  const c = document.createElement('canvas'); c.width = Math.ceil((W + 2 * MG) * SLS); c.height = Math.ceil((H + 2 * MG) * SLS);
  const g = c.getContext('2d'); g.scale(SLS, SLS); g.translate(MG, MG);
  g.fillStyle = 'rgb(142,112,140)'; g.fillRect(-MG, -MG, W + 2 * MG, H + 2 * MG);
  g.globalCompositeOperation = 'lighter';
  const L = (x, y, r, rgb, a) => { g.globalAlpha = a; g.drawImage(lightSpr(rgb), x - r, y - r, r * 2, r * 2); };
  for (const [x, y] of CHANDELIERS) L(x, y, 430, '255,214,160', 0.55);
  L(1000, 120, 330, '255,200,140', 0.8);
  HIDE.forEach((hh) => L(hh.x, hh.y, 170, '150,255,190', 0.32));
  return c;
}
const CHANDELIERS = [[430, 330], [1000, 360], [1570, 330], [430, 960], [1570, 960], [1000, 1150], [250, 650], [1500, 650]];
function lightPass(tr, t, ev, mp) {
  const w = Math.ceil(cv.width * LS), h = Math.ceil(cv.height * LS);
  if (!lightCv || lightCv.width !== w || lightCv.height !== h) { lightCv = document.createElement('canvas'); lightCv.width = w; lightCv.height = h; lg = lightCv.getContext('2d'); }
  const power = ev && ev.k === 'power', djOn = ev && ev.k === 'dj';
  lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1;
  lg.fillStyle = power ? 'rgb(16,10,26)' : 'rgb(142,112,140)'; lg.fillRect(0, 0, w, h);
  lg.setTransform(tr[0] * LS, 0, 0, tr[3] * LS, tr[4] * LS, tr[5] * LS);
  if (!power) { if (!staticLight) staticLight = buildStaticLight(); lg.drawImage(staticLight, -MG, -MG, W + 2 * MG, H + 2 * MG); }
  lg.globalCompositeOperation = 'lighter';
  const L = (x, y, r, rgb, a) => { lg.globalAlpha = a; lg.drawImage(lightSpr(rgb), x - r, y - r, r * 2, r * 2); };
  if (!power) {
    L(1000, 820, 330, `${djOn ? '255,120,220' : '255,170,210'}`, djOn ? 0.55 + 0.25 * Math.sin(t * 12) : 0.32);
    L(980, 1130, 120, '120,200,255', 0.35 + 0.2 * Math.sin(t * 6));
  }
  if (V.mint) L(MINT.x - 40, MINT.y, power ? 110 : 170, '140,255,200', power ? 0.5 : 0.55);
  // the dessert counter always glows. the jamuns are calling.
  L(1760, 650, power ? 150 : 260, '255,200,110', power ? 0.45 : 0.75 + 0.08 * Math.sin(t * 2));
  // aunty torches
  for (const a of V.aunties) {
    if (a.kind === 'r' || a.st === 3 || a.st === 6 || a.st === 7 || a.st === 8) { L(a.x, a.y, 70, '255,220,180', power ? 0.5 : 0.2); continue; }
    const [cr, ch] = coneOf(a.kind), range = cr * (power ? 0.85 : 1);
    const alert = a.st === 1 || a.st === 2 || a.st === 5;
    lg.save(); lg.beginPath(); lg.moveTo(a.x, a.y); lg.arc(a.x, a.y, range * 1.05, a.dir - ch, a.dir + ch); lg.closePath(); lg.clip();
    L(a.x, a.y, range * 1.1, alert ? '255,120,110' : '255,236,200', power ? 1 : alert ? 0.5 : 0.35);
    lg.restore();
    L(a.x, a.y, 60, '255,220,180', power ? 0.5 : 0.15);
  }
  // cousins carry their own little glow (phone screens, obviously)
  for (const id in V.players) { const p = V.players[id], meP = id === me.id; L(p.x, p.y, meP ? (power ? 170 : 130) : (power ? 80 : 60), '255,236,210', meP ? (power ? 0.9 : 0.35) : (power ? 0.5 : 0.15)); }
  if (ev && ev.k === 'baraat') { const e = t - V.evStart; if (e > 1.7) L(-180 + (e - 1.7) * 900 - 80, ev.y, 260, '255,220,150', 0.8); }
  if (V.flashA > 0) { lg.globalAlpha = 1; lg.setTransform(1, 0, 0, 1, 0, 0); lg.fillStyle = `rgba(255,255,255,${V.flashA})`; lg.fillRect(0, 0, w, h); }
  lg.globalAlpha = 1;
  cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.globalCompositeOperation = 'multiply'; cx.drawImage(lightCv, 0, 0, cv.width, cv.height);
  cx.globalCompositeOperation = 'source-over';
}

// overhead layer: fairy-light strings + the big jhoomar, with parallax
const JHOOMAR = { x: 1000, y: 820 };
const STRINGS = [[60, 60], [520, 30], [1480, 30], [1940, 60], [1970, 650], [1940, 1240], [1480, 1270], [520, 1270], [60, 1240], [30, 650]];
function overheadPass(g, t, ev) {
  const power = ev && ev.k === 'power';
  g.save(); g.translate(cam.x, cam.y); g.scale(1.1, 1.1); g.translate(-cam.x, -cam.y);
  g.lineWidth = 1.4; g.strokeStyle = 'rgba(255,205,140,.22)';
  const bulbs = [];
  STRINGS.forEach(([ex, ey], si) => {
    const mx = (JHOOMAR.x + ex) / 2 + (ey - JHOOMAR.y) * 0.06, my = (JHOOMAR.y + ey) / 2 - (ex - JHOOMAR.x) * 0.06;
    g.beginPath(); g.moveTo(JHOOMAR.x, JHOOMAR.y); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
    const n = Math.floor(hyp(ex - JHOOMAR.x, ey - JHOOMAR.y) / 46);
    for (let k = 2; k <= n; k++) { const u = k / n, x = (1 - u) * (1 - u) * JHOOMAR.x + 2 * (1 - u) * u * mx + u * u * ex, y = (1 - u) * (1 - u) * JHOOMAR.y + 2 * (1 - u) * u * my + u * u * ey; bulbs.push([x, y, k + si * 7]); }
  });
  for (const [x, y, k] of bulbs) {
    const tw = 0.55 + 0.45 * Math.sin(t * 2.6 + k * 1.9);
    if (power) { g.fillStyle = '#3a2a1a'; g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill(); continue; }
    const col = k % 4 === 0 ? '255,160,200' : '255,214,140';
    g.globalCompositeOperation = 'lighter'; glow(g, x, y, 16, col, 0.35 * tw); g.globalCompositeOperation = 'source-over';
    g.fillStyle = `rgba(255,248,225,${0.6 + 0.4 * tw})`; g.beginPath(); g.arc(x, y, 2.3, 0, TAU); g.fill();
  }
  // jhoomar
  g.save(); g.translate(JHOOMAR.x, JHOOMAR.y); g.scale(1.08, 1.08);
  g.globalAlpha = 0.9;
  for (let ring = 0; ring < 3; ring++) {
    const rad = 16 + ring * 13, n = 10 + ring * 6;
    g.strokeStyle = 'rgba(232,182,73,.75)'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, rad, 0, TAU); g.stroke();
    for (let k = 0; k < n; k++) { const a = k / n * TAU + ring * 0.2 + t * 0.05; g.fillStyle = power ? '#5a4a3a' : (k + ring) % 3 ? '#f2fbff' : '#ffd6ea'; g.beginPath(); g.arc(Math.cos(a) * rad, Math.sin(a) * rad, 2.3, 0, TAU); g.fill(); }
  }
  const jg = g.createRadialGradient(-3, -3, 1, 0, 0, 11); jg.addColorStop(0, '#fff1c2'); jg.addColorStop(1, '#a57422');
  g.fillStyle = jg; g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fill();
  g.globalAlpha = 1;
  if (!power) { g.globalCompositeOperation = 'lighter'; glow(g, 0, 0, 90, '255,226,180', 0.35); g.globalCompositeOperation = 'source-over'; }
  g.restore();
  g.restore();
}

function vignette() {
  if (!vignetteCv) {
    vignetteCv = document.createElement('canvas'); vignetteCv.width = Math.max(1, Math.round(VW / 2)); vignetteCv.height = Math.max(1, Math.round(VH / 2));
    const g = vignetteCv.getContext('2d'), w = vignetteCv.width, h = vignetteCv.height;
    const gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.hypot(w, h) * 0.6);
    gr.addColorStop(0, 'rgba(14,0,8,0)'); gr.addColorStop(1, 'rgba(14,0,8,.62)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }
  cx.drawImage(vignetteCv, 0, 0, VW, VH);
}

// ---------------------------------------------------------------- frame
let lastFrame = now();
function frame() {
  const t = now(); const dt = Math.min(0.05, t - lastFrame); lastFrame = t;
  if (screen === 'game') {
    localUpdate(dt);
    Snd.tick(dt, V.ph === 'play');
    render(t, dt);
    updateHud(t);
  } else if (screen === 'title') heroFrame(t, dt);
  requestAnimationFrame(frame);
}

function render(t, dt) {
  if (!staticLayer) staticLayer = buildStatic();
  const k = 1 - Math.exp(-12 * dt);
  for (const id in V.players) {
    const p = V.players[id];
    if (id === me.id && L.init) { p.vx = (L.x - p.x) / Math.max(dt, 0.001); p.vy = (L.y - p.y) / Math.max(dt, 0.001); p.x = L.x; p.y = L.y; p.f = L.f; if (L.moving) p.walk = L.walkT; }
    else {
      const ox = p.x, oy = p.y;
      p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k;
      if (hyp(p.tx - p.x, p.ty - p.y) > 220) { p.x = p.tx; p.y = p.ty; }
      p.vx = (p.x - ox) / Math.max(dt, 0.001); p.vy = (p.y - oy) / Math.max(dt, 0.001);
      p.f += angDiff(p.tf, p.f) * k;
      if (hyp(p.vx, p.vy) > 20) p.walk += dt * 11;
    }
    if (hyp(p.vx, p.vy) > 60) { p.dustT = (p.dustT || 0) - dt; if (p.dustT <= 0) { p.dustT = 0.13; addPart({ k: 'dust', x: p.x + rand(-5, 5), y: p.y + 14, vx: -p.vx * 0.08, vy: -8, life: 0.5, t: 0, s: rand(2.5, 4) }); } }
  }
  for (const a of V.aunties) { a.x += (a.tx - a.x) * k; a.y += (a.ty - a.y) * k; a.dir += angDiff(a.tdir, a.dir) * Math.min(1, k * 1.4); }
  updParts(dt); ambientParts(dt, t);

  const mp0 = myView();
  // camera: frame the player, lead in the direction of travel
  let z = Math.min(VW / 940, VH / 600) * (VW < 700 ? 1.15 : 1);
  const ev = V.ev, evE = ev ? t - V.evStart : 0;
  cam.lx += (L.vx * 0.22 - cam.lx) * (1 - Math.exp(-2.5 * dt)); cam.ly += (L.vy * 0.22 - cam.ly) * (1 - Math.exp(-2.5 * dt));
  let tx = L.x + cam.lx, ty = L.y + cam.ly;
  if (ev && ev.k === 'photo' && evE > 1.2 && evE < PHOTO_FLASH + 0.6) { tx = 1000; ty = 250; z *= 1.3; }
  cam.zs = cam.zs == null ? z : cam.zs + (z - cam.zs) * (1 - Math.exp(-4 * dt)); z = cam.zs;
  const halfW = VW / 2 / z, halfH = VH / 2 / z, M2 = 64;
  tx = W + 2 * M2 > halfW * 2 ? clamp(tx, halfW - M2, W - halfW + M2) : W / 2;
  ty = H + 2 * M2 > halfH * 2 ? clamp(ty, halfH - M2, H - halfH + M2) : H / 2;
  if (!cam.init) { cam.x = tx; cam.y = ty; cam.init = true; }
  cam.x += (tx - cam.x) * (1 - Math.exp(-6 * dt)); cam.y += (ty - cam.y) * (1 - Math.exp(-6 * dt)); cam.z = z;
  V.shake = Math.max(0, V.shake - dt);
  const shk = V.shake > 0 ? V.shake * 14 : 0;
  const dz = mp0 && mp0.dz ? 1 : 0;
  const sx = (Math.random() - 0.5) * shk + dz * Math.sin(t * 2.1) * 16, sy = (Math.random() - 0.5) * shk + dz * Math.cos(t * 1.6) * 11;
  const tr = [DPR * z, 0, 0, DPR * z, DPR * (VW / 2 - cam.x * z + sx), DPR * (VH / 2 - cam.y * z + sy)];

  cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.fillStyle = '#16030b'; cx.fillRect(0, 0, cv.width, cv.height);
  cx.setTransform(...tr);
  cx.drawImage(staticLayer, -MG, -MG, W + 2 * MG, H + 2 * MG);
  const djOn = ev && ev.k === 'dj';
  drawDanceFloor(cx, t, djOn);

  const mp = myView();
  // hideouts breathe when you have something to eat
  if (mp && mp.carry > 0) for (const h of HIDE) { const pu = 0.5 + 0.5 * Math.sin(t * 4); cx.strokeStyle = `rgba(126,224,161,${0.3 + 0.35 * pu})`; cx.lineWidth = 4; cx.beginPath(); cx.arc(h.x, h.y, HIDE_R + 4 + pu * 5, 0, TAU); cx.stroke(); }
  // jamuns pop in, then glint
  for (const j of V.jamuns) {
    const age = t - j.b, s = age < 0.4 ? Math.max(0.05, easeOutBack(age / 0.4)) : 1;
    const hop = age < 0.4 ? Math.sin(age / 0.4 * Math.PI) * 9 : 0;
    drawJamun(cx, j.x, j.y - hop, 7.5, s);
    const gl = (t * 0.7 + (j.x * 0.013 + j.y * 0.007)) % 3;
    if (gl < 0.18) { cx.fillStyle = `rgba(255,250,230,${1 - gl / 0.18})`; star(cx, j.x - 3, j.y - 4, 4); }
  }
  for (const a of V.aunties) drawCone(cx, a, t);
  drawParts(cx, 0);
  // eat progress rings
  for (const id in V.players) {
    const p = V.players[id]; if (!p.carry || p.st === 1) continue;
    if (!HIDE.some((h) => hyp(h.x - p.x, h.y - p.y) < HIDE_R)) continue;
    const prog = clamp((t - (p.lastEat || t)) / EAT_T, 0, 1);
    cx.strokeStyle = 'rgba(10,0,4,.5)'; cx.lineWidth = 5; cx.beginPath(); cx.ellipse(p.x, p.y + 14, 22, 9, 0, 0, TAU); cx.stroke();
    cx.strokeStyle = '#7ee0a1'; cx.lineWidth = 3; cx.beginPath(); cx.ellipse(p.x, p.y + 14, 22, 9, 0, -Math.PI / 2, -Math.PI / 2 + prog * TAU); cx.stroke();
  }
  drawMintLive(cx, t);
  for (const id in V.players) {
    const p = V.players[id]; if (!p.dr) continue;
    const prog = clamp(p.dr / (DRINK_T * 10), 0, 1);
    cx.strokeStyle = 'rgba(10,0,4,.5)'; cx.lineWidth = 5; cx.beginPath(); cx.ellipse(p.x, p.y + 14, 22, 9, 0, 0, TAU); cx.stroke();
    cx.strokeStyle = '#8dffc4'; cx.lineWidth = 3; cx.beginPath(); cx.ellipse(p.x, p.y + 14, 22, 9, 0, -Math.PI / 2, -Math.PI / 2 + prog * TAU); cx.stroke();
  }
  // y-sorted characters + DJ
  const ents = [];
  for (const id in V.players) ents.push({ y: V.players[id].y, d: () => drawPlayer(cx, V.players[id], t, id === me.id) });
  for (const a of V.aunties) ents.push({ y: a.y, d: () => drawAunty(cx, a, t) });
  ents.push({ y: RECTS[3].y + RECTS[3].h + 16, d: () => drawDJLive(cx, t, djOn) });
  ents.sort((a, b) => a.y - b.y).forEach((e) => e.d());
  if (ev && ev.k === 'baraat') drawHorse(cx, ev, t);
  drawParts(cx, 1);

  // photo capture happens before the UI overlays
  const capture = ev && ev.k === 'photo' && evE >= PHOTO_FLASH && !V.photoTaken;
  if (capture) { V.photoTaken = true; V.flashA = 1; Snd.flash(); }
  if (!ev || ev.k !== 'photo') V.photoTaken = false;

  lightPass(tr, t, ev, mp);
  cx.setTransform(...tr);
  overheadPass(cx, t, ev);
  if (capture) capturePhoto();

  // labels, bubbles, popups sit above the lighting so they stay readable
  for (const id in V.players) {
    const p = V.players[id], ro = V.roster[id] || { n: '?', c: '#ccc' }, meP = id === me.id;
    nameTag(cx, p.x, p.y + 30, ro.n, ro.c, meP, ro.b);
    if (meP && p.st !== 1) { const by = p.y - 48 - Math.abs(Math.sin(t * 4)) * 4 - (p.carry > 4 ? 14 : 0); cx.fillStyle = '#ffc93c'; cx.strokeStyle = '#3a0718'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(p.x - 7, by - 8); cx.lineTo(p.x + 7, by - 8); cx.lineTo(p.x, by); cx.closePath(); cx.stroke(); cx.fill(); }
  }
  for (const a of V.aunties) { if (a.kind !== 'n' || a.st === 3) { const r = auntyR(a.kind); cx.font = '700 12px "Baloo 2", sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 4; cx.strokeStyle = 'rgba(20,3,10,.85)'; cx.strokeText(a.name, a.x, a.y + r + 14); cx.fillStyle = a.kind === 'r' ? '#e4c1ff' : a.kind === 'm' ? '#ffd9a0' : '#ffd6e4'; cx.fillText(a.name, a.x, a.y + r + 14); } }
  const myAunty = mp && mp.st === 1 ? mp.ai : -1;
  V.aunties.forEach((a, i) => { if (a.st === 3 && i !== myAunty) speech(cx, a.x, a.y - (a.kind === 'n' ? 42 : 52), QUESTIONS[a.line] || '…', 'aunty', t - (a.stT || 0)); });
  for (const id in V.bubbles) {
    const b = V.bubbles[id];
    if (t > b.until) { delete V.bubbles[id]; continue; }
    const age = t - (b.until - (b.dur || 2.2));
    if (id.startsWith('conf-')) { const p = V.players[id.slice(5)]; if (!p) continue; const a = V.aunties[p.ai]; if (a) speech(cx, a.x + 44, a.y + 6, b.text, 'aunty', age); continue; }
    const p = V.players[id]; if (!p || p.st === 1) continue;
    speech(cx, p.x, p.y - 34 - (p.carry ? 14 : 0), b.text, b.kind, age);
  }
  V.popups = V.popups.filter((pp) => t - pp.t0 < 0.9);
  for (const pp of V.popups) {
    const e = (t - pp.t0) / 0.9; cx.globalAlpha = 1 - e * e;
    cx.font = '26px "Yatra One", sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 5; cx.strokeStyle = 'rgba(20,3,10,.9)';
    const y = pp.y - easeOut(e) * 36; cx.strokeText(pp.s, pp.x, y); cx.fillStyle = '#9ff0bf'; cx.fillText(pp.s, pp.x, y); cx.globalAlpha = 1;
  }

  // screen space
  cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  vignette();
  if (mp && mp.dz) {
    const pu = 0.5 + 0.5 * Math.sin(t * 3);
    const dg = cx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.25, VW / 2, VH / 2, Math.hypot(VW, VH) * 0.6);
    dg.addColorStop(0, 'rgba(120,255,190,0)'); dg.addColorStop(1, `rgba(${pu > 0.5 ? '110,40,150' : '40,160,110'},${0.3 + 0.15 * pu})`);
    cx.fillStyle = dg; cx.fillRect(0, 0, VW, VH);
  }
  if (V.flashA > 0) { cx.fillStyle = `rgba(255,252,240,${V.flashA})`; cx.fillRect(0, 0, VW, VH); V.flashA = Math.max(0, V.flashA - dt * 1.6); }
  if (ev && ev.k === 'photo' && evE > 1 && evE < PHOTO_FLASH) {
    cx.strokeStyle = 'rgba(255,255,255,.9)'; cx.lineWidth = 3; const m = 40, L2 = 44;
    [[m, m, 1, 1], [VW - m, m, -1, 1], [m, VH - m, 1, -1], [VW - m, VH - m, -1, -1]].forEach(([x, y, sx2, sy2]) => { cx.beginPath(); cx.moveTo(x, y + sy2 * L2); cx.lineTo(x, y); cx.lineTo(x + sx2 * L2, y); cx.stroke(); });
    cx.fillStyle = '#ff3b3b'; cx.beginPath(); cx.arc(m + 18, m + 72, 6 + Math.sin(t * 8), 0, TAU); cx.fill();
    cx.font = '700 14px "Baloo 2", sans-serif'; cx.textAlign = 'left'; cx.fillStyle = '#fff'; cx.fillText('REC  photographer uncle', m + 30, m + 77);
    const left = Math.ceil(PHOTO_FLASH - evE);
    cx.font = '56px "Yatra One", sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 6; cx.strokeStyle = 'rgba(20,3,10,.8)'; cx.strokeText(left, VW / 2, VH - 70); cx.fillStyle = '#fff'; cx.fillText(left, VW / 2, VH - 70);
  }
  drawMinimap(t);
}

function capturePhoto() {
  try {
    const w = 640, h = 480, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    const sw = Math.min(cv.width, cv.height * 4 / 3), shh = sw * 3 / 4;
    g.drawImage(cv, (cv.width - sw) / 2, (cv.height - shh) / 2, sw, shh, 0, 0, w, h);
    g.fillStyle = 'rgba(255,170,60,.1)'; g.fillRect(0, 0, w, h);
    g.font = '22px Kalam, sans-serif'; g.fillStyle = '#ffc93c'; g.textAlign = 'right'; g.fillText('Pinky weds Bunty ♥ 2026', w - 14, h - 14);
    V.photo = c.toDataURL('image/jpeg', 0.84);
  } catch (e) {}
}

function drawMinimap(t) {
  const touchy = document.body.classList.contains('touchy');
  if (touchy && VH < 500) return;
  const mw = VW < 700 ? 116 : 164, mh = mw * H / W, x0 = VW - mw - 14, y0 = VH - mh - (touchy ? 136 : 46);
  cx.fillStyle = 'rgba(10,0,4,.4)'; rr(cx, x0 - 5, y0 - 3, mw + 10, mh + 10, 8); cx.fill();
  cx.fillStyle = '#2b0614'; rr(cx, x0 - 5, y0 - 5, mw + 10, mh + 10, 8); cx.fill();
  cx.strokeStyle = 'rgba(232,182,73,.75)'; cx.lineWidth = 1.2; cx.stroke();
  const s = mw / W;
  cx.fillStyle = '#4a0b24'; cx.fillRect(x0, y0, mw, mh);
  cx.fillStyle = 'rgba(232,182,73,.35)'; cx.fillRect(x0 + DANCE.x * s, y0 + DANCE.y * s, DANCE.w * s, DANCE.h * s);
  cx.fillStyle = 'rgba(255,240,220,.25)'; for (const tb of TABLES) { cx.beginPath(); cx.arc(x0 + tb.x * s, y0 + tb.y * s, tb.r * s, 0, TAU); cx.fill(); }
  cx.fillStyle = 'rgba(232,182,73,.55)'; const St = RECTS[0]; cx.fillRect(x0 + St.x * s, y0 + St.y * s, St.w * s, St.h * s);
  cx.fillStyle = 'rgba(126,224,161,.5)'; for (const h of HIDE) { cx.beginPath(); cx.arc(x0 + h.x * s, y0 + h.y * s, HIDE_R * s, 0, TAU); cx.fill(); }
  cx.fillStyle = V.mint ? '#8dffc4' : 'rgba(141,255,196,.35)'; cx.beginPath(); cx.arc(x0 + MINT.x * s, y0 + MINT.y * s, 3.4, 0, TAU); cx.fill();
  const D = RECTS[1]; cx.fillStyle = '#e04a86'; cx.fillRect(x0 + D.x * s, y0 + D.y * s, D.w * s, D.h * s);
  for (const a of V.aunties) {
    const alert = a.st === 1 || a.st === 2 || a.st === 5;
    if (a.kind !== 'r' && a.st !== 3) { const [cr, ch] = coneOf(a.kind); cx.fillStyle = alert ? 'rgba(255,90,90,.35)' : 'rgba(255,214,120,.22)'; cx.beginPath(); cx.moveTo(x0 + a.x * s, y0 + a.y * s); cx.arc(x0 + a.x * s, y0 + a.y * s, cr * s, a.dir - ch, a.dir + ch); cx.closePath(); cx.fill(); }
    cx.fillStyle = alert ? '#ff5a5a' : a.kind === 'r' ? '#c49bff' : '#ffb347'; cx.beginPath(); cx.arc(x0 + a.x * s, y0 + a.y * s, a.kind === 'n' ? 3 : 3.8, 0, TAU); cx.fill();
  }
  for (const id in V.players) {
    const p = V.players[id], ro = V.roster[id], meP = id === me.id;
    if (meP) { cx.strokeStyle = `rgba(255,255,255,${0.4 + 0.4 * Math.sin(t * 5)})`; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(x0 + p.x * s, y0 + p.y * s, 7, 0, TAU); cx.stroke(); }
    cx.fillStyle = (ro && ro.c) || '#fff'; cx.beginPath(); cx.arc(x0 + p.x * s, y0 + p.y * s, meP ? 3.8 : 2.8, 0, TAU); cx.fill();
    cx.strokeStyle = '#1b0710'; cx.lineWidth = 1; cx.stroke();
  }
}

// ---------------------------------------------------------------- portraits for the DOM
const PORT = new Map();
function portrait(key, draw) {
  let u = PORT.get(key); if (u) return u;
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d');
  draw(g); u = c.toDataURL('image/png'); PORT.set(key, u); return u;
}
function cousinPortrait(id, color, acc) {
  const skin = skinOf(id), fi = faceOf(id), fd = fi ? V.faces[id] : '';
  return portrait(`c|${color}|${acc}|${skin}|${fd.length}${fd.slice(-24)}`, (g) => {
    const bg = g.createRadialGradient(48, 40, 4, 48, 48, 50); bg.addColorStop(0, sh(color, -0.25)); bg.addColorStop(1, sh(color, -0.62));
    g.fillStyle = bg; g.beginPath(); g.arc(48, 48, 48, 0, TAU); g.fill();
    g.save(); g.beginPath(); g.arc(48, 48, 46, 0, TAU); g.clip();
    drawCousin(g, 48, 86, { c: color, acc, skin, face: Math.PI / 2, happy: true, s: 2.3, noShadow: true, faceImg: fi });
    g.restore();
  });
}
function auntyPortrait(kind, color) {
  return portrait(`a|${kind}|${color}`, (g) => {
    g.fillStyle = '#fff1dc'; g.beginPath(); g.arc(48, 48, 48, 0, TAU); g.fill();
    g.save(); g.beginPath(); g.arc(48, 48, 46, 0, TAU); g.clip();
    drawAuntyFig(g, 48, 92, { kind, c: color, face: Math.PI / 2, st: 3, t: 0.3, s: 2.25 });
    g.restore();
  });
}

// ---------------------------------------------------------------- title hero: a tiny looping heist
const heroCv = $('#heroCv'); const hg = heroCv ? heroCv.getContext('2d') : null;
let heroT = 0;
function heroFrame(t, dt) {
  if (!hg || !heroCv.offsetParent) return;
  const r = heroCv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(r.width * d), h = Math.round(r.height * d);
  if (heroCv.width !== w || heroCv.height !== h) { heroCv.width = w; heroCv.height = h; }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  heroT += reduce ? 0 : dt;
  const T = reduce ? 2.4 : heroT;
  const S = h / 150; const VWh = w / S;
  const g = hg; g.setTransform(S, 0, 0, S, 0, 0);
  g.clearRect(0, 0, VWh, 150);
  // floor glow
  g.fillStyle = 'rgba(20,0,8,.22)'; g.beginPath(); g.ellipse(VWh / 2, 128, VWh * 0.46, 14, 0, 0, TAU); g.fill();
  // the mithai counter on the right
  const cxR = VWh - 70;
  g.fillStyle = 'rgba(10,0,4,.35)'; g.beginPath(); g.ellipse(cxR + 4, 132, 70, 10, 0, 0, TAU); g.fill();
  for (let k = 0; k < 9; k++) { g.fillStyle = k % 2 ? '#a31349' : '#c2185b'; g.fillRect(cxR - 60 + k * 13.4, 96, 13.4, 34); }
  g.fillStyle = '#e8b649'; g.fillRect(cxR - 60, 94, 120, 3);
  g.fillStyle = '#f8efe0'; rr(g, cxR - 62, 82, 124, 14, 4); g.fill();
  const MAXJ = 5, cycle = 7, ph = T % cycle;
  const taken = ph > 2.2 && ph < 6.4 ? 3 : 0;
  for (let k = 0; k < MAXJ; k++) { const jx = cxR - 44 + k * 22; g.fillStyle = '#c9ced8'; g.beginPath(); g.ellipse(jx, 86, 10, 4, 0, 0, TAU); g.fill(); if (k >= taken) drawJamun(g, jx, 80, 6.5); }
  // aunty sweeping her gaze from the left
  const ax = 70, ay = 112, look = Math.sin(T * 0.9) * 0.6 - 0.1;
  const alert = ph > 4.3 && ph < 5.6;
  const cg = g.createRadialGradient(ax, ay, 8, ax, ay, 190); const cc = alert ? '255,90,90' : '255,226,140';
  cg.addColorStop(0, `rgba(${cc},.35)`); cg.addColorStop(1, `rgba(${cc},0)`); g.fillStyle = cg;
  const dir = alert ? 0 : look; g.beginPath(); g.moveTo(ax, ay); g.arc(ax, ay, 190, dir - 0.4, dir + 0.4); g.closePath(); g.fill();
  // the cousin: walks in, grabs, tiptoes back (and gets spotted)
  let px, face, moving = true, carry = 0;
  if (ph < 2.2) { px = 150 + (cxR - 100 - 150) * easeOut(ph / 2.2); face = 0; }
  else if (ph < 3) { px = cxR - 100; face = 0; moving = false; carry = Math.min(3, Math.floor((ph - 2.2) / 0.25) + 1); }
  else if (ph < 4.3) { px = cxR - 100 - (ph - 3) * 40; face = Math.PI; carry = 3; }
  else if (ph < 5.6) { px = cxR - 152 - (ph - 4.3) * 10; face = Math.PI; carry = 3; moving = false; }
  else { px = cxR - 165 + (ph - 5.6) * 260; face = 0; carry = ph < 6.4 ? 3 : 0; }
  const scared = ph > 4.3 && ph < 5.6;
  const wv = T * 11;
  drawAuntyFig(g, ax, ay, { kind: 'n', c: '#e63946', face: alert ? 0 : look * 0.5 + 0.2, st: alert ? 1 : 0, t: T, s: 1.25 });
  if (alert) bigMark(g, ax, ay - 62, '!', '#ffc93c', ph - 4.3);
  drawCousin(g, px, 118, { c: '#ffc93c', acc: 'shades', skin: SKIN[2], face, walk: wv, moving, happy: carry > 0 && !scared, scared, s: 1.15 });
  if (carry) { const ps = plateSpr(); g.drawImage(ps, px + 4, 108, 40, 18); for (let k = 0; k < carry; k++) drawJamun(g, px + 16 + (k - 1) * 8 + (k === 2 ? -4 : 0), k === 2 ? 106 : 113, 5); }
  if (scared) speech(g, ax + 10, ay - 58, 'Beta! Shaadi kab?', 'aunty', ph - 4.3);
}
