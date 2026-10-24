'use strict';
// ================================================================ HUD
const RING_C = 2 * Math.PI * 27;
let lastBoard = '', lastTimeTxt = '', lastCarry = -1, lastScore = -1;
(function buildPlate() { $('#hudPlate').innerHTML = Array.from({ length: MAX_CARRY }, () => '<i></i>').join(''); })();
function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

function updateHud(t) {
  const mp = myView();
  const score = mp ? mp.score || 0 : 0, carry = mp ? mp.carry || 0 : 0;
  if (score !== lastScore) { $('#hudScore').textContent = score; if (lastScore >= 0 && score > lastScore) bump($('#hudScore')); lastScore = score; }
  const dz = mp && mp.dz ? 1 : 0;
  if (carry * 2 + dz !== lastCarry) {
    const slots = $('#hudPlate').children;
    for (let i = 0; i < slots.length; i++) slots[i].classList.toggle('on', i < carry);
    $('#hudPlateLbl').textContent = dz ? 'Dizzy! Feet at 30%' : carry === 0 ? 'Empty plate' : carry >= MAX_CARRY ? 'Plate full. Go eat!' : carry >= 5 ? `${carry} on plate. Feet slowing.` : `${carry} on plate`;
    $('#hudMe').classList.toggle('full', carry >= MAX_CARRY);
    $('#hudMe').classList.toggle('dizzy', !!dz);
    lastCarry = carry * 2 + dz;
  }
  const tm = Math.max(0, Math.ceil(V.tm));
  const tt = `${Math.floor(tm / 60)}:${String(tm % 60).padStart(2, '0')}`;
  if (tt !== lastTimeTxt) {
    $('#hudTime').textContent = tt; $('#hudClock').classList.toggle('low', tm <= 20 && V.ph === 'play'); lastTimeTxt = tt;
    $('#timeRing').style.strokeDashoffset = (RING_C * (1 - clamp(V.tm / ROUND, 0, 1))).toFixed(1);
  }
  const rows = Object.values(V.players).map((p) => { const ro = V.roster[p.id] || {}; return { id: p.id, s: p.score || 0, n: nameOf(p.id), c: ro.c || '#ccc', a: ro.a }; }).sort((a, b) => b.s - a.s).slice(0, 6);
  const html = rows.map((r, i) => `<li class="${r.id === me.id ? 'me' : ''}"><span class="rk">${i + 1}</span><img src="${cousinPortrait(r.id, r.c, r.a)}" alt=""><span class="nm">${esc(r.n)}</span><b>${r.s}</b></li>`).join('');
  if (html !== lastBoard) { $('#hudBoard').innerHTML = html; lastBoard = html; }
  // caught by an aunty
  const caught = mp && mp.st === 1;
  const m = $('#mash');
  if (caught) {
    if (!m.classList.contains('on')) m.classList.add('on');
    const a = V.aunties[mp.ai];
    if (a) {
      const key = a.kind + a.color;
      if (m.dataset.k !== key) { $('#mashFace').src = auntyPortrait(a.kind, a.color); m.dataset.k = key; }
      $('#mashWho').textContent = `${a.name} is eating your jamuns`;
      const q = `“${QUESTIONS[a.line] || '…'}”`; if ($('#mashQ').textContent !== q) $('#mashQ').textContent = q;
    }
    const left = Math.max(0, (mp.need || 0) - (mp.mash || 0));
    $('#mashFill').style.transform = `scaleX(${Math.min(1, (mp.mash || 0) / Math.max(1, mp.need)).toFixed(3)})`;
    $('#mashLeft').textContent = left === 1 ? '1 to go' : `${left} to go`;
    $('#tShove').textContent = 'Excuse!';
  } else if (m.classList.contains('on')) { m.classList.remove('on'); $('#tShove').textContent = 'Shove'; }
  $('#tShove').classList.toggle('cool', !caught && L.shoveCd > 0);
  $('#tSnitch').classList.toggle('cool', L.snitchCd > 0);
  const sn = L.snitchCd > 0 ? `${Math.ceil(L.snitchCd)}s` : 'Snitch'; if ($('#tSnitch').textContent !== sn) $('#tSnitch').textContent = sn;
  // countdown
  const cd = $('#countdown');
  if (V.ph === 'count') {
    const n = Math.ceil(V.cd - 0.6);
    const txt = n > 0 ? String(n) : 'Jamun!';
    if (cd.dataset.n !== txt) { cd.dataset.n = txt; cd.innerHTML = `<div><span class="flav">11:47 PM. The mithai counter is open. Bade Mama is watching it.</span><span class="num">${txt}</span></div>`; }
    cd.classList.add('on');
  } else if (cd.classList.contains('on') && !cd.dataset.hiding) {
    cd.dataset.hiding = '1';
    if (cd.dataset.n !== 'Jamun!') { cd.dataset.n = 'Jamun!'; cd.innerHTML = '<div><span class="num">Jamun!</span></div>'; }
    setTimeout(() => { cd.classList.remove('on'); delete cd.dataset.hiding; cd.dataset.n = ''; }, 700);
  }
  if (!isHost && V.ph !== 'end' && t - V.lastSnapAt > 8 && V.lastSnapAt > 0) {
    V.lastSnapAt = t; feed('Lost the host… waiting. If this keeps up, the host may have left.');
  }
}

