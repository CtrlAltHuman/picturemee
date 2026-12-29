// Connects sockets to the rules: identity, membership checks, live canvases, timers and saving.
import { randomBytes, randomInt, createHash } from 'node:crypto';
import * as G from './game.mjs';

const { GameError } = G;
const fail = (m) => { throw new GameError(m); };
const id = () => randomBytes(9).toString('base64url');
const hash = (s) => createHash('sha256').update(s).digest('hex');
const rng = () => randomInt(0, 2 ** 31) / 2 ** 31;
const clean = (s, max) => String(s ?? '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max);
const NICK = /^[\p{L}\p{M}\p{N} _-]{2,16}$/u;
const CODE_WORDS = ['KITE', 'MANGO', 'TIGER', 'ROCKET', 'LOTUS', 'PANDA', 'COMET', 'MELON', 'PIXEL', 'DIYA'];
const recoveryCode = () => `${CODE_WORDS[randomInt(CODE_WORDS.length)]}-${CODE_WORDS[randomInt(CODE_WORDS.length)]}-${randomInt(1000, 10000)}`;
const avatar = (a) => ({ c: Number.isInteger(a?.c) && a.c >= 0 && a.c < 8 ? a.c : 0, k: Number.isInteger(a?.k) && a.k >= 0 && a.k < 24 ? a.k : 0 });
const COLORS = ['#1E1147', '#E63946', '#1D6FD6', '#1B9E5A', '#F77F00', '#8D5524', '#FFD23F', '#FFFFFF'];
const WIDTHS = [8, 20, 48];
const MAX_POINTS = 30000;
const PALE = { '#FF5D73': '#E8B4B8', '#3DDC97': '#B8D8C8', '#FFD23F': '#F2DFA7', '#4CC9F0': '#B5D3E7' };

export function createHub(store, { log = console.error, now = Date.now } = {}) {
  const sockets = new Set();
  const games = new Map(); // id -> Promise<game|null>
  const live = new Map(); // id -> { canvas: {teamId: strokes[]}, turn, timer, save }
  const recoveryTries = new Map();

  const send = (ws, msg) => { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); };
  const ctx = (g) => ({ rng, now: now(), online: (uid) => [...sockets].some((s) => s.gameId === g.id && s.user?.id === uid) });
  const side = (gid) => live.get(gid) ?? live.set(gid, { canvas: {}, turn: 0, timer: null, save: null }).get(gid);

  async function loadGame(gid) {
    if (!games.has(gid)) games.set(gid, store.get(`game:${gid}`));
    const g = await games.get(gid);
    if (!g) games.delete(gid);
    else for (const t of g.teams) t.color = PALE[t.color] ?? t.color;
    return g;
  }
  function save(g) {
    const s = side(g.id);
    clearTimeout(s.save);
    s.save = setTimeout(() => { s.save = null; store.set(`game:${g.id}`, g).catch((e) => log('save failed', e)); }, 150);
  }
  async function flush() {
    for (const [gid, s] of live) {
      if (!s.save) continue;
      clearTimeout(s.save); s.save = null;
      await store.set(`game:${gid}`, await games.get(gid));
    }
  }

  function arm(g) {
    const s = side(g.id);
    clearTimeout(s.timer);
    if (g.phase !== 'drawing' || g.paused) return;
    s.timer = setTimeout(() => {
      if (G.timeUp(g, ctx(g))) changed(g); else arm(g);
    }, Math.max(0, g.turn.endsAt - now()) + 20);
  }

  function sendCanvas(g, ws) {
    const v = ws.user && G.view(g, ws.user.id, ctx(g));
    const key = v?.turn?.canvas;
    send(ws, { t: 'canvas', turn: g.turn?.n ?? 0, strokes: (key && side(g.id).canvas[key]) || [] });
  }

  function broadcast(g) {
    const c = ctx(g);
    const s = side(g.id);
    const fresh = s.turn !== (g.turn?.n ?? 0);
    if (fresh) { s.turn = g.turn?.n ?? 0; s.canvas = {}; }
    for (const ws of sockets) {
      if (ws.gameId !== g.id) continue;
      const v = G.view(g, ws.user.id, c);
      if (!v) { ws.gameId = null; send(ws, { t: 'gone', msg: 'You are no longer in this game.' }); continue; }
      send(ws, { t: 'state', game: v });
      if (fresh) sendCanvas(g, ws);
    }
  }
  function changed(g) { arm(g); save(g); broadcast(g); }

  async function newSession(user, ws) {
    const token = randomBytes(24).toString('base64url');
    if (user.tokenHash) await store.delete(`token:${user.tokenHash}`);
    user.tokenHash = hash(token);
    await store.set(`token:${user.tokenHash}`, user.id);
    await store.set(`user:${user.id}`, user);
    ws.user = user;
    send(ws, { t: 'me', token, me: me(user) });
  }
  const me = (u) => ({ id: u.id, nickname: u.nickname, avatar: u.avatar, recovery: u.recovery });

  async function updateUser(uid, fn) {
    const fresh = await store.get(`user:${uid}`);
    if (!fresh) return;
    fn(fresh);
    await store.set(`user:${uid}`, fresh);
    for (const s of sockets) if (s.user?.id === uid) s.user = fresh;
  }
  const remember = (uid, gid) => updateUser(uid, (u) => { if (!u.games.includes(gid)) u.games.push(gid); });
  const forget = (uid, gid) => updateUser(uid, (u) => { u.games = u.games.filter((x) => x !== gid); });

  async function home(ws) {
    const list = [];
    for (const gid of ws.user.games) {
      const g = await loadGame(gid);
      const mine = g && G.findMember(g, ws.user.id);
      if (!mine) continue;
      list.push({
        id: g.id, name: g.name, isHost: g.hostId === ws.user.id, host: G.findMember(g, g.hostId)?.nick,
        players: g.members.length, groups: g.teams.length, phase: g.phase,
        team: g.teams.find((t) => t.id === mine.teamId)?.name ?? null, faces: g.members.slice(0, 7).map((m) => m.avatar),
      });
    }
    send(ws, { t: 'home', me: me(ws.user), games: list.reverse() });
  }

  const anon = {
    async hello(ws, m) {
      const uid = m.token && (await store.get(`token:${hash(String(m.token))}`));
      const user = uid && (await store.get(`user:${uid}`));
      if (!user) return send(ws, { t: 'signin' });
      ws.user = user;
      send(ws, { t: 'me', me: me(user) });
    },
    async check(ws, m) {
      const nickname = clean(m.nickname, 16);
      const ok = NICK.test(nickname);
      const taken = ok && !!(await store.get(`nick:${nickname.toLowerCase()}`));
      send(ws, { t: 'nick', nickname, free: ok && !taken, suggestion: taken ? `${nickname.slice(0, 13)}${randomInt(10, 99)}` : null, invalid: !ok });
    },
    async register(ws, m) {
      const nickname = clean(m.nickname, 16);
      if (!NICK.test(nickname)) fail('Use 2 to 16 letters or numbers.');
      const user = { id: id(), nickname, avatar: avatar(m.avatar), games: [], recovery: recoveryCode() };
      if (!(await store.setIfNew(`nick:${nickname.toLowerCase()}`, user.id))) fail('That nickname is taken. Try another.');
      while (!(await store.setIfNew(`recovery:${hash(user.recovery)}`, user.id))) user.recovery = recoveryCode();
      await newSession(user, ws);
    },
    async recover(ws, m) {
      const t = now(), tries = (recoveryTries.get(ws.ip) ?? []).filter((x) => t - x < 600000);
      if (tries.length >= 8) fail('Too many tries. Wait a few minutes.');
      recoveryTries.set(ws.ip, [...tries, t]);
      const uid = await store.get(`recovery:${hash(clean(m.code, 40).toUpperCase())}`);
      const user = uid && (await store.get(`user:${uid}`));
      if (!user) fail('That recovery code does not match anyone.');
      await newSession(user, ws);
    },
    async peek(ws, m) {
      const gid = await store.get(`invite:${clean(m.invite, 40)}`);
      const g = gid && (await loadGame(gid));
      send(ws, { t: 'invite', invite: m.invite, game: g ? { name: g.name, host: G.findMember(g, g.hostId)?.nick } : null });
    },
  };

  const user = {
    home,
    async createGame(ws, m) {
      const name = clean(m.name, 30) || `${ws.user.nickname}'s game`;
      if (ws.user.games.length >= 30) fail('Delete an old game before hosting another.');
      const g = G.createGame({ id: id(), name, invite: id() + id(), host: ws.user });
      games.set(g.id, Promise.resolve(g));
      await store.set(`game:${g.id}`, g);
      await store.set(`invite:${g.invite}`, g.id);
      await remember(ws.user.id, g.id);
      send(ws, { t: 'created', gameId: g.id });
    },
    async join(ws, m) {
      const gid = await store.get(`invite:${clean(m.invite, 40)}`);
      const g = gid && (await loadGame(gid));
      if (!g) fail('This invite link no longer works. Ask the host for a new one.');
      G.join(g, ws.user);
      await remember(ws.user.id, g.id);
      send(ws, { t: 'joined', gameId: g.id });
      changed(g);
    },
    async open(ws, m) {
      const g = await loadGame(String(m.gameId));
      if (!g || !G.findMember(g, ws.user.id)) { ws.gameId = null; return send(ws, { t: 'gone', msg: 'That game is not available to you.' }); }
      ws.gameId = g.id;
      G.timeUp(g, ctx(g));
      arm(g);
      broadcast(g);
      sendCanvas(g, ws);
    },
    async close(ws) {
      const g = ws.gameId && (await loadGame(ws.gameId));
      ws.gameId = null;
      if (g) broadcast(g);
    },
  };

  // Every action below needs the socket to have the game open, which in turn requires membership.
  const inGame = {
    async addTeam(g, uid, m) { G.addTeam(g, uid, clean(m.name, 20)); },
    async renameTeam(g, uid, m) { const n = clean(m.name, 20); if (n) G.renameTeam(g, uid, m.teamId, n); },
    async removeTeam(g, uid, m) { G.removeTeam(g, uid, m.teamId); },
    async assign(g, uid, m) { G.assign(g, uid, m.memberId, m.teamId); },
    async randomise(g, uid) { G.randomise(g, uid, rng); },
    async addOffline(g, uid, m) {
      const nickname = clean(m.nickname, 16);
      if (!NICK.test(nickname)) fail('Use 2 to 16 letters or numbers.');
      G.addOffline(g, uid, { id: `off_${id()}`, nickname, avatar: avatar(m.avatar), teamId: m.teamId });
    },
    async removeMember(g, uid, m) {
      G.removeMember(g, uid, m.memberId, ctx(g));
      await forget(m.memberId, g.id);
    },
    async resetLink(g, uid) {
      if (uid !== g.hostId) fail('Only the host can do that.');
      await store.delete(`invite:${g.invite}`);
      g.invite = id() + id();
      await store.set(`invite:${g.invite}`, g.id);
    },
    async finishSetup(g, uid) { G.finishSetup(g, uid); },
    async settings(g, uid, m) { G.updateSettings(g, uid, m.settings, rng); },
    async start(g, uid) { G.start(g, uid, ctx(g)); },
    async restart(g, uid) { G.restart(g, uid); },
    async rematch(g, uid) { G.rematch(g, uid, ctx(g)); },
    async pause(g, uid) { G.pause(g, uid, ctx(g)); },
    async resume(g, uid) { G.resume(g, uid, ctx(g)); },
    async swapWord(g, uid) { G.swapWord(g, uid, ctx(g)); },
    async startTurn(g, uid) { G.startTurn(g, uid, ctx(g)); },
    async guess(g, uid, m, ws) {
      if (now() - (ws.lastGuess ?? 0) < 300) return false;
      ws.lastGuess = now();
      const text = clean(m.text, 30);
      if (!text) return false;
      send(ws, { t: 'verdict', verdict: G.guess(g, uid, text, ctx(g)), text });
    },
    async mark(g, uid, m) { G.mark(g, uid, m.teamId, ctx(g)); },
    async skip(g, uid) { G.skip(g, uid, ctx(g)); },
    async roll(g, uid) { G.roll(g, uid, ctx(g)); },
    async next(g, uid) { G.advance(g, uid, ctx(g)); },
  };

  async function deleteGame(ws, g) {
    if (ws.user.id !== g.hostId) fail('Only the host can delete the game.');
    const s = side(g.id);
    clearTimeout(s.timer); clearTimeout(s.save);
    live.delete(g.id); games.delete(g.id);
    await store.delete(`invite:${g.invite}`);
    await store.delete(`game:${g.id}`);
    for (const m of g.members) if (!m.offline) await forget(m.id, g.id);
    for (const sock of sockets) if (sock.gameId === g.id) { sock.gameId = null; send(sock, { t: 'gone', msg: 'The host deleted this game.' }); }
  }

  // Drawing: only the current drawer may add to their group's canvas, and only while the clock runs.
  function draw(ws, g, m) {
    const uid = ws.user.id;
    if (g.phase !== 'drawing' || g.paused || g.turn.draw !== 'app' || m.turn !== g.turn.n) return;
    const key = G.drawerTeams(g, uid)[0];
    if (!key) return;
    const s = side(g.id);
    const strokes = (s.canvas[key] ??= []);
    let out;
    if (m.t === 'stroke') {
      const pts = (Array.isArray(m.pts) ? m.pts.slice(0, 200) : [])
        .filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))
        .map((p) => [Math.round(Math.min(1000, Math.max(0, p[0]))), Math.round(Math.min(1200, Math.max(0, p[1])))]);
      if (!pts.length || !Number.isInteger(m.id)) return;
      if (strokes.reduce((n, x) => n + x.pts.length, 0) + pts.length > MAX_POINTS) return;
      let line = strokes.at(-1);
      if (!line || line.id !== m.id) strokes.push((line = { id: m.id, color: COLORS.includes(m.color) ? m.color : COLORS[0], width: WIDTHS.includes(m.width) ? m.width : WIDTHS[0], pts: [] }));
      line.pts.push(...pts);
      out = { t: 'stroke', turn: m.turn, id: line.id, color: line.color, width: line.width, pts };
    } else {
      if (m.t === 'undo') strokes.pop(); else strokes.length = 0;
      out = { t: 'canvas', turn: m.turn, strokes };
    }
    const c = ctx(g);
    for (const other of sockets) {
      if (other === ws && m.t === 'stroke') continue;
      if (other.gameId === g.id && G.view(g, other.user.id, c)?.turn?.canvas === key) send(other, out);
    }
  }

  async function handle(ws, m) {
    if (typeof m?.t !== 'string') return;
    if (Object.hasOwn(anon, m.t)) return anon[m.t](ws, m);
    if (!ws.user) return send(ws, { t: 'signin' });
    if (Object.hasOwn(user, m.t)) return user[m.t](ws, m);
    const g = ws.gameId && (await loadGame(ws.gameId));
    if (!g || !G.findMember(g, ws.user.id)) return send(ws, { t: 'gone', msg: 'That game is not available to you.' });
    if (m.t === 'stroke' || m.t === 'undo' || m.t === 'clear') return draw(ws, g, m);
    if (m.t === 'deleteGame') return deleteGame(ws, g);
    if (!Object.hasOwn(inGame, m.t)) return;
    if ((await inGame[m.t](g, ws.user.id, m, ws)) !== false) changed(g);
  }

  function connect(ws, ip = '') {
    ws.ip = ip;
    sockets.add(ws);
    let chain = Promise.resolve();
    let windowStart = 0, count = 0;
    ws.on('message', (data) => {
      const t = now();
      if (t - windowStart > 1000) { windowStart = t; count = 0; }
      if (++count > 80) return;
      chain = chain.then(async () => {
        try {
          await handle(ws, JSON.parse(data.toString()));
        } catch (e) {
          if (e instanceof GameError) send(ws, { t: 'error', msg: e.message });
          else if (!(e instanceof SyntaxError)) { log(e); send(ws, { t: 'error', msg: 'Something went wrong. Try again.' }); }
        }
      });
    });
    ws.on('error', () => {});
    ws.on('close', async () => {
      sockets.delete(ws);
      const g = ws.gameId && (await loadGame(ws.gameId));
      if (g) broadcast(g);
    });
  }

  return { connect, flush, sockets };
}
