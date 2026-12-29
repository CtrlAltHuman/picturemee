import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/game.mjs';
import WORDS from '../src/words.json' with { type: 'json' };

const user = (n) => ({ id: `u${n}`, nickname: `P${n}`, avatar: { c: 0, k: 0 } });
let seed = 1;
const rng = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const ctx = (now = 0, online = () => true) => ({ rng, now, online });

function setup(players = 4, settings = {}) {
  const g = G.createGame({ id: 'g', name: 'Test', invite: 'x', host: user(0) });
  for (let i = 1; i < players; i++) G.join(g, user(i));
  g.members.forEach((m, i) => G.assign(g, 'u0', m.id, g.teams[i % 2].id));
  G.updateSettings(g, 'u0', settings);
  return g;
}
const drawer = (g) => g.turn.drawers[g.turn.teamId];
function playTurn(g, winner) {
  G.startTurn(g, drawer(g), ctx(0));
  if (!winner) { G.timeUp(g, ctx(10 ** 9)); return; }
  const teamId = winner === 'own' ? g.turn.teamId : winner;
  const guesser = g.members.find((m) => m.teamId === teamId && !Object.values(g.turn.drawers).includes(m.id));
  assert.equal(G.guess(g, guesser.id, g.turn.word, ctx(1000)), 'right');
}

test('word library has 3000+ unique single words', () => {
  assert.ok(WORDS.length >= 3000);
  assert.equal(new Set(WORDS.map((w) => w.w)).size, WORDS.length);
  assert.ok(WORDS.every((w) => /^[a-z]+$/.test(w.w)));
});

test('guess matching', () => {
  assert.equal(G.judgeGuess('mango', ' Mangoes! '), 'right');
  assert.equal(G.judgeGuess('elephant', 'elephent'), 'close');
  assert.equal(G.judgeGuess('elephant', 'tiger'), 'wrong');
  assert.equal(G.judgeGuess('cat', ''), 'wrong');
});

test('start needs everyone grouped with two per group', () => {
  const g = setup(3);
  assert.throws(() => G.start(g, 'u0', ctx()), /at least 2/);
  assert.throws(() => G.start(g, 'u1', ctx()), /Only the host/);
});

test('randomise keeps groups within one of each other', () => {
  const g = setup(7);
  G.randomise(g, 'u0', rng);
  const sizes = g.teams.map((t) => g.members.filter((m) => m.teamId === t.id).length);
  assert.equal(Math.abs(sizes[0] - sizes[1]), 1);
});

test('only drawers ever see the word before the turn ends', () => {
  const g = setup(6);
  G.start(g, 'u0', ctx());
  for (let turn = 0; turn < 30 && g.phase !== 'over'; turn++) {
    for (const started of [false, true]) {
      if (started) G.startTurn(g, drawer(g), ctx(0));
      for (const m of g.members) {
        const seen = G.view(g, m.id, ctx(0)).turn;
        assert.equal(seen.word !== undefined, Object.values(g.turn.drawers).includes(m.id), `${m.id} turn ${turn}`);
      }
    }
    G.timeUp(g, ctx(10 ** 9));
    assert.ok(g.members.every((m) => G.view(g, m.id, ctx(0)).turn.word === g.turn.word));
    G.advance(g, 'u0', ctx());
  }
  assert.equal(G.view(g, 'stranger', ctx()), null);
});

test('every player draws once per round', () => {
  for (const scoring of ['board', 'points']) {
    const g = setup(7, { scoring, target: 150 });
    G.start(g, 'u0', ctx());
    const rounds = {};
    for (let i = 0; i < 60; i++) {
      if (!g.turn.allPlay) (rounds[g.round] ??= []).push(drawer(g));
      playTurn(g, null);
      G.advance(g, 'u0', ctx());
    }
    const complete = Object.keys(rounds).map(Number).filter((r) => r < g.round);
    assert.ok(complete.length >= 3);
    for (const r of complete) assert.deepEqual([...rounds[r]].sort(), g.members.map((m) => m.id).sort(), `${scoring} round ${r}`);
  }
});

test('board race can be won, points race can be won', () => {
  for (const scoring of ['board', 'points']) {
    const g = setup(4, { scoring, target: 50 });
    G.start(g, 'u0', ctx());
    let turns = 0;
    while (g.phase !== 'over' && turns++ < 100) {
      playTurn(g, 'own');
      if (g.phase === 'over') break;
      if (scoring === 'board') G.roll(g, 'u0', ctx());
      G.advance(g, 'u0', ctx());
    }
    assert.equal(g.phase, 'over', scoring);
    assert.ok(g.winner);
  }
});

test('skipped player draws later in the same round', () => {
  const g = setup(6, { scoring: 'points', target: 150 });
  G.start(g, 'u0', ctx());
  const skipped = drawer(g), round = g.round;
  G.skip(g, 'u0', ctx());
  const seen = [];
  while (g.round === round) { if (!g.turn.allPlay) seen.push(drawer(g)); playTurn(g, null); G.advance(g, 'u0', ctx()); }
  assert.ok(seen.includes(skipped));
});

test('non-drawing group cannot guess, drawer cannot guess', () => {
  const g = setup(4, { scoring: 'points' });
  G.start(g, 'u0', ctx());
  G.startTurn(g, drawer(g), ctx(0));
  const other = g.members.find((m) => m.teamId !== g.turn.teamId);
  assert.throws(() => G.guess(g, other.id, 'x', ctx(1)), /Only the drawing group/);
  assert.throws(() => G.guess(g, drawer(g), g.turn.word, ctx(1)), /Only the drawing group/);
});