let bannerT = null;
function showBanner(title, sub) {
  const b = $('#banner'); b.querySelector('b').textContent = title; b.querySelector('span').textContent = sub;
  b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
  clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('on'), 3400);
}
function feed(html) {
  const ul = $('#feed'); const li = document.createElement('li'); li.innerHTML = html; ul.appendChild(li);
  while (ul.children.length > 4) ul.removeChild(ul.firstChild);
  setTimeout(() => { li.classList.add('out'); setTimeout(() => li.remove(), 420); }, 4200);
}
function hudFeedClear() { $('#feed').innerHTML = ''; lastCarry = -1; lastScore = -1; lastTimeTxt = ''; }
function pulseMash() { bump($('#mashBar')); }

// ================================================================ SCREENS
function setScreen(s) {
  screen = s;
  for (const el of document.querySelectorAll('.screen')) el.classList.remove('on');
  $({ title: '#scrTitle', lobby: '#scrLobby', game: '#scrGame', results: '#scrResults' }[s]).classList.add('on');
  if (s === 'game') { resize(); cam.init = false; }
}
function showLobby() { setScreen('lobby'); renderLobby(); }
function showGame() { setScreen('game'); }

let lastLobbyHtml = '';
function renderLobby() {
  const codeHtml = [...(roomCode || '----')].map((c) => `<span>${esc(c)}</span>`).join('');
  if ($('#roomCode').innerHTML !== codeHtml) $('#roomCode').innerHTML = codeHtml;
  const ids = Object.keys(V.roster);
  const html = ids.map((id) => {
    const r = V.roster[id];
    const tag = id === me.id ? `<button class="face-mini" type="button" data-face>${V.faces[me.id] ? 'Change face' : 'Add face'}</button><span class="tag">you</span>` : r.b ? '<span class="tag bot">bot</span>' : '';
    return `<li data-id="${esc(id)}"><img class="pt" src="${cousinPortrait(id, r.c, r.a)}" alt=""><span class="who"><b>${esc(r.n)}</b><span>${esc(r.t)}</span></span>${tag}</li>`;
  }).join('');
  if (html !== lastLobbyHtml) { $('#cousinList').innerHTML = html; lastLobbyHtml = html; }
  $('#seatCount').textContent = `${ids.length} of 8 seats taken`;
  const humans = ids.filter((id) => !V.roster[id].b).length;
  $('#botBtn').disabled = ids.length >= 8;
  $('#startBtn').textContent = ids.length < 2 ? 'Start the heist (solo)' : 'Start the heist';
  $('#waitMsg').textContent = humans > 1 ? 'Waiting for the host to start the heist…' : 'Waiting for the host…';
}

function showResults(res) {
  setScreen('results');
  if (window.speechSynthesis) window.speechSynthesis.cancel();
  const img = $('#photoImg');
  if (!V.photo) capturePhoto();
  if (V.photo) img.src = V.photo;
  const port = (r) => cousinPortrait(r.id, r.c, r.a || (V.roster[r.id] || {}).a);
  const top = res.rank.slice(0, 3);
  $('#podium').innerHTML = [1, 0, 2].map((i) => {
    const r = top[i]; if (!r) return '';
    return `<div class="pod p${i + 1}"><img src="${port(r)}" alt=""><b>${esc(r.n)}${r.id === me.id ? ' <em>(you)</em>' : ''}</b><span class="sc">${r.s} <small>jamun${r.s === 1 ? '' : 's'}</small></span><div class="step">${i + 1}</div></div>`;
  }).join('');
  $('#rankList').innerHTML = res.rank.slice(3).map((r, i) => `<li><span class="pos">${i + 4}</span><img src="${port(r)}" alt=""><span class="nm">${esc(r.n)}${r.id === me.id ? ' (you)' : ''}</span><span class="sc">${r.s}</span></li>`).join('');
  const aw = res.awards.map((a) => `<li><b>${esc(a.k)}</b><span><strong>${esc(a.n)}</strong>. ${esc(a.d)}</span></li>`);
  if (res.auntyAte) aw.push(`<li class="meanwhile"><b>Meanwhile</b><span>The aunties quietly ate ${res.auntyAte} confiscated jamun${res.auntyAte === 1 ? '' : 's'}.</span></li>`);
  $('#awardList').innerHTML = aw.join('');
  const winner = res.rank[0];
  if (winner) Voice.say(`${winner.n} is Sharma ji ka beta!`, 'mc');
}

