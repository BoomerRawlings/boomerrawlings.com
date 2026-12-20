import { createHash } from 'node:crypto';
import { articlesAt, checkUsage, completeCycle, cycleWindow, recordSkip, seeded, selectCohort } from './engine.mjs';
import { setupCommunity, prepareCommunityWindow } from './community.mjs';

export const BURST_ID = 'weekend-2026-11-07-08';
export const BURST_ROUNDS = 100;
export const BURST_START = '2026-11-08T20:00:00.000Z';
export const BURST_END = '2026-11-09T08:00:00.000Z';
export const INFLUENCE_BURST_ID = 'influence-2026-11-26-27';
export const RESPONSE_BURST_ID = 'response-2026-12-06';
export const REACTION_BURST_ID = 'response-2026-12-09';
export const CONTEXT_BURST_ID = 'response-2026-12-11';
export const UNDERSTANDING_BURST_ID = 'response-2026-12-16';
export const INDEPENDENT_RESPONSE_BURST_ID = 'response-2026-12-20';
const assert = (condition, message) => { if (!condition) throw Error(message); };
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

function guard(state, proof, now) {
  const usage = checkUsage(proof, now);
  state.lastUsage = usage;
  return usage.allowed ? null : { ok: false, usage, deferred: recordSkip(state, {reason:usage.reason, usage, now}) };
}

function assertOriginalHistory(state) {
  const original = state.burst.originalEvents;
  assert(state.events.length >= original.count && hash(state.events.slice(0, original.count)) === original.sha256,
    'published history changed during the burst');
}

function summary(state) {
  const burst = state.burst;
  return {id:burst.id, completed:burst.rounds.length, total:burst.total, startAt:burst.startAt,
    endAt:burst.endAt, completedAt:burst.completedAt ?? null, nextScheduledCycle:burst.coveredCycleIndex + 1};
}

export function initializeBurst(state, {authorization, proof, now = new Date().toISOString()} = {}) {
  const denied = guard(state, proof, now); if (denied) return denied;
  if (authorization === RESPONSE_BURST_ID) return initializeResponseBurst(state,now);
  if (authorization === REACTION_BURST_ID) return initializeReactionBurst(state,now);
  if (authorization === CONTEXT_BURST_ID) return initializeContextBurst(state,now);
  if (authorization === INDEPENDENT_RESPONSE_BURST_ID) return initializeIndependentResponseBurst(state,now);
  if (authorization === UNDERSTANDING_BURST_ID) return initializeUnderstandingBurst(state,now);
  if (authorization === INFLUENCE_BURST_ID) return initializeInfluenceBurst(state,now);
  assert(authorization === BURST_ID, `explicit --authorization ${BURST_ID} required`);
  if (state.burst) {
    assert(state.burst.id === BURST_ID, 'another burst is already recorded');
    assertOriginalHistory(state);
    return {ok:true, resumed:true, burst:summary(state)};
  }
  assert(state.foundingComplete && !state.pending, 'complete the pending scheduled window before starting the burst');
  assert(Date.parse(now) >= Date.parse(BURST_END), 'the complete Pacific weekend must have elapsed');
  assert(state.cycles.length === 85 && state.latestCompletedAt === BURST_START,
    'burst requires the verified turn-85 checkpoint; later history needs a new chronology plan');
  assert(state.events.every(event => event.timestamp <= BURST_START), 'existing event exceeds the burst start');
  assert((state.relationships ?? []).every(item => item.timestamp <= BURST_START), 'existing relationship exceeds the burst start');
  const windows = [];
  const weights = Array.from({length:BURST_ROUNDS}, (_, i) => 0.4 + seeded(state.seed, `${BURST_ID}:duration:${i}`) * 1.2);
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  let elapsedWeight = 0, start = Date.parse(BURST_START);
  for (const [index, weight] of weights.entries()) {
    elapsedWeight += weight;
    const end = index === BURST_ROUNDS - 1 ? Date.parse(BURST_END)
      : Date.parse(BURST_START) + Math.floor(elapsedWeight / totalWeight * (Date.parse(BURST_END) - Date.parse(BURST_START)));
    windows.push({id:`${BURST_ID}-round-${String(index + 1).padStart(3, '0')}`, round:index + 1,
      index:86, startAt:new Date(start).toISOString(), endAt:new Date(end).toISOString()});
    start = end;
  }
  state.burst = {id:BURST_ID, authorization, initializedAt:now, startAt:BURST_START, endAt:BURST_END,
    total:BURST_ROUNDS, coveredCycleIndex:86, originalEvents:{count:state.events.length, sha256:hash(state.events)},
    windows, rounds:[]};
  setupCommunity(state, now);
  state.updatedAt = now;
  state.operations.push({type:'burst-authorized', burstId:BURST_ID, at:now, total:BURST_ROUNDS});
  return {ok:true, burst:summary(state)};
}

