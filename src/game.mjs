// Pure game rules: no I/O, no timers. Randomness and time are passed in.
import WORDS from './words.json' with { type: 'json' };

export class GameError extends Error {}
const fail = (m) => { throw new GameError(m); };

export const FINISH = 34;
export const SQUARES = Array.from({ length: FINISH + 1 }, (_, i) => ['P', 'O', 'A', 'D', 'All'][i % 5]);
export const THEMES = ['christmas', 'halloween', 'diwali', 'hollywood', 'starwars', 'space', 'music', 'sports', 'football', 'cricket', 'seasons', 'countries', 'food', 'animals', 'fun', 'party', 'everyday'];
export const TEAM_STYLES = [
  { name: 'Team Chilli', color: '#E8B4B8' }, { name: 'Team Mint', color: '#B8D8C8' },
  { name: 'Team Mango', color: '#F2DFA7' }, { name: 'Team Sky', color: '#B5D3E7' },
];

const pickFrom = (arr, rng) => arr[Math.floor(rng() * arr.length)];
const shuffle = (arr, rng) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

export function createGame({ id, name, invite, host }) {
  return {
    id, name, invite, hostId: host.id, banned: [],
    members: [member(host)], configured: false,
    teams: [0, 1].map((i) => ({ id: `t${i + 1}`, ...TEAM_STYLES[i], pos: 0, score: 0, allPlayedAt: null })),
    nextTeamSeq: 3,
    settings: { scoring: 'board', draw: 'app', seconds: 120, difficulty: 'mixed', themes: [...THEMES], target: 100 },
    phase: 'lobby', round: 1, drawn: [], skipped: [], turnNo: 0, nextTeamId: null, turn: null, usedWords: [], winner: null,
  };
}
const member = (u, extra = {}) => ({ id: u.id, nick: u.nickname, avatar: u.avatar, teamId: null, offline: false, ap: 0, ...extra });

export const findMember = (g, id) => g.members.find((m) => m.id === id);
const teamOf = (g, id) => g.teams.find((t) => t.id === id);
const inPlay = (g) => !['lobby', 'over'].includes(g.phase);
const needHost = (g, uid) => { if (uid !== g.hostId) fail('Only the host can do that.'); };
const notPaused = (g) => { if (g.paused) fail('The host has put the game on hold.'); };
// Drawing mode and clock length are fixed once a turn starts, so the host can change settings mid-game.
const drawMode = (g) => g.turn?.draw ?? g.settings.draw;
const needMember = (g, uid) => findMember(g, uid) || fail('You are not in this game.');

export function join(g, user) {
  if (g.banned.includes(user.id)) fail('The host removed you from this game.');
  if (findMember(g, user.id)) return;
  if (g.members.length >= 40) fail('This game is full.');
  g.members.push(member(user));
}

export function addOffline(g, uid, { id, nickname, avatar, teamId }) {
  needHost(g, uid);
  if (g.members.length >= 40) fail('This game is full.');
  if (g.members.some((m) => m.nick.toLowerCase() === nickname.toLowerCase())) fail('That name is already in this game.');
  if (inPlay(g) && !teamOf(g, teamId)) fail('Pick a group for the new player.');
  g.members.push(member({ id, nickname, avatar }, { offline: true, teamId: teamOf(g, teamId) ? teamId : null }));
}

export function removeMember(g, uid, memberId, ctx) {
  needHost(g, uid);
  if (memberId === g.hostId) fail('The host cannot be removed.');
  const m = findMember(g, memberId) || fail('No such player.');
  g.members = g.members.filter((x) => x !== m);
  if (!m.offline) g.banned.push(memberId);
  g.drawn = g.drawn.filter((x) => x !== memberId);
  if (inPlay(g) && g.turn && Object.values(g.turn.drawers).includes(memberId) && g.phase !== 'result') abandonTurn(g, ctx);
}

