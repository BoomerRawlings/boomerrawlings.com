import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {summarizePublicRecord} from './retrospective.mjs';

test('retrospective separates public activity, formal adoption and covered intervals', () => {
  const bytes = Buffer.from(JSON.stringify({meta:{latestCompletedAt:'2026-12-22T20:00:00Z',scheduledCycleCount:2,burstRoundCount:1,policySessions:[{result:'adopted'},{result:'rejected'}],officeAssignments:[{}]},editors:[{},{}],cycles:[{mode:'recurring'},{mode:'burst-covered'},{mode:'burst'}],events:[
    {action:'join'}, {action:'create',articleId:'a'}, {action:'revise',articleId:'a'},
    {action:'policy',title:'Request: a power'}, {action:'comment',articleId:'a'},
  ],privateMemory:'must never be copied',journals:[{body:'not needed'}]}));
  const summary = summarizePublicRecord(bytes,'abc','2026-12-23');
  assert.equal(summary.publicEvents,5);
  assert.equal(summary.editorialActions,4);
  assert.equal(summary.articles,1);
  assert.equal(summary.formalAdoptions,1);
  assert.equal(summary.requestTitledPolicies,1);
  assert.equal(summary.coveredCycles,1);
  assert.equal(summary.ledgerCycles,3);
  assert.equal(summary.offices,1);
  assert.equal('privateMemory' in summary,false);
  assert.equal('journals' in summary,false);
});

test('frozen report remains internally consistent and its evidence remains in public history', () => {
  const frozen = JSON.parse(readFileSync('src/data/human-condition-retrospective.json'));
  const data = JSON.parse(readFileSync('public/wiki-assets/data.json'));
  assert.equal(Object.values(frozen.actions).reduce((sum,n)=>sum+n,0),frozen.publicEvents);
  assert.equal(frozen.publicEvents-frozen.actions.join,frozen.editorialActions);
  assert.equal(frozen.scheduledCycles+frozen.burstRounds,frozen.ledgerCycles);
  assert.match(frozen.sourceSha256,/^[a-f0-9]{64}$/);
  for(const id of ['cycle-0012-ellis47','cycle-0171-drowan','cycle-0025-cwhitmore','influence-2026-11-26-27-round-001-jo-porter']) assert.ok(data.events.some(e=>e.id===id),id);
  for(const article of frozen.focalArticles) assert.ok(data.events.some(e=>e.articleId===article.id && e.action==='create'));
  assert.ok(frozen.requestTitledPolicies <= frozen.actions.policy);
});