// ---------------------------------------------------------------- network glue
function onMainMsg(m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 's') { applySnapshot(m, false); return; }
  if (m.t === 'l') {
    if (m.r) { V.roster = m.r; V.rv = m.rv; }
    if (m.ph === 'lobby' && (screen === 'game' || screen === 'results')) showLobby();
    else if (screen === 'lobby') renderLobby();
    joinAck();
    return;
  }
  if (m.t === 'start') { V.roster = m.r || V.roster; onStart(); return; }
  if (m.t === 'end') { if (screen !== 'results') showResults(m.res); return; }
  if (m.t === 'fc' && m.f && typeof m.f === 'object') { for (const id in m.f) { const d = m.f[id]; if (!d) setFace(id, null); else if (validFace(d)) setFace(id, d); } return; }
  if (m.t === 'bye') { alertOut('The host left the shaadi. Party over.'); }
}
let joinResolve = null;
function joinAck() {
  if (joinResolve && V.roster[me.id]) { const r = joinResolve; joinResolve = null; r(true); }
}

function makeCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 4; i++) s += A[Math.floor(Math.random() * A.length)]; return s; }

let hostTicker = null;
function startHostTicker() {
  // a worker-driven clock keeps the host simulating even if its tab is in the background
  try {
    const src = 'let i=setInterval(()=>postMessage(0),33);onmessage=()=>{clearInterval(i)}';
    hostTicker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    hostTicker.onmessage = () => hTick();
  } catch (e) { hostTicker = { terminate() { clearInterval(this.i); }, i: setInterval(hTick, 33) }; }
}

async function hostGame() {
  const name = getName(); if (!name) return;
  setBusy(true);
  try {
    roomCode = makeCode(); isHost = true; document.body.classList.add('is-host');
    net = makeNet(roomCode, true);
    net.onMain = () => {}; net.onIn = (m) => onHostIn(m);
    await net.connect();
    Host.players.clear(); Host.phase = 'lobby';
    hAddPlayer(me.id, name, false);
    if (me.face) { Host.faces[me.id] = me.face; setFace(me.id, me.face); }
    V.roster = hRoster();
    startHostTicker();
    history.replaceState(null, '', location.pathname + '?room=' + roomCode + (location.search.includes('local=1') ? '&local=1' : ''));
    showLobby();
  } catch (e) { showErr(e.message); isHost = false; document.body.classList.remove('is-host'); }
  setBusy(false);
}
function onHostIn(m) {
  if (!m || !m.id) return;
  if (m.t === 'j') {
    const p = hAddPlayer(m.id, m.n, false);
    if (!p) return;
    p.lastSeen = now();
    if (!Host.faceSync[m.id]) { Host.faceSync[m.id] = 1; if (Object.keys(Host.faces).length) net.sendMain({ t: 'fc', f: Host.faces }); }
    V.roster = hRoster();
    if (Host.phase === 'lobby') { Host.nextLobby = 0; renderLobby(); }
    else net.sendMain({ t: 'l', ph: Host.phase, r: hRoster(), rv: Host.rosterV });
    return;
  }
  if (m.t === 'x') { if (Host.players.delete(m.id)) { Host.rosterV++; V.roster = hRoster(); if (screen === 'lobby') renderLobby(); Host.nextLobby = 0; } return; }
  if (m.t === 'face') {
    const d = typeof m.d === 'string' ? m.d : '';
    if ((d && !validFace(d)) || !Host.players.has(m.id)) return;
    if (d) Host.faces[m.id] = d; else delete Host.faces[m.id];
    setFace(m.id, d || null);
    net.sendMain({ t: 'fc', f: { [m.id]: d } });
    return;
  }
  if (m.t === 'p') hInput(m.id, m);
}