export function addTeam(g, uid, name) {
  needHost(g, uid);
  if (g.phase !== 'lobby') fail('Groups are locked once the game starts.');
  if (g.teams.length >= 4) fail('Four groups is the maximum.');
  const used = g.teams.map((t) => t.color);
  const style = TEAM_STYLES.find((s) => !used.includes(s.color));
  g.teams.push({ id: `t${g.nextTeamSeq++}`, name: name || style.name, color: style.color, pos: 0, score: 0, allPlayedAt: null });
}
export function renameTeam(g, uid, teamId, name) {
  needHost(g, uid);
  const t = teamOf(g, teamId) || fail('No such group.');
  t.name = name;
}
export function removeTeam(g, uid, teamId) {
  needHost(g, uid);
  if (g.phase !== 'lobby') fail('Groups are locked once the game starts.');
  if (g.teams.length <= 2) fail('A game needs at least two groups.');
  g.teams = g.teams.filter((t) => t.id !== teamId);
  g.members.forEach((m) => { if (m.teamId === teamId) m.teamId = null; });
}

// A player may choose their own group before the start; the host may move anyone at any time.
export function assign(g, uid, memberId, teamId) {
  needMember(g, uid);
  const m = findMember(g, memberId) || fail('No such player.');
  if (uid !== g.hostId) {
    if (g.configured === false) fail('The host is still setting up the game.');
    if (memberId !== uid) fail('Only the host can move other players.');
    if (g.phase !== 'lobby' && m.teamId) fail('Only the host can change groups after the start.');
  }
  if (teamId && !teamOf(g, teamId)) fail('No such group.');
  if (g.phase !== 'lobby' && !teamId) fail('Pick a group.');
  if (inPlay(g) && g.turn && Object.values(g.turn.drawers).includes(memberId)) fail('That player is drawing right now.');
  m.teamId = teamId || null;
}

export function finishSetup(g, uid) {
  needHost(g, uid);
  g.configured = true;
}

export function randomise(g, uid, rng) {
  needHost(g, uid);
  if (g.phase !== 'lobby') fail('Groups are locked once the game starts.');
  shuffle(g.members, rng).forEach((m, i) => { m.teamId = g.teams[i % g.teams.length].id; });
}

export function updateSettings(g, uid, s = {}, rng = Math.random) {
  needHost(g, uid);
  if (g.phase !== 'lobby' && s.scoring && s.scoring !== g.settings.scoring) fail('Go back to the lobby to change the scoring.');
  const before = JSON.stringify([g.settings.themes, g.settings.difficulty]);
  const one = (k, allowed) => { if (allowed.includes(s[k])) g.settings[k] = s[k]; };
  one('scoring', ['board', 'points']); one('draw', ['app', 'paper']); one('seconds', [60, 90, 120, 150, 180, 210, 240, 270, 300]);
  one('difficulty', ['easy', 'mixed', 'hard']); one('target', [50, 100, 150]);
  if (Array.isArray(s.themes)) {
    const t = THEMES.filter((x) => s.themes.includes(x));
    if (!t.length) fail('Pick at least one theme.');
    g.settings.themes = t;
  }
  // A turn that has not started gets a word that matches the new choices.
  if (g.phase === 'ready' && before !== JSON.stringify([g.settings.themes, g.settings.difficulty])) {
    g.turn.word = pickWord(g, g.turn.category, rng);
    g.usedWords.push(g.turn.word);
  }
}

function checkGroups(g) {
  if (g.members.some((m) => !m.teamId)) fail('Put every player in a group first.');
  if (g.teams.some((t) => g.members.filter((m) => m.teamId === t.id).length < 2)) fail('Every group needs at least 2 players.');
}

export function start(g, uid, ctx) {
  needHost(g, uid);
  if (g.phase !== 'lobby') fail('The game has already started.');
  checkGroups(g);
  g.teams.forEach((t) => { t.pos = 0; t.score = 0; t.allPlayedAt = null; });
  Object.assign(g, { round: 1, drawn: [], skipped: [], turnNo: 0, winner: null, paused: false, nextTeamId: pickFrom(g.teams, ctx.rng).id });
  nextTurn(g, ctx);
}

export function restart(g, uid) {
  needHost(g, uid);
  Object.assign(g, { phase: 'lobby', turn: null, winner: null, paused: false });
}