test('in All Play only the turn group starts the clock', () => {
  const g = setup(4);
  G.start(g, 'u0', ctx());
  assert.equal(g.turn.allPlay, true);
  const rival = Object.entries(g.turn.drawers).find(([t]) => t !== g.turn.teamId)[1];
  if (rival !== 'u0') assert.throws(() => G.startTurn(g, rival, ctx()), /start the clock/);
  G.startTurn(g, drawer(g), ctx());
});

test('removed players cannot rejoin', () => {
  const g = setup(5);
  G.removeMember(g, 'u0', 'u4', ctx());
  assert.throws(() => G.join(g, user(4)), /removed/);
});

test('paper mode waits for the drawer after time is up', () => {
  const g = setup(4, { draw: 'paper' });
  G.start(g, 'u0', ctx());
  G.startTurn(g, drawer(g), ctx(0));
  G.timeUp(g, ctx(10 ** 9));
  assert.equal(g.phase, 'judge');
  G.mark(g, drawer(g), g.turn.teamId, ctx(10 ** 9));
  assert.equal(g.phase, 'result');
});

test('host can hold and resume a turn without losing time', () => {
  const g = setup(4, { scoring: 'points', seconds: 180 });
  G.start(g, 'u0', ctx());
  G.startTurn(g, drawer(g), ctx(0));
  G.pause(g, 'u0', ctx(30000));
  assert.equal(G.timeUp(g, ctx(10 ** 9)), false);
  const mate = g.members.find((m) => m.teamId === g.turn.teamId && m.id !== drawer(g));
  assert.throws(() => G.guess(g, mate.id, g.turn.word, ctx(40000)), /on hold/);
  assert.equal(G.view(g, mate.id, ctx(40000)).turn.msLeft, 150000);
  G.resume(g, 'u0', ctx(600000));
  assert.equal(g.turn.endsAt, 750000);
  assert.throws(() => G.pause(g, 'u1', ctx()), /Only the host/);
});

test('host can change settings and restart mid-game', () => {
  const g = setup(4, { scoring: 'points' });
  G.start(g, 'u0', ctx());
  G.startTurn(g, drawer(g), ctx(0));
  G.updateSettings(g, 'u0', { draw: 'paper', seconds: 300 });
  assert.equal(G.view(g, 'u0', ctx(0)).turn.draw, 'app', 'running turn keeps its mode');
  assert.equal(g.turn.endsAt, 120000, 'running turn keeps its clock');
  assert.throws(() => G.updateSettings(g, 'u0', { scoring: 'board' }), /lobby/);
  g.teams[0].score = 30;
  G.rematch(g, 'u0', ctx());
  assert.equal(g.phase, 'ready');
  assert.equal(g.teams[0].score, 0);
  G.updateSettings(g, 'u0', { themes: ['starwars'] }, rng);
  assert.ok(WORDS.find((w) => w.w === g.turn.word).t.includes('starwars'), 'unstarted turn gets a matching word');
});

test('the drawer can swap the word once, before the clock starts', () => {
  const g = setup(4, { scoring: 'points' });
  G.start(g, 'u0', ctx());
  const first = g.turn.word;
  const other = g.members.find((m) => m.id !== drawer(g) && m.id !== 'u0');
  assert.throws(() => G.swapWord(g, other.id, ctx()), /player on turn/);
  G.swapWord(g, drawer(g), ctx());
  assert.notEqual(g.turn.word, first);
  assert.equal(G.view(g, drawer(g), ctx()).turn.canSwap, false);
  assert.throws(() => G.swapWord(g, drawer(g), ctx()), /already swapped/);
  G.startTurn(g, drawer(g), ctx(0));
  assert.throws(() => G.swapWord(g, drawer(g), ctx()), /before the clock/);
  G.timeUp(g, ctx(10 ** 9));
  G.advance(g, 'u0', ctx());
  assert.equal(G.view(g, drawer(g), ctx()).turn.canSwap, true, 'next turn gets its own swap');
});

test('groups stay closed until the host finishes setup', () => {
  const g = G.createGame({ id: 'g', name: 'T', invite: 'x', host: user(0) });
  G.join(g, user(1));
  assert.throws(() => G.assign(g, 'u1', 'u1', 't1'), /setting up/);
  G.finishSetup(g, 'u0');
  G.assign(g, 'u1', 'u1', 't1');
  assert.throws(() => G.finishSetup(g, 'u1'), /Only the host/);
});

test('host adds late joiners after the start and they get a turn', () => {
  const g = setup(4, { scoring: 'points', target: 150 });
  G.start(g, 'u0', ctx());
  const late = { id: 'off_late', nickname: 'Late', avatar: { c: 0, k: 0 } };
  assert.throws(() => G.addOffline(g, 'u0', late), /Pick a group/);
  G.addOffline(g, 'u0', { ...late, teamId: 't1' });
  G.join(g, user(9));
  G.assign(g, 'u0', 'u9', 't2');
  const seen = new Set();
  for (let i = 0; i < 12; i++) { seen.add(drawer(g)); playTurn(g, null); G.advance(g, 'u0', ctx()); }
  assert.ok(seen.has('off_late') && seen.has('u9'));
});