function initializeResponseBurst(state, now) {
  if(state.burst?.id===RESPONSE_BURST_ID){assertOriginalHistory(state);return {ok:true,resumed:true,burst:summary(state)};}
  assert(state.foundingComplete&&!state.pending,'finish the pending window first');
  assert(state.burst?.completedAt&&state.burst.rounds.length===state.burst.total,'finish prior burst first');
  assertOriginalHistory(state);
  const coveredCycleIndex=139, interval=cycleWindow(coveredCycleIndex), total=50;
  assert(state.cycles.length===138&&state.latestCompletedAt===interval.startAt,'response burst requires cycle138 checkpoint');
  assert(Date.parse(now)>=Date.parse(interval.endAt),'response interval must have elapsed');
  assert(state.events.every(e=>e.timestamp<=interval.startAt),'existing event exceeds response start');
  const weights=Array.from({length:total},(_,i)=>0.4+seeded(state.seed,`${RESPONSE_BURST_ID}:duration:${i}`)*1.2);
  const sum=weights.reduce((a,b)=>a+b,0);let elapsed=0,start=Date.parse(interval.startAt);
  const windows=weights.map((weight,index)=>{elapsed+=weight;const end=index===total-1?Date.parse(interval.endAt):Date.parse(interval.startAt)+Math.floor(elapsed/sum*(Date.parse(interval.endAt)-Date.parse(interval.startAt)));const w={id:`${RESPONSE_BURST_ID}-round-${String(index+1).padStart(3,'0')}`,round:index+1,index:coveredCycleIndex,startAt:new Date(start).toISOString(),endAt:new Date(end).toISOString()};start=end;return w;});
  state.burstArchive??=[];state.burstArchive.push(state.burst);
  state.burst={id:RESPONSE_BURST_ID,authorization:RESPONSE_BURST_ID,initializedAt:now,startAt:interval.startAt,endAt:interval.endAt,total,coveredCycleIndex,originalEvents:{count:state.events.length,sha256:hash(state.events)},windows,rounds:[]};
  state.operations.push({type:'burst-authorized',burstId:RESPONSE_BURST_ID,at:now,total});state.updatedAt=now;
  return {ok:true,burst:summary(state)};
}

function initializeReactionBurst(state, now) {
  if(state.burst?.id===REACTION_BURST_ID){assertOriginalHistory(state);return {ok:true,resumed:true,burst:summary(state)};}
  assert(state.foundingComplete&&!state.pending,'finish the pending window first');
  assert(state.burst?.completedAt&&state.burst.rounds.length===state.burst.total,'finish prior burst first');
  assertOriginalHistory(state);
  const coveredCycleIndex=146, interval=cycleWindow(coveredCycleIndex), total=50;
  assert(state.cycles.length===145&&state.latestCompletedAt===interval.startAt,'reaction burst requires cycle145 checkpoint');
  assert(state.events.every(e=>e.timestamp<=interval.startAt),'existing event exceeds reaction start');
  const weights=Array.from({length:total},(_,i)=>0.4+seeded(state.seed,`${REACTION_BURST_ID}:duration:${i}`)*1.2);
  const sum=weights.reduce((a,b)=>a+b,0);let elapsed=0,start=Date.parse(interval.startAt);
  const windows=weights.map((weight,index)=>{elapsed+=weight;const end=index===total-1?Date.parse(interval.endAt):Date.parse(interval.startAt)+Math.floor(elapsed/sum*(Date.parse(interval.endAt)-Date.parse(interval.startAt)));const w={id:`${REACTION_BURST_ID}-round-${String(index+1).padStart(3,'0')}`,round:index+1,index:coveredCycleIndex,startAt:new Date(start).toISOString(),endAt:new Date(end).toISOString()};start=end;return w;});
  assert(Date.parse(now)>=Date.parse(windows[0].endAt),'first reaction round must have elapsed');
  state.burstArchive??=[];state.burstArchive.push(state.burst);
  state.burst={id:REACTION_BURST_ID,authorization:REACTION_BURST_ID,initializedAt:now,startAt:interval.startAt,endAt:interval.endAt,total,coveredCycleIndex,originalEvents:{count:state.events.length,sha256:hash(state.events)},windows,rounds:[]};
  state.operations.push({type:'burst-authorized',burstId:REACTION_BURST_ID,at:now,total});state.updatedAt=now;
  return {ok:true,burst:summary(state)};
}

