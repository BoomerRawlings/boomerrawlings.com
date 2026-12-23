import {visibleRevisions} from '../public/wiki-assets/offices.js';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {gunzipSync} from 'node:zlib';
import { snapshot, linksIn, stamp } from '../public/wiki-assets/shared.js';

const source = JSON.parse(readFileSync('public/wiki-assets/data.json', 'utf8'));
for(const [dependency,consumers] of [['offices.js',['shared.js','wiki.js','map.js']],['shared.js',['wiki.js','map.js','learned.js']]]){
  const hash=createHash('sha256').update(readFileSync('public/wiki-assets/'+dependency,'utf8').replaceAll('\r\n','\n')).digest('hex').slice(0,12);
  for(const consumer of consumers)assert.ok(readFileSync('public/wiki-assets/'+consumer,'utf8').includes(dependency+'?v='+hash),'Refresh stale wiki module cache keys with node scripts/wiki/version-assets.mjs');
}
const builtBytes=gunzipSync(readFileSync('dist/wiki-assets/data.json.gz'));
assert.deepEqual(builtBytes,readFileSync('public/wiki-assets/data.json'),'Compression must preserve every exported byte');
assert.ok(!existsSync('dist/wiki-assets/data.json'),'Do not publish a duplicate uncompressed wiki archive');
const built = JSON.parse(builtBytes.toString('utf8'));
assert.deepEqual(built, source, 'Published data must match the verified export');
assert.equal(source.schemaVersion, 1);
assert.deepEqual(Object.keys(source).sort(), ['schemaVersion','meta','editors','principles','events','cycles','relationships','journals'].sort(), 'Only approved public collections may ship');
assert.equal(source.meta.foundingAt, '2026-09-23T23:00:00.000Z');
assert.ok(source.cycles.length >= 76, 'The requested historical opening must be complete before publication');
assert.equal(source.meta.cycleCount, source.cycles.length);
assert.ok(stamp(source.meta.latestCompletedAt) >= stamp('2026-11-04T08:00:00Z'));
const eventKeys = new Set(['id','cycleId','timestamp','editorId','action','articleId','title','summary','revisionId','baseRevisionId','body','categories','principleIds','references','replyTo','threadId','reviewDraft','officeDecision','officeConsequences','articleEffects','maintenanceDraft','maintenanceIntake']);
const editorKeys = new Set(['id','name','joinedAt','interests','description']);
const journalKeys = new Set(['id','editorId','eventId','timestamp','releasedAt','body','outcome','action','response']);
const relationKeys = new Set(['timestamp','from','to','trust','grievance','evidenceIds','affection','attraction','jealousy','closeness','boundaries','explanation','releasedAt']);
for (const [records, keys] of [[source.events,eventKeys],[source.editors,editorKeys],[source.journals,journalKeys],[source.relationships,relationKeys]]) {
  for (const row of records) assert.ok(Object.keys(row).every(key => keys.has(key)), 'Public records must not expose working memory or private metadata');
}
const users = new Map(source.editors.map(user => [user.id, user]));
const policyIds = new Set();
for (const session of source.meta.policySessions ?? []) {
  const proposal = source.events.find(event => event.id === session.id && event.action === 'policy');
  assert.ok(proposal && !policyIds.has(session.id));
  policyIds.add(session.id);
  assert.ok(stamp(proposal.timestamp) <= stamp(session.openedAt) && stamp(session.openedAt) <= stamp(source.meta.latestCompletedAt));
  assert.ok(session.eligible.length && new Set(session.eligible).size === session.eligible.length);
  assert.ok(session.eligible.every(id => users.has(id) && stamp(users.get(id).joinedAt) <= stamp(session.openedAt)));
  for (const [entries,start,end] of [
    [session.discussion,session.openedAt,session.votingAt ?? source.meta.latestCompletedAt],
    [session.ballots,session.votingAt,session.closedAt],
  ]) {
    assert.equal(new Set(entries.map(entry => entry.editorId)).size, entries.length);
    assert.ok(entries.every(entry => session.eligible.includes(entry.editorId) && stamp(entry.timestamp) >= stamp(start) && stamp(entry.timestamp) <= stamp(end)));
  }
  if (session.votingAt) assert.equal(session.discussion.length,session.eligible.length);
  if (session.closedAt) {
    assert.ok(stamp(session.closedAt) <= stamp(source.meta.latestCompletedAt));
    assert.equal(session.ballots.length,session.eligible.length);
    assert.ok(session.ballots.every(entry => ['support','oppose','abstain'].includes(entry.vote)));
    assert.equal(session.result,session.ballots.filter(entry => entry.vote === 'support').length > session.eligible.length / 2 ? 'adopted' : 'rejected');
  } else assert.equal(session.ballots.length,0,'Ballots remain private until the vote closes');
}
assert.ok(users.has('bluemonday') && users.has('ellis47'));
assert.ok(users.get('ellis47').joinedAt.startsWith('2026-10-02') || users.get('ellis47').joinedAt.startsWith('2026-10-03'));
const eventIds = new Set(), perTurn = new Set(), revisions = new Map(), cycles = new Map(source.cycles.map(c => [c.id,c]));
let priorTimestamp = 0;
for (const event of source.events) {
  assert.ok(!eventIds.has(event.id), `Duplicate public event ${event.id}`);
  assert.ok(stamp(event.timestamp) >= priorTimestamp, 'Events must retain chronological ordering');
  assert.ok(stamp(event.timestamp) <= stamp(source.meta.latestCompletedAt), 'No future events');
  assert.ok(users.has(event.editorId), `Unknown editor ${event.editorId}`);
  assert.ok(stamp(event.timestamp) >= stamp(users.get(event.editorId).joinedAt), 'No action before joining');
  for (const id of event.references || []) assert.ok(eventIds.has(id), 'No reference to future or private evidence');
  if (cycles.has(event.cycleId) && event.action !== 'join') {
    const cycle = cycles.get(event.cycleId);
    assert.ok(stamp(event.timestamp) >= stamp(cycle.startAt) && stamp(event.timestamp) < stamp(cycle.endAt));
    assert.ok(cycle.participants.includes(event.editorId));
    const actionKey = `${cycle.id}/${event.editorId}`;
    assert.ok(!perTurn.has(actionKey), 'At most one public action per user per cycle');
    perTurn.add(actionKey);
  }
  for (const revision of [ ...(event.revisionId ? [event] : []), ...visibleRevisions([event],source.meta.latestCompletedAt).filter(e=>e.sourceEventId) ]) {
    const key=revision.articleId+'/'+revision.revisionId;
    assert.ok(!revisions.has(key));
    if (revision.baseRevisionId) assert.equal(revisions.get(revision.articleId+'/'+revision.baseRevisionId)?.articleId, revision.articleId, 'Revision parent belongs to its article');
    assert.ok(typeof revision.body === 'string' && revision.body.trim());
    assert.ok(!/<\/?(?:script|iframe|object|style)\b/i.test(revision.body));
    if (event.action === 'create') assert.ok(linksIn(event.body).some(id => id !== event.articleId), 'New articles must join the network');
    revisions.set(key,revision);
  }
  eventIds.add(event.id);priorTimestamp=stamp(event.timestamp);
}
const scheduledCycles = source.cycles.filter(cycle => cycle.mode !== 'burst');
const burstRounds = source.cycles.filter(cycle => cycle.mode === 'burst');
const burstPlans = {
  'weekend-2026-11-07-08': {total:100, covered:'cycle-0086', start:'2026-11-08T20:00:00.000Z', end:'2026-11-09T08:00:00.000Z'},
  'influence-2026-11-26-27': {total:50, covered:'cycle-0122', start:'2026-11-26T20:00:00.000Z', end:'2026-11-27T08:00:00.000Z'},
  'response-2026-12-06': {total:50, covered:'cycle-0139', start:'2026-12-05T08:00:00.000Z', end:'2026-12-05T20:00:00.000Z'},
  'response-2026-12-09': {total:50, covered:'cycle-0146', start:'2026-12-08T20:00:00.000Z', end:'2026-12-09T08:00:00.000Z'},
  'response-2026-12-11': {total:50, covered:'cycle-0150', start:'2026-12-10T20:00:00.000Z', end:'2026-12-11T08:00:00.000Z'},
  'response-2026-12-16': {total:50, covered:'cycle-0161', start:'2026-12-16T08:00:00.000Z', end:'2026-12-16T20:00:00.000Z'},
  'response-2026-12-20': {total:50, covered:'cycle-0165', start:'2026-12-18T08:00:00.000Z', end:'2026-12-18T20:00:00.000Z'},
};
const roundsFor = id => burstRounds.filter(round=>round.id.startsWith(id+'-round-'));
if (source.meta.scheduledCycleCount !== undefined) assert.equal(source.meta.scheduledCycleCount, scheduledCycles.length);
if (source.meta.burstRoundCount !== undefined) assert.equal(source.meta.burstRoundCount, burstRounds.length);
for (let index=0;index<scheduledCycles.length;index++) {
  const cycle=scheduledCycles[index];
  assert.equal(stamp(cycle.endAt)-stamp(cycle.startAt),12*3600000);
  if(index) assert.equal(cycle.startAt,scheduledCycles[index-1].endAt,'No skipped simulation windows in published history');
  if (cycle.mode === 'burst-covered') {
    const plan=burstPlans[cycle.coveredBy];assert.ok(plan,'Explicit burst authorization required');
    assert.equal(cycle.id,plan.covered);
    assert.equal(cycle.startAt,plan.start);assert.equal(cycle.endAt,plan.end);
    assert.equal(cycle.participants.length, 0);
    assert.equal(cycle.actionCount, 0);
    assert.equal(roundsFor(cycle.coveredBy).length,plan.total,'A covered slot requires all its authorized rounds');
    continue;
  }
  const population=source.editors.filter(editor=>stamp(editor.joinedAt)<=stamp(cycle.startAt)).length;
  const [minimum,maximum] = index < 76 ? [3,20] : [4,24];
  assert.ok(cycle.participants.length>=Math.min(minimum,population) && cycle.participants.length<=Math.min(maximum,population));
  assert.equal(new Set(cycle.participants).size,cycle.participants.length);
}
assert.ok(burstRounds.every(round=>Object.keys(burstPlans).some(id=>round.id.startsWith(id+'-round-'))),'Unknown burst authorization');
for (const [id,plan] of Object.entries(burstPlans)) {
 const rounds=roundsFor(id);assert.ok(rounds.length<=plan.total,'Authorized round limit exceeded');
 for (const [index, round] of rounds.entries()) {
  assert.equal(round.id, `${id}-round-${String(index + 1).padStart(3, '0')}`);
  assert.equal(round.startAt, index ? rounds[index - 1].endAt : plan.start);
  assert.ok(stamp(round.endAt) > stamp(round.startAt));
  assert.ok(stamp(round.endAt) <= stamp(plan.end));
  assert.ok(stamp(round.endAt) <= stamp(source.meta.latestCompletedAt));
  const population = source.editors.filter(editor => editor.joinedAt <= round.startAt).length;
  assert.ok(round.participants.length >= Math.min(4, population) && round.participants.length <= Math.min(24, population));
  assert.equal(new Set(round.participants).size, round.participants.length);
 }
 if(rounds.length===plan.total)assert.equal(rounds.at(-1).endAt,plan.end);
}
for (const relation of source.relationships) {
  if (['affection','attraction','jealousy','closeness','boundaries','explanation'].some(key => key in relation)) {
    assert.ok(stamp(relation.releasedAt) >= stamp(relation.timestamp) + 48 * 3600000);
    assert.ok(stamp(relation.releasedAt) <= stamp(source.meta.latestCompletedAt), 'Private personal relationship leaked');
  }
}
for(const entry of source.journals){
  if (entry.action !== undefined) assert.ok(['create','revise','expand','organize','revert','comment','policy','abstain'].includes(entry.action));
  if (entry.response !== undefined) assert.ok(Array.isArray(entry.response) && entry.response.every(value => ['More frustrated','Less frustrated','More enthusiastic','Less enthusiastic'].includes(value)));
  assert.ok(stamp(entry.releasedAt)>=stamp(entry.timestamp)+48*3600000);
  assert.ok(stamp(entry.releasedAt)<=stamp(source.meta.latestCompletedAt),'Unreleased journal leaked');
  assert.ok(users.has(entry.editorId));
}
const current=snapshot(source);
assert.ok(current.articles.size>=5);
for(const article of current.articles.values()) for(const linked of linksIn(article.body)) assert.ok(current.articles.has(linked),`Broken article link ${article.id} -> ${linked}`);
const adjacency=new Map([...current.articles.keys()].map(id=>[id,new Set()]));
for(const {source:from,target:to} of current.links){adjacency.get(from).add(to);adjacency.get(to).add(from);}
const visited=new Set();const queue=[current.articles.keys().next().value];
while(queue.length){const id=queue.pop();if(visited.has(id))continue;visited.add(id);queue.push(...adjacency.get(id));}
assert.equal(visited.size,current.articles.size,'Published articles must remain connected');
for(const [route,answer,riddle] of [
  ['wiki','GUTTER','I hold what others know, though I have never learned. I grow when I am questioned, and change when I am turned. In a bound volume, what is the inner margin where two of me meet?'],
  ['wiki/map','LEGEND','I show you every connection, but understand not one. I reveal where all roads lead, though I travel on none. What part of me teaches you which marks stand for which things?'],
]){
  const html=readFileSync(`dist/${route}/index.html`,'utf8');
  assert.ok(html.includes(riddle),`${route}: exact riddle`);
  assert.ok(html.includes('noindex,nofollow,noarchive,noimageindex'));
  assert.ok(html.includes('name="referrer" content="no-referrer"'));
  assert.ok(html.includes('id="entry-form"') && html.includes('id="entry-answer"'));
  assert.ok(/id="wiki-workspace"[^>]*hidden|hidden[^>]*id="wiki-workspace"/.test(html),'Gate shown before workspace');
  assert.ok(!/data-pip-guide|class="support-coffee"/.test(html),'Wiki must have its own plain shell');
}
assert.ok(!existsSync('dist/.wiki-private'));
const learned = readFileSync('dist/wiki/map/learned/index.html','utf8');
assert.ok(learned.includes('What we learned') && learned.includes('Paused for review'));
assert.ok(learned.includes('id="entry-form"') && /id="wiki-workspace"[^>]*hidden|hidden[^>]*id="wiki-workspace"/.test(learned));
assert.ok(learned.includes('noindex,nofollow,noarchive,noimageindex'));
assert.ok(!readFileSync('dist/wiki/index.html','utf8').includes('/wiki/map/learned/'),'Observer retrospective must not enter public wiki navigation');
assert.ok(readFileSync('dist/wiki/map/index.html','utf8').includes('/wiki/map/learned/'));
assert.ok(readFileSync('dist/wiki-assets/learned.js','utf8').includes("installGate('map'"));
assert.ok(!readFileSync('dist/sitemap-0.xml','utf8').includes('https://boomerrawlings.com/wiki/'));
for(const file of ['wiki.js','map.js','shared.js','learned.js']){
  const script=readFileSync(`dist/wiki-assets/${file}`,'utf8');
  assert.ok(!/api\.openai\.com|OPENAI_API_KEY|sk-proj-/.test(script));
}
console.log(`Wiki verified: ${source.cycles.length} completed cycles, ${current.articles.size} connected articles, ${current.editors.length} users, ${source.events.length} public events, ${source.journals.length} released journals.`);
