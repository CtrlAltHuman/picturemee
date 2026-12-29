import { avatar, logo, COLORS, CHARACTERS } from './art.js';
import { createPad } from './pad.js';

const app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const INKS = [['Black', '#1E1147'], ['Red', '#E63946'], ['Blue', '#1D6FD6'], ['Green', '#1B9E5A'], ['Orange', '#F77F00'], ['Brown', '#8D5524'], ['Yellow', '#FFD23F']];
const THEMES = ['christmas', 'halloween', 'diwali', 'hollywood', 'starwars', 'space', 'music', 'sports', 'football', 'cricket', 'seasons', 'countries', 'food', 'animals', 'fun', 'party', 'everyday'];
const themeName = (t) => (t === 'starwars' ? 'Star Wars' : t);
const CATS = { P: 'Person, place or animal', O: 'Object', A: 'Action', D: 'Difficult' };
const SQ_COLORS = ['#F2DFA7', '#B5D3E7', '#E8B4B8', '#CFC6EA', '#B8D8C8'];

const ui = { avatar: { c: 2, k: 2 }, nick: '', nickInfo: null, recovering: false, setup: false, menu: false, verdict: null };
let me = null, token = localStorage.getItem('pm.token'), needSignin = false, home = null, game = null, invite = null;
let ws, deadline = null, held = null, shape = '', muted = localStorage.getItem('pm.muted') === '1', audio;

const send = (m) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
const pad = createPad(send);
const route = () => {
  const [, page, arg] = location.hash.split('/');
  return { page: page || 'home', arg };
};

/* ---------- connection ---------- */
function connect() {
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws.onopen = () => { document.getElementById('net').hidden = true; send({ t: 'hello', token }); };
  ws.onclose = () => { document.getElementById('net').hidden = false; setTimeout(connect, 1200); };
  ws.onmessage = (e) => receive(JSON.parse(e.data));
}

function receive(m) {
  switch (m.t) {
    case 'signin': needSignin = true; me = null; if (route().page === 'join') send({ t: 'peek', invite: route().arg }); render(); break;
    case 'me':
      me = m.me; needSignin = false;
      if (m.token) { token = m.token; localStorage.setItem('pm.token', token); }
      go();
      break;
    case 'nick': if (m.nickname === ui.nick.trim()) { ui.nickInfo = m; paintNick(); } break;
    case 'invite': invite = m; render(); break;
    case 'home': home = m; me = m.me; render(); break;
    case 'created': case 'joined': ui.setup = false; location.replace(`#/game/${m.gameId}`); break;
    case 'state': onState(m.game); break;
    case 'gone': toast(m.msg); game = null; location.hash = '#/'; go(); break;
    case 'canvas': pad.reset(m.turn, m.strokes); break;
    case 'stroke': pad.remote(m); break;
    case 'verdict':
      if (m.verdict === 'close') toast('So close!');
      if (m.verdict === 'right') { toast('Got it!'); beep(880); }
      break;
    case 'error': toast(m.msg); break;
  }
}

// Ask the server for whatever the current address needs.
function go() {
  if (!me) return render();
  const { page, arg } = route();
  if (page === 'game') { if (game?.id !== arg) { game = null; shape = ''; ui.menu = false; } send({ t: 'open', gameId: arg }); }
  else if (page === 'join') send({ t: 'join', invite: arg });
  else { if (game) send({ t: 'close' }); game = null; shape = ''; send({ t: 'home' }); }
  render();
}
window.addEventListener('hashchange', () => {
  if (needSignin && route().page === 'join') send({ t: 'peek', invite: route().arg });
  go();
});

function onState(g) {
  if (route().page !== 'game' || route().arg !== g.id) return;
  const before = game;
  game = g;
  const running = g.turn?.msLeft != null && g.phase === 'drawing';
  deadline = running && !g.paused ? performance.now() + g.turn.msLeft : null;
  held = running && g.paused ? g.turn.msLeft : null;
  if (before && before.phase !== g.phase) {
    if (g.phase === 'drawing') beep(520);
    if (g.phase === 'result') beep(g.turn.winner ? 880 : 180);
    if (g.phase === 'over') { beep(1040); confetti(); }
  }
  render();
}