// Same groups, scores back to zero, straight into a new first turn.
export function rematch(g, uid, ctx) {
  needHost(g, uid);
  checkGroups(g);
  restart(g, uid);
  start(g, uid, ctx);
}

export function pause(g, uid, ctx) {
  needHost(g, uid);
  if (!inPlay(g) || g.paused) fail('Nothing to put on hold.');
  g.paused = true;
  if (g.phase === 'drawing') { g.turn.msLeft = Math.max(0, g.turn.endsAt - ctx.now); g.turn.endsAt = null; }
}
export function resume(g, uid, ctx) {
  needHost(g, uid);
  if (!g.paused) fail('The game is not on hold.');
  g.paused = false;
  if (g.phase === 'drawing') g.turn.endsAt = ctx.now + g.turn.msLeft;
}

const teamAfter = (g, teamId) => g.teams[(g.teams.findIndex((t) => t.id === teamId) + 1) % g.teams.length].id;
const teamsFrom = (g, teamId) => {
  const i = Math.max(0, g.teams.findIndex((t) => t.id === teamId));
  return [...g.teams.slice(i), ...g.teams.slice(0, i)];
};
const present = (ctx, m) => m.offline || ctx.online(m.id);

function chooseDrawer(g, ctx) {
  const order = teamsFrom(g, g.nextTeamId);
  const undrawn = (t) => g.members.filter((m) => m.teamId === t.id && !g.drawn.includes(m.id) && present(ctx, m));
  let team = order.find((t) => undrawn(t).length);
  if (!team) { // everyone available has drawn: a new round begins
    g.round += 1; g.drawn = []; g.skipped = [];
    team = order.find((t) => undrawn(t).length);
  }
  if (!team) fail('No connected player can draw yet.');
  const pool = undrawn(team);
  const fresh = pool.filter((m) => !g.skipped.includes(m.id));
  return { team, drawer: pickFrom(fresh.length ? fresh : pool, ctx.rng) };
}

export function pickWord(g, category, rng) {
  const { themes, difficulty } = g.settings;
  const used = new Set(g.usedWords);
  const onTheme = (e) => e.t.some((t) => themes.includes(t));
  const level = (e) => difficulty === 'mixed' || (difficulty === 'easy' ? e.l <= 2 : e.l >= 2);
  const tiers = [
    (e) => e.c === category && onTheme(e) && level(e),
    (e) => e.c === category && onTheme(e),
    onTheme,
    () => true,
  ];
  for (const ok of tiers) {
    const pool = WORDS.filter((e) => !used.has(e.w) && ok(e));
    if (pool.length >= 5) return pickFrom(pool, rng).w;
  }
  g.usedWords = [];
  return pickFrom(WORDS, rng).w;
}

export function nextTurn(g, ctx) {
  const { team, drawer } = chooseDrawer(g, ctx);
  g.turnNo += 1;
  const board = g.settings.scoring === 'board';
  let square = board ? SQUARES[team.pos] : pickFrom(['P', 'O', 'A', 'D'], ctx.rng);
  let allPlay = board ? (g.turnNo === 1 || team.pos === FINISH || (square === 'All' && team.allPlayedAt !== team.pos)) : g.turnNo % 5 === 0;
  if (allPlay && board) team.allPlayedAt = team.pos;
  // A missed All Play square turns into a Difficult turn, so a group can never get stuck without drawing.
  if (!allPlay && square === 'All') square = 'D';
  const category = allPlay ? pickFrom(['P', 'O', 'A', 'D'], ctx.rng) : square;
  const drawers = { [team.id]: drawer.id };
  if (allPlay) {
    for (const t of g.teams) {
      if (t.id === team.id) continue;
      const pool = shuffle(g.members.filter((m) => m.teamId === t.id && present(ctx, m)), ctx.rng).sort((a, b) => a.ap - b.ap);
      if (pool.length) { drawers[t.id] = pool[0].id; pool[0].ap += 1; }
    }
  }
  const word = pickWord(g, category, ctx.rng);
  g.usedWords.push(word);
  g.turn = { n: g.turnNo, teamId: team.id, category, allPlay, drawers, word, endsAt: null, winner: null, guesses: [], die: null };
  g.phase = 'ready';
}