async function joinGame(code) {
  const name = getName(); if (!name) return;
  code = (code || '').toUpperCase().replace(/[^A-Z]/g, '');
  if (code.length !== 4) { showErr('Room codes are 4 letters.'); return; }
  setBusy(true);
  try {
    roomCode = code; isHost = false; document.body.classList.remove('is-host');
    net = makeNet(roomCode, false);
    net.onMain = onMainMsg;
    await net.connect();
    const ok = await new Promise((res) => {
      joinResolve = res;
      let tries = 0;
      const tick = () => {
        if (!joinResolve) return;
        if (++tries > 7) { joinResolve = null; res(false); return; }
        net.sendIn({ t: 'j', id: me.id, n: name }, { force: true });
        setTimeout(tick, 1100);
      };
      tick();
    });
    if (!ok) throw new Error(`No shaadi found with code ${code}. Check the code, or the room may be full.`);
    history.replaceState(null, '', location.pathname + '?room=' + roomCode + (location.search.includes('local=1') ? '&local=1' : ''));
    if (screen === 'title') showLobby();
    setInterval(() => { if (screen === 'lobby' || screen === 'results') net.sendIn({ t: 'j', id: me.id, n: name }); }, 3000);
    // keep offering my face until the host echoes it back
    if (me.face) net.sendIn({ t: 'face', id: me.id, d: me.face }, { force: true });
    setInterval(() => { if (net && me.face && V.faces[me.id] !== me.face) net.sendIn({ t: 'face', id: me.id, d: me.face }, { force: true }); }, 4000);
  } catch (e) { showErr(e.message); try { net && net.close(); } catch (_) {} net = null; }
  setBusy(false);
}

function leave() {
  if (net) {
    if (isHost) net.sendMain({ t: 'bye' }); else net.sendIn({ t: 'x', id: me.id }, { force: true, keepalive: true });
    setTimeout(() => { try { net.close(); } catch (e) {} location.href = location.pathname + (location.search.includes('local=1') ? '?local=1' : ''); }, 150);
  } else location.href = location.pathname;
}
function alertOut(msg) {
  try { net && net.close(); } catch (e) {}
  net = null; setScreen('title'); showErr(msg);
}

function getName() {
  const v = $('#nameIn').value.trim();
  if (!v) { showErr('Pehle naam batao. Enter your name first.'); $('#nameIn').focus(); return null; }
  try { localStorage.setItem('sh_name', v); } catch (e) {}
  me.name = v; Snd.init(); Voice.init();
  return v;
}
function showErr(s) { $('#titleErr').textContent = s; }
function setBusy(b) { $('#hostBtn').disabled = b; $('#joinBtn').disabled = b; $('#hostBtn').textContent = b ? 'Connecting…' : 'Host a shaadi'; }