/* ---------- small helpers ---------- */
let toastTimer;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}
function beep(freq) {
  if (muted || !audio) return;
  const o = audio.createOscillator(), v = audio.createGain();
  o.frequency.value = freq; v.gain.setValueAtTime(0.12, audio.currentTime);
  v.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.25);
  o.connect(v).connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.25);
}
window.addEventListener('pointerdown', () => { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); });
function confetti() {
  const box = document.getElementById('confetti');
  box.innerHTML = Array.from({ length: 70 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${COLORS[i % 8]};animation-delay:${Math.random()}s"></i>`).join('');
  setTimeout(() => { box.innerHTML = ''; }, 4000);
}
const member = (id) => game.members.find((m) => m.id === id);
const teamOf = (id) => game.teams.find((t) => t.id === id);
const btn = (act, label, cls = '', arg = '', extra = '') => `<button type="button" class="${cls}" data-act="${act}" data-arg="${esc(arg)}" ${extra}>${label}</button>`;
const face = (id, size) => avatar(member(id)?.avatar, size);
const muteBtn = () => btn('mute', muted ? 'Sound off' : 'Sound on', 'alt small');
const picker = () => `<div class="grid6">${Array.from({ length: CHARACTERS }, (_, k) => btn('character', avatar({ c: ui.avatar.c, k }, 46), 'pick', k, `aria-label="Avatar ${k + 1}" aria-pressed="${ui.avatar.k === k}"`)).join('')}</div>
  <div class="pal" aria-label="Avatar colour">${COLORS.map((col, c) => btn('colour', '', '', c, `style="background:${col}" aria-label="Colour ${c + 1}" aria-pressed="${ui.avatar.c === c}"`)).join('')}</div>`;
const randomAvatar = () => ({ c: Math.floor(Math.random() * COLORS.length), k: Math.floor(Math.random() * CHARACTERS) });

// The clipboard API needs https or localhost; the textarea route also works on a home Wi-Fi address.
async function copyText(text) {
  if (window.isSecureContext && navigator.clipboard) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* try the older way */ }
  }
  const box = document.createElement('textarea');
  box.value = text; box.setAttribute('readonly', ''); box.style.position = 'fixed'; box.style.opacity = '0';
  document.body.append(box);
  box.select(); box.setSelectionRange(0, text.length);
  const ok = document.execCommand('copy');
  box.remove();
  return ok;
}

/* ---------- screens ---------- */
function signinScreen() {
  const joining = route().page === 'join';
  const banner = joining && invite?.game ? `<div class="card"><span class="soft">${esc(invite.game.host)} invited you to</span><h2>${esc(invite.game.name)}</h2></div>`
    : joining && invite && !invite.game ? '<div class="card"><h3>This invite link no longer works</h3><span class="soft">Ask the host for a new one.</span></div>'
    : '<p class="center">Draw it. Guess it. Shout about it.</p>';
  return `<div class="brand">${logo}<h1>Picture<span>Mee</span></h1></div>${banner}
    <h2>Pick your face</h2>${picker()}
    <div class="row">${avatar(ui.avatar, 64)}${btn('surprise', 'Surprise me', 'alt small grow')}</div>
    <label for="nick"><h2>Your nickname</h2></label>
    <input id="nick" maxlength="16" autocomplete="off" value="${esc(ui.nick)}" data-enter="register">
    <p id="nickinfo" class="soft" aria-live="polite"></p>
    ${btn('register', joining ? 'Join game' : "Let's play")}
    ${ui.recovering ? `<label for="code">Recovery code</label><input id="code" autocomplete="off" placeholder="KITE-MANGO-1234" data-enter="recover">${btn('recover', 'Get my profile back', 'sky')}` : btn('showRecover', 'I have a recovery code', 'link')}
    <footer><img src="/assets/ctrlalthuman-logo.png" alt="CtrlAltHuman logo"><div><small>CREATED BY</small><b>CtrlAltHuman</b></div></footer>`;
}
function paintNick() {
  const el = document.getElementById('nickinfo'), i = ui.nickInfo;
  if (!el) return;
  el.textContent = !i ? '' : i.invalid ? 'Use 2 to 16 letters or numbers.' : i.free ? `Nice, ${i.nickname} is free!` : `Taken. How about ${i.suggestion}?`;
  el.style.color = i && !i.free ? '#55182A' : '#133328';
}

