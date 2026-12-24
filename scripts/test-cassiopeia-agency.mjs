import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  atlas, begin, candidates, create, interact, phase, progress, restore, suggest, tick, total, verbs,
} from '../src/scripts/cassiopeia/agency.mjs';

const reload = s => restore(JSON.parse(JSON.stringify(s)));
function advance(s, seconds) {
  for (let i = 0; i < seconds; i++) tick(s, (s.time + 1) * 1000);
}
function finish(s) {
  const previous = s.history[0];
  for (let i = 0; i < 90 && s.history[0] === previous; i++) advance(s, 1);
  assert.notEqual(s.history[0], previous, 'expected a completed action');
  return s.history[0];
}

test('the same sky yields different choices according to energy and evidence', () => {
  const s = create();
  const ranked = candidates(s);
  assert.ok(!ranked.some(o => o.goal === 'arrange' || o.goal === 'reflect'));
  begin(s);
  const p = s.plan;
  assert.equal(p.goal, ranked[0].goal);
  assert.equal(p.id, ranked[0].id);
  assert.ok(p.path.length > 1 && p.path[0] === p.goal);
  assert.ok(p.others.length > 0 && p.why);
  for (const [i, option] of p.others.entries()) {
    assert.ok(option.why && option.goal !== p.goal);
    assert.ok(option.score <= (p.others[i - 1] ?? p).score);
  }
  const tired = create();
  tired.affect.energy = 0;
  begin(tired);
  suggest(tired, 'explore');
  assert.equal(finish(tired).goal, 'rest');
  assert.ok(tired.affect.energy > 30);
});

test('a new lead can change a plan without recording unfinished work', () => {
  const s = create();
  Object.assign(s.affect, { energy: 98, curiosity: 28, uncertainty: 45 });
  begin(s);
  const previous = s.plan;
  advance(s, 1);
  assert.ok(progress(previous) > 0 && progress(previous) < 1);
  suggest(s, 'read');
  assert.ok(s.plan.change && s.plan.goal !== previous.goal);
  assert.equal(s.history.length, 0);
  assert.equal(s.memory[previous.id].observations, 0);
  assert.equal(finish(s).goal, 'read');
  assert.ok(s.memory[s.history[0].id].learned);
  assert.equal(s.history.length, 1);
});

test('an incomplete trace changes preferences, blocks a blind retry and leads to repair', () => {
  const s = create();
  s.focus = 'crown';
  const m = s.memory.crown;
  Object.assign(m, { marks: atlas.crown.stars - 1, observations: 1 });
  Object.assign(s.affect, { energy: 100, uncertainty: 0, satisfaction: 90, curiosity: 5 });
  const prior = s.preference.arrange;
  begin(s);
  const miss = finish(s);
  assert.equal(miss.goal, 'arrange');
  assert.equal(miss.success, false);
  assert.equal(total(s), 0);
  assert.ok(m.question && s.affect.frustration > 0 && s.preference.arrange < prior);
  assert.ok(!candidates(s).some(o => o.goal === 'arrange' && o.id === 'crown'));
  const frustration = s.affect.frustration;
  for (let i = 0; i < 12 && !m.solved; i++) finish(s);
  assert.equal(m.marks, atlas.crown.stars);
  assert.ok(m.learned || m.observations > 1);
  assert.ok(m.solved && !m.question && s.affect.frustration < frustration);
  assert.equal(s.pattern, 'crown');
});

test('repeated gestures change bounded affect and the effect fades during active time', () => {
  const s = create();
  const initial = s.affect.satisfaction;
  for (let i = 0; i < 100; i++) interact(s, 'pet');
  const high = s.affect.satisfaction;
  assert.ok(high > initial && high <= 100);
  advance(s, 2);
  assert.ok(s.affect.satisfaction < high && s.affect.satisfaction > initial);
  assert.equal(s.history.length, 0);
});

test('pause and reload preserve partial work without inventing events during absence', () => {
  const s = create();
  begin(s);
  finish(s);
  for (let i = 0; !s.plan && i < 30; i++) advance(s, 1);
  assert.ok(s.plan);
  advance(s, 2);
  s.paused = true;
  const saved = reload(s);
  interact(s, 'play');
  suggest(s, 'read');
  advance(s, 500);
  assert.deepEqual(s, saved);
  s.paused = saved.paused = false;
  tick(s, 1_800_000_000_000);
  advance(saved, 1);
  assert.deepEqual(s, saved);
  advance(s, 120);
  advance(saved, 120);
  assert.deepEqual(s, saved);
  assert.equal(create().history.length, 0);
  assert.equal(total(create()), 0);
});

test('invalid saves fall back to safe known figures and bounded values', () => {
  assert.deepEqual(restore(null), create());
  const s = restore({ ...create(), time: -1, affect: { energy: 999, uncertainty: NaN },
    history: [null, { goal: 'unknown' }], plan: { goal: 'read', id: '__proto__' } });
  assert.equal(s.time, 0);
  assert.equal(s.plan, null);
  assert.deepEqual(s.history, []);
  assert.equal(s.affect.energy, 100);
  assert.ok(Number.isFinite(s.affect.uncertainty));
});

test('unattended visible time supports ongoing learning, varied choices and a bounded journal', () => {
  const s = create(), actions = new Set(), phases = new Set();
  begin(s);
  for (let t = 0; t < 3600; t++) {
    if (s.plan) phases.add(phase(s.plan));
    advance(s, 1);
    const last = s.history[0];
    if (last?.time === s.time) {
      assert.ok(last.outcome && last.why && last.delta);
      actions.add(last.goal);
    }
    for (const n of Object.values(s.affect)) assert.ok(n >= 0 && n <= 100);
    assert.ok(s.history.length <= 40);
  }
  assert.deepEqual(phases, new Set([0, 1, 2]));
  assert.deepEqual(actions, new Set(Object.keys(verbs)));
  assert.ok(Object.values(s.memory).every(m => m.learned && m.solved > 0));
  assert.ok(total(s) > Object.keys(atlas).length);
  assert.deepEqual(reload(s), s);
});

test('the passing sky is local and stable, while a welcome gesture can shape interest', () => {
  const a = create(() => 0), b = create(() => .99);
  assert.notDeepEqual(a.sky, b.sky);
  assert.deepEqual([...a.sky].sort(), Object.keys(atlas).sort());
  assert.deepEqual(reload(a).sky, a.sky);
  begin(a);
  const m = a.memory[a.plan.id];
  const before = m.interest;
  interact(a, 'pet');
  assert.ok(m.interest > before);
  advance(a, 52);
  advance(b, 52);
  assert.notEqual(a.history[0].id, b.history[0].id);
});