// ---------------------------------------------------------------- wire up
$('#hostBtn').addEventListener('click', hostGame);
$('#joinBtn').addEventListener('click', () => joinGame($('#codeIn').value));
$('#codeIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') joinGame($('#codeIn').value); });
$('#nameIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const c = $('#codeIn').value.trim(); c ? joinGame(c) : hostGame(); } });
$('#botBtn').addEventListener('click', () => {
  const used = new Set([...Host.players.values()].map((p) => p.name));
  const n = BOT_NAMES.find((b) => !used.has(b)) || 'Bot';
  hAddPlayer('bot-' + uid(), n, true); V.roster = hRoster(); Host.nextLobby = 0; renderLobby();
});
$('#startBtn').addEventListener('click', () => { Snd.init(); hStartRound(); });
$('#againBtn').addEventListener('click', () => hBackToLobby());
$('#leaveBtn').addEventListener('click', leave);
$('#leave2Btn').addEventListener('click', leave);
$('#copyBtn').addEventListener('click', async () => {
  const url = location.origin + location.pathname + '?room=' + roomCode + (location.search.includes('local=1') ? '&local=1' : '');
  try { await navigator.clipboard.writeText(url); $('#copyBtn').textContent = 'Link copied'; }
  catch (e) { $('#copyBtn').textContent = url; }
  setTimeout(() => ($('#copyBtn').textContent = 'Copy invite link'), 1800);
});
for (const b of document.querySelectorAll('[data-open]')) b.addEventListener('click', () => document.getElementById(b.dataset.open).showModal());
$('#muteBtn').addEventListener('click', () => {
  Snd.init(); Snd.on = !Snd.on;
  $('#muteBtn').classList.toggle('off', !Snd.on);
  $('#muteBtn').setAttribute('aria-label', Snd.on ? 'Sound on' : 'Sound off');
  $('#muteIcon').setAttribute('d', Snd.on ? 'M4 9v6h4l5 4V5L8 9H4z M16 8.5c1.5 1 1.5 6 0 7 M18.5 6c3 2.5 3 9.5 0 12' : 'M4 9v6h4l5 4V5L8 9H4z M16 9l5 6 M21 9l-5 6');
  if (!Snd.on && 'speechSynthesis' in window) speechSynthesis.cancel();
});
addEventListener('beforeunload', () => {
  if (!net) return;
  if (isHost) net.sendMain({ t: 'bye' }); else net.sendIn({ t: 'x', id: me.id }, { force: true, keepalive: true });
});

// ---------------------------------------------------------------- your face on your cousin (optional)
let camStream = null, faceDraft = null;
function camState(s) {
  const live = s === 'live', shot = s === 'shot';
  $('#camVid').hidden = !live; $('#camShot').hidden = !shot;
  $('#camSnap').hidden = !live || !camStream; $('#camRetake').hidden = !shot || !camStream; $('#camUse').hidden = !shot;
}
async function openFace() {
  Snd.init();
  $('#dlgFace').showModal(); faceDraft = null;
  $('#camRemove').hidden = !me.face; $('#camErr').hidden = true;
  camState('live');
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('no camera api');
    camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } }, audio: false });
    if (!$('#dlgFace').open) { stopCam(); return; }
    const v = $('#camVid'); v.srcObject = camStream; await v.play();
    camState('live');
  } catch (e) {
    stopCam(); camState('none');
    $('#camErr').textContent = 'No camera here, or permission was blocked. Upload a photo instead.'; $('#camErr').hidden = false;
  }
}
function stopCam() { if (camStream) { camStream.getTracks().forEach((t) => t.stop()); camStream = null; } }
// crop the centre of the frame (what sits inside the guide circle) to a small JPEG
function cropFace(src, sw, sh, mirror) {
  const c = $('#camShot'), N = 96; c.width = c.height = N;
  const g = c.getContext('2d'), side = Math.min(sw, sh) * 0.72, sx = (sw - side) / 2, sy = (sh - side) / 2;
  g.save(); if (mirror) { g.translate(N, 0); g.scale(-1, 1); }
  g.drawImage(src, sx, sy, side, side, 0, 0, N, N); g.restore();
  faceDraft = c.toDataURL('image/jpeg', 0.72);
  camState('shot');
}
function setMyFace(d) {
  me.face = d || null;
  try { d ? localStorage.setItem('sh_face', d) : localStorage.removeItem('sh_face'); } catch (e) {}
  updateFaceThumb();
  setFace(me.id, d || null);
  if (net) {
    if (isHost) { if (d) Host.faces[me.id] = d; else delete Host.faces[me.id]; net.sendMain({ t: 'fc', f: { [me.id]: d || '' } }); }
    else net.sendIn({ t: 'face', id: me.id, d: d || '' }, { force: true });
  }
}
function updateFaceThumb() {
  $('#faceThumb').style.backgroundImage = me.face ? `url(${me.face})` : '';
  $('#faceBtn').classList.toggle('has', !!me.face);
  $('#faceBtnLbl').textContent = me.face ? 'Change your face' : 'Add your face';
}
$('#faceBtn').addEventListener('click', openFace);
$('#cousinList').addEventListener('click', (e) => { if (e.target.closest('[data-face]')) openFace(); });
$('#camSnap').addEventListener('click', () => { const v = $('#camVid'); if (v.videoWidth) cropFace(v, v.videoWidth, v.videoHeight, true); });
$('#camRetake').addEventListener('click', () => { faceDraft = null; camState('live'); });
$('#camUse').addEventListener('click', () => { if (faceDraft) setMyFace(faceDraft); $('#dlgFace').close(); });
$('#camRemove').addEventListener('click', () => { setMyFace(null); $('#dlgFace').close(); });
$('#camClose').addEventListener('click', () => $('#dlgFace').close());
$('#dlgFace').addEventListener('close', stopCam);
$('#camFile').addEventListener('change', (e) => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  const url = URL.createObjectURL(f), im = new Image();
  im.onload = () => { stopCam(); cropFace(im, im.naturalWidth, im.naturalHeight, false); URL.revokeObjectURL(url); };
  im.src = url; e.target.value = '';
});

(function boot() {
  updateFaceThumb();
  try { const n = localStorage.getItem('sh_name'); if (n) $('#nameIn').value = n; } catch (e) {}
  const q = new URLSearchParams(location.search);
  const room = q.get('room');
  if (room) { $('#codeIn').value = room.toUpperCase().slice(0, 4); $('#hostBtn').classList.remove('primary'); $('#joinBtn').classList.add('primary'); }
  Voice.init();
  document.fonts && document.fonts.ready.then(() => { staticLayer = null; PORT.clear(); });
  requestAnimationFrame(frame);
  window.__sh = { Host, V, L, me, hStartRound, hEnd, hostGame, joinGame, get isHost() { return isHost; }, get screen() { return screen; } };
})();