function initializeContextBurst(state, now) {
  if(state.burst?.id===CONTEXT_BURST_ID){assertOriginalHistory(state);return {ok:true,resumed:true,burst:summary(state)};}
  assert(state.foundingComplete&&!state.pending,'finish the pending window first');
  assert(state.burst?.completedAt&&state.burst.rounds.length===state.burst.total,'finish prior burst first');
  assertOriginalHistory(state);
  const coveredCycleIndex=150, interval=cycleWindow(coveredCycleIndex), total=50;
  assert(state.cycles.length===149&&state.latestCompletedAt===interval.startAt,'context burst requires cycle149 checkpoint');
  assert(state.events.every(e=>e.timestamp<=interval.startAt),'existing event exceeds context start');
  const weights=Array.from({length:total},(_,i)=>0.4+seeded(state.seed,`${CONTEXT_BURST_ID}:duration:${i}`)*1.2);
  const sum=weights.reduce((a,b)=>a+b,0);let elapsed=0,start=Date.parse(interval.startAt);
  const windows=weights.map((weight,index)=>{elapsed+=weight;const end=index===total-1?Date.parse(interval.endAt):Date.parse(interval.startAt)+Math.floor(elapsed/sum*(Date.parse(interval.endAt)-Date.parse(interval.startAt)));const w={id:`${CONTEXT_BURST_ID}-round-${String(index+1).padStart(3,'0')}`,round:index+1,index:coveredCycleIndex,startAt:new Date(start).toISOString(),endAt:new Date(end).toISOString()};start=end;return w;});
  assert(Date.parse(now)>=Date.parse(windows[0].endAt),'first context round must have elapsed');
  state.burstArchive??=[];state.burstArchive.push(state.burst);
  state.burst={id:CONTEXT_BURST_ID,authorization:CONTEXT_BURST_ID,initializedAt:now,startAt:interval.startAt,endAt:interval.endAt,total,coveredCycleIndex,originalEvents:{count:state.events.length,sha256:hash(state.events)},windows,rounds:[]};
  state.operations.push({type:'burst-authorized',burstId:CONTEXT_BURST_ID,at:now,total});state.updatedAt=now;
  return {ok:true,burst:summary(state)};
}

function initializeUnderstandingBurst(state, now) {
  if(state.burst?.id===UNDERSTANDING_BURST_ID){assertOriginalHistory(state);return {ok:true,resumed:true,burst:summary(state)};}
  assert(state.foundingComplete&&!state.pending,'finish the pending window first');
  assert(state.burst?.completedAt&&state.burst.rounds.length===state.burst.total,'finish prior burst first');
  assertOriginalHistory(state);
  const coveredCycleIndex=161, interval=cycleWindow(coveredCycleIndex), total=50;
  assert(state.cycles.length===160&&state.latestCompletedAt===interval.startAt,'understanding burst requires cycle160 checkpoint');
  assert(state.events.every(e=>e.timestamp<=interval.startAt),'existing event exceeds understanding start');
  const weights=Array.from({length:total},(_,i)=>0.4+seeded(state.seed,`${UNDERSTANDING_BURST_ID}:duration:${i}`)*1.2);
  const sum=weights.reduce((a,b)=>a+b,0);let elapsed=0,start=Date.parse(interval.startAt);
  const windows=weights.map((weight,index)=>{elapsed+=weight;const end=index===total-1?Date.parse(interval.endAt):Date.parse(interval.startAt)+Math.floor(elapsed/sum*(Date.parse(interval.endAt)-Date.parse(interval.startAt)));const w={id:`${UNDERSTANDING_BURST_ID}-round-${String(index+1).padStart(3,'0')}`,round:index+1,index:coveredCycleIndex,startAt:new Date(start).toISOString(),endAt:new Date(end).toISOString()};start=end;return w;});
  assert(Date.parse(now)>=Date.parse(windows[0].endAt),'first understanding round must have elapsed');
  state.burstArchive??=[];state.burstArchive.push(state.burst);
  state.burst={id:UNDERSTANDING_BURST_ID,authorization:UNDERSTANDING_BURST_ID,initializedAt:now,startAt:interval.startAt,endAt:interval.endAt,total,coveredCycleIndex,originalEvents:{count:state.events.length,sha256:hash(state.events)},windows,rounds:[]};
  state.operations.push({type:'burst-authorized',burstId:UNDERSTANDING_BURST_ID,at:now,total});state.updatedAt=now;
  return {ok:true,burst:summary(state)};
}