const PHASE = { lobby: 'not started', over: 'finished' };
function homeScreen() {
  if (!home) return '<p class="center">Loading your games…</p>';
  return `<div class="row">${avatar(me.avatar, 56)}<div class="grow"><h2>${esc(me.nickname)}</h2><p class="soft">Recovery code: <b>${esc(me.recovery)}</b></p></div></div>
    <label for="gname"><h3>Host a new game</h3></label>
    <input id="gname" maxlength="30" placeholder="Diwali Party 2026" data-enter="createGame">
    ${btn('createGame', 'Host a new game')}
    <h2>Your games</h2>
    ${home.games.length ? home.games.map((g) => `<div class="card"><h2>${esc(g.name)}</h2>
      <span class="soft">${g.isHost ? `${g.players} players · ${g.groups} groups · ${PHASE[g.phase] ?? 'in play'}` : `Hosted by ${esc(g.host)}${g.team ? ` · you are in ${esc(g.team)}` : ''}`}</span>
      <div class="row">${g.faces.map((f) => avatar(f, 34)).join('')}</div>
      ${btn('openGame', g.isHost ? 'Manage' : 'Open game', g.phase === 'lobby' ? 'sky' : 'mint', g.id)}</div>`).join('') : '<p class="soft">No games yet. Host one, or ask a host for their invite link.</p>'}
    <p class="soft center">Only games you host or were invited to show up here.</p>`;
}

const header = (title, sub) => `<div class="row">${btn('home', '‹', 'alt small', '', 'aria-label="Back to my games"')}<div class="grow"><h2>${esc(title)}</h2><p class="soft">${sub}</p></div>${muteBtn()}</div>`;

