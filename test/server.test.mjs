// Starts the real server and plays with simulated phones over WebSockets.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import WebSocket from 'ws';

const PORT = 8931;
const dir = mkdtempSync(join(tmpdir(), 'pm-'));
let server;

function boot() {
  server = spawn(process.execPath, ['netlify/server/index.mjs'], { env: { ...process.env, PORT: String(PORT), PM_DATA_DIR: dir } });
  return new Promise((ok, no) => {
    server.stdout.on('data', (d) => d.includes('running') && ok());
    server.on('exit', (c) => no(new Error(`server exited ${c}`)));
  });
}
before(boot);
after(() => { server.kill(); rmSync(dir, { recursive: true, force: true }); });

async function phone() {
  const ws = new WebSocket(`ws://localhost:${PORT}/ws`);
  const log = [], waiting = [];
  ws.on('message', (d) => {
    const m = JSON.parse(d);
    log.push(m);
    waiting.filter((w) => w.ok(m)).forEach((w) => { waiting.splice(waiting.indexOf(w), 1); w.done(m); });
  });
  await new Promise((r) => ws.once('open', r));
  const p = {
    ws, log,
    send: (m) => ws.send(JSON.stringify(m)),
    next: (ok) => new Promise((done, no) => {
      const w = { ok, done: (m) => { clearTimeout(t); done(m); } };
      const t = setTimeout(() => no(new Error(`timeout; last ${JSON.stringify(log.at(-1)).slice(0, 200)}`)), 3000);
      waiting.push(w);
    }),
    ask(msg, ok) { const r = this.next(ok); this.send(msg); return r; },
  };
  return p;
}
const type = (t) => (m) => m.t === t;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test('two games stay separate, the word stays secret, strokes reach viewers', async () => {
  const names = ['Host', 'Asha', 'Ben', 'Cara'];
  const phones = [];
  for (const n of names) {
    const p = await phone();
    const me = await p.ask({ t: 'register', nickname: n, avatar: { c: 1, k: 1 } }, type('me'));
    Object.assign(p, { id: me.me.id, token: me.token, recovery: me.me.recovery });
    phones.push(p);
  }
  const [host, ...others] = phones;

  const dupe = await phone();
  assert.match((await dupe.ask({ t: 'register', nickname: 'asha' }, type('error'))).msg, /taken/);

  const { gameId } = await host.ask({ t: 'createGame', name: 'Diwali Party' }, type('created'));
  const invite = (await host.ask({ t: 'open', gameId }, type('state'))).game.invite;

  // A stranger sees neither the game in their list nor its contents.
  const stranger = await phone();
  await stranger.ask({ t: 'register', nickname: 'Zed' }, type('me'));
  assert.deepEqual((await stranger.ask({ t: 'home' }, type('home'))).games, []);
  assert.match((await stranger.ask({ t: 'open', gameId }, type('gone'))).msg, /not available/);
  await stranger.ask({ t: 'randomise' }, type('gone'));

  for (const p of others) {
    await p.ask({ t: 'join', invite }, type('joined'));
    const s = await p.ask({ t: 'open', gameId }, type('state'));
    assert.equal(s.game.invite, undefined, 'only the host gets the invite link');
  }
  host.send({ t: 'randomise' });
  host.send({ t: 'settings', settings: { scoring: 'points' } });
  const started = host.next((m) => m.t === 'state' && m.game.phase === 'ready');
  host.send({ t: 'start' });
  const state = (await started).game;
  await sleep(100);

  const drawerId = state.turn.drawers[state.turn.teamId];
  const drawer = phones.find((p) => p.id === drawerId);
  const mate = phones.find((p) => p !== drawer && state.members.find((m) => m.id === p.id).teamId === state.turn.teamId);
  const rivals = phones.filter((p) => state.members.find((m) => m.id === p.id).teamId !== state.turn.teamId);

  const word = (await drawer.ask({ t: 'open', gameId }, type('state'))).game.turn.word;
  assert.ok(word);
  const drawing = mate.next((m) => m.t === 'state' && m.game.phase === 'drawing');
  drawer.send({ t: 'startTurn' });
  await drawing;

  const got = [mate, ...rivals].map((p) => p.next(type('stroke')));
  drawer.send({ t: 'stroke', turn: state.turn.n, id: 1, color: '#E63946', width: 8, pts: [[10, 10], [50, 60]] });
  for (const s of await Promise.all(got)) assert.deepEqual(s.pts, [[10, 10], [50, 60]]);

  // A viewer cannot draw.
  mate.send({ t: 'stroke', turn: state.turn.n, id: 2, color: '#E63946', width: 8, pts: [[1, 1]] });
  const replay = await mate.ask({ t: 'open', gameId }, type('canvas'));
  assert.equal(replay.strokes.length, 1);

  // Nobody but the drawer has received the word so far, in any message.
  for (const p of [...phones, stranger].filter((p) => p !== drawer)) assert.ok(!JSON.stringify(p.log).includes(`"word":"${word}"`), 'word leaked');

  assert.match((await rivals[0].ask({ t: 'guess', text: word }, type('error'))).msg, /Only the drawing group/);
  const result = rivals[0].next((m) => m.t === 'state' && m.game.phase === 'result');
  mate.send({ t: 'guess', text: word });
  const r = (await result).game;
  assert.equal(r.turn.winner, state.turn.teamId);
  assert.equal(r.turn.word, word);

  // Games and profiles survive a server restart; a recovery code signs in on a new phone.
  await sleep(300);
  server.removeAllListeners('exit');
  server.kill();
  await sleep(300);
  await boot();
  const again = await phone();
  await again.ask({ t: 'hello', token: mate.token }, type('me'));
  assert.equal((await again.ask({ t: 'home' }, type('home'))).games[0].name, 'Diwali Party');
  const newPhone = await phone();
  assert.equal((await newPhone.ask({ t: 'recover', code: mate.recovery.toLowerCase() }, type('me'))).me.id, mate.id);
});