function initializeIndependentResponseBurst(state, now) {
  if(state.burst?.id===INDEPENDENT_RESPONSE_BURST_ID){assertOriginalHistory(state);return {ok:true,resumed:true,burst:summary(state)};}
  assert(state.foundingComplete&&!state.pending,'finish the pending window first');
  assert(state.burst?.completedAt&&state.burst.rounds.length===state.burst.total,'finish prior burst first');
  assertOriginalHistory(state);
  const coveredCycleIndex=165, interval=cycleWindow(coveredCycleIndex), total=50;
  assert(state.cycles.length===164&&state.latestCompletedAt===interval.startAt,'independent response burst requires cycle164 checkpoint');
  assert(state.events.every(e=>e.timestamp<=interval.startAt),'existing event exceeds independent response start');
  const weights=Array.from({length:total},(_,i)=>0.4+seeded(state.seed,`${INDEPENDENT_RESPONSE_BURST_ID}:duration:${i}`)*1.2);
  const sum=weights.reduce((a,b)=>a+b,0);let elapsed=0,start=Date.parse(interval.startAt);
  const windows=weights.map((weight,index)=>{elapsed+=weight;const end=index===total-1?Date.parse(interval.endAt):Date.parse(interval.startAt)+Math.floor(elapsed/sum*(Date.parse(interval.endAt)-Date.parse(interval.startAt)));const w={id:`${INDEPENDENT_RESPONSE_BURST_ID}-round-${String(index+1).padStart(3,'0')}`,round:index+1,index:coveredCycleIndex,startAt:new Date(start).toISOString(),endAt:new Date(end).toISOString()};start=end;return w;});
  assert(Date.parse(now)>=Date.parse(windows[0].endAt),'first independent response round must have elapsed');
  state.burstArchive??=[];state.burstArchive.push(state.burst);
  state.burst={id:INDEPENDENT_RESPONSE_BURST_ID,authorization:INDEPENDENT_RESPONSE_BURST_ID,initializedAt:now,startAt:interval.startAt,endAt:interval.endAt,total,coveredCycleIndex,originalEvents:{count:state.events.length,sha256:hash(state.events)},windows,rounds:[]};
  state.operations.push({type:'burst-authorized',burstId:INDEPENDENT_RESPONSE_BURST_ID,at:now,total});state.updatedAt=now;
  return {ok:true,burst:summary(state)};
}

function initializeInfluenceBurst(state, now) {
  if (state.burst?.id === INFLUENCE_BURST_ID) {assertOriginalHistory(state);return {ok:true,resumed:true,burst:summary(state)};}
  const startAt='2026-11-26T20:00:00.000Z', endAt='2026-11-27T08:00:00.000Z', total=50, coveredCycleIndex=122;
  assert(state.foundingComplete && !state.pending && state.cycles.length===121 && state.latestCompletedAt===startAt,'influence burst requires the verified cycle121 checkpoint');
  assert(Date.parse(now)>=Date.parse(endAt),'influence interval must have elapsed');
  assert(state.burst?.completedAt && state.burst.rounds.length===state.burst.total,'finish prior burst first');
  assertOriginalHistory(state);
  assert(state.events.every(event=>event.timestamp<=startAt),'existing event exceeds influence start');
  const arrivals=state.editors.filter(editor=>editor.strategicContext?.backendAuthority);
  assert(arrivals.length===5 && arrivals.every(editor=>!state.events.some(event=>event.id===`join-${editor.id}`)),'influence arrivals must remain unpublished');
  state.burstArchive ??= [];state.burstArchive.push(state.burst);
  for(const editor of arrivals){state.operations.push({type:'unpublished-arrival-rescheduled',editorId:editor.id,previous:editor.joinedAt,joinedAt:startAt,at:now});editor.joinedAt=startAt;}
  const weights=Array.from({length:total},(_,i)=>0.4+seeded(state.seed,`${INFLUENCE_BURST_ID}:duration:${i}`)*1.2);
  const sum=weights.reduce((a,b)=>a+b,0);let elapsed=0,start=Date.parse(startAt);const windows=[];
  for(const [index,weight] of weights.entries()){
    elapsed+=weight;const end=index===total-1?Date.parse(endAt):Date.parse(startAt)+Math.floor(elapsed/sum*(Date.parse(endAt)-Date.parse(startAt)));
    windows.push({id:`${INFLUENCE_BURST_ID}-round-${String(index+1).padStart(3,'0')}`,round:index+1,index:coveredCycleIndex,startAt:new Date(start).toISOString(),endAt:new Date(end).toISOString()});start=end;
  }
  state.burst={id:INFLUENCE_BURST_ID,authorization:INFLUENCE_BURST_ID,initializedAt:now,startAt,endAt,total,coveredCycleIndex,originalEvents:{count:state.events.length,sha256:hash(state.events)},windows,rounds:[]};
  state.operations.push({type:'burst-authorized',burstId:INFLUENCE_BURST_ID,at:now,total});state.updatedAt=now;
  return {ok:true,burst:summary(state)};
}