function memberRow(m) {
  const move = game.isHost ? `<select data-move="${esc(m.id)}" aria-label="Move ${esc(m.nick)}">${game.phase !== 'lobby' && m.teamId ? '' : '<option value="">No group</option>'}${game.teams.map((t) => `<option value="${t.id}" ${m.teamId === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>` : '';
  const remove = game.isHost && !m.isHost ? btn('removeMember', '✕', 'icon', m.id, `aria-label="Remove ${esc(m.nick)}"`) : '';
  return `<div class="row">${avatar(m.avatar, 36)}<div class="grow"><b>${esc(m.nick)}</b><div class="soft">${m.isHost ? 'Host' : m.offline ? 'Shares host phone' : m.online ? '' : 'Away'}</div></div>${move}${remove}</div>`;
}

function lobbyScreen() {
  const host = game.isHost, loose = game.members.filter((m) => !m.teamId), link = `${location.origin}/#/join/${game.invite}`;
  if (host && (!game.configured || ui.setup)) return setupScreen();
  if (!game.configured) return `${header(game.name, 'The host is setting up the game')}<div class="card center"><h2>Hang tight!</h2><span class="soft">Groups open as soon as the host is ready.</span></div>`;
  return `${header(game.name, `${host ? 'You are the host' : 'Waiting for the host to start'} · ${game.members.length} player${game.members.length === 1 ? '' : 's'}`)}
    ${host ? `<div class="row">${btn('share', 'Share invite link', 'sky grow', link)}${btn('resetLink', 'New link', 'alt small')}</div><p class="code">${esc(link)}</p>
      <div class="row">${btn('randomise', 'Randomise', 'grow')}${game.teams.length < 4 ? btn('addTeam', 'New group', 'alt grow') : ''}</div>` : ''}
    ${loose.length ? `<div class="card"><h3>Not in a group (${loose.length})</h3>${loose.map(memberRow).join('')}</div>` : ''}
    ${game.teams.map((t) => `<div class="card team" style="--team:${t.color}"><div class="row"><span class="dot"></span><h3 class="grow">${esc(t.name)}</h3>
      ${host ? btn('renameTeam', '✎', 'icon', t.id, `aria-label="Rename ${esc(t.name)}"`) + (game.teams.length > 2 ? btn('removeTeam', '✕', 'icon', t.id, `aria-label="Delete ${esc(t.name)}"`) : '') : ''}</div>
      ${game.members.filter((m) => m.teamId === t.id).map(memberRow).join('') || '<span class="soft">No one yet</span>'}
      ${game.me.teamId !== t.id ? btn('join', `Join ${esc(t.name)}`, 'small', t.id, `style="background:${t.color}"`) : ''}</div>`).join('')}
    ${host ? `<label for="offname">Add a player without a phone</label><div class="row"><input id="offname" maxlength="16" placeholder="Name" data-enter="addOffline">${btn('addOffline', 'Add', 'alt')}</div>
      ${btn('start', 'Start game')}${btn('setup', 'Change game setup', 'alt')}${btn('deleteGame', 'Delete this game', 'link')}` : ''}`;
}

const minutes = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function settingsFields(playing) {
  const s = game.settings;
  const seg = (label, key, opts) => `<h3>${label}</h3><div class="seg">${opts.map(([v, t]) => btn('set', t, 'small', `${key}:${v}`, `aria-pressed="${s[key] === v}"`)).join('')}</div>`;
  return `<h3>Themes</h3><div class="wrap">${THEMES.map((t) => btn('theme', themeName(t), 'chip', t, `aria-pressed="${s.themes.includes(t)}"`)).join('')}</div>
    ${playing ? '' : seg('Scoring', 'scoring', [['board', 'Board race'], ['points', 'Points race']])}
    ${s.scoring === 'points' ? seg('Points to win', 'target', [[50, '50'], [100, '100'], [150, '150']]) : ''}
    ${seg('Drawing', 'draw', [['app', 'On phone'], ['paper', 'On paper']])}
    <label for="secs"><h3>Time per turn: <span id="secsout">${minutes(s.seconds)}</span> min</h3></label>
    <input type="range" id="secs" min="60" max="300" step="30" value="${s.seconds}">
    ${seg('Difficulty', 'difficulty', [['easy', 'Easy'], ['mixed', 'Mixed'], ['hard', 'Hard']])}`;
}

function setupScreen() {
  const first = !game.configured;
  return `<div class="row">${btn(first ? 'home' : 'unsetup', '‹', 'alt small', '', `aria-label="${first ? 'Back to my games' : 'Back to players'}"`)}<div class="grow"><h1>Game setup</h1><p class="soft">Step 1 of 2 · next, players and groups</p></div></div>
    ${settingsFields(false)}<div class="spacer"></div>${btn('finishSetup', 'Next: players and groups')}`;
}

// Mid-game: bring in late arrivals, move people between groups, or remove them.
function playersSection() {
  const link = `${location.origin}/#/join/${game.invite}`;
  const sorted = [...game.members].sort((a, b) => !!a.teamId - !!b.teamId);
  return `<h2>Add late joiners</h2>${btn('share', 'Share invite link', 'sky', link)}<p class="code">${esc(link)}</p>
    <label for="offname">Or add someone without a phone: type a name, then pick a group</label>
    <input id="offname" maxlength="16" placeholder="Name">
    <div class="row">${game.teams.map((t) => btn('addOffline', `+ ${esc(t.name)}`, 'small grow', t.id, `style="background:${t.color}"`)).join('')}</div>
    <div class="card">${sorted.map(memberRow).join('')}</div>`;
}

function menuScreen() {
  return `<div class="row">${btn('closeMenu', '‹', 'alt small', '', 'aria-label="Back to the game"')}<h1>Host controls</h1></div>
    ${game.phase === 'over' ? '' : game.paused ? btn('resume', 'Resume game', 'mint') : btn('pause', 'Put game on hold')}
    ${['ready', 'drawing', 'judge'].includes(game.phase) ? btn('skip', 'Skip this turn', 'alt') : ''}
    ${btn('rematch', 'Restart from zero', 'sky')}
    ${btn('reset', 'Reset to lobby (change groups)', 'alt')}
    ${playersSection()}
    <h2>Settings</h2><p class="soft">Changes count from the next turn to start.</p>
    ${settingsFields(true)}<div class="spacer"></div>${btn('closeMenu', 'Back to the game')}`;
}

function boardHtml() {
  let cells = '';
  for (let r = 0; r < 7; r++) {
    const ids = Array.from({ length: 5 }, (_, i) => r * 5 + i);
    for (const i of r % 2 ? ids.reverse() : ids) {
      const toks = game.teams.filter((t) => t.pos === i).map((t) => `<span style="--team:${t.color}">${avatar(game.members.find((m) => m.teamId === t.id)?.avatar, 24)}</span>`).join('');
      cells += `<div class="sq" style="background:${i === 0 || i === 34 ? '#fff' : SQ_COLORS[i % 5]}">${i === 0 ? 'Start' : i === 34 ? 'Finish' : ['P', 'O', 'A', 'D', 'All'][i % 5]}<span class="toks">${toks}</span></div>`;
    }
  }
  return `<div class="board">${cells}</div>`;
}
const scores = () => game.teams.map((t) => `<div class="card team" style="--team:${t.color}"><div class="row"><h3 class="grow">${esc(t.name)}</h3><h3>${game.settings.scoring === 'board' ? (t.pos >= 34 ? 'At finish' : `${34 - t.pos} to go`) : `${t.score} pts`}</h3></div></div>`).join('');

function feedHtml() {
  return game.turn.guesses.slice(-20).map((x) => `<div class="say ${x.verdict}">${face(x.by, 30)}<p><b>${esc(member(x.by)?.nick)}:</b> ${esc(x.text)}${x.verdict === 'close' ? ' · so close!' : ''}</p></div>`).join('');
}
const clock = () => `<div class="clock" id="clock" role="timer"></div>`;
function tick() {
  const el = document.getElementById('clock');
  if (!el) return;
  const left = deadline ? Math.max(0, Math.ceil((deadline - performance.now()) / 1000)) : held != null ? Math.ceil(held / 1000) : game?.phase === 'judge' ? 0 : game?.settings.seconds;
  el.textContent = minutes(left);
  el.classList.toggle('low', left <= 10);
}
setInterval(tick, 250);

const markButtons = () => {
  const t = game.turn;
  if (!t.canMark) return '';
  const teams = Object.keys(t.drawers).map(teamOf);
  return `<div class="row">${btn('mark', 'Missed', 'cor grow', '')}${teams.map((x) => btn('mark', t.allPlay ? `${esc(x.name)} got it` : 'Got it!', 'mint grow', x.id)).join('')}</div>`;
};

// Always on screen during play, so every phone knows whose turn it is.
function turnBanner() {
  const t = game.turn, over = game.phase === 'result';
  if (game.phase === 'over') return '';
  const lines = Object.entries(t.drawers).sort(([a]) => (a === t.teamId ? -1 : 1)).map(([teamId, id]) => {
    const team = teamOf(teamId), mine = id === game.me.id;
    return `<div class="turn" style="--team:${team.color}">${face(id, 40)}<div class="grow"><b>${mine ? `Your turn, ${esc(member(id)?.nick)}!` : `${esc(member(id)?.nick)}${over ? ' drew' : "'s turn"}`}</b><span>${esc(team.name)}${game.me.teamId === teamId ? ' · your group' : ''}</span></div></div>`;
  }).join('');
  return `<div role="status">${t.allPlay ? '<p class="soft center">All Play: everyone below draws</p>' : ''}${lines}</div>`;
}

function playScreen() {
  const t = game.turn, g = game, team = teamOf(t.teamId), board = g.settings.scoring === 'board';
  const drawer = member(t.drawers[t.teamId]);
  const drawers = Object.values(t.drawers).map((id) => esc(member(id)?.nick)).join(' and ');
  const offline = drawer?.offline && g.isHost;
  const cat = `${CATS[t.category]}${t.allPlay ? ' · All Play' : ''}`;
  const top = `${header(g.name, `Round ${g.round}`)}${turnBanner()}${g.paused ? `<div class="card center" role="status"><h2>Game on hold</h2><span class="soft">${g.isHost ? 'Open Host controls to resume.' : 'Waiting for the host to resume.'}</span></div>` : ''}${g.isHost ? btn('menu', 'Host controls', 'alt small') : ''}${g.me.teamId ? '' : `<div class="card"><h3>Join a group to play</h3>${g.teams.map((x) => btn('join', esc(x.name), 'small', x.id, `style="background:${x.color}"`)).join('')}</div>`}`;
  const skip = g.isHost ? btn('skip', `Skip ${esc(drawer?.nick)}`, 'link') : '';
  const hold = `<button type="button" class="hold" id="hold" data-word="${esc(t.word)}">Press and hold to see the word</button>`;

  if (g.phase === 'over') {
    const win = teamOf(g.winner);
    return `${top}<h1 class="center">${esc(win.name)} wins!</h1><div class="row" style="justify-content:center">${g.members.filter((m) => m.teamId === win.id).slice(0, 4).map((m) => avatar(m.avatar, 72)).join('')}</div>
      ${scores()}<div class="spacer"></div>${g.isHost ? btn('restart', 'Play again') : ''}${btn('home', 'Back to my games', 'alt')}`;
  }
  if (g.phase === 'result') {
    const win = t.winner && teamOf(t.winner);
    const needRoll = board && win && !t.die;
    const canRoll = needRoll && (g.isHost || g.me.teamId === t.winner);
    return `${top}<h1 class="center">${win ? `${esc(win.name)} got it!` : "Time's up!"}</h1><p class="center">The word was</p><p class="word center">${esc(t.word)}</p>
      ${t.die ? `<div class="die" aria-label="Rolled ${t.die}">${t.die}</div>` : ''}
      ${board ? boardHtml() : scores()}<div class="spacer"></div>
      ${g.paused ? '' : needRoll ? (canRoll ? btn('roll', 'Roll the die') : `<p class="center">Waiting for ${esc(win.name)} to roll…</p>`) : btn('next', 'Next turn')}`;
  }
  if (g.phase === 'ready') {
    return `${top}<div class="row">${avatar(drawer.avatar, 56)}<div class="grow"><h2>${t.youDraw ? (offline ? `Pass the phone to ${esc(drawer.nick)}` : 'Your turn to draw!') : `${esc(drawer.nick)} is up`}</h2><p class="soft">${cat}</p></div></div>
      ${t.youDraw ? `${hold}<p class="soft center">Only the player on turn may look.</p>${t.canSwap ? btn('swapWord', 'Swap word (once)', 'alt') : ''}${g.paused ? '' : t.canStart ? btn('startTurn', 'Start the timer', 'mint') : `<p class="center">${esc(drawer.nick)} starts the clock.</p>`}`
      : `<p class="center">${t.allPlay ? `All Play: ${drawers} draw at the same time.` : `Get ready, ${esc(team.name)}.`}</p>${board ? boardHtml() : scores()}`}
      <div class="spacer"></div>${skip}`;
  }
  // drawing or judging
  if (t.draw === 'paper') {
    return `${top}<div class="row"><div class="grow"><h2>${t.youDraw ? (offline ? `${esc(drawer.nick)}, draw!` : 'Draw on paper!') : `${drawers} drawing on paper`}</h2><p class="soft">${cat}</p></div>${clock()}</div>
      ${t.youDraw ? hold : `<p class="center">Shout your guesses out loud!</p>`}
      ${g.phase === 'judge' ? `<h2 class="center">Time's up! Did they get it?</h2>` : ''}
      <div class="spacer"></div>${markButtons()}${skip}`;
  }
  const title = t.youDraw ? `<p class="soft">${cat} · you are drawing</p><p class="word">${esc(t.word)}</p>`
    : `<h3>${drawers} drawing</h3><p class="soft">${t.canGuess ? `Guess! ${t.letters} letters` : `${cat} · watching`}</p>`;
  return `${top}<div class="row">${face(t.drawers[t.canvas] ?? drawer.id, 44)}<div class="grow">${title}</div>${clock()}</div>
    <div class="pad" id="padslot"></div>
    ${t.youDraw ? `<div class="pal">${INKS.map(([n, c]) => btn('ink', '', '', c, `style="background:${c}" aria-label="${n} ink" aria-pressed="${pad.pen.color === c}"`)).join('')}</div>
      <div class="tools">${[['8', 'Thin'], ['20', 'Thick'], ['48', 'Eraser']].map(([w, n]) => btn('nib', n, 'alt', w, `aria-pressed="${w === '48' ? pad.pen.color === '#FFFFFF' : pad.pen.width === +w && pad.pen.color !== '#FFFFFF'}"`)).join('')}${btn('undo', 'Undo', 'alt')}${btn('clear', 'Clear', 'alt')}</div>`
      : '<p class="soft center">View only</p>'}
    <div id="feed" aria-live="polite">${feedHtml()}</div>
    ${t.canGuess ? `<div class="row"><input id="guess" maxlength="30" autocomplete="off" aria-label="Your guess" placeholder="Type your guess" data-enter="guess">${btn('guess', 'Guess', 'mint')}</div>` : ''}
    ${markButtons()}${skip}`;
}

/* ---------- render ---------- */
function render() {
  const { page } = route();
  let html, key = '';
  if (needSignin) html = signinScreen();
  else if (!me) html = '<p class="center">Loading PictureMee…</p>';
  else if (page === 'game') {
    if (!game) html = '<p class="center">Opening game…</p>';
    else if (game.phase === 'lobby') html = lobbyScreen();
    else {
      const t = game.turn;
      if (!game.isHost) ui.menu = false;
      // While a turn is running only the feed changes, so the canvas and keyboard are left alone.
      if (game.phase === 'drawing' && !ui.menu) key = [game.id, t.n, t.youDraw, t.canGuess, t.canMark, game.isHost, t.draw, game.paused, game.me.teamId, game.members.map((m) => m.nick).join()].join('|');
      if (key && key === shape) {
        const feed = document.getElementById('feed');
        if (feed) { feed.innerHTML = feedHtml(); feed.scrollTop = feed.scrollHeight; }
        return;
      }
      html = ui.menu ? menuScreen() : playScreen();
    }
  } else if (page === 'join') html = '<p class="center">Joining the game…</p>';
  else html = homeScreen();
  shape = key;
  // The name stays on top of every screen; sign-in has its own large version.
  if (!needSignin) html = `<div class="mark">${logo.replace('role="img" aria-label="PictureMee logo"', 'aria-hidden="true"')}<span>Picture<b>Mee</b></span></div>${html}`;

  document.body.classList.toggle('deep', page === 'home' && !needSignin);
  const focus = document.activeElement?.id;
  const values = Object.fromEntries([...app.querySelectorAll('input[id]')].map((i) => [i.id, i.value]));
  app.innerHTML = html;
  for (const [id, v] of Object.entries(values)) { const el = document.getElementById(id); if (el && id !== 'nick' && id !== 'secs') el.value = v; }
  if (focus) document.getElementById(focus)?.focus();
  const slot = document.getElementById('padslot');
  if (slot) { slot.append(pad.el); pad.enable(game.turn.youDraw && game.phase === 'drawing' && !game.paused); } else pad.enable(false);
  if (needSignin) paintNick();
  tick();
}

/* ---------- actions ---------- */
const value = (id) => document.getElementById(id)?.value.trim() ?? '';
const actions = {
  character: (k) => { ui.avatar = { ...ui.avatar, k: +k }; render(); },
  colour: (c) => { ui.avatar = { ...ui.avatar, c: +c }; render(); },
  surprise: () => { ui.avatar = randomAvatar(); render(); },
  register: () => send({ t: 'register', nickname: value('nick'), avatar: ui.avatar }),
  showRecover: () => { ui.recovering = true; render(); },
  recover: () => send({ t: 'recover', code: value('code') }),
  home: () => { location.hash = '#/'; },
  createGame: () => { send({ t: 'createGame', name: value('gname') }); },
  openGame: (id) => { location.hash = `#/game/${id}`; },
  mute: () => { muted = !muted; localStorage.setItem('pm.muted', muted ? '1' : '0'); shape = ''; render(); },
  // Copy first, then open the phone's share sheet. The sheet only exists on https and localhost.
  share: async (link) => {
    const copied = copyText(link);
    if (navigator.share) {
      try { await navigator.share({ title: game.name, text: `Join ${game.name} on PictureMee`, url: link }); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    toast((await copied) ? 'Link copied. Paste it to your friends.' : 'Press and hold the link below to copy it');
  },
  resetLink: () => confirm('Make a new link? The old one will stop working.') && send({ t: 'resetLink' }),
  randomise: () => send({ t: 'randomise' }),
  addTeam: () => send({ t: 'addTeam' }),
  renameTeam: (teamId) => { const name = prompt('Group name', teamOf(teamId).name); if (name) send({ t: 'renameTeam', teamId, name }); },
  removeTeam: (teamId) => send({ t: 'removeTeam', teamId }),
  join: (teamId) => send({ t: 'assign', memberId: game.me.id, teamId }),
  removeMember: (memberId) => confirm(`Remove ${member(memberId).nick} from this game?`) && send({ t: 'removeMember', memberId }),
  addOffline: (teamId) => {
    if (!value('offname')) return toast('Type a name first');
    send({ t: 'addOffline', nickname: value('offname'), avatar: randomAvatar(), teamId: teamId || null });
    document.getElementById('offname').value = '';
  },
  deleteGame: () => confirm(`Delete "${game.name}" for everyone? This cannot be undone.`) && send({ t: 'deleteGame' }),
  setup: () => { ui.setup = true; render(); window.scrollTo(0, 0); },
  unsetup: () => { ui.setup = false; render(); },
  finishSetup: () => { ui.setup = false; send({ t: 'finishSetup' }); window.scrollTo(0, 0); },
  set: (arg) => { const [k, v] = arg.split(':'); send({ t: 'settings', settings: { [k]: Number.isNaN(+v) ? v : +v } }); },
  theme: (t) => {
    const list = game.settings.themes;
    send({ t: 'settings', settings: { themes: list.includes(t) ? list.filter((x) => x !== t) : [...list, t] } });
  },
  start: () => { ui.setup = false; send({ t: 'start' }); },
  menu: () => { ui.menu = true; render(); window.scrollTo(0, 0); },
  closeMenu: () => { ui.menu = false; render(); },
  pause: () => send({ t: 'pause' }),
  resume: () => send({ t: 'resume' }),
  rematch: () => { if (confirm('Restart from zero with the same groups? Scores will be lost.')) { ui.menu = false; send({ t: 'rematch' }); } },
  reset: () => { if (confirm('Go back to the lobby? Scores will be lost.')) { ui.menu = false; send({ t: 'restart' }); } },
  restart: () => send({ t: 'restart' }),
  startTurn: () => send({ t: 'startTurn' }),
  swapWord: () => send({ t: 'swapWord' }),
  skip: () => { if (confirm('Skip this player? They get their turn later in the round.')) { ui.menu = false; send({ t: 'skip' }); } },
  guess: () => {
    const input = document.getElementById('guess');
    if (!input?.value.trim()) return;
    send({ t: 'guess', text: input.value });
    input.value = ''; input.focus();
  },
  mark: (teamId) => send({ t: 'mark', teamId: teamId || null }),
  roll: () => send({ t: 'roll' }),
  next: () => send({ t: 'next' }),
  ink: (color) => { pad.setPen({ color, width: pad.pen.width === 48 ? 8 : pad.pen.width }); press('.pal button', color); },
  nib: (w) => {
    if (w === '48') pad.setPen({ color: '#FFFFFF', width: 48 });
    else pad.setPen({ width: +w, color: pad.pen.color === '#FFFFFF' ? '#1E1147' : pad.pen.color });
    press('.tools button', w);
    if (w !== '48') press('.pal button', pad.pen.color);
  },
  undo: () => pad.undo(),
  clear: () => pad.clear(),
};
function press(selector, arg) {
  app.querySelectorAll(selector).forEach((b) => { if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', b.dataset.arg === arg); });
}

app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (b) actions[b.dataset.act]?.(b.dataset.arg);
});
app.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.dataset.enter) actions[e.target.dataset.enter]();
});
app.addEventListener('change', (e) => {
  if (e.target.id === 'secs') send({ t: 'settings', settings: { seconds: +e.target.value } });
  if (e.target.dataset.move) send({ t: 'assign', memberId: e.target.dataset.move, teamId: e.target.value || null });
});
let nickTimer;
app.addEventListener('input', (e) => {
  if (e.target.id === 'secs') document.getElementById('secsout').textContent = minutes(+e.target.value);
  if (e.target.id !== 'nick') return;
  ui.nick = e.target.value; ui.nickInfo = null; paintNick();
  clearTimeout(nickTimer);
  nickTimer = setTimeout(() => ui.nick.trim().length > 1 && send({ t: 'check', nickname: ui.nick.trim() }), 300);
});

// Press and hold to reveal the secret word.
const reveal = (on) => {
  const el = document.getElementById('hold');
  if (el) el.textContent = on ? el.dataset.word.toUpperCase() : 'Press and hold to see the word';
};
app.addEventListener('pointerdown', (e) => { if (e.target.id === 'hold') reveal(true); });
for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, () => reveal(false));
app.addEventListener('contextmenu', (e) => { if (e.target.id === 'hold') e.preventDefault(); });

connect();
render();