// The people who act for a drawer: the player, or the host for players without a phone.
export const controls = (g, uid, memberId) => memberId === uid || (uid === g.hostId && !!findMember(g, memberId)?.offline);
export const drawerTeams = (g, uid) => Object.entries(g.turn?.drawers ?? {}).filter(([, m]) => controls(g, uid, m)).map(([t]) => t);

export function startTurn(g, uid, ctx) {
  notPaused(g);
  if (g.phase !== 'ready') fail('That turn has already started.');
  if (!controls(g, uid, g.turn.drawers[g.turn.teamId])) fail('It is not your turn to start the clock.');
  g.phase = 'drawing';
  Object.assign(g.turn, { draw: g.settings.draw, seconds: g.settings.seconds, endsAt: ctx.now + g.settings.seconds * 1000 });
}

// One new word per turn, before the clock starts. The turn group's drawer decides, also in All Play.
export function swapWord(g, uid, ctx) {
  notPaused(g);
  if (g.phase !== 'ready') fail('You can only swap before the clock starts.');
  if (!controls(g, uid, g.turn.drawers[g.turn.teamId])) fail('Only the player on turn can swap the word.');
  if (g.turn.swapped) fail('You have already swapped this turn.');
  g.turn.swapped = true;
  g.turn.word = pickWord(g, g.turn.category, ctx.rng);
  g.usedWords.push(g.turn.word);
}

function abandonTurn(g, ctx) {
  g.nextTeamId = g.turn.teamId;
  nextTurn(g, ctx);
}
export function skip(g, uid, ctx) {
  needHost(g, uid);
  if (!['ready', 'drawing', 'judge'].includes(g.phase)) fail('Nothing to skip.');
  const id = g.turn.drawers[g.turn.teamId];
  if (!g.skipped.includes(id)) g.skipped.push(id);
  abandonTurn(g, ctx);
}

function finishTurn(g, winnerId, ctx) {
  const turn = g.turn;
  turn.winner = winnerId;
  if (!turn.allPlay) g.drawn.push(turn.drawers[turn.teamId]);
  g.phase = 'result';
  const board = g.settings.scoring === 'board';
  g.nextTeamId = board && winnerId ? winnerId : teamAfter(g, turn.teamId);
  if (!winnerId) return;
  const winner = teamOf(g, winnerId);
  if (board) {
    if (winner.pos === FINISH) { g.winner = winner.id; g.phase = 'over'; }
  } else {
    const left = Math.max(0, (turn.endsAt - ctx.now) / 1000);
    winner.score += 10 + Math.ceil((10 * left) / (turn.seconds ?? g.settings.seconds));
    if (winner.score >= g.settings.target) { g.winner = winner.id; g.phase = 'over'; }
  }
}

export function timeUp(g, ctx) {
  if (g.paused || g.phase !== 'drawing' || ctx.now < g.turn.endsAt) return false;
  if (drawMode(g) === 'paper') g.phase = 'judge';
  else finishTurn(g, null, ctx);
  return true;
}

export const normalise = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
const stem = (s) => (s.length > 3 ? s.replace(/(es|s)$/, '') : s);
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
export function judgeGuess(word, guess) {
  const w = normalise(word), x = normalise(guess);
  if (!x) return 'wrong';
  if (x === w || x === `${w}s` || x === `${w}es` || `${x}s` === w || `${x}es` === w) return 'right';
  const d = distance(stem(w), stem(x));
  if ((w.length >= 4 && d <= 1) || (w.length >= 8 && d <= 2) || (x.length >= 4 && (w.includes(x) || x.includes(w)))) return 'close';
  return 'wrong';
}

export function canGuess(g, uid) {
  const m = findMember(g, uid);
  if (g.paused || g.phase !== 'drawing' || drawMode(g) !== 'app' || !m?.teamId) return false;
  return !!g.turn.drawers[m.teamId] && !drawerTeams(g, uid).length;
}