export function beginBurstRound(state, {proof, now = new Date().toISOString()} = {}) {
  const denied = guard(state, proof, now); if (denied) return denied;
  assert([BURST_ID,INFLUENCE_BURST_ID,RESPONSE_BURST_ID,REACTION_BURST_ID,CONTEXT_BURST_ID,UNDERSTANDING_BURST_ID,INDEPENDENT_RESPONSE_BURST_ID].includes(state.burst?.id), 'initialize the explicitly authorized burst first');
  assertOriginalHistory(state);
  if (state.burst.completedAt) return {ok:true, complete:true, burst:summary(state)};
  if (state.pending) {
    assert(state.pending.mode === 'burst', 'another window is pending');
    return {ok:true, resumed:true, window:pendingSummary(state.pending)};
  }
  const window = state.burst.windows[state.burst.rounds.length];
  assert(window && Date.parse(window.endAt) <= Date.parse(now), 'burst round is not elapsed');
  assert(state.latestCompletedAt === window.startAt, 'burst checkpoint is not contiguous');
  state.pending = {...window, mode:'burst', variedReading:true, participants:selectCohort(state.editors, window, state.seed),
    proposals:{}, openedAt:now,
    snapshotRevisionIds:Object.fromEntries([...articlesAt(state, window.startAt)].map(([id, article]) => [id, article.revisionId]))};
  prepareCommunityWindow(state, state.pending, now);
  state.updatedAt = now;
  return {ok:true, window:pendingSummary(state.pending)};
}

function pendingSummary(window) {
  return {id:window.id, round:window.round, startAt:window.startAt, endAt:window.endAt,
    participants:window.participants, proposed:Object.keys(window.proposals),
    remaining:window.participants.filter(id => !window.proposals[id])};
}

export function completeBurstRound(state, {proof, now = new Date().toISOString()} = {}) {
  const denied = guard(state, proof, now); if (denied) return denied;
  assert([BURST_ID,INFLUENCE_BURST_ID,RESPONSE_BURST_ID,REACTION_BURST_ID,CONTEXT_BURST_ID,UNDERSTANDING_BURST_ID,INDEPENDENT_RESPONSE_BURST_ID].includes(state.burst?.id), 'no authorized burst');
  assertOriginalHistory(state);
  if (!state.pending && state.burst.rounds.length) return {ok:true, duplicate:true, burst:summary(state)};
  assert(state.pending?.mode === 'burst', 'no pending burst round');
  const result = completeCycle(state, {proof, now});
  if (!result.ok) return result;
  const cycle = state.cycles.pop();
  assert(cycle.id === result.cycle.id, 'burst completion ledger mismatch');
  state.burst.rounds.push({...cycle, round:state.burst.rounds.length + 1});
  if (state.burst.rounds.length === state.burst.total) {
    const covered = cycleWindow(state.burst.coveredCycleIndex);
    state.cycles.push({...covered, mode:'burst-covered', coveredBy:state.burst.id,
      participants:[], actionCount:0, outcomes:[], completedExecutionAt:now});
    state.burst.completedAt = now;
    state.operations.push({type:'burst-complete', burstId:state.burst.id, at:now, coveredCycleId:covered.id});
  }
  assertOriginalHistory(state);
  return {...result, burst:summary(state)};
}