export function guess(g, uid, text, ctx) {
  notPaused(g);
  if (!canGuess(g, uid)) fail('Only the drawing group can guess right now.');
  if (ctx.now > g.turn.endsAt) fail('Time is up.');
  const m = findMember(g, uid);
  const verdict = judgeGuess(g.turn.word, text);
  g.turn.guesses.push({ by: uid, teamId: m.teamId, text: verdict === 'right' ? g.turn.word : text, verdict });
  if (g.turn.guesses.length > 200) g.turn.guesses.shift();
  if (verdict === 'right') finishTurn(g, m.teamId, ctx);
  return verdict;
}

// "Got it" for guesses shouted aloud: paper mode, or a group with players who have no phone.
export function canMark(g, uid) {
  if (g.paused || !['drawing', 'judge'].includes(g.phase)) return false;
  const teams = drawerTeams(g, uid);
  return teams.length > 0 && (drawMode(g) === 'paper' || teams.some((t) => g.members.some((m) => m.teamId === t && m.offline)));
}
export function mark(g, uid, teamId, ctx) {
  notPaused(g);
  if (!canMark(g, uid)) fail('You cannot mark this turn.');
  if (teamId && !g.turn.drawers[teamId]) fail('That group is not guessing.');
  finishTurn(g, teamId || null, ctx);
}

export function roll(g, uid, ctx) {
  needMember(g, uid);
  notPaused(g);
  if (g.phase !== 'result' || g.settings.scoring !== 'board' || !g.turn.winner || g.turn.die) fail('No roll right now.');
  const team = teamOf(g, g.turn.winner);
  if (uid !== g.hostId && findMember(g, uid).teamId !== team.id) fail(`${team.name} rolls the die.`);
  g.turn.die = 1 + Math.floor(ctx.rng() * 6);
  team.pos = Math.min(FINISH, team.pos + g.turn.die);
}

export function advance(g, uid, ctx) {
  needMember(g, uid);
  notPaused(g);
  if (g.phase !== 'result') fail('The turn is still going.');
  if (g.settings.scoring === 'board' && g.turn.winner && !g.turn.die) fail('Roll the die first.');
  nextTurn(g, ctx);
}

// What one player is allowed to see. The word is added only for the drawer, or once the turn is over.
export function view(g, uid, ctx) {
  const me = findMember(g, uid);
  if (!me) return null;
  const isHost = uid === g.hostId;
  const out = {
    id: g.id, name: g.name, isHost, me: { id: uid, teamId: me.teamId },
    invite: isHost ? g.invite : undefined,
    members: g.members.map((m) => ({ id: m.id, nick: m.nick, avatar: m.avatar, teamId: m.teamId, offline: m.offline, online: present(ctx, m), isHost: m.id === g.hostId })),
    teams: g.teams.map(({ id, name, color, pos, score }) => ({ id, name, color, pos, score })),
    settings: g.settings, phase: g.phase, paused: !!g.paused, configured: g.configured !== false, round: g.round, drawn: g.drawn, winner: g.winner, turn: null,
  };
  const t = g.turn;
  if (!t || g.phase === 'lobby') return out;
  const drawing = drawerTeams(g, uid);
  const revealed = g.phase === 'result' || g.phase === 'over';
  const myCanvas = t.allPlay ? (drawing[0] ?? (t.drawers[me.teamId] ? me.teamId : null)) : t.teamId;
  out.turn = {
    n: t.n, teamId: t.teamId, category: t.category, allPlay: t.allPlay, drawers: t.drawers, winner: t.winner, die: t.die,
    msLeft: t.endsAt ? Math.max(0, t.endsAt - ctx.now) : g.paused && g.phase === 'drawing' ? t.msLeft : null,
    draw: drawMode(g),
    youDraw: drawing.length > 0, canStart: !g.paused && controls(g, uid, t.drawers[t.teamId]),
    canSwap: !g.paused && g.phase === 'ready' && !t.swapped && controls(g, uid, t.drawers[t.teamId]), canGuess: canGuess(g, uid), canMark: canMark(g, uid), canvas: myCanvas,
    letters: g.phase === 'drawing' ? t.word.length : null,
    guesses: t.guesses.filter((x) => (!t.allPlay || x.teamId === me.teamId || revealed) && (revealed || x.verdict !== 'right')),
  };
  if (revealed || drawing.length) out.turn.word = t.word;
  return out;
}
