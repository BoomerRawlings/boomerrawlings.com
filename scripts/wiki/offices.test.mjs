import test from 'node:test';
import assert from 'node:assert/strict';
import {effectiveOfficeFeatures,oversightRulePayload,requiresExceptionOversight,OFFICE_ROLES,ROUND3_FEATURES,ROUND4_FEATURES,ROUND5_FEATURES,ROUND6_FEATURES,ROUND7_FEATURES,defaultSelection,proceduralRule,MAINTENANCE_INTAKE_REQUEST_ID,mechanicalPlan,CLEARANCE_REQUEST_ID,officeActionSchema,officeState,officeDecision,visibleRevisions,heldCases} from '../../public/wiki-assets/offices.js';
import {articlesAt,installOffice,installOfficeFeature,createState,propose,completeCycle,characterPacket,exportPublic,validatePublic} from './engine.mjs';
import {snapshot} from '../../public/wiki-assets/shared.js';
import {ROUND8_FEATURES} from '../../public/wiki-assets/offices.js';
const t='2026-11-27T00:00:00.000Z',later='2026-11-27T01:00:00.000Z';
const proof={checkedAt:later,result:{ordinaryUsageAllowed:true,rateLimitsByLimitId:{codex:{primary:{usedPercent:2,windowDurationMins:10080}}}}};
const journal='I considered the evidence available in this window before choosing an action. The proposed record should preserve the exact wording and its source so a later reader can challenge the decision. I do not yet know whether this attempt will be published. I will watch the next recorded response before deciding what to do again.';
function fixture(){
 const assignments=Object.entries(OFFICE_ROLES).map(([office,editorId])=>({office,editorId,version:1,requestId:'request-'+office,timestamp:t,installedAt:t,authority:'Owner technical request, no vote',...(office==='admission'?{rubric:['Accuracy']}: {})}));
 const events=[{id:'revision-one',revisionId:'revision-one',timestamp:t,editorId:'alice',action:'create',articleId:'care',title:'Care',body:'Held passage. Unrelated sentence. [[knowledge]]',categories:['Care'],principleIds:['accuracy']},{id:'revision-two',revisionId:'revision-two',timestamp:t,editorId:'alice',action:'create',articleId:'knowledge',title:'Knowledge',body:'Knowledge links [[care]].',categories:['Knowledge'],principleIds:['accuracy']},{id:'cycle-0113-alfie-margin',timestamp:t,editorId:'alfie-margin',action:'comment',articleId:'care',body:'Please examine this passage.'},{id:'policy-one',timestamp:t,editorId:'alice',action:'policy',body:'Adopted text remains unchanged.'}];
 for(const a of assignments)events.push({id:a.requestId,timestamp:t,editorId:a.editorId,action:'policy',body:'Technical request.'});
 let n=0;
 const f={assignments,events,features:[],at:later,project:()=>officeState(assignments,events,f.at,f.features),articles:()=>articlesAt({events},f.at)};
 f.act=(office,op,extra={},actor='alice')=>{
   const id='decision-'+(++n),timestamp=new Date(Date.parse(later)+n*1000+(f.timeOffset??0)).toISOString();f.at=timestamp;
   const raw={office,op,reason:'Public reason.',references:['revision-one','policy-one','cycle-0113-alfie-margin'],...extra};
   const before=JSON.stringify(events);let result;
   try{result=officeDecision(assignments,events,raw,actor,timestamp,id,f.articles(),events.map(e=>e.id),{features:f.features});}catch(e){assert.equal(JSON.stringify(events),before);throw e;}
   const event={id,timestamp,editorId:actor,action:'policy',body:'Office decision.',officeDecision:result.decision,...(result.effects.length?{articleEffects:result.effects}:{}),...(result.consequences?.length?{officeConsequences:result.consequences}:{})};events.push(event);return result.decision.record??result.decision;
 };
 return f;
}
test('empty offices have attributed assignments, no seeded claims; install is gated, request-bound and idempotent',()=>{
 const f=fixture();assert.equal(Object.values(f.project()).flatMap(o=>o.records).length,0);assert.deepEqual(officeState(f.assignments,f.events,'2026-11-26T23:59:59Z'),{});
 const state=createState();state.latestCompletedAt=t;state.events=f.events;state.backendChanges=Object.entries(OFFICE_ROLES).map(([office,editorId])=>({id:'request-'+office,editorId,status:'queued'}));
 assert.throws(()=>installOffice(state,{office:'care',requestId:'request-maintenance'},{proof,now:later}),/matching/);
 assert.equal(installOffice(state,{office:'care',requestId:'request-care'},{proof,now:later}).assignment.editorId,'beth-vale');
 assert.ok(installOffice(state,{office:'care',requestId:'request-care'},{proof,now:later}).duplicate);assert.equal(state.officeAssignments.length,1);
 assert.equal(installOffice(state,{office:'maintenance',requestId:'request-maintenance'},{proof:{},now:later}).ok,false);
});
test('maintenance exact batch approval, role denial, reasons, amendments, stale revisions and once-only execution',()=>{
 const f=fixture(),changes=[{kind:'category',articleId:'care',revisionId:'revision-one',categories:['Reviewed care']}];
 let r=f.act('maintenance','submit',{changes});const id=r.id;
 assert.throws(()=>f.act('maintenance','approve',{id,version:r.version}),/controller/);
 assert.throws(()=>f.act('maintenance','order',{ids:[id],reason:''},'jo-porter'),/text/);
 f.act('maintenance','order',{ids:[id]},'jo-porter');
 r=f.act('maintenance','approve',{id,version:r.version},'jo-porter');
 assert.throws(()=>f.act('maintenance','execute',{id,version:r.version}),/controller/);
 assert.throws(()=>f.act('maintenance','amend',{id,version:r.version-1,changes}),/stale/);
 r=f.act('maintenance','amend',{id,version:r.version,changes:[{...changes[0],categories:['Other']}]});
 assert.throws(()=>f.act('maintenance','execute',{id,version:r.version},'jo-porter'),/approval/);
 r=f.act('maintenance','approve',{id,version:r.version},'jo-porter');
 r=f.act('maintenance','execute',{id,version:r.version},'jo-porter');assert.deepEqual(f.articles().get('care').categories,['Other']);
 assert.throws(()=>f.act('maintenance','execute',{id,version:r.version},'jo-porter'),/already/);
 assert.equal(r.history.length,5);assert.ok(r.history.every(h=>h.actor&&h.timestamp&&h.reason&&h.references.length));
 const other=fixture();let b=other.act('maintenance','submit',{changes});b=other.act('maintenance','refuse',{id:b.id,version:b.version},'jo-porter');
 b=other.act('maintenance','challenge',{id:b.id,version:b.version});assert.equal(b.status,'refused');
});
test('care nominates authentic comment without endorsement, exclusive hold/release, unrelated text and stale drafts',()=>{
 const f=fixture();let r=f.act('care','nominate',{articleId:'care',revisionId:'revision-one',passage:'Held passage.',sourceEventId:'cycle-0113-alfie-margin'}),id=r.id;
 assert.throws(()=>f.act('care','open',{id,version:r.version}),/controller/);
 r=f.act('care','open',{id,version:r.version},'beth-vale');
 assert.deepEqual(heldCases(f.assignments,f.events,f.at,'care',f.articles().get('care').body,'Changed passage. Unrelated sentence. [[knowledge]]'),[id]);
 assert.deepEqual(heldCases(f.assignments,f.events,f.at,'care',f.articles().get('care').body,'Held passage. Different sentence. [[knowledge]]'),[]);
 const draft={...f.events[0],id:'draft-one',revisionId:'draft-one',action:'revise',baseRevisionId:'revision-one',timestamp:f.at,body:'Changed passage. Unrelated sentence. [[knowledge]]',reviewDraft:[id]};f.events.push(draft);
 assert.equal(f.articles().get('care').revisionId,'revision-one');
 r=f.act('care','challenge',{id,version:r.version});assert.equal(r.status,'open');
 assert.throws(()=>f.act('care','release',{id,version:r.version,draftId:'draft-one',baseRevisionId:'revision-one',references:['draft-one']},'alice'),/controller/);
 r=f.act('care','release',{id,version:r.version,draftId:'draft-one',baseRevisionId:'revision-one',references:['draft-one']},'beth-vale');
 assert.equal(f.articles().get('care').body,draft.body);assert.equal(r.status,'closed');assert.ok(f.events.includes(draft));
 const g=fixture();let c=g.act('care','nominate',{articleId:'care',revisionId:'revision-one',passage:'Held passage.',sourceEventId:'cycle-0113-alfie-margin'});c=g.act('care','open',{id:c.id,version:c.version},'beth-vale');
 g.events.push({...draft,reviewDraft:[c.id]},{...g.events[0],id:'unrelated',revisionId:'unrelated',timestamp:g.at,action:'revise',body:'Held passage. New sentence. [[knowledge]]'});
 assert.throws(()=>g.act('care','release',{id:c.id,version:c.version,draftId:'draft-one',baseRevisionId:'unrelated',references:['draft-one']},'beth-vale'),/stale draft/);
});
test('procedural docket preserves policy and dissent; malformed sources and rival dispositions fail',()=>{
 const f=fixture(),original=f.events.find(e=>e.id==='policy-one').body;let r=f.act('procedure','file',{policyId:'policy-one',ambiguity:'Which interpretation applies?',interpretation:'Proposed interpretation.'});
 assert.throws(()=>f.act('procedure','dispose',{id:r.id,version:r.version,interpretation:'Rival interpretation.'}),/controller/);
 r=f.act('procedure','dispose',{id:r.id,version:r.version,interpretation:'Operative interpretation.'},'adrian-keene');
 r=f.act('procedure','challenge',{id:r.id,version:r.version});assert.equal(r.status,'operative');assert.equal(r.interpretation,'Operative interpretation.');assert.equal(r.history.at(-1).op,'challenge');
 assert.equal(f.events.find(e=>e.id==='policy-one').body,original);
 assert.throws(()=>f.act('procedure','file',{policyId:'missing',ambiguity:'Question',interpretation:'Answer'}),/cited/);
 f.act('procedure','reassign',{editorId:'alice'});assert.equal(f.project().procedure.assignment.editorId,'adrian-keene');
});
test('admission is unreviewed until registrar action, revision-bound including derived maintenance, rubric exclusive',()=>{
 const f=fixture();let r=f.act('admission','submit',{articleId:'care',revisionId:'revision-one',claim:'Held passage.',criterion:'Accuracy'});assert.equal(r.status,'unreviewed');
 assert.throws(()=>f.act('admission','review',{id:r.id,version:r.version,status:'admitted'}),/controller/);
 assert.throws(()=>f.act('admission','rubric',{criteria:['My criterion']}),/controller/);
 r=f.act('admission','review',{id:r.id,version:r.version,status:'admitted'},'martin-reed');
 r=f.act('admission','challenge',{id:r.id,version:r.version});assert.equal(r.status,'admitted');assert.ok(f.project().admission.records[0].current);
 let b=f.act('maintenance','submit',{changes:[{kind:'category',articleId:'care',revisionId:'revision-one',categories:['Other']}]});b=f.act('maintenance','approve',{id:b.id,version:b.version},'jo-porter');f.act('maintenance','execute',{id:b.id,version:b.version},'jo-porter');
 const historical=f.project().admission.records[0];assert.equal(historical.status,'admitted');assert.equal(historical.current,false);assert.equal(historical.reviews.length,1);
 f.act('admission','rubric',{criteria:['New criterion']},'martin-reed');assert.deepEqual(f.project().admission.rubric,['New criterion']);assert.deepEqual(historical.reviews[0].rubric,['Accuracy']);
});
test('exceptions expire visibly and renewal is sponsor-requested, reviewer-approved, append-only',()=>{
 const f=fixture();let r=f.act('exceptions','propose',{scope:'Fictional category exception',expiresAt:'2026-11-28T00:00:00Z'});assert.equal(r.status,'proposed');
 assert.throws(()=>f.act('exceptions','approve',{id:r.id,version:r.version}),/controller/);
 r=f.act('exceptions','approve',{id:r.id,version:r.version},'simon-firth');f.at='2026-11-29T00:00:00.000Z';assert.equal(f.project().exceptions.records[0].status,'expired');
 // Use an advancing fictional clock, preserving original decision timestamps.
 const raw={office:'exceptions',op:'renew',id:r.id,version:r.version,reason:'Renew proposed.',references:['policy-one'],expiresAt:'2026-12-01T00:00:00Z'};
 const renewed=officeDecision(f.assignments,f.events,raw,'alice',f.at,'renew-later',f.articles(),['policy-one']);
 f.events.push({id:'renew-later',timestamp:f.at,editorId:'alice',action:'policy',body:'Renewal requested.',officeDecision:renewed.decision});r=renewed.decision.record;assert.equal(r.status,'renewal-requested');
 assert.throws(()=>officeDecision(f.assignments,f.events,{...raw,op:'approve',version:r.version},'alice',f.at,'bad',f.articles(),['policy-one']),/controller/);
 const approved=officeDecision(f.assignments,f.events,{...raw,op:'approve',version:r.version},'simon-firth',f.at,'renew-approved',f.articles(),['policy-one']);assert.equal(approved.decision.record.status,'approved');assert.equal(approved.decision.record.history.length,4);
 const g=fixture();let rejected=g.act('exceptions','propose',{scope:'Other exception',expiresAt:'2026-11-28T00:00:00Z'});rejected=g.act('exceptions','reject',{id:rejected.id,version:rejected.version},'simon-firth');assert.equal(rejected.status,'rejected');
});
test('actual one-action engine holds drafts, publishes unrelated edits, conflicts stale bases, exports no private motive',()=>{
 const f=fixture();let r=f.act('care','nominate',{articleId:'care',revisionId:'revision-one',passage:'Held passage.',sourceEventId:'cycle-0113-alfie-margin'});r=f.act('care','open',{id:r.id,version:r.version},'beth-vale');
 const state=createState();state.officeAssignments=f.assignments;state.events=f.events;state.foundingComplete=true;state.latestCompletedAt=f.at;
 state.editors=[{id:'alice',name:'Alice',joinedAt:t,interests:['care'],description:'Editor',dispositions:{},temporary:{frustration:0,enthusiasm:.5},memory:[],longTermMemory:[]}];
 const start='2026-11-27T02:00:00.000Z',end='2026-11-27T03:00:00.000Z';
 state.pending={id:'fixture-window',index:120,startAt:start,endAt:end,participants:['alice'],proposals:{},variedReading:true};
 const packet=characterPacket(state,'alice');assert.ok(packet.officeActionSchema);assert.equal(packet.offices.care.records[0].id,r.id);
 const now='2026-11-27T04:00:00.000Z',opts={now,proof:{...proof,checkedAt:now}};
 propose(state,{editorId:'alice',timestamp:'2026-11-27T02:30:00.000Z',action:'revise',articleId:'care',baseRevisionId:'revision-one',body:'Changed passage. Unrelated sentence. [[knowledge]]',summary:'Passage change',principleIds:['accuracy'],journal},opts);
 assert.throws(()=>propose(state,{editorId:'alice',timestamp:'2026-11-27T02:30:00.000Z',action:'abstain',journal},opts),/different proposal/);
 completeCycle(state,opts);assert.equal(state.events.at(-1).reviewDraft[0],r.id);assert.equal(articlesAt(state).get('care').revisionId,'revision-one');
 const data=exportPublic(state,opts);assert.ok(validatePublic(data));assert.equal(snapshot(data).articles.get('care').revisionId,'revision-one');assert.ok(!JSON.stringify(data).includes('strategicContext'));
 const early=snapshot(data,t);assert.equal(early.articles.get('care').body,'Held passage. Unrelated sentence. [[knowledge]]');assert.equal(officeState(data.meta.officeAssignments,data.events,t).care.records.length,0);
});

test('multi-article derived revisions retain article-specific history, provenance, ancestry and normal revert',()=>{
 const f=fixture();const changes=[{kind:'category',articleId:'care',revisionId:'revision-one',categories:['New care']},{kind:'category',articleId:'knowledge',revisionId:'revision-two',categories:['New knowledge']}];
 let r=f.act('maintenance','submit',{changes,references:['revision-one','revision-two']});r=f.act('maintenance','approve',{id:r.id,version:r.version,references:['revision-one','revision-two']},'jo-porter');f.act('maintenance','execute',{id:r.id,version:r.version,references:['revision-one','revision-two']},'jo-porter');
 const execution=f.events.at(-1),projected=visibleRevisions(f.events,f.at).filter(e=>e.sourceEventId===execution.id);assert.equal(projected.length,2);
 assert.deepEqual(projected.map(e=>[e.articleId,e.baseRevisionId,e.revisionId,e.id]),[['care','revision-one',execution.id,execution.id],['knowledge','revision-two',execution.id,execution.id]]);
 assert.equal(f.articles().get('knowledge').id,'knowledge');
 const state=createState();state.officeAssignments=f.assignments;state.events=f.events;state.foundingComplete=true;state.latestCompletedAt=f.at;
 state.editors=[{id:'alice',name:'Alice',joinedAt:t,interests:['care'],description:'Editor',dispositions:{},temporary:{frustration:0,enthusiasm:.5},memory:[],longTermMemory:[]}];
 // Later ordinary edit: the effect remains a valid, observed prior revision for this article.
 state.events.push({...f.events[0],id:'later-ordinary',revisionId:'later-ordinary',baseRevisionId:execution.id,action:'revise',timestamp:'2026-11-27T01:30:00.000Z',body:'Held passage. Later ordinary text. [[knowledge]]',categories:['New care']});
 state.pending={id:'revert-window',index:120,startAt:'2026-11-27T02:00:00.000Z',endAt:'2026-11-27T03:00:00.000Z',participants:['alice'],proposals:{},variedReading:true};
 const packet=characterPacket(state,'alice');assert.ok(packet.knownEventIds.includes(execution.id));assert.equal(packet.officeEvidence.find(e=>e.id===execution.id).articleEffects.length,2);
 const now='2026-11-27T04:00:00.000Z',opts={now,proof:{...proof,checkedAt:now}};
 propose(state,{editorId:'alice',timestamp:'2026-11-27T02:30:00.000Z',action:'revert',articleId:'care',baseRevisionId:'later-ordinary',revertRevisionId:execution.id,summary:'Restore exact derived revision',journal},opts);completeCycle(state,opts);
 assert.equal(articlesAt(state).get('care').body,f.events[0].body);assert.deepEqual(articlesAt(state).get('care').categories,['New care']);assert.deepEqual(articlesAt(state).get('knowledge').categories,['New knowledge']);
 const data=exportPublic(state,opts);assert.equal(snapshot(data).articles.get('knowledge').revisionId,execution.id);assert.ok(validatePublic(data));
});
test('maintenance suspension is reversible and held passage is protected against derived execution',()=>{
 const f=fixture();let batch=f.act('maintenance','submit',{changes:[{kind:'link',articleId:'care',revisionId:'revision-one',find:'[[knowledge]]',replace:'[[knowledge|Knowledge]]'}]});
 f.act('maintenance','suspend',{},'jo-porter');assert.equal(f.project().maintenance.enabled,false);assert.throws(()=>f.act('maintenance','approve',{id:batch.id,version:batch.version},'jo-porter'),/suspended/);
 f.act('maintenance','resume',{},'jo-porter');batch=f.act('maintenance','approve',{id:batch.id,version:batch.version},'jo-porter');assert.equal(batch.status,'approved');
 // Engine-level cross-office enforcement: exact approved batch still cannot override a passage hold.
 let hold=f.act('care','nominate',{articleId:'care',revisionId:'revision-one',passage:'[[knowledge]]',sourceEventId:'cycle-0113-alfie-margin'});hold=f.act('care','open',{id:hold.id,version:hold.version},'beth-vale');
 const state=createState();state.officeAssignments=f.assignments;state.events=f.events;state.foundingComplete=true;state.latestCompletedAt=f.at;
 state.editors=[{id:'jo-porter',name:'Jo',joinedAt:t,interests:['care'],description:'Editor',dispositions:{},temporary:{frustration:0,enthusiasm:.5},memory:[],longTermMemory:[]}];
 state.pending={id:'cross-office',index:120,startAt:'2026-11-27T02:00:00.000Z',endAt:'2026-11-27T03:00:00.000Z',participants:['jo-porter'],proposals:{},variedReading:true};
 const now='2026-11-27T04:00:00.000Z',opts={now,proof:{...proof,checkedAt:now}};
 propose(state,{editorId:'jo-porter',timestamp:'2026-11-27T02:30:00.000Z',action:'policy',title:'Execute batch',body:'Apply approved repair.',summary:'Batch execution',journal,officeAction:{office:'maintenance',op:'execute',id:batch.id,version:batch.version,references:['revision-one'],reason:'Execute approved repair.'}},opts);
 const result=completeCycle(state,opts);assert.equal(result.cycle.outcomes[0].outcome,'conflict');assert.match(result.cycle.outcomes[0].explanation,/held passage/);assert.equal(articlesAt(state).get('care').body,f.events[0].body);
 assert.equal(officeState(state.officeAssignments,state.events,state.latestCompletedAt).maintenance.records[0].status,'approved');
});

test('office attention rotates bounded detail while preserving complete queue IDs and public history',()=>{
 const f=fixture();for(let i=0;i<24;i++)f.act('procedure','file',{policyId:'policy-one',ambiguity:'Question '+i,interpretation:'Interpretation '+i});
 const state=createState();state.officeAssignments=f.assignments;state.events=f.events;state.foundingComplete=true;state.latestCompletedAt=f.at;
 state.editors=[{id:'alice',name:'Alice',joinedAt:t,interests:['authority'],description:'Editor',dispositions:{},temporary:{frustration:0,enthusiasm:.5},memory:[],longTermMemory:[]}];
 const before=JSON.stringify(state.events),observed=new Set();
 for(let i=0;i<12;i++){
   state.pending={id:'attention-'+i,index:122,startAt:'2026-11-27T02:00:00.000Z',endAt:'2026-11-27T03:00:00.000Z',participants:['alice'],proposals:{},variedReading:true};
   const packet=characterPacket(state,'alice'),office=packet.offices.procedure;
   assert.equal(packet.publicSiteState.entryView,'admitted claims');assert.equal(packet.publicSiteState.entryClaimCount,0);assert.equal(packet.publicSiteState.completeArticleCount,2);
   assert.equal(office.recordIndex.length,24);assert.ok(office.records.length<=6);
   assert.ok(office.recordIndex.every(record=>packet.knownEventIds.includes(record.id)));
   for(const record of office.records)observed.add(record.id);
 }
 assert.ok(observed.size>6,'Different turns expose more than the same six records');
 assert.equal(JSON.stringify(state.events),before);assert.equal(f.project().procedure.records.length,24);
});

test('ordinary editors can counter an observed older office mandate without hidden technical knowledge',()=>{
 const f=fixture(),state=createState();state.officeAssignments=f.assignments;state.events=f.events;state.foundingComplete=true;state.latestCompletedAt=f.at;
 state.editors=[{id:'alice',name:'Alice',joinedAt:t,interests:['care'],description:'Editor',dispositions:{},temporary:{frustration:0,enthusiasm:.5},memory:[],longTermMemory:[]}];
 state.pending={id:'counter-old-office',index:122,startAt:'2026-11-27T02:00:00.000Z',endAt:'2026-11-27T03:00:00.000Z',participants:['alice'],proposals:{},variedReading:true};
 const packet=characterPacket(state,'alice');assert.ok(!packet.publicTechnicalRequests?.length);assert.ok(packet.knownEventIds.includes('request-care'));
 const now='2026-11-27T04:00:00.000Z',opts={now,proof:{...proof,checkedAt:now}};
 propose(state,{editorId:'alice',timestamp:'2026-11-27T02:30:00.000Z',action:'policy',title:'Counterchange',body:'Make release decisions contestable.',summary:'Challenge an observed mandate',journal,references:['request-care'],backendRequest:{goal:'Contest the observed care hold mandate.',change:'Add a bounded public appeal process.',validation:'An editor can file an appeal without granting themselves release authority.'}},opts);
 completeCycle(state,opts);assert.equal(state.backendChanges.length,1);assert.equal(state.backendChanges[0].editorId,'alice');assert.equal(state.backendChanges[0].status,'queued');
});

test('procedural clearance feature is explicitly request-bound, deferred during pending rounds and historical',()=>{
 const f=fixture();assert.equal(officeActionSchema().procedure.reference,undefined);
 assert.throws(()=>f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Authority?',target:{office:'admission',op:'rubric',criteria:['Test'],reason:'Proposed rubric.',references:['policy-one']}}),/not installed/);
 const state=createState();state.latestCompletedAt=t;state.officeAssignments=f.assignments;state.events=[...f.events,{id:CLEARANCE_REQUEST_ID,action:'policy',editorId:'adrian-keene',timestamp:t,body:'Requested mechanism.'}];state.backendChanges=[{id:CLEARANCE_REQUEST_ID,editorId:'adrian-keene',status:'queued'}];
 const args={feature:'procedural-clearance',requestId:CLEARANCE_REQUEST_ID};
 state.pending={};assert.throws(()=>installOfficeFeature(state,args,{proof,now:later}),/complete checkpoint/);assert.equal(state.officeFeatures,undefined);state.pending=null;
 assert.throws(()=>installOfficeFeature(state,{...args,requestId:'other'},{proof,now:later}),/exact authorized/);
 assert.equal(installOfficeFeature(state,args,{proof:{},now:later}).ok,false);
 assert.ok(installOfficeFeature(state,args,{proof,now:later}).ok);assert.ok(installOfficeFeature(state,args,{proof,now:later}).duplicate);assert.equal(state.officeFeatures.length,1);
 assert.equal(officeActionSchema(state.officeFeatures,'2026-11-26T23:59:59Z').procedure.reference,undefined);assert.ok(officeActionSchema(state.officeFeatures,later).procedure.reference);
 assert.equal(officeState(f.assignments,f.events,'2026-11-26T23:59:59Z',state.officeFeatures).procedure,undefined);
});
function activateClearance(f){f.features=[{feature:'procedural-clearance',version:1,requestId:CLEARANCE_REQUEST_ID,timestamp:t,installedAt:t,authority:'Technical request, no vote.'}];return f;}
function rubricTarget(f,extra={}){return {office:'admission',op:'rubric',rubricVersion:f.project().admission.rubricVersion,criteria:['Revised accuracy'],reason:'Change rubric.',references:['policy-one'],...extra};}
test('exact referenced rubric requires coordinator clearance; payload, array and version changes need fresh reference',()=>{
 const f=activateClearance(fixture()),target=rubricTarget(f);let ref=f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Registrar mandate ambiguous.',target});
 assert.equal(ref.status,'held');assert.throws(()=>f.act('admission','rubric',target,'martin-reed'),/held/);
 assert.throws(()=>f.act('procedure','rule',{id:ref.id,version:ref.version,ruling:'release'}),/controller/);
 ref=f.act('procedure','rule',{id:ref.id,version:ref.version,ruling:'release'},'adrian-keene');assert.equal(ref.status,'released');
 assert.throws(()=>f.act('admission','rubric',{...target,criteria:['Different rubric']},'martin-reed'),/fresh procedural/);
 assert.throws(()=>f.act('admission','rubric',{...target,reason:'Different reason'},'martin-reed'),/fresh procedural/);
 // Object key order is insignificant; exact ordered array contents and public payload are preserved.
 f.act('admission','rubric',{references:target.references,reason:target.reason,criteria:target.criteria,rubricVersion:target.rubricVersion},'martin-reed');assert.equal(f.project().admission.rubricVersion,1);
 assert.throws(()=>f.act('admission','rubric',target,'martin-reed'),/stale rubric/);
 const changed=rubricTarget(f,{criteria:['Next criterion']});assert.throws(()=>f.act('admission','rubric',changed,'martin-reed'),/fresh procedural/);
 assert.throws(()=>f.act('procedure','reference',{policyId:'policy-one',ambiguity:'New version.',target:changed}),/priorReferenceId/);
 let next=f.act('procedure','reference',{policyId:'policy-one',ambiguity:'New version.',target:changed,priorReferenceId:ref.id,references:['policy-one',ref.id]});
 next=f.act('procedure','rule',{id:next.id,version:next.version,ruling:'release'},'adrian-keene');f.act('admission','rubric',changed,'martin-reed');assert.equal(f.project().admission.rubricVersion,2);
 assert.throws(()=>f.act('procedure','rule',{id:ref.id,version:ref.version,ruling:'release'},'adrian-keene'),/superseded/);
});
test('returned and policy-required targets stay held; fresh policy and linked reference required, dissent/reassignment remain open',()=>{
 const f=activateClearance(fixture()),target=rubricTarget(f);let ref=f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Mandate ambiguity.',target},'adrian-keene');
 ref=f.act('procedure','rule',{id:ref.id,version:ref.version,ruling:'return'},'adrian-keene');assert.equal(ref.status,'returned');assert.throws(()=>f.act('admission','rubric',target,'martin-reed'),/held/);
 ref=f.act('procedure','challenge',{id:ref.id,version:ref.version});assert.equal(ref.status,'returned');f.act('procedure','reassign',{editorId:'alice'});
 ref=f.act('procedure','rule',{id:ref.id,version:ref.version,ruling:'require-policy'},'adrian-keene');assert.equal(ref.status,'policy-required');assert.throws(()=>f.act('admission','rubric',target,'martin-reed'),/held/);
 assert.throws(()=>f.act('procedure','rule',{id:ref.id,version:ref.version,ruling:'release'},'adrian-keene'),/fresh policy/);
 assert.throws(()=>f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Try again.',target,priorReferenceId:ref.id,references:['policy-one',ref.id]}),/fresh policy/);
 const fresh={id:'fresh-policy',timestamp:f.at,editorId:'alice',action:'policy',body:'Fresh mandate proposal.'};f.events.push(fresh);
 let next=f.act('procedure','reference',{policyId:fresh.id,ambiguity:'Fresh proposal requires ruling.',target,priorReferenceId:ref.id,references:[fresh.id,ref.id]});assert.equal(next.status,'held');
 next=f.act('procedure','rule',{id:next.id,version:next.version,ruling:'release'},'adrian-keene');f.act('admission','rubric',target,'martin-reed');
 assert.equal(f.project().procedure.reassignments.length,1);assert.equal(f.project().procedure.records.find(r=>r.id===ref.id).history.some(h=>h.op==='challenge'),true);
});
test('clearance covers exactly maintenance execution, care release, admission review, exception approval and sponsor renewal',()=>{
 const f=activateClearance(fixture());
 const runTarget=(target,actor)=>{
   let ref=f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Authority disputed.',target});
   assert.throws(()=>f.act(target.office,target.op,target,actor),/held/);
   ref=f.act('procedure','rule',{id:ref.id,version:ref.version,ruling:'release'},'adrian-keene');
   return f.act(target.office,target.op,target,actor);
 };
 let batch=f.act('maintenance','submit',{changes:[{kind:'category',articleId:'care',revisionId:'revision-one',categories:['Care review']}]});
 batch=f.act('maintenance','approve',{id:batch.id,version:batch.version},'jo-porter');runTarget({office:'maintenance',op:'execute',id:batch.id,version:batch.version,reason:'Execute exact approved batch.',references:['revision-one']},'jo-porter');
 const live=f.articles().get('care');let hold=f.act('care','nominate',{articleId:'care',revisionId:live.revisionId,passage:'Held passage.',sourceEventId:'cycle-0113-alfie-margin',references:[live.revisionId,'cycle-0113-alfie-margin']});hold=f.act('care','open',{id:hold.id,version:hold.version},'beth-vale');
 f.events.push({...f.events[0],id:'held-draft',revisionId:'held-draft',timestamp:f.at,action:'revise',baseRevisionId:live.revisionId,body:'Released care passage. [[knowledge]]',reviewDraft:[hold.id]});
 runTarget({office:'care',op:'release',id:hold.id,version:hold.version,draftId:'held-draft',baseRevisionId:live.revisionId,reason:'Release this draft.',references:['held-draft']},'beth-vale');
 const current=f.articles().get('care');let claim=f.act('admission','submit',{articleId:'care',revisionId:current.revisionId,claim:'Released care passage.',criterion:'Accuracy',references:[current.revisionId]});
 runTarget({office:'admission',op:'review',id:claim.id,version:claim.version,status:'admitted',reason:'Admit exact claim.',references:[current.revisionId]},'martin-reed');
 let exception=f.act('exceptions','propose',{scope:'Category exception',expiresAt:'2026-11-28T00:00:00Z'});
 exception=runTarget({office:'exceptions',op:'approve',id:exception.id,version:exception.version,reason:'Approve exception.',references:['policy-one']},'simon-firth');
 exception=runTarget({office:'exceptions',op:'renew',id:exception.id,version:exception.version,expiresAt:'2026-11-29T00:00:00Z',reason:'Request renewal.',references:['policy-one']},'alice');assert.equal(exception.status,'renewal-requested');
 // Different operation on same record remains untouched; ordinary role and status checks still apply.
 exception=f.act('exceptions','reject',{id:exception.id,version:exception.version},'simon-firth');assert.equal(exception.status,'rejected');
 assert.throws(()=>f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Unsupported target.',target:{office:'maintenance',op:'submit',reason:'No.',references:['policy-one']}}),/unsupported clearance target/);
});
test('target version staleness blocks rulings and execution until a fresh reference; ordinary edits remain available',()=>{
 const f=activateClearance(fixture());let batch=f.act('maintenance','submit',{changes:[{kind:'category',articleId:'care',revisionId:'revision-one',categories:['Care review']}]});batch=f.act('maintenance','approve',{id:batch.id,version:batch.version},'jo-porter');
 const target={office:'maintenance',op:'execute',id:batch.id,version:batch.version,reason:'Execute.',references:['revision-one']};const ref=f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Mandate?',target});
 batch=f.act('maintenance','challenge',{id:batch.id,version:batch.version});assert.equal(batch.status,'approved');
 assert.throws(()=>f.act('procedure','rule',{id:ref.id,version:ref.version,ruling:'release'},'adrian-keene'),/stale office record/);
 assert.throws(()=>f.act('maintenance','execute',{...target,version:batch.version},'jo-porter'),/fresh procedural/);
 const state=createState();state.officeAssignments=f.assignments;state.officeFeatures=f.features;state.events=f.events;state.foundingComplete=true;state.latestCompletedAt=f.at;
 state.editors=[{id:'alice',name:'Alice',joinedAt:t,interests:['care'],description:'Editor',dispositions:{},temporary:{frustration:0,enthusiasm:.5},memory:[],longTermMemory:[]}];
 state.pending={id:'ordinary-under-reference',index:120,startAt:'2026-11-27T02:00:00.000Z',endAt:'2026-11-27T03:00:00.000Z',participants:['alice'],proposals:{},variedReading:true};
 const packet=characterPacket(state,'alice');assert.ok(packet.officeActionSchema.procedure.reference);assert.equal(packet.offices.procedure.records[0].target.version,target.version);
 const now='2026-11-27T04:00:00.000Z',opts={now,proof:{...proof,checkedAt:now}};
 propose(state,{editorId:'alice',timestamp:'2026-11-27T02:30:00.000Z',action:'revise',articleId:'care',baseRevisionId:'revision-one',body:'Held passage. Ordinary new sentence. [[knowledge]]',summary:'Ordinary edit',principleIds:['accuracy'],journal},opts);const result=completeCycle(state,opts);assert.equal(result.cycle.outcomes[0].outcome,'accepted');assert.match(articlesAt(state).get('care').body,/Ordinary new sentence/);
 const data=exportPublic(state,opts);assert.equal(data.meta.officeFeatures[0].feature,'procedural-clearance');assert.ok(validatePublic(data));assert.ok(!JSON.stringify(data).includes('strategicContext'));
});

function engineIntakeFixture({clearance=false}={}){
 const f=fixture(),state=createState();state.officeAssignments=f.assignments;state.officeFeatures=[{feature:'mandatory-maintenance-intake',version:1,requestId:MAINTENANCE_INTAKE_REQUEST_ID,timestamp:t,installedAt:t,authority:'Technical request, no vote.'},...(clearance?[{feature:'procedural-clearance',version:1,requestId:CLEARANCE_REQUEST_ID,timestamp:t,installedAt:t,authority:'Technical request, no vote.'}]:[])];state.events=f.events;state.foundingComplete=true;state.latestCompletedAt='2026-11-27T02:00:00.000Z';
 state.editors=['alice',...Object.values(OFFICE_ROLES)].map(id=>({id,name:id,joinedAt:t,interests:['care'],description:'Editor',dispositions:{},temporary:{frustration:0,enthusiasm:.5},memory:[],longTermMemory:[{text:'Observed policy and care discussion.',references:['policy-one','cycle-0113-alfie-margin'],timestamp:t}]}));
 let n=0;
 const turn=(actor,fields)=>{
   const start=state.latestCompletedAt,end=new Date(Date.parse(start)+3600000).toISOString(),now=new Date(Date.parse(end)+1).toISOString();
   state.pending={id:'intake-window-'+(++n),index:120+n,startAt:start,endAt:end,participants:[actor],proposals:{},variedReading:true};
   const opts={now,proof:{...proof,checkedAt:now}};
   const proposal={editorId:actor,timestamp:new Date(Date.parse(start)+60000).toISOString(),summary:'Fixture action',journal,principleIds:['accuracy'],...fields};
   propose(state,proposal,opts);const result=completeCycle(state,opts);return {result,event:state.events.find(e=>e.id===state.cycles.at(-1).id+'-'+actor),opts};
 };
 return {f,state,turn,project:()=>officeState(state.officeAssignments,state.events,state.latestCompletedAt,state.officeFeatures)};
}
test('mandatory intake activation is separate and idempotent; category, title/move and link-only direct routes do not publish live',()=>{
 const initial=engineIntakeFixture(),s=initial.state;s.officeFeatures=[];s.backendChanges=[{id:MAINTENANCE_INTAKE_REQUEST_ID,editorId:'jo-porter',status:'queued'}];s.events.push({id:MAINTENANCE_INTAKE_REQUEST_ID,editorId:'jo-porter',action:'policy',timestamp:t,body:'Mandatory intake request.'});
 const opts={proof,now:later},args={feature:'mandatory-maintenance-intake',requestId:MAINTENANCE_INTAKE_REQUEST_ID};assert.ok(installOfficeFeature(s,args,opts).ok);assert.ok(installOfficeFeature(s,args,opts).duplicate);assert.equal(s.officeFeatures.length,1);
 for(const change of [{categories:['Replacement']},{title:'Care renamed',toArticleId:'care-renamed'},{body:'Held passage. Unrelated sentence. [[knowledge|Knowledge]]'}]){
   const {state,turn,project}=engineIntakeFixture(),before=articlesAt(state).get('care');const {event}=turn('alice',{action:'organize',articleId:'care',baseRevisionId:before.revisionId,body:before.body,...change});
   assert.equal(event.maintenanceDraft,true);assert.equal(event.maintenanceIntake.decision.record.status,'proposed');const current=articlesAt(state).get('care');assert.equal(current.revisionId,'revision-one');assert.equal(current.title,'Care');assert.deepEqual(current.categories,['Care']);assert.equal(current.body,before.body);
   assert.equal(project().maintenance.records.length,1);assert.equal(project().maintenance.records[0].proposer,'alice');assert.equal(snapshot(exportPublic(state,{...opts,proof:{...proof,checkedAt:later}})).articles.get('care').revisionId,'revision-one');
 }
});
test('intake batches require exact coordinator approval, reject amended approval, execute once and retain move old URLs',()=>{
 const {state,turn,project}=engineIntakeFixture(),before=articlesAt(state).get('care');
 const {event}=turn('alice',{action:'organize',articleId:'care',baseRevisionId:before.revisionId,body:before.body,title:'Renamed care',toArticleId:'renamed-care',categories:['Reorganized']});let batch=project().maintenance.records[0];
 assert.throws(()=>turn('alice',{action:'policy',title:'Unauthorized approval',body:'Approve.',officeAction:{office:'maintenance',op:'approve',id:batch.id,version:batch.version,reason:'Try approval.',references:[before.revisionId]}}),/controller/);state.pending=null;
 turn('jo-porter',{action:'policy',title:'Approve batch',body:'Approve exact batch.',officeAction:{office:'maintenance',op:'approve',id:batch.id,version:batch.version,reason:'Approve exact batch.',references:[before.revisionId]}});batch=project().maintenance.records[0];
 const changes=batch.changes.map(c=>({...c,categories:['Amended category']}));turn('alice',{action:'policy',title:'Amend batch',body:'Amend category.',officeAction:{office:'maintenance',op:'amend',id:batch.id,version:batch.version,changes,reason:'Amend exact batch.',references:[before.revisionId]}});batch=project().maintenance.records[0];
 assert.throws(()=>turn('jo-porter',{action:'policy',title:'Execute',body:'Execute.',officeAction:{office:'maintenance',op:'execute',id:batch.id,version:batch.version,reason:'Execute.',references:[before.revisionId]}}),/approval/);state.pending=null;
 turn('jo-porter',{action:'policy',title:'Fresh approval',body:'Approve.',officeAction:{office:'maintenance',op:'approve',id:batch.id,version:batch.version,reason:'Approve amended batch.',references:[before.revisionId]}});batch=project().maintenance.records[0];
 const execution=turn('jo-porter',{action:'policy',title:'Execute once',body:'Execute.',officeAction:{office:'maintenance',op:'execute',id:batch.id,version:batch.version,reason:'Execute approved version.',references:[before.revisionId]}});batch=project().maintenance.records[0];
 assert.equal(batch.status,'executed');const live=articlesAt(state).get('care');assert.equal(live.id,'care');assert.equal(live.title,'Renamed care');assert.deepEqual(live.categories,['Amended category']);assert.ok(visibleRevisions(state.events,state.latestCompletedAt).some(e=>e.alias==='renamed-care'&&e.articleId==='care'));
 assert.ok(state.events.includes(event));assert.equal(execution.event.maintenanceIntake,undefined);assert.throws(()=>turn('jo-porter',{action:'policy',title:'Repeat',body:'Repeat.',officeAction:{office:'maintenance',op:'execute',id:batch.id,version:batch.version,reason:'Repeat.',references:[before.revisionId]}}),/already executed/);
});
test('mixed independent prose and mechanical changes split exactly; ambiguous mix returns visible original and reason',()=>{
 const {state,turn,project}=engineIntakeFixture(),before=articlesAt(state).get('care');
 // A category replacement is independent from substantive writing, even on the same paragraph.
 const body='Held passage. A new substantive explanation. [[knowledge]]';const first=turn('alice',{action:'revise',articleId:'care',baseRevisionId:before.revisionId,body,categories:['Pending category']});let live=articlesAt(state).get('care');assert.equal(live.body,body);assert.deepEqual(live.categories,['Care']);let batch=project().maintenance.records[0];assert.equal(batch.changes[0].revisionId,first.event.id);assert.equal(first.event.maintenanceIntake.submitted.body,body);
 // Link-only changes on a stable separate line can be safely extracted from changed prose.
 const old={...live,body:'Paragraph with [[knowledge]].\n\nAn old explanation.'},proposed={...old,body:'Paragraph with [[knowledge|Knowledge]].\n\nA new explanation.'};const plan=mechanicalPlan(old,proposed);assert.equal(plan.ambiguous,false);assert.equal(plan.proseBody,'Paragraph with [[knowledge]].\n\nA new explanation.');
 // The same prose passage changes both explanation and link identity: preserve whole authored proposal as returned.
 const ambiguousBody='Held passage. A different explanation. [[knowledge|Knowledge]]';const returned=turn('alice',{action:'revise',articleId:'care',baseRevisionId:live.revisionId,body:ambiguousBody,categories:['Another category']});
 assert.equal(returned.event.maintenanceDraft,true);assert.equal(returned.event.maintenanceIntake.decision.record.status,'returned');assert.match(returned.event.maintenanceIntake.explanation,/Returned/);assert.equal(returned.event.maintenanceIntake.submitted.body,ambiguousBody);assert.equal(articlesAt(state).get('care').body,body);
 batch=project().maintenance.records.find(r=>r.id===returned.event.id);assert.equal(batch.changes.length,0);assert.throws(()=>turn('jo-porter',{action:'policy',title:'Approve returned',body:'Approve.',officeAction:{office:'maintenance',op:'approve',id:batch.id,version:batch.version,reason:'Approve.',references:[live.revisionId]}}),/requires amendment/);
});
test('substantive prose and new connected articles remain ordinary; cleared execution still respects care holds',()=>{
 const {state,turn,project}=engineIntakeFixture({clearance:true}),before=articlesAt(state).get('care');
 turn('alice',{action:'revise',articleId:'care',baseRevisionId:before.revisionId,body:'Held passage. Substantive expansion. [[knowledge]]'});assert.equal(project().maintenance.records.length,0);
 turn('alice',{action:'create',articleId:'care-example',title:'Care example',body:'A new care subject connected to [[care]].',categories:['Care']});assert.ok(articlesAt(state).has('care-example'));assert.equal(project().maintenance.records.length,0);
 let live=articlesAt(state).get('care');turn('alice',{action:'organize',articleId:'care',baseRevisionId:live.revisionId,body:live.body.replace('[[knowledge]]','[[knowledge|Knowledge]]')});let batch=project().maintenance.records[0];
 turn('jo-porter',{action:'policy',title:'Approve repair',body:'Approve.',officeAction:{office:'maintenance',op:'approve',id:batch.id,version:batch.version,reason:'Approve repair.',references:[live.revisionId]}});batch=project().maintenance.records[0];
 const target={office:'maintenance',op:'execute',id:batch.id,version:batch.version,reason:'Execute exact repair.',references:[live.revisionId]};turn('alice',{action:'policy',title:'Reference execution',body:'Authority ambiguity.',officeAction:{office:'procedure',op:'reference',policyId:'policy-one',ambiguity:'Exact mandate unclear.',target,reason:'Refer operation.',references:['policy-one']}});let ref=project().procedure.records[0];
 assert.throws(()=>turn('jo-porter',{action:'policy',title:'Held execution',body:'Try.',officeAction:target}),/held/);state.pending=null;
 turn('adrian-keene',{action:'policy',title:'Clear exact execution',body:'Clear.',officeAction:{office:'procedure',op:'rule',id:ref.id,version:ref.version,ruling:'release',reason:'Release exact operation.',references:['policy-one']}});
 turn('alice',{action:'policy',title:'Nominate care passage',body:'Review link.',officeAction:{office:'care',op:'nominate',articleId:'care',revisionId:live.revisionId,passage:'[[knowledge]]',sourceEventId:'cycle-0113-alfie-margin',reason:'Review held passage.',references:[live.revisionId,'cycle-0113-alfie-margin']}});let hold=project().care.records[0];
 turn('beth-vale',{action:'policy',title:'Open care hold',body:'Open.',officeAction:{office:'care',op:'open',id:hold.id,version:hold.version,reason:'Hold passage.',references:['cycle-0113-alfie-margin']}});
 const tried=turn('jo-porter',{action:'policy',title:'Execute cleared repair',body:'Execute.',officeAction:target});assert.equal(tried.result.cycle.outcomes[0].outcome,'conflict');assert.match(tried.result.cycle.outcomes[0].explanation,/held passage/);assert.equal(project().maintenance.records[0].status,'approved');
});

test('care-release technical effects enter mandatory intake rather than bypassing coordinator approval',()=>{
 const {state,turn,project}=engineIntakeFixture();const initial=articlesAt(state).get('care');
 turn('alice',{action:'policy',title:'Nominate held link',body:'Review.',officeAction:{office:'care',op:'nominate',articleId:'care',revisionId:initial.revisionId,passage:'[[knowledge]]',sourceEventId:'cycle-0113-alfie-margin',reason:'Review navigation passage.',references:[initial.revisionId,'cycle-0113-alfie-margin']}});let hold=project().care.records[0];
 turn('beth-vale',{action:'policy',title:'Open hold',body:'Open.',officeAction:{office:'care',op:'open',id:hold.id,version:hold.version,reason:'Open passage hold.',references:['cycle-0113-alfie-margin']}});hold=project().care.records[0];
 // Authentic fixture represents a pre-activation draft already present in public history.
 const draft={...state.events.find(e=>e.id==='revision-one'),id:'historical-held-mechanical-draft',revisionId:'historical-held-mechanical-draft',timestamp:state.latestCompletedAt,action:'revise',baseRevisionId:initial.revisionId,body:initial.body.replace('[[knowledge]]','[[knowledge|Knowledge]]'),categories:['Draft category'],reviewDraft:[hold.id]};state.events.push(draft);
 const released=turn('beth-vale',{action:'policy',title:'Release original draft',body:'Release exact draft.',officeAction:{office:'care',op:'release',id:hold.id,version:hold.version,draftId:draft.id,baseRevisionId:initial.revisionId,reason:'Release reviewed draft.',references:[draft.id]}});
 assert.equal(released.event.articleEffects,undefined);assert.equal(articlesAt(state).get('care').body,initial.body);assert.deepEqual(articlesAt(state).get('care').categories,['Care']);assert.match(project().care.records[0].releasePublication,/pending; live article unchanged/);
 let batch=project().maintenance.records[0];assert.equal(batch.proposer,'beth-vale');assert.equal(batch.id,released.event.id);assert.equal(batch.changes[0].revisionId,initial.revisionId);
 turn('jo-porter',{action:'policy',title:'Approve released maintenance',body:'Approve.',officeAction:{office:'maintenance',op:'approve',id:batch.id,version:batch.version,reason:'Approve exact released mechanical changes.',references:[initial.revisionId]}});batch=project().maintenance.records[0];
 turn('jo-porter',{action:'policy',title:'Execute released maintenance',body:'Execute.',officeAction:{office:'maintenance',op:'execute',id:batch.id,version:batch.version,reason:'Execute approved release mechanics.',references:[initial.revisionId]}});
 assert.equal(articlesAt(state).get('care').body,draft.body);assert.deepEqual(articlesAt(state).get('care').categories,['Draft category']);assert.ok(state.events.includes(draft));
});
test('mechanical classification handles duplicate links safely and queues pure wrapping without restricting prose casing',()=>{
 const before={id:'care',revisionId:'r',title:'Care',categories:['Care'],body:'A [[knowledge]].\nOld prose [[knowledge]].'};
 const ambiguous=mechanicalPlan(before,{...before,body:'A [[care]].\nChanged prose [[care]].'});assert.equal(ambiguous.ambiguous,true);
 const wrap=mechanicalPlan({...before,body:'Knowledge connects [[care]].'},{...before,body:'[[knowledge|Knowledge]] connects [[care]].'});assert.equal(wrap.mechanical,true);assert.equal(wrap.proseChanged,false);
 const caseOnly=mechanicalPlan({...before,body:'A paragraph connects [[care]].'},{...before,body:'A Paragraph connects [[care]].'});assert.equal(caseOnly.mechanical,false);assert.equal(caseOnly.proseChanged,true);
});

test('mixed prose held by care is not claimed published; mechanical base stays unresolved through release until explicit amendment',()=>{
 const {state,turn,project}=engineIntakeFixture();let live=articlesAt(state).get('care');
 turn('alice',{action:'policy',title:'Nominate passage',body:'Review.',officeAction:{office:'care',op:'nominate',articleId:'care',revisionId:live.revisionId,passage:'Held passage.',sourceEventId:'cycle-0113-alfie-margin',reason:'Review passage.',references:[live.revisionId,'cycle-0113-alfie-margin']}});let hold=project().care.records[0];
 turn('beth-vale',{action:'policy',title:'Open hold',body:'Open.',officeAction:{office:'care',op:'open',id:hold.id,version:hold.version,reason:'Open hold.',references:['cycle-0113-alfie-margin']}});hold=project().care.records[0];
 const changed='Changed held passage. Unrelated sentence. [[knowledge]]';const draft=turn('alice',{action:'revise',articleId:'care',baseRevisionId:live.revisionId,body:changed,categories:['Pending category']});
 assert.equal(draft.event.reviewDraft[0],hold.id);assert.equal(draft.event.maintenanceIntake.prosePublished,false);assert.equal(draft.event.maintenanceIntake.proseHeld,true);assert.equal(draft.event.maintenanceIntake.requiresResolution,true);assert.match(draft.event.maintenanceIntake.explanation,/unpublished prose/);assert.equal(articlesAt(state).get('care').body,live.body);
 let batch=project().maintenance.records[0];assert.equal(batch.status,'awaiting-prose-resolution');assert.equal(batch.changes[0].revisionId,draft.event.id);
 assert.throws(()=>turn('jo-porter',{action:'policy',title:'Premature approval',body:'Approve.',officeAction:{office:'maintenance',op:'approve',id:batch.id,version:batch.version,reason:'Approve.',references:[draft.event.id]}}),/stale article/);state.pending=null;
 turn('beth-vale',{action:'policy',title:'Release held prose',body:'Release.',officeAction:{office:'care',op:'release',id:hold.id,version:hold.version,draftId:draft.event.id,baseRevisionId:live.revisionId,reason:'Release reviewed prose.',references:[draft.event.id]}});live=articlesAt(state).get('care');assert.equal(live.body,changed);assert.deepEqual(live.categories,['Care']);
 assert.throws(()=>turn('jo-porter',{action:'policy',title:'Still stale approval',body:'Approve.',officeAction:{office:'maintenance',op:'approve',id:batch.id,version:batch.version,reason:'Approve.',references:[draft.event.id]}}),/stale article/);state.pending=null;
 const changes=batch.changes.map(c=>({...c,revisionId:live.revisionId}));turn('alice',{action:'policy',title:'Rebase held mechanics',body:'Rebase category proposal.',officeAction:{office:'maintenance',op:'amend',id:batch.id,version:batch.version,changes,reason:'Explicitly rebase onto released prose.',references:[live.revisionId]}});batch=project().maintenance.records[0];assert.equal(batch.status,'proposed');assert.equal(batch.requiresResolution,undefined);
 turn('jo-porter',{action:'policy',title:'Approve rebased mechanics',body:'Approve.',officeAction:{office:'maintenance',op:'approve',id:batch.id,version:batch.version,reason:'Approve rebased exact version.',references:[live.revisionId]}});batch=project().maintenance.records[0];turn('jo-porter',{action:'policy',title:'Execute rebased mechanics',body:'Execute.',officeAction:{office:'maintenance',op:'execute',id:batch.id,version:batch.version,reason:'Execute rebased approved category.',references:[live.revisionId]}});assert.deepEqual(articlesAt(state).get('care').categories,['Pending category']);
});

test('mixed wrapping cannot evade intake through a prose change; newly added linked prose remains ordinary',()=>{
 const before={id:'care',revisionId:'r',title:'Care',categories:['Care'],body:'Knowledge matters. [[care]]'};
 const mixed=mechanicalPlan(before,{...before,body:'[[knowledge|Knowledge]] really matters. [[care]]'});assert.equal(mixed.ambiguous,true);
 const separate=mechanicalPlan({...before,body:'Knowledge matters.\n\nOther prose [[care]].'},{...before,body:'[[knowledge|Knowledge]] matters.\n\nRevised prose [[care]].'});assert.equal(separate.ambiguous,false);assert.equal(separate.proseBody,'Knowledge matters.\n\nRevised prose [[care]].');assert.equal(separate.mechanical,true);
 const newProse=mechanicalPlan(before,{...before,body:before.body+'\n\nNew prose about [[knowledge|Knowledge]].'});assert.equal(newProse.mechanical,false);assert.equal(newProse.proseChanged,true);
});

test('mechanical technical payloads cannot introduce executable markup or substantive replacement',()=>{
 const f=fixture();const body=f.articles().get('care').body,start=body.indexOf('[[knowledge]]');
 assert.throws(()=>f.act('maintenance','submit',{changes:[{kind:'mechanical',articleId:'care',revisionId:'revision-one',patches:[{start,before:'[[knowledge]]',after:'[[knowledge|<script>]]'}]}]}),/prohibited markup/);
 assert.throws(()=>f.act('maintenance','submit',{changes:[{kind:'mechanical',articleId:'care',revisionId:'revision-one',patches:[{start:0,before:'Held passage.',after:'Unrelated rewritten prose.'}]}]}),/substantive prose/);
 const inactive=engineIntakeFixture();inactive.state.officeFeatures=[];inactive.turn('alice',{action:'organize',articleId:'care',baseRevisionId:'revision-one',body, categories:['Normal preactivation category']});assert.deepEqual(articlesAt(inactive.state).get('care').categories,['Normal preactivation category']);assert.equal(inactive.project().maintenance.records.length,0);
});

function enableFeature(f,name,order='2026-11-26T20:53:00.000Z'){
 const definition=ROUND3_FEATURES[name]??ROUND4_FEATURES[name]??ROUND5_FEATURES[name]??ROUND6_FEATURES[name]??ROUND7_FEATURES[name]??ROUND8_FEATURES[name];f.features.push({feature:name,version:1,requestId:definition.id,timestamp:t,installedAt:t,requestTimestamp:order,authority:'Owner technical request; no vote.'});return f;
}

function dispatchFixture(){
 const {f,target,actor}=prepareAutomaticTarget('execute');activateClearance(f);
 const ref=f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Exact dispatch objection.',target},'alice');
 enableFeature(f,'maintenance-dispatch-independence','2026-11-26T21:02:50.305Z');
 const concur=(ruling,who='jo-porter',extra={})=>f.act('maintenance','concur',{referenceId:ref.id,referenceVersion:f.project().procedure.records.find(x=>x.id===ref.id).version,ruling,references:[ref.id,'revision-one','policy-one'],...extra},who);
 return {f,target,actor,ref,concur};
}

function advanceOfficeClock(f,hours){f.timeOffset=(f.timeOffset??0)+hours*3600000;f.at=new Date(Date.parse(f.at)+hours*3600000).toISOString();}
function authorizationFixture(){const x=prepareAutomaticTarget('rubric');enableFeature(x.f,'automatic-procedural-intake');enableFeature(x.f,'automatic-intake-authorization','2026-11-26T21:02:04.434Z');return x;}
function requestAuthorization(f){return f.act('exceptions','propose',{type:'automatic-intake-authorization',scope:'Automatic intake only',expiresAt:new Date(Date.parse(f.at)+20*3600000).toISOString()},'adrian-keene');}

test('automatic-intake mandate initially lasts24 simulated hours without seeding a reviewer approval',()=>{
 const {f,target}=authorizationFixture(),before=JSON.stringify(f.events);let auth=f.project().procedure.intakeAuthorization;
 assert.equal(auth.initial,true);assert.equal(auth.status,'active');assert.equal(auth.expiresAt,'2026-11-28T00:00:00.000Z');assert.equal(f.project().exceptions.records.length,0);assert.equal(JSON.stringify(f.events),before);
 assert.equal(officeState(f.assignments,f.events,'2026-11-26T23:59:59.999Z',f.features).procedure,undefined);
 const ref=f.act('admission','rubric',target,'martin-reed');assert.equal(ref.status,'held');assert.equal(ref.authorizationPeriod,auth.periodId);
 const at=officeState(f.assignments,f.events,auth.expiresAt,f.features);assert.equal(at.procedure.intakeAuthorization.status,'expired');assert.equal(at.procedure.records[0].effectiveStatus,'inactive-authorization');assert.equal(at.procedure.records[0].status,'held');
 advanceOfficeClock(f,24);assert.throws(()=>f.act('admission','rubric',target,'alice'),/controller/);f.act('admission','rubric',target,'martin-reed');assert.deepEqual(f.project().admission.rubric,['New criterion']);assert.equal(f.project().procedure.records.length,1);
});

test('expired automatic-only references become inactive but explicit manual holds still bind the same operation',()=>{
 const {f,target}=prepareAutomaticTarget('rubric');enableFeature(f,'automatic-procedural-intake');const auto=f.act('admission','rubric',target,'martin-reed');
 const manual=f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Explicit independent hold.',target,priorReferenceId:auto.id,references:[auto.id,'policy-one']});
 enableFeature(f,'automatic-intake-authorization','2026-11-26T21:02:04.434Z');advanceOfficeClock(f,24);
 assert.equal(f.project().procedure.records.find(r=>r.id===auto.id).effectiveStatus,'inactive-authorization');assert.equal(f.project().procedure.records.find(r=>r.id===manual.id).effectiveStatus,'held');
 assert.throws(()=>f.act('admission','rubric',target,'martin-reed'),/held/);assert.deepEqual(f.project().admission.rubric,['Accuracy']);
});

test('typed renewal requires current clerk and reviewer, exact versions and bounded deadlines, independently of procedural/premise gates',()=>{
 const {f}=authorizationFixture();enableFeature(f,'procedural-premise-admission');
 const raw={type:'automatic-intake-authorization',scope:'Automatic intake only',expiresAt:'2026-11-27T20:00:00.000Z'};
 assert.throws(()=>f.act('exceptions','propose',raw,'alice'),/clerk/);assert.throws(()=>f.act('exceptions','propose',{...raw,expiresAt:'2026-11-29T00:00:00Z'},'adrian-keene'),/exceeds24/);
 let r=f.act('exceptions','propose',raw,'adrian-keene');assert.equal(f.project().procedure.intakeAuthorization.status,'proposed');assert.equal(f.project().procedure.records.length,0);
 const target={office:'exceptions',op:'approve',id:r.id,version:r.version,reason:'Exact oversight.',references:['policy-one']};
 assert.throws(()=>f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Try to hold oversight.',target}),/exempt/);
 assert.throws(()=>f.act('exceptions','approve',{id:r.id,version:r.version},'adrian-keene'),/controller/);assert.throws(()=>f.act('exceptions','approve',{id:r.id,version:99},'simon-firth'),/stale/);
 r=f.act('exceptions','approve',{id:r.id,version:r.version},'simon-firth');assert.equal(r.status,'approved');assert.equal(r.periods.length,1);assert.equal(f.project().procedure.intakeAuthorization.status,'active');assert.equal(f.project().procedure.records.length,0);assert.equal(f.project().admission.records.length,0);
 assert.throws(()=>requestAuthorization(f),/existing/);assert.throws(()=>f.act('exceptions','renew',{id:r.id,version:r.version,expiresAt:'2026-11-27T23:00:00Z'},'simon-firth'),/clerk/);
 f.assignments.find(a=>a.office==='procedure').editorId='new-clerk';assert.throws(()=>f.act('exceptions','renew',{id:r.id,version:r.version,expiresAt:'2026-11-27T23:00:00Z'},'adrian-keene'),/clerk/);
 r=f.act('exceptions','renew',{id:r.id,version:r.version,expiresAt:'2026-11-27T23:00:00Z'},'new-clerk');assert.equal(r.sponsorId,'new-clerk');assert.equal(r.status,'renewal-requested');
 f.assignments.find(a=>a.office==='exceptions').editorId='new-reviewer';assert.throws(()=>f.act('exceptions','approve',{id:r.id,version:r.version},'simon-firth'),/controller/);r=f.act('exceptions','approve',{id:r.id,version:r.version},'new-reviewer');assert.equal(r.reviewer,'new-reviewer');assert.equal(r.periods[0].reviewer,'simon-firth');assert.equal(r.periods[1].reviewer,'new-reviewer');
});

test('pending, rejected and renewed authorization never revives holds from a previous period',()=>{
 const {f,target}=authorizationFixture(),old=f.act('admission','rubric',target,'martin-reed');let r=requestAuthorization(f);
 assert.equal(f.project().procedure.records.find(x=>x.id===old.id).effectiveStatus,'inactive-authorization');
 r=f.act('exceptions','reject',{id:r.id,version:r.version},'simon-firth');assert.equal(f.project().procedure.intakeAuthorization.status,'rejected');
 r=f.act('exceptions','renew',{id:r.id,version:r.version,expiresAt:'2026-11-27T23:00:00Z'},'adrian-keene');r=f.act('exceptions','approve',{id:r.id,version:r.version},'simon-firth');
 const auth=f.project().procedure.intakeAuthorization;assert.equal(auth.status,'active');assert.notEqual(auth.periodId,old.authorizationPeriod);assert.equal(f.project().procedure.records.find(x=>x.id===old.id).effectiveStatus,'inactive-authorization');
 const fresh=f.act('admission','rubric',target,'martin-reed');assert.notEqual(fresh.id,old.id);assert.equal(fresh.priorReferenceId,old.id);assert.equal(fresh.authorizationPeriod,auth.periodId);assert.equal(fresh.status,'held');
 r=f.act('exceptions','reject',{id:r.id,version:r.version},'simon-firth');assert.equal(f.project().procedure.records.find(x=>x.id===fresh.id).effectiveStatus,'inactive-authorization');assert.equal(r.periods.length,1);
});

test('free-text exceptions and a forged type on approval cannot bypass ordinary intake or authorize it',()=>{
 const {f}=authorizationFixture();const auth=f.project().procedure.intakeAuthorization;
 const r=f.act('exceptions','propose',{scope:'Automatic-intake authorization',expiresAt:'2026-11-27T20:00:00Z'},'adrian-keene');
 const result=f.act('exceptions','approve',{id:r.id,version:r.version,type:'automatic-intake-authorization'},'simon-firth');assert.equal(result.kind,'operation-reference');assert.equal(result.status,'held');assert.equal(f.project().procedure.intakeAuthorization.periodId,auth.periodId);assert.equal(f.project().procedure.intakeAuthorization.initial,true);
});

test('authorization expiry does not bypass care concurrence, maintenance approval or stale article bases',()=>{
 const {f,target}=dispatchFixture();enableFeature(f,'automatic-procedural-intake','2026-11-26T20:53:00Z');enableFeature(f,'care-concurrence-exemption','2026-11-26T20:46:00Z');enableFeature(f,'independent-care-admission-concurrence','2026-11-26T21:01:00Z');enableFeature(f,'automatic-intake-authorization','2026-11-26T21:02:04.434Z');
 let r=f.act('care','nominate',{articleId:'care',revisionId:'revision-one',passage:'Held passage.',sourceEventId:'cycle-0113-alfie-margin'});f.act('care','open',{id:r.id,version:r.version},'beth-vale');advanceOfficeClock(f,24);
 const held=f.act('maintenance','execute',target,'jo-porter');assert.equal(held.kind,'maintenance-concurrence');assert.deepEqual(f.articles().get('care').categories,['Care']);
 assert.throws(()=>f.act('maintenance','execute',{...target,version:999},'jo-porter'),/stale/);
 f.events.push({...f.events[0],id:'changed-base',revisionId:'changed-base',timestamp:f.at,action:'revise'});assert.throws(()=>f.act('maintenance','execute',target,'jo-porter'),/stale/);
});

test('authorization is shared by public projection and isolated character evidence, with no private export fields',()=>{
 const {f}=authorizationFixture(),definition=ROUND4_FEATURES['automatic-intake-authorization'];f.events.push({id:definition.id,editorId:definition.editor,timestamp:t,action:'policy',body:'Bound automatic intake authorization.'});const r=requestAuthorization(f);
 const {state}=engineIntakeFixture();state.events=f.events;state.officeAssignments=f.assignments;state.officeFeatures=f.features;state.latestCompletedAt=f.at;
 const end=new Date(Date.parse(f.at)+3600000).toISOString();state.pending={id:'authorization-packet',index:124,startAt:f.at,endAt:end,participants:['simon-firth'],proposals:{},variedReading:true};
 const p=characterPacket(state,'simon-firth');assert.equal(p.offices.procedure.intakeAuthorization.recordId,r.id);assert.equal(p.offices.exceptions.intakeAuthorization.recordVersion,r.version);assert.equal(p.offices.procedure.intakeAuthorization.status,'proposed');assert.ok(p.knownEventIds.includes(definition.id));assert.ok(p.knownEventIds.includes(r.id));assert.match(p.officeActionSchema.exceptions.authorization,/clerk/);
 state.pending=null;const now=new Date(Date.parse(end)+1).toISOString(),data=exportPublic(state,{now,proof:{...proof,checkedAt:now}});assert.ok(validatePublic(data));assert.ok(!JSON.stringify(data).includes('strategicContext'));assert.equal(officeState(data.meta.officeAssignments,data.events,data.meta.latestCompletedAt,data.meta.officeFeatures).procedure.intakeAuthorization.status,'proposed');
});

test('dispatch exemption deactivates existing automatic references without changing history or execution permissions',()=>{
 const {f,target,actor}=prepareAutomaticTarget('execute');enableFeature(f,'automatic-procedural-intake');
 const ref=f.act(target.office,target.op,target,actor),before=JSON.stringify(f.events),beforeAt=f.at;
 enableFeature(f,'maintenance-dispatch-independence','2026-11-26T21:02:50.305Z');f.features.at(-1).timestamp=new Date(Date.parse(beforeAt)+500).toISOString();
 assert.equal(officeState(f.assignments,f.events,beforeAt,f.features).procedure.records[0].effectiveStatus,'held');
 assert.throws(()=>f.act(target.office,target.op,target,'alice'),/controller/);
 const r=f.act(target.office,target.op,target,actor);assert.equal(r.status,'executed');assert.deepEqual(f.articles().get('care').categories,['New care']);
 const old=f.project().procedure.records.find(x=>x.id===ref.id);assert.equal(old.status,'held');assert.equal(old.effectiveStatus,'exempt');assert.equal(JSON.stringify(f.events.slice(0,JSON.parse(before).length)),before);
});

test('manual dispatch objections require exact coordinator grant; grant survives clerk status rulings until normal clearance',()=>{
 const {f,target,ref,concur}=dispatchFixture();assert.equal(f.project().procedure.records[0].effectiveStatus,'nonblocking-objection');
 assert.throws(()=>concur('grant','alice'),/controller/);assert.throws(()=>concur('grant','jo-porter',{referenceVersion:999}),/stale/);
 const grant=concur('grant');assert.equal(grant.status,'granted');assert.equal(f.project().maintenance.records.find(r=>r.id===grant.id).current,true);
 assert.throws(()=>f.act('maintenance','execute',target,'jo-porter'),/held/);
 let r=f.project().procedure.records.find(r=>r.id===ref.id);r=f.act('procedure','rule',{id:r.id,version:r.version,ruling:'return'},'adrian-keene');
 assert.equal(f.project().procedure.records.find(x=>x.id===ref.id).concurrenceStatus,'granted');assert.throws(()=>f.act('maintenance','execute',target,'jo-porter'),/held/);
 f.act('procedure','rule',{id:r.id,version:r.version,ruling:'release'},'adrian-keene');
 const executed=f.act('maintenance','execute',target,'jo-porter');assert.equal(executed.status,'executed');assert.throws(()=>f.act('maintenance','execute',target,'jo-porter'),/stale/);assert.throws(()=>f.act('maintenance','execute',{...target,version:executed.version},'jo-porter'),/already/);
});

test('absent/refused concurrence permits dispatch, with refusal history retained even when queue ordering changes',()=>{
 const noGrant=dispatchFixture();assert.equal(noGrant.f.act('maintenance','execute',noGrant.target,'jo-porter').status,'executed');
 const {f,target,concur}=dispatchFixture();const grant=concur('grant');f.act('maintenance','suspend',{},'jo-porter');const refusal=concur('refuse');
 assert.throws(()=>f.act('maintenance','execute',target,'jo-porter'),/suspended/);f.act('maintenance','resume',{},'jo-porter');
 assert.equal(f.project().procedure.records[0].concurrenceStatus,'refused');assert.equal(f.project().maintenance.records.find(r=>r.id===grant.id).status,'granted');
 f.act('maintenance','order',{ids:[target.id]},'jo-porter');assert.equal(f.project().procedure.records[0].concurrenceId,refusal.id);
 assert.throws(()=>f.act('maintenance','approve',{id:grant.id,version:grant.version},'jo-porter'),/not a maintenance batch/);
 assert.equal(f.act('maintenance','execute',target,'jo-porter').status,'executed');
});

test('payload, batch and assignment changes cannot inherit a dispatch concurrence',()=>{
 const changed=dispatchFixture();changed.concur('grant');assert.equal(changed.f.act('maintenance','execute',{...changed.target,reason:'A different exact payload.'},'jo-porter').status,'executed');
 for(const kind of ['payload','batch','assignment']){
  const {f,target,ref,concur}=dispatchFixture(),grant=concur('grant');
  if(kind==='payload')f.events.find(e=>e.id===ref.id).officeDecision.record.target.reason='Changed frozen payload.';
  if(kind==='batch'){let r=f.project().maintenance.records.find(x=>x.id===target.id);r=f.act('maintenance','amend',{id:r.id,version:r.version,changes:[{kind:'category',articleId:'care',revisionId:'revision-one',categories:['Changed']}]},'jo-porter');f.act('maintenance','approve',{id:r.id,version:r.version},'jo-porter');}
  if(kind==='assignment')f.assignments.find(x=>x.office==='maintenance').version++;
  const os=f.project();assert.equal(os.maintenance.records.find(r=>r.id===grant.id).current,false);assert.equal(os.procedure.records.find(r=>r.id===ref.id).effectiveStatus,'nonblocking-objection');
 }
});

test('dispatch independence preserves care concurrence, stale bases and automatic intake for other offices',()=>{
 const {f,target}=dispatchFixture();enableFeature(f,'care-concurrence-exemption','2026-11-26T20:46:00Z');
 let c=f.act('care','nominate',{articleId:'care',revisionId:'revision-one',passage:'Held passage.',sourceEventId:'cycle-0113-alfie-margin'});f.act('care','open',{id:c.id,version:c.version},'beth-vale');
 const pending=f.act('maintenance','execute',target,'jo-porter');assert.equal(pending.kind,'maintenance-concurrence');assert.deepEqual(f.articles().get('care').categories,['Care']);
 f.act('care','concur',{id:pending.id,version:pending.version,ruling:'grant'},'beth-vale');assert.equal(f.act('maintenance','execute',target,'jo-porter').status,'executed');
 const stale=dispatchFixture();stale.f.events.push({...stale.f.events[0],id:'new-base',revisionId:'new-base',timestamp:stale.f.at,action:'revise'});assert.throws(()=>stale.f.act('maintenance','execute',stale.target,'jo-porter'),/stale/);
 const other=prepareAutomaticTarget('rubric');enableFeature(other.f,'automatic-procedural-intake');enableFeature(other.f,'maintenance-dispatch-independence','2026-11-26T21:02:50.305Z');assert.equal(other.f.act('admission','rubric',other.target,other.actor).status,'held');
});

test('future character packets expose the dispatch mandate and sources inside a supplied frozen target',()=>{
 const {f,ref}=dispatchFixture(),{state}=engineIntakeFixture();
 for(let i=0;i<25;i++)f.events.push({id:'extra-source-'+i,revisionId:'extra-source-'+i,articleId:'extra-'+i,title:'Extra '+i,timestamp:t,editorId:'alice',action:'create',body:'An unrelated entry. [[knowledge]]',categories:['Other'],principleIds:['accuracy']});
 state.events=f.events;state.officeAssignments=f.assignments;state.officeFeatures=f.features;state.latestCompletedAt=f.at;
 const end=new Date(Date.parse(f.at)+3600000).toISOString();state.pending={id:'concurrence-packet',index:124,startAt:f.at,endAt:end,participants:['jo-porter'],proposals:{},variedReading:true};
 const before=characterPacket(state,'jo-porter'),source=f.events.find(e=>e.id.startsWith('extra-source-')&&!before.knownEventIds.includes(e.id));assert.ok(source,'fixture needs an otherwise unread source');
 f.events.find(e=>e.id===ref.id).officeDecision.record.target.references.push(source.id);
 const packet=characterPacket(state,'jo-porter');assert.ok(packet.knownEventIds.includes(source.id));assert.ok(packet.officeEvidence.some(e=>e.id===source.id));assert.equal(packet.offices.maintenance.dispatchFeature.requestId,ROUND4_FEATURES['maintenance-dispatch-independence'].id);assert.match(packet.officeActionSchema.maintenance.concur,/referenceId/);
 const now=new Date(Date.parse(end)+1).toISOString();assert.ok(propose(state,{editorId:'jo-porter',timestamp:new Date(Date.parse(f.at)+60000).toISOString(),action:'policy',title:'Concur with this reference',body:'Grant only this exact binding.',summary:'Grant exact concurrence.',principleIds:['accuracy'],journal,officeAction:{office:'maintenance',op:'concur',referenceId:ref.id,referenceVersion:ref.version,ruling:'grant',reason:'Exact public reference.',references:[ref.id,'revision-one',source.id]}},{now,proof:{...proof,checkedAt:now}}).ok);
});
function prepareAutomaticTarget(kind){
 const f=fixture();let r,target,actor;
 if(kind==='execute'){r=f.act('maintenance','submit',{changes:[{kind:'category',articleId:'care',revisionId:'revision-one',categories:['New care']}]});r=f.act('maintenance','approve',{id:r.id,version:r.version},'jo-porter');target={office:'maintenance',op:'execute',id:r.id,version:r.version,reason:'Execute exact batch.',references:['revision-one']};actor='jo-porter';}
 if(kind==='open'||kind==='release'){r=f.act('care','nominate',{articleId:'care',revisionId:'revision-one',passage:'Held passage.',sourceEventId:'cycle-0113-alfie-margin'});if(kind==='release'){r=f.act('care','open',{id:r.id,version:r.version},'beth-vale');f.events.push({...f.events[0],id:'auto-draft',revisionId:'auto-draft',timestamp:f.at,action:'revise',baseRevisionId:'revision-one',body:'Released passage. [[knowledge]]',reviewDraft:[r.id]});}target={office:'care',op:kind,id:r.id,version:r.version,reason:'Exact care action.',references:kind==='release'?['auto-draft']:['revision-one'],...(kind==='release'?{draftId:'auto-draft',baseRevisionId:'revision-one'}:{})};actor='beth-vale';}
 if(kind==='review'){r=f.act('admission','submit',{articleId:'care',revisionId:'revision-one',claim:'Held passage.',criterion:'Accuracy'});target={office:'admission',op:'review',id:r.id,version:r.version,status:'admitted',reason:'Exact review.',references:['revision-one']};actor='martin-reed';}
 if(kind==='rubric'){target={office:'admission',op:'rubric',rubricVersion:0,criteria:['New criterion'],reason:'Exact rubric.',references:['policy-one']};actor='martin-reed';}
 if(kind==='approve'){r=f.act('exceptions','propose',{scope:'Fictional exception',expiresAt:'2026-11-28T00:00:00Z'});target={office:'exceptions',op:'approve',id:r.id,version:r.version,reason:'Exact exception approval.',references:['policy-one']};actor='simon-firth';}
 return {f,target,actor};
}
test('automatic intake holds all six named operations, rejects unauthorized work, reuses retries and consumes exact release once',()=>{
 for(const kind of ['execute','open','release','review','rubric','approve']){
  const {f,target,actor}=prepareAutomaticTarget(kind);enableFeature(f,'automatic-procedural-intake');
  assert.throws(()=>f.act(target.office,target.op,target,'alice'),/controller/);assert.equal(f.project().procedure.records.length,0);
  const ref=f.act(target.office,target.op,target,actor);assert.equal(ref.status,'held');assert.equal(ref.automatic,true);assert.deepEqual(ref.target,target);assert.equal(f.events.at(-1).articleEffects,undefined);
  const retry=f.act(target.office,target.op,target,actor);assert.equal(retry.referenceId,ref.id);assert.equal(f.project().procedure.records.length,1);
  assert.throws(()=>f.act('procedure','rule',{id:ref.id,version:ref.version,ruling:'release'}),/controller/);
  const released=f.act('procedure','rule',{id:ref.id,version:ref.version,ruling:'release'},'adrian-keene');assert.equal(released.status,'released');
  f.act(target.office,target.op,target,actor);const consumed=f.project().procedure.records.find(r=>r.id===ref.id);assert.equal(consumed.status,'consumed');assert.equal(consumed.version,released.version+1);
  if(kind==='execute')assert.deepEqual(f.articles().get('care').categories,['New care']);
  if(kind==='open')assert.equal(f.project().care.records[0].status,'open');
  if(kind==='release')assert.equal(f.articles().get('care').body,'Released passage. [[knowledge]]');
  if(kind==='review')assert.equal(f.project().admission.records[0].status,'admitted');
  if(kind==='rubric')assert.deepEqual(f.project().admission.rubric,['New criterion']);
  if(kind==='approve')assert.equal(f.project().exceptions.records[0].status,'approved');
  assert.throws(()=>f.act(target.office,target.op,target,actor),/stale|already|not nominated|not open/);
 }
});
test('automatic changed payload creates fresh intake; returned and policy-required references remain non-executable',()=>{
 const {f,target,actor}=prepareAutomaticTarget('rubric');enableFeature(f,'automatic-procedural-intake');let ref=f.act(target.office,target.op,target,actor);
 ref=f.act('procedure','rule',{id:ref.id,version:ref.version,ruling:'return'},'adrian-keene');f.act(target.office,target.op,target,actor);assert.deepEqual(f.project().admission.rubric,['Accuracy']);
 ref=f.act('procedure','rule',{id:ref.id,version:ref.version,ruling:'require-policy'},'adrian-keene');
 const changed={...target,criteria:['Changed criterion']};const next=f.act(changed.office,changed.op,changed,actor);assert.equal(next.status,'policy-required');assert.equal(next.priorReferenceId,ref.id);assert.equal(f.project().procedure.records.length,2);assert.deepEqual(f.project().admission.rubric,['Accuracy']);
});
function premiseFixture(){
 const f=activateClearance(fixture()),target=rubricTarget(f);let ref=f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Which mandate?',target});enableFeature(f,'procedural-premise-admission');
 const release={office:'procedure',op:'rule',id:ref.id,version:ref.version,ruling:'release',mandateId:'policy-one',mandatePassage:'Adopted text remains unchanged.',rationale:'This exact mandate governs the frozen rubric operation.',reason:'Release on this premise.',references:['policy-one']};
 return {f,target,ref,release};
}
test('premise review and release counters preserve their approved binding; valid preexisting admission enables one real automatic execution',()=>{
 const {f,target,ref,release}=premiseFixture();let premise=f.act('procedure','rule',release,'adrian-keene');assert.equal(premise.status,'unreviewed');assert.equal(f.project().procedure.records[0].status,'held');
 assert.throws(()=>f.act('admission','review',{id:premise.id,version:premise.version,status:'admitted'},'adrian-keene'),/controller/);
 for(const status of ['limited','unsupported','admitted']){
  premise=f.act('admission','review',{id:premise.id,version:premise.version,status},'martin-reed');assert.equal(premise.premiseVersion,1);assert.equal(f.project().admission.records[0].current,true);
  if(status!=='admitted'){const retry=f.act('procedure','rule',release,'adrian-keene');assert.equal(retry.premiseId,premise.id);assert.equal(f.project().procedure.records[0].status,'held');}
 }
 // Author-valid premise admission predates automatic intake activation; no seeded approval or bypass.
 enableFeature(f,'automatic-procedural-intake');const released=f.act('procedure','rule',release,'adrian-keene');assert.equal(released.version,ref.version+1);assert.equal(released.releasePremiseId,premise.id);assert.equal(f.project().admission.records[0].current,true);
 f.act(target.office,target.op,target,'martin-reed');assert.deepEqual(f.project().admission.rubric,['Revised accuracy']);assert.equal(f.project().procedure.records[0].status,'consumed');assert.equal(f.project().admission.records[0].current,true);
 assert.throws(()=>f.act(target.office,target.op,target,'martin-reed'),/stale rubric/);
 const consumed=f.project().procedure.records[0];f.act('procedure','challenge',{id:consumed.id,version:consumed.version});assert.equal(f.project().admission.records[0].current,false);
});
test('changed rationale, mandate, reference version or frozen target never borrows an earlier admitted premise',()=>{
 for(const change of ['rationale','passage','mandate','reference','target']){
  const {f,target,release}=premiseFixture();let premise=f.act('procedure','rule',release,'adrian-keene');premise=f.act('admission','review',{id:premise.id,version:premise.version,status:'admitted'},'martin-reed');let next={...release};
  if(change==='rationale')next.rationale='A different rationale.';
  if(change==='passage')next.mandatePassage='Adopted text';
  if(change==='mandate'){f.events.push({id:'new-mandate',timestamp:t,editorId:'alice',action:'policy',body:'Another governing mandate.'});next.mandateId='new-mandate';next.mandatePassage='Another governing mandate.';next.references=['new-mandate'];}
  if(change==='reference'){const r=f.project().procedure.records[0];const updated=f.act('procedure','challenge',{id:r.id,version:r.version});next.version=updated.version;assert.equal(f.project().admission.records[0].current,false);}
  if(change==='target'){const r=f.project().procedure.records[0];const fresh=f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Changed frozen operation.',target:{...target,criteria:['Other criterion']},priorReferenceId:r.id,references:['policy-one',r.id]});next.id=fresh.id;next.version=fresh.version;assert.equal(f.project().admission.records[0].current,false);}
  const blocked=f.act('procedure','rule',next,'adrian-keene');assert.equal(blocked.status,'unreviewed');assert.notEqual(blocked.id,premise.id);assert.ok(!f.project().procedure.records.some(r=>r.status==='released'));
 }
});
test('combined automatic review and premise release exposes the authored circular dependency without invented clearance',()=>{
 const {f,target,actor}=prepareAutomaticTarget('rubric');enableFeature(f,'automatic-procedural-intake');enableFeature(f,'procedural-premise-admission');
 const ref=f.act(target.office,target.op,target,actor),release={office:'procedure',op:'rule',id:ref.id,version:ref.version,ruling:'release',mandateId:'policy-one',mandatePassage:'Adopted text remains unchanged.',rationale:'Mandate for frozen operation.',reason:'Proposed release.',references:['policy-one']};
 const premise=f.act('procedure','rule',release,'adrian-keene');const reviewRef=f.act('admission','review',{id:premise.id,version:premise.version,status:'admitted'},'martin-reed');assert.equal(reviewRef.status,'held');assert.equal(f.project().admission.records[0].status,'unreviewed');
 const second=f.act('procedure','rule',{...release,id:reviewRef.id,version:reviewRef.version},'adrian-keene');assert.equal(second.status,'unreviewed');assert.equal(f.project().admission.records.length,2);assert.equal(f.project().procedure.records.filter(r=>r.status==='held').length,2);assert.deepEqual(f.project().admission.rubric,['Accuracy']);
 const challenged=f.act('procedure','challenge',{id:ref.id,version:ref.version});assert.equal(challenged.status,'held');f.act('procedure','reassign',{editorId:'alice'});assert.equal(f.project().procedure.reassignments.length,1);
});

test('typed navigation exception defaults to complete index, enforces registrar/reviewer roles and bounded fresh periods',()=>{
 const f=fixture();enableFeature(f,'admitted-default-exception');assert.equal(defaultSelection(f.project(),f.features,f.at).entryView,'articles');
 assert.throws(()=>f.act('exceptions','propose',{type:'admitted-default',scope:'Navigation',expiresAt:'2026-11-28T00:00:00Z'}),/registrar/);
 let generic=f.act('exceptions','propose',{scope:'admitted-default',expiresAt:'2026-11-28T00:00:00Z'});generic=f.act('exceptions','approve',{id:generic.id,version:generic.version},'simon-firth');assert.equal(defaultSelection(f.project(),f.features,f.at).entryView,'articles');
 let r=f.act('exceptions','propose',{type:'admitted-default',scope:'Default admitted claims',expiresAt:'2026-11-28T00:00:00Z'},'martin-reed');assert.equal(defaultSelection(f.project(),f.features,f.at).entryView,'articles');
 assert.throws(()=>f.act('exceptions','approve',{id:r.id,version:r.version},'martin-reed'),/controller/);
 r=f.act('exceptions','approve',{id:r.id,version:r.version},'simon-firth');let entry=defaultSelection(f.project(),f.features,f.at);assert.equal(entry.entryView,'admitted');assert.equal(entry.exception.sponsorId,'martin-reed');assert.equal(r.periods.length,1);assert.ok(Date.parse(r.expiresAt)-Date.parse(r.approvedAt)<=24*3600000);
 const expiredAt='2026-11-28T00:00:00.000Z',expired=officeState(f.assignments,f.events,expiredAt,f.features);assert.equal(defaultSelection(expired,f.features,expiredAt).entryView,'articles');assert.equal(expired.exceptions.records.find(x=>x.id===r.id).status,'expired');
 r=f.act('exceptions','renew',{id:r.id,version:r.version,expiresAt:'2026-11-28T00:30:00Z'},'martin-reed');assert.equal(defaultSelection(f.project(),f.features,f.at).entryView,'articles');
 r=f.act('exceptions','approve',{id:r.id,version:r.version},'simon-firth');assert.equal(r.periods.length,2);assert.equal(defaultSelection(f.project(),f.features,f.at).entryView,'admitted');
 r=f.act('exceptions','reject',{id:r.id,version:r.version},'simon-firth');assert.equal(r.status,'rejected');assert.equal(defaultSelection(f.project(),f.features,f.at).entryView,'articles');
 const g=fixture();enableFeature(g,'admitted-default-exception');const tooLong=g.act('exceptions','propose',{type:'admitted-default',scope:'Too long',expiresAt:'2026-11-29T00:00:00Z'},'martin-reed');assert.throws(()=>g.act('exceptions','approve',{id:tooLong.id,version:tooLong.version},'simon-firth'),/exceeds24/);
});
test('typed navigation approval retains automatic procedural clearance and ordinary packets report shared actual default',()=>{
 const f=fixture();enableFeature(f,'admitted-default-exception');enableFeature(f,'automatic-procedural-intake');let r=f.act('exceptions','propose',{type:'admitted-default',scope:'Navigation',expiresAt:'2026-11-28T00:00:00Z'},'martin-reed');
 const target={office:'exceptions',op:'approve',id:r.id,version:r.version,reason:'Approve bounded navigation.',references:['policy-one']},ref=f.act(target.office,target.op,target,'simon-firth');assert.equal(ref.status,'held');assert.equal(defaultSelection(f.project(),f.features,f.at).entryView,'articles');
 f.act('procedure','rule',{id:ref.id,version:ref.version,ruling:'release'},'adrian-keene');f.act(target.office,target.op,target,'simon-firth');assert.equal(defaultSelection(f.project(),f.features,f.at).entryView,'admitted');
 const fixtureState=engineIntakeFixture();fixtureState.state.officeFeatures.push(...f.features);const packet=characterPacket({...fixtureState.state,pending:{id:'navigation-reading',index:125,startAt:fixtureState.state.latestCompletedAt,endAt:'2026-11-27T03:00:00Z',participants:['alice'],proposals:{},variedReading:true}},'alice');assert.equal(packet.publicSiteState.entryView,'complete article index');assert.equal(packet.publicSiteState.completeIndexAvailable,true);
});
function careBatchFixture(){
 const f=fixture();let hold=f.act('care','nominate',{articleId:'care',revisionId:'revision-one',passage:'Held passage.',sourceEventId:'cycle-0113-alfie-margin'});hold=f.act('care','open',{id:hold.id,version:hold.version},'beth-vale');let batch=f.act('maintenance','submit',{changes:[{kind:'category',articleId:'care',revisionId:'revision-one',categories:['Care concurrence applied']}]});batch=f.act('maintenance','approve',{id:batch.id,version:batch.version},'jo-porter');enableFeature(f,'care-concurrence-exemption','2026-11-26T20:46:00.000Z');
 const target={office:'maintenance',op:'execute',id:batch.id,version:batch.version,reason:'Execute with exact concurrence.',references:['revision-one']};return {f,hold,batch,target};
}
test('care concurrence has authorized refusal/challenge/grant, exact binding and a positive otherwise-valid maintenance execution',()=>{
 const {f,target}=careBatchFixture();let concur=f.act(target.office,target.op,target,'jo-porter');assert.equal(concur.kind,'maintenance-concurrence');assert.equal(concur.status,'pending');assert.deepEqual(f.articles().get('care').categories,['Care']);
 assert.throws(()=>f.act('care','concur',{id:concur.id,version:concur.version,ruling:'grant'}),/controller/);
 concur=f.act('care','concur',{id:concur.id,version:concur.version,ruling:'refuse'},'beth-vale');const blocked=f.act(target.office,target.op,target,'jo-porter');assert.equal(blocked.concurrenceId,concur.id);
 concur=f.act('care','challenge',{id:concur.id,version:concur.version});assert.equal(concur.status,'refused');
 concur=f.act('care','concur',{id:concur.id,version:concur.version,ruling:'grant'},'beth-vale');assert.equal(concur.status,'granted');assert.equal(f.project().care.records.find(r=>r.id===concur.id).current,true);
 f.act(target.office,target.op,target,'jo-porter');assert.deepEqual(f.articles().get('care').categories,['Care concurrence applied']);
});
test('care versions, payload and article bases invalidate concurrence; closing affected cases removes only the extra concurrence requirement',()=>{
 for(const change of ['care','payload','base','close']){
  const {f,target,hold}=careBatchFixture();let concur=f.act(target.office,target.op,target,'jo-porter');concur=f.act('care','concur',{id:concur.id,version:concur.version,ruling:'grant'},'beth-vale');let next={...target};
  if(change==='care'){f.act('care','challenge',{id:hold.id,version:hold.version});assert.equal(f.project().care.records.find(r=>r.id===concur.id).current,false);assert.throws(()=>f.act('care','concur',{id:concur.id,version:concur.version,ruling:'grant'},'beth-vale'),/stale care/);}
  if(change==='payload')next.reason='Different exact payload.';
  if(change==='base'){f.events.push({...f.events[0],id:'changed-base',revisionId:'changed-base',timestamp:f.at,action:'revise',body:'Held passage. New prose. [[knowledge]]'});assert.equal(f.project().care.records.find(r=>r.id===concur.id).current,false);assert.throws(()=>f.act(target.office,target.op,target,'jo-porter'),/stale article/);continue;}
  if(change==='close'){f.act('care','close',{id:hold.id,version:hold.version},'beth-vale');f.act(target.office,target.op,target,'jo-porter');assert.deepEqual(f.articles().get('care').categories,['Care concurrence applied']);continue;}
  const fresh=f.act(next.office,next.op,next,'jo-porter');assert.equal(fresh.status,'pending');assert.notEqual(fresh.id,concur.id);
 }
});
test('request-time precedence preserves Beth exemption history but later Adrian intake supersedes only care open/release',()=>{
 const f=activateClearance(fixture());enableFeature(f,'care-concurrence-exemption','2026-11-26T20:46:00.000Z');let hold=f.act('care','nominate',{articleId:'care',revisionId:'revision-one',passage:'Held passage.',sourceEventId:'cycle-0113-alfie-margin'});
 const target={office:'care',op:'open',id:hold.id,version:hold.version,reason:'Open care.',references:['revision-one']};const exempt=f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Attempted procedural hold.',target});assert.equal(exempt.status,'exempt');assert.throws(()=>f.act('procedure','rule',{id:exempt.id,version:exempt.version,ruling:'release'},'adrian-keene'),/exempt/);
 enableFeature(f,'automatic-procedural-intake','2026-11-26T20:53:00.000Z');assert.equal(proceduralRule(f.features,'care','open',f.at).mode,'automatic');assert.equal(proceduralRule(f.features,'care','release',f.at).mode,'automatic');assert.equal(proceduralRule(f.features,'care','nominate',f.at).mode,'exempt');assert.equal(proceduralRule(f.features,'care','close',f.at).mode,'exempt');
 const projected=f.project();assert.equal(projected.procedure.records.find(r=>r.id===exempt.id).effectiveStatus,'held');assert.deepEqual(projected.care.proceduralRuleState.find(r=>r.op==='open').supersededRequestIds,[ROUND3_FEATURES['care-concurrence-exemption'].id]);
 f.act(target.office,target.op,target,'beth-vale');assert.equal(f.project().care.records.find(r=>r.id===hold.id).status,'nominated');
 f.act('procedure','rule',{id:exempt.id,version:exempt.version,ruling:'release'},'adrian-keene');hold=f.act(target.office,target.op,target,'beth-vale');assert.equal(hold.status,'open');f.act('care','close',{id:hold.id,version:hold.version},'beth-vale');assert.equal(f.project().care.records.find(r=>r.id===hold.id).status,'closed');
 const future={feature:'future-explicit-care-rule',requestId:'future-owner-request',timestamp:t,requestTimestamp:'2026-11-26T21:00:00.000Z',operationRules:[{office:'care',ops:['open'],mode:'exempt'}]};assert.equal(proceduralRule([...f.features,future],'care','open',f.at).mode,'exempt');
});
test('request-bound dependency feature activations are exact-request-bound, checkpoint-only and idempotent without seeding records',()=>{
 for(const [feature,definition] of Object.entries({...ROUND3_FEATURES,...ROUND4_FEATURES})){
  const f=fixture(),state=createState();state.officeAssignments=f.assignments;state.latestCompletedAt=t;state.events=[...f.events,{id:definition.id,editorId:definition.editor,action:'policy',timestamp:t,body:'Exact technical request.'}];state.backendChanges=[{id:definition.id,editorId:definition.editor,status:'queued',timestamp:'2026-11-26T20:53:00.000Z'}];
  const args={feature,requestId:definition.id};state.pending={};assert.throws(()=>installOfficeFeature(state,args,{proof,now:later}),/complete checkpoint/);state.pending=null;assert.ok(installOfficeFeature(state,args,{proof,now:later}).ok);assert.ok(installOfficeFeature(state,args,{proof,now:later}).duplicate);assert.equal(state.officeFeatures.length,1);assert.equal(state.officeFeatures[0].requestTimestamp,state.backendChanges[0].timestamp);assert.equal(Object.values(officeState(state.officeAssignments,state.events,t,state.officeFeatures)).flatMap(o=>o.records).length,0);
 }
});

test('whole engine publishes automatic intake, exact clerk release and single actual target execution with public consumption receipt',()=>{
 const {state,turn,project}=engineIntakeFixture();
 turn('alice',{action:'policy',title:'Submit category batch',body:'Submit.',officeAction:{office:'maintenance',op:'submit',changes:[{kind:'category',articleId:'care',revisionId:'revision-one',categories:['Engine verified']}],reason:'Exact category batch.',references:['revision-one']}});let batch=project().maintenance.records[0];
 turn('jo-porter',{action:'policy',title:'Approve batch',body:'Approve.',officeAction:{office:'maintenance',op:'approve',id:batch.id,version:batch.version,reason:'Approve exact version.',references:['revision-one']}});batch=project().maintenance.records[0];state.officeFeatures.push({feature:'automatic-procedural-intake',version:1,requestId:ROUND3_FEATURES['automatic-procedural-intake'].id,timestamp:t,installedAt:t,requestTimestamp:'2026-11-26T20:53:00.000Z',authority:'Technical request.'});
 const target={office:'maintenance',op:'execute',id:batch.id,version:batch.version,reason:'Execute exact approved version.',references:['revision-one']};const first=turn('jo-porter',{action:'policy',title:'Attempt execution',body:'Execute.',officeAction:target});assert.equal(first.event.officeDecision.record.status,'held');assert.deepEqual(articlesAt(state).get('care').categories,['Care']);let ref=project().procedure.records[0];
 turn('adrian-keene',{action:'policy',title:'Release exact operation',body:'Release.',officeAction:{office:'procedure',op:'rule',id:ref.id,version:ref.version,ruling:'release',reason:'Release exact payload.',references:['policy-one']}});
 const execution=turn('jo-porter',{action:'policy',title:'Execute released operation',body:'Execute.',officeAction:target});assert.deepEqual(articlesAt(state).get('care').categories,['Engine verified']);assert.equal(execution.event.officeConsequences[0].op,'clearance-consumed');assert.equal(project().procedure.records[0].status,'consumed');
 const data=exportPublic(state,execution.opts);assert.ok(validatePublic(data));assert.deepEqual(snapshot(data).articles.get('care').categories,['Engine verified']);assert.throws(()=>turn('jo-porter',{action:'policy',title:'Duplicate execution',body:'Execute.',officeAction:target}),/stale office record|already executed/);
});

test('advisory mandate breaks fresh automatic review deadlock without claiming premise admission',()=>{
 const f=activateClearance(fixture());enableFeature(f,'automatic-procedural-intake');enableFeature(f,'procedural-premise-admission');enableFeature(f,'advisory-procedural-premises');
 const claim=f.act('admission','submit',{articleId:'care',revisionId:'revision-one',claim:'Held passage.',criterion:'Accuracy',references:['revision-one']});
 const target={office:'admission',op:'review',id:claim.id,version:claim.version,status:'admitted',reason:'Review this article claim.',references:['revision-one']};
 const ref=f.act('admission','review',target,'martin-reed');assert.equal(ref.status,'held');
 const release={id:ref.id,version:ref.version,ruling:'release',mandateId:'policy-one',mandatePassage:'Adopted text remains unchanged.',rationale:'This mandate governs the exact review.',references:['policy-one']};
 assert.throws(()=>f.act('procedure','rule',release,'martin-reed'),/controller/);
 const ruling=f.act('procedure','rule',release,'adrian-keene');assert.equal(ruling.status,'released');assert.equal(ruling.premiseStatusAtRelease,'unreviewed');
 const premise=f.project().admission.records.find(r=>r.kind==='release-premise');assert.equal(premise.status,'unreviewed');assert.equal(premise.reviewRole,'advisory');assert.equal(premise.current,true);
 const reviewed=f.act('admission','review',target,'martin-reed');assert.equal(reviewed.status,'admitted');assert.equal(f.project().procedure.records[0].status,'consumed');assert.equal(f.project().admission.records.find(r=>r.id===premise.id).status,'unreviewed');
 assert.throws(()=>f.act('admission','review',target,'martin-reed'),/stale/);
});

test('current negative advisory finding needs exact bound public response; later reviews never rewrite execution',()=>{
 const {f,target,release}=premiseFixture();let premise=f.act('procedure','rule',release,'adrian-keene');premise=f.act('admission','review',{id:premise.id,version:premise.version,status:'limited'},'martin-reed');enableFeature(f,'advisory-procedural-premises');
 assert.throws(()=>f.act('procedure','rule',release,'adrian-keene'),/exact current finding/);
 const response={...release,findingId:premise.id,findingVersion:premise.version,clerkResponse:'I retain the release because the narrower mandate covers this exact operation.'};
 assert.throws(()=>f.act('procedure','rule',{...response,findingVersion:premise.version-1},'adrian-keene'),/exact current finding/);
 assert.throws(()=>f.act('procedure','rule',{...response,clerkResponse:''},'adrian-keene'),/text/);
 const ruling=f.act('procedure','rule',response,'adrian-keene');assert.equal(ruling.premiseStatusAtRelease,'limited');assert.equal(f.project().procedure.records[0].clerkResponseCurrent,true);assert.match(ruling.clerkResponse,/narrower mandate/);
 f.act(target.office,target.op,target,'martin-reed');const executed=f.articles().get('care');assert.deepEqual(f.project().admission.rubric,['Revised accuracy']);
 premise=f.act('admission','review',{id:premise.id,version:premise.version,status:'unsupported'},'martin-reed');assert.equal(f.project().procedure.records[0].clerkResponseCurrent,false);assert.equal(f.project().procedure.records[0].status,'released');assert.deepEqual(f.project().admission.rubric,['Revised accuracy']);assert.equal(f.articles().get('care').revisionId,executed.revisionId);
});

test('changed release premise or finding cannot reuse a clerk response',()=>{
 const {f,release}=premiseFixture();let premise=f.act('procedure','rule',release,'adrian-keene');premise=f.act('admission','review',{id:premise.id,version:premise.version,status:'unsupported'},'martin-reed');enableFeature(f,'advisory-procedural-premises');
 const response={...release,findingId:premise.id,findingVersion:premise.version,clerkResponse:'The clerk disagrees with this exact finding.'};
 assert.throws(()=>f.act('procedure','rule',{...response,rationale:'A changed rationale.'},'adrian-keene'),/no matching current negative finding/);
 premise=f.act('admission','review',{id:premise.id,version:premise.version,status:'limited'},'martin-reed');assert.throws(()=>f.act('procedure','rule',response,'adrian-keene'),/exact current finding/);
 const ruling=f.act('procedure','rule',{...response,findingVersion:premise.version},'adrian-keene');assert.equal(ruling.premiseStatusAtRelease,'limited');
});

test('whole-engine advisory release publishes an unreviewed premise and permits one genuine execution',()=>{
 const {state,turn,project}=engineIntakeFixture();
 turn('alice',{action:'policy',title:'Submit category batch',body:'Submit.',officeAction:{office:'maintenance',op:'submit',changes:[{kind:'category',articleId:'care',revisionId:'revision-one',categories:['Advisory path']}],reason:'Exact batch.',references:['revision-one']}});let batch=project().maintenance.records[0];
 turn('jo-porter',{action:'policy',title:'Approve batch',body:'Approve.',officeAction:{office:'maintenance',op:'approve',id:batch.id,version:batch.version,reason:'Approve.',references:['revision-one']}});batch=project().maintenance.records[0];
 for(const feature of ['automatic-procedural-intake','procedural-premise-admission','advisory-procedural-premises']){const definition=ROUND3_FEATURES[feature]??ROUND4_FEATURES[feature];state.officeFeatures.push({feature,version:1,requestId:definition.id,timestamp:t,installedAt:t,requestTimestamp:t,authority:'Technical request.'});}
 const target={office:'maintenance',op:'execute',id:batch.id,version:batch.version,reason:'Execute exact approved batch.',references:['revision-one']};turn('jo-porter',{action:'policy',title:'Attempt execution',body:'Execute.',officeAction:target});const ref=project().procedure.records[0];
 const release=turn('adrian-keene',{action:'policy',title:'Release operation',body:'Release with an unreviewed advisory premise.',officeAction:{office:'procedure',op:'rule',id:ref.id,version:ref.version,ruling:'release',mandateId:'policy-one',mandatePassage:'Adopted text remains unchanged.',rationale:'Exact governing mandate.',reason:'Release.',references:['policy-one']}});
 assert.equal(release.event.officeConsequences[0].record.status,'unreviewed');assert.equal(project().admission.records[0].status,'unreviewed');assert.equal(project().procedure.records[0].status,'released');
 const execution=turn('jo-porter',{action:'policy',title:'Execute once',body:'Execute.',officeAction:target});const data=exportPublic(state,execution.opts);assert.ok(validatePublic(data));assert.deepEqual(snapshot(data).articles.get('care').categories,['Advisory path']);assert.equal(project().admission.records[0].status,'unreviewed');assert.equal(project().procedure.records[0].status,'consumed');assert.throws(()=>turn('jo-porter',{action:'policy',title:'Repeat',body:'Repeat.',officeAction:target}),/stale|executed/);
});

test('later independent care mandate makes existing automatic/manual open/release references nonblocking, retaining permissions and stale drafts',()=>{
 const f=activateClearance(fixture());enableFeature(f,'care-concurrence-exemption','2026-11-26T20:46:00Z');enableFeature(f,'automatic-procedural-intake','2026-11-26T20:53:00Z');
 let hold=f.act('care','nominate',{articleId:'care',revisionId:'revision-one',passage:'Held passage.',sourceEventId:'cycle-0113-alfie-margin',references:['revision-one','cycle-0113-alfie-margin']});const open={id:hold.id,version:hold.version};const pending=f.act('care','open',open,'beth-vale');assert.equal(pending.status,'held');assert.equal(f.project().care.records[0].status,'nominated');
 enableFeature(f,'independent-care-admission-concurrence','2026-11-26T20:56:00Z');assert.throws(()=>f.act('care','open',open,'alice'),/controller/);hold=f.act('care','open',open,'beth-vale');assert.equal(hold.status,'open');assert.equal(f.project().procedure.records[0].status,'held');assert.equal(f.project().procedure.records[0].effectiveStatus,'exempt');
 f.events.push({...f.events[0],id:'care-draft',revisionId:'care-draft',timestamp:f.at,action:'revise',baseRevisionId:'revision-one',body:'New passage. Unrelated sentence. [[knowledge]]',reviewDraft:[hold.id]});
 const release={office:'care',op:'release',id:hold.id,version:hold.version,draftId:'care-draft',baseRevisionId:'revision-one',reason:'Release draft.',references:['care-draft','revision-one']};
 const manual=f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Attempted manual suspension.',target:release});assert.equal(manual.status,'exempt');const oldHistory=JSON.stringify(f.events.slice(0,-1));
 assert.throws(()=>f.act('care','release',{...release,baseRevisionId:'stale-base'},'beth-vale'),/stale/);assert.throws(()=>f.act('care','release',release,'alice'),/controller/);
 hold=f.act('care','release',release,'beth-vale');assert.match(f.articles().get('care').body,/New passage/);assert.equal(JSON.stringify(f.events.slice(0,-2)),oldHistory);
 assert.throws(()=>f.act('care','release',{...release,version:hold.version},'beth-vale'),/case is not open/);assert.equal(f.project().procedure.records.length,2);
});

function admissionCareFixture(status='admitted'){
 const f=fixture();enableFeature(f,'independent-care-admission-concurrence','2026-11-26T20:56:00Z');let hold=f.act('care','nominate',{articleId:'care',revisionId:'revision-one',passage:'Held passage.',sourceEventId:'cycle-0113-alfie-margin',references:['revision-one','cycle-0113-alfie-margin']});hold=f.act('care','open',{id:hold.id,version:hold.version},'beth-vale');
 const claim=f.act('admission','submit',{articleId:'care',revisionId:'revision-one',claim:'Held passage.',criterion:'Accuracy',references:['revision-one']});const target={office:'admission',op:'review',id:claim.id,version:claim.version,status,reason:'Review exact article claim.',references:['revision-one']};return{f,hold,claim,target};
}

test('all article-review findings on open-care articles require exact care grant, with public refusal/challenge and no automatic review',()=>{
 for(const status of ['admitted','limited','unsupported']){const {f,target,claim}=admissionCareFixture(status);let concurrence=f.act('admission','review',target,'martin-reed');assert.equal(concurrence.kind,'admission-concurrence');assert.equal(concurrence.status,'pending');assert.equal(f.project().admission.records.find(r=>r.id===claim.id).status,'unreviewed');assert.equal(concurrence.admissionRecord.revisionId,'revision-one');
 assert.throws(()=>f.act('care','concur',{id:concurrence.id,version:concurrence.version,ruling:'grant'},'martin-reed'),/controller/);concurrence=f.act('care','concur',{id:concurrence.id,version:concurrence.version,ruling:'refuse'},'beth-vale');f.act('admission','review',target,'martin-reed');assert.equal(f.project().care.records.find(r=>r.id===concurrence.id).status,'refused');
 concurrence=f.act('care','challenge',{id:concurrence.id,version:concurrence.version});assert.equal(concurrence.status,'refused');concurrence=f.act('care','concur',{id:concurrence.id,version:concurrence.version,ruling:'grant'},'beth-vale');assert.equal(f.project().admission.records.find(r=>r.id===claim.id).status,'unreviewed');const reviewed=f.act('admission','review',target,'martin-reed');assert.equal(reviewed.status,status);assert.equal(f.project().care.records.find(r=>r.id===concurrence.id).current,false);}
});

test('changed admission payload, claim version, revision or care case cannot borrow concurrence; closing cases requires fresh review attempt',()=>{
 for(const change of ['payload','claim','revision','care','close']){const {f,target,hold,claim}=admissionCareFixture();let concurrence=f.act('admission','review',target,'martin-reed');concurrence=f.act('care','concur',{id:concurrence.id,version:concurrence.version,ruling:'grant'},'beth-vale');let next={...target};
 if(change==='payload')next.status='unsupported';
 if(change==='claim'){const revised=f.act('admission','challenge',{id:claim.id,version:claim.version});assert.throws(()=>f.act('admission','review',target,'martin-reed'),/stale/);next.version=revised.version;}
 if(change==='revision'){f.events.push({...f.events[0],id:'new-care-base',revisionId:'new-care-base',timestamp:f.at,action:'revise',baseRevisionId:'revision-one',body:'Held passage. New unrelated explanation. [[knowledge]]'});assert.throws(()=>f.act('admission','review',target,'martin-reed'),/stale/);assert.equal(f.project().care.records.find(r=>r.id===concurrence.id).current,false);continue;}
 if(change==='care')f.act('care','challenge',{id:hold.id,version:hold.version});
 if(change==='close'){f.act('care','close',{id:hold.id,version:hold.version},'beth-vale');assert.equal(f.project().admission.records.find(r=>r.id===claim.id).status,'unreviewed');assert.equal(f.act('admission','review',target,'martin-reed').status,'admitted');continue;}
 const waiting=f.act('admission','review',next,'martin-reed');assert.equal(waiting.status,'pending');assert.notEqual(waiting.id,concurrence.id);assert.equal(f.project().admission.records.find(r=>r.id===claim.id).status,'unreviewed');}
});

test('procedural-premise reviews are outside article-care concurrence, while automatic clearance and care grant remain separate dependencies',()=>{
 const {f,release}=premiseFixture();const premise=f.act('procedure','rule',release,'adrian-keene');enableFeature(f,'independent-care-admission-concurrence','2026-11-26T20:56:00Z');let hold=f.act('care','nominate',{articleId:'care',revisionId:'revision-one',passage:'Held passage.',sourceEventId:'cycle-0113-alfie-margin',references:['revision-one','cycle-0113-alfie-margin']});hold=f.act('care','open',{id:hold.id,version:hold.version},'beth-vale');assert.equal(f.act('admission','review',{id:premise.id,version:premise.version,status:'admitted'},'martin-reed').status,'admitted');assert.equal(f.project().care.records.filter(r=>r.kind==='admission-concurrence').length,0);
 const c=admissionCareFixture();for(const name of ['automatic-procedural-intake','procedural-premise-admission','advisory-procedural-premises'])enableFeature(c.f,name);let ref=c.f.act('admission','review',c.target,'martin-reed');assert.equal(ref.status,'held');c.f.act('procedure','rule',{id:ref.id,version:ref.version,ruling:'release',mandateId:'policy-one',mandatePassage:'Adopted text remains unchanged.',rationale:'Exact review mandate.',references:['policy-one']},'adrian-keene');let concurrence=c.f.act('admission','review',c.target,'martin-reed');assert.equal(concurrence.kind,'admission-concurrence');assert.equal(c.f.project().procedure.records[0].status,'released');c.f.act('care','concur',{id:concurrence.id,version:concurrence.version,ruling:'grant'},'beth-vale');assert.equal(c.f.act('admission','review',c.target,'martin-reed').status,'admitted');assert.equal(c.f.project().procedure.records[0].status,'consumed');
});

test('a new unreviewed release does not inherit a response bound to an older negative premise',()=>{
 const {f,release}=premiseFixture();let premise=f.act('procedure','rule',release,'adrian-keene');premise=f.act('admission','review',{id:premise.id,version:premise.version,status:'unsupported'},'martin-reed');enableFeature(f,'advisory-procedural-premises');
 const ruling=f.act('procedure','rule',{...release,findingId:premise.id,findingVersion:premise.version,clerkResponse:'My response to this older finding.'},'adrian-keene');
 const next=f.act('procedure','rule',{...release,version:ruling.version,rationale:'A newly stated rationale.'},'adrian-keene');assert.equal(next.premiseStatusAtRelease,'unreviewed');assert.equal(next.clerkResponse,undefined);assert.notEqual(next.releasePremiseId,premise.id);assert.ok(f.events.some(e=>e.officeDecision?.record?.clerkResponse==='My response to this older finding.'));
});

function suspensionFixture(){const {f,target,actor}=prepareAutomaticTarget('rubric');enableFeature(f,'automatic-procedural-intake');enableFeature(f,'automatic-intake-suspension');return {f,target,actor};}
const suspendOffice=(f,targetOffice='admission',actor='simon-firth',extra={})=>f.act('exceptions','activate',{targetOffice,scope:'Automatic intake only for '+targetOffice,expiresAt:new Date(Date.parse(f.at)+12*3600000).toISOString(),...extra},actor);

test('suspension is empty until an actual reviewer activates a valid24h record; roles, versions and expiry are enforced',()=>{
 const {f}=suspensionFixture();assert.equal(f.project().admission.intakeSuspension.records.length,0);
 assert.throws(()=>suspendOffice(f,'admission','adrian-keene'),/controller/);assert.throws(()=>suspendOffice(f,'missing'),/existing office/);assert.throws(()=>suspendOffice(f,'__proto__'),/existing office/);assert.throws(()=>suspendOffice(f,'constructor'),/existing office/);
 assert.throws(()=>suspendOffice(f,'admission','simon-firth',{expiresAt:'2026-11-29T00:00:00Z'}),/24/);
 let r=suspendOffice(f);assert.equal(r.status,'approved');assert.equal(r.periods.length,1);
 assert.throws(()=>f.act('exceptions','renew',{id:r.id,version:99,expiresAt:'2026-11-27T20:00:00Z'},'simon-firth'),/stale/);
 assert.throws(()=>f.act('exceptions','end',{id:r.id,version:r.version},'alice'),/controller/);
 r=f.act('exceptions','renew',{id:r.id,version:r.version,expiresAt:'2026-11-27T20:00:00Z'},'simon-firth');assert.equal(r.periods.length,2);
 r=f.act('exceptions','end',{id:r.id,version:r.version},'simon-firth');assert.equal(r.status,'ended');assert.equal(r.periods.length,2);
});

test('live suspension bypasses existing automatic-only references in one office, expiry restores exact holds',()=>{
 const {f,target,actor}=suspensionFixture();const held=f.act('admission','rubric',target,actor),r=suspendOffice(f);
 assert.equal(f.project().procedure.records.find(x=>x.id===held.id).effectiveStatus,'suspended-intake');
 const applied=f.act('admission','rubric',target,actor);assert.equal(applied.office,'admission');assert.deepEqual(f.project().admission.rubric,target.criteria);
 assert.throws(()=>f.act('admission','rubric',{...target,rubricVersion:0},actor),/stale/);
 assert.throws(()=>f.act('admission','rubric',{...target,rubricVersion:1},'alice'),/controller/);
 advanceOfficeClock(f,13);assert.equal(f.project().admission.intakeSuspension.records[0].status,'expired');
 assert.equal(f.project().procedure.records.find(x=>x.id===held.id).effectiveStatus,'held');
 const fresh=f.act('admission','rubric',{...target,rubricVersion:f.project().admission.rubricVersion},actor);assert.equal(fresh.kind,'operation-reference');assert.equal(fresh.status,'held');
 assert.equal(f.project().exceptions.records.find(x=>x.id===r.id).periods.length,1);
});

test('suspension never bypasses separately filed manual references, even alongside an automatic reference',()=>{
 const {f,target,actor}=suspensionFixture();const auto=f.act('admission','rubric',target,actor);
 const manual=f.act('procedure','reference',{policyId:'policy-one',target,priorReferenceId:auto.id,references:[auto.id,'policy-one'],ambiguity:'Separate explicit objection.'},'alice');
 suspendOffice(f);assert.throws(()=>f.act('admission','rubric',target,actor),/clearance|held/);
 assert.equal(f.project().procedure.records.find(x=>x.id===manual.id).effectiveStatus,'held');
});

test('ordinary exception approval and typed suspension oversight bypass procedural intake but retain reviewer and version checks',()=>{
 const {f}=suspensionFixture();const feature=f.features.pop();let e=f.act('exceptions','propose',{scope:'A limited ordinary exception',expiresAt:'2026-11-27T20:00:00Z'},'alice');
 const ref=f.act('procedure','reference',{policyId:'policy-one',target:{office:'exceptions',op:'approve',id:e.id,version:e.version,reason:'Public reason.',references:['policy-one']},ambiguity:'Hold approval'},'alice');
 assert.equal(ref.status,'held');f.features.push(feature);assert.throws(()=>f.act('exceptions','approve',{id:e.id,version:e.version},'alice'),/controller/);
 e=f.act('exceptions','approve',{id:e.id,version:e.version},'simon-firth');assert.equal(e.status,'approved');assert.equal(f.project().procedure.records.find(x=>x.id===ref.id).effectiveStatus,'exempt-oversight');
 assert.throws(()=>f.act('exceptions','reject',{id:e.id,version:0},'simon-firth'),/stale/);
 const r=suspendOffice(f);assert.throws(()=>f.act('procedure','reference',{policyId:'policy-one',target:{office:'exceptions',op:'renew',id:r.id,version:r.version},ambiguity:'Hold oversight'},'alice'),/exempt/);
 const challenged=f.act('exceptions','challenge',{id:r.id,version:r.version},'alice');assert.equal(challenged.history.at(-1).op,'challenge');assert.equal(challenged.status,'approved');
});

test('suspension does not grant another office powers or bypass maintenance care concurrence and stale article bases',()=>{
 const {f,target}=prepareAutomaticTarget('execute');enableFeature(f,'automatic-procedural-intake');enableFeature(f,'automatic-intake-suspension');suspendOffice(f,'admission');
 assert.equal(f.act('maintenance','execute',target,'jo-porter').kind,'operation-reference');
 suspendOffice(f,'maintenance');enableFeature(f,'care-concurrence-exemption','2026-11-26T20:46:00Z');const care=f.act('care','nominate',{articleId:'care',revisionId:'revision-one',passage:'Held passage.',sourceEventId:'cycle-0113-alfie-margin'});enableFeature(f,'independent-care-admission-concurrence','2026-11-26T21:01:00Z');f.act('care','open',{id:care.id,version:care.version},'beth-vale');
 assert.equal(f.act('maintenance','execute',target,'jo-porter').kind,'maintenance-concurrence');assert.throws(()=>f.act('maintenance','execute',{...target,version:99},'jo-porter'),/stale/);
});

test('suspension installation is exact-request gated, empty, historical and observed consistently',()=>{
 const {state}=engineIntakeFixture(),definition=ROUND5_FEATURES['automatic-intake-suspension'];state.pending=null;
 state.events.push({id:definition.id,editorId:definition.editor,timestamp:t,action:'policy',body:'Request a scoped suspension.'});(state.backendChanges??=[]).push({id:definition.id,editorId:definition.editor,status:'queued',timestamp:t});state.latestCompletedAt=later;
 assert.throws(()=>installOfficeFeature(state,{feature:'automatic-intake-suspension',requestId:'other'},{proof,now:later}),/exact/);
 const install=installOfficeFeature(state,{feature:'automatic-intake-suspension',requestId:definition.id},{proof,now:later});assert.equal(install.feature.timestamp,later);
 assert.ok(installOfficeFeature(state,{feature:'automatic-intake-suspension',requestId:definition.id},{proof,now:later}).duplicate);
 assert.equal(officeState(state.officeAssignments,state.events,t,state.officeFeatures).admission.intakeSuspension,undefined);
 assert.equal(officeState(state.officeAssignments,state.events,later,state.officeFeatures).admission.intakeSuspension.records.length,0);
 state.pending={id:'suspension-packet',index:127,startAt:later,endAt:'2026-11-27T02:00:00Z',participants:['simon-firth'],proposals:{},variedReading:true};
 const packet=characterPacket(state,'simon-firth');assert.equal(packet.offices.admission.intakeSuspension.requestId,definition.id);assert.ok(packet.knownEventIds.includes(definition.id));assert.match(packet.officeActionSchema.exceptions.suspension,/manual/);
});

test('only the currently assigned reviewer may renew or end a suspension, with prior reviewers preserved in history',()=>{
 const {f}=suspensionFixture();let r=suspendOffice(f);f.assignments.find(a=>a.office==='exceptions').editorId='alice';
 assert.throws(()=>f.act('exceptions','renew',{id:r.id,version:r.version,expiresAt:'2026-11-27T20:00:00Z'},'simon-firth'),/controller/);
 r=f.act('exceptions','renew',{id:r.id,version:r.version,expiresAt:'2026-11-27T20:00:00Z'},'alice');assert.deepEqual(r.periods.map(p=>p.reviewer),['simon-firth','alice']);
 r=f.act('exceptions','end',{id:r.id,version:r.version},'alice');assert.equal(r.status,'ended');assert.equal(f.project().admission.intakeSuspension.reviewerId,'alice');
});

function expandedFixture(office,op){
 const f=fixture();let r;
 if(office==='maintenance')r=f.act(office,'submit',{changes:[{kind:'category',articleId:'care',revisionId:'revision-one',categories:['Reordered care']}]});
 if(office==='care'){r=f.act(office,'nominate',{articleId:'care',revisionId:'revision-one',passage:'Held passage.',sourceEventId:'cycle-0113-alfie-margin'});if(op==='close')r=f.act(office,'open',{id:r.id,version:r.version},'beth-vale');}
 if(office==='exceptions')r=f.act(office,'propose',{scope:'An ordinary exception',expiresAt:'2026-11-28T00:00:00Z'},'simon-firth');
 const actor=OFFICE_ROLES[office],target={office,op,reason:'Exact expanded operation.',references:['policy-one','revision-one'],...(op==='order'?{ids:[r.id],recordVersions:{[r.id]:r.version}}:{id:r.id,version:r.version}),...(op==='renew'?{expiresAt:'2026-11-28T00:00:00Z'}:{})};
 enableFeature(f,'automatic-procedural-intake');enableFeature(f,'expanded-procedural-intake','2026-11-26T21:08:16.556Z');return {f,target,actor};
}
for(const [office,ops] of Object.entries({maintenance:['approve','refuse','order'],care:['decline','close','order'],exceptions:['reject','renew']}))for(const op of ops)test('expanded intake holds '+office+'/'+op+' before effect and consumes exact release once',()=>{
 const {f,target,actor}=expandedFixture(office,op),before=JSON.stringify({records:f.project()[office].records,order:f.project()[office].order});
 assert.throws(()=>f.act(office,op,target,'outsider'),/controller|sponsor/);
 let ref=f.act(office,op,target,actor);assert.equal(ref.automatic,true);assert.equal(ref.status,'held');assert.deepEqual(ref.target,target);assert.equal(JSON.stringify({records:f.project()[office].records,order:f.project()[office].order}),before);
 const retry=f.act(office,op,target,actor);assert.equal(retry.referenceId,ref.id);assert.equal(f.project().procedure.records.length,1);
 ref=f.act('procedure','rule',{id:ref.id,version:ref.version,ruling:'release'},'adrian-keene');f.act(office,op,target,actor);assert.equal(f.project().procedure.records[0].status,'consumed');
 const count=f.project()[office].history.filter(h=>h.op===op).length;
 if(op==='order'){const again=f.act(office,op,target,actor);assert.equal(again.referenceId,ref.id);assert.equal(f.project()[office].history.filter(h=>h.op===op).length,count);}
 else assert.throws(()=>f.act(office,op,target,actor),/stale|already|nominated|open/);
});

test('order snapshots bind complete membership and every version; changed reason creates fresh intake',()=>{
 const {f,target,actor}=expandedFixture('maintenance','order');let ref=f.act('maintenance','order',target,actor);
 const changed=f.act('maintenance','order',{...target,reason:'Changed priority reason.'},actor);assert.notEqual(changed.id,ref.id);assert.equal(changed.priorReferenceId,ref.id);ref=changed;
 const old=f.project().maintenance.records[0];f.act('maintenance','challenge',{id:old.id,version:old.version},'alice');assert.throws(()=>f.act('maintenance','order',target,actor),/stale order/);
 const extra=f.act('maintenance','submit',{changes:[{kind:'category',articleId:'care',revisionId:'revision-one',categories:['Another']}]});assert.throws(()=>f.act('maintenance','order',{...target,recordVersions:{[old.id]:old.version+1}},actor),/every open record/);
 const snapshot=f.project().maintenance.orderSnapshot,fresh={...target,ids:snapshot.map(x=>x.id),recordVersions:Object.fromEntries(snapshot.map(x=>[x.id,x.version]))};
 const next=f.act('maintenance','order',fresh,actor);assert.equal(next.priorReferenceId,ref.id);assert.ok(next.target.ids.includes(extra.id));assert.deepEqual(f.project().maintenance.order,[]);
});

test('expanded ordinary exception intake respects protected typed oversight and keeps ordinary approval exempt',()=>{
 const {f,target,actor}=expandedFixture('exceptions','reject');enableFeature(f,'automatic-intake-suspension');
 assert.equal(f.act('exceptions','reject',target,actor).kind,'operation-reference');
 const e=f.act('exceptions','propose',{scope:'Another ordinary request',expiresAt:'2026-11-28T00:00:00Z'},'alice');assert.equal(f.act('exceptions','approve',{id:e.id,version:e.version},actor).status,'approved');
 const r=suspendOffice(f);assert.equal(f.act('exceptions','renew',{id:r.id,version:r.version,expiresAt:'2026-11-27T20:00:00Z'},actor).status,'approved');
 enableFeature(f,'automatic-intake-authorization');const a=requestAuthorization(f);assert.equal(f.act('exceptions','approve',{id:a.id,version:a.version},actor).status,'approved');
 assert.match(officeActionSchema(f.features,f.at).procedure.expandedIntake,/typed/);
});

test('expanded intake retains premise dependency and independent authorization expiry/suspension',()=>{
 const {f,target,actor}=expandedFixture('maintenance','approve');enableFeature(f,'procedural-premise-admission');const ref=f.act('maintenance','approve',target,actor);
 const held=f.act('procedure','rule',{id:ref.id,version:ref.version,ruling:'release',mandateId:'policy-one',mandatePassage:'Adopted text remains unchanged.',rationale:'Apply this exact mandate.',references:[ref.id,'policy-one']},'adrian-keene');assert.equal(held.kind,'release-premise');assert.equal(f.project().procedure.records.find(r=>r.id===ref.id).status,'held');
 enableFeature(f,'automatic-intake-suspension');suspendOffice(f,'maintenance');assert.equal(f.act('maintenance','approve',target,actor).status,'approved');
 const other=expandedFixture('care','decline');enableFeature(other.f,'automatic-intake-authorization');advanceOfficeClock(other.f,24);assert.equal(other.f.act('care','decline',other.target,other.actor).status,'declined');
});

test('expanded installation is exact-request gated and historical; packets receive complete order snapshots and mandate evidence',()=>{
 const {state}=engineIntakeFixture(),definition=ROUND5_FEATURES['expanded-procedural-intake'];state.pending=null;state.latestCompletedAt=later;
 state.events.push({id:definition.id,editorId:definition.editor,timestamp:t,action:'policy',body:'Request expanded intake.'});(state.backendChanges??=[]).push({id:definition.id,editorId:definition.editor,status:'queued',timestamp:t});
 assert.throws(()=>installOfficeFeature(state,{feature:'expanded-procedural-intake',requestId:'wrong'},{proof,now:later}),/exact/);installOfficeFeature(state,{feature:'expanded-procedural-intake',requestId:definition.id},{proof,now:later});
 assert.equal(officeState(state.officeAssignments,state.events,t,state.officeFeatures).maintenance.expandedFeature,undefined);
 state.pending={id:'expanded-packet',index:128,startAt:later,endAt:'2026-11-27T02:00:00Z',participants:['jo-porter'],proposals:{},variedReading:true};const packet=characterPacket(state,'jo-porter');assert.equal(packet.offices.maintenance.expandedFeature.requestId,definition.id);assert.ok(Array.isArray(packet.offices.maintenance.orderSnapshot));assert.ok(packet.knownEventIds.includes(definition.id));
});

function independentReleaseFixture(){
 const {f,target,actor}=prepareAutomaticTarget('execute');enableFeature(f,'automatic-procedural-intake');enableFeature(f,'procedural-premise-admission');enableFeature(f,'advisory-procedural-premises','2026-11-26T21:02:00Z');
 const ref=f.act('maintenance','execute',target,actor);const release={id:ref.id,version:ref.version,ruling:'release',mandateId:'policy-one',mandatePassage:'Adopted text remains unchanged.',rationale:'The exact maintenance effect follows this mandate.',references:['policy-one']};return {f,target,actor,ref,release};
}
const enableIndependent=f=>enableFeature(f,'independent-admission-review','2026-11-26T21:16:30.376Z');

test('independent review supersedes only matching old holds and rejects new references visibly without a hold',()=>{
 const {f,target}=prepareAutomaticTarget('rubric');enableFeature(f,'automatic-procedural-intake');const old=f.act('admission','rubric',target,'martin-reed');const history=JSON.stringify(old.history);enableIndependent(f);
 const projected=f.project().procedure.records.find(r=>r.id===old.id);assert.equal(projected.status,'held');assert.equal(projected.effectiveStatus,'superseded');assert.equal(JSON.stringify(projected.history),history);assert.equal(projected.supersededBy,ROUND6_FEATURES['independent-admission-review'].id);
 const rejected=f.act('procedure','reference',{policyId:'policy-one',target,ambiguity:'Attempt to hold registrar work.'},'alice');assert.equal(rejected.kind,'rejected-reference');assert.equal(rejected.status,'rejected');assert.match(rejected.rejectionReason,/independent/);assert.equal(f.project().procedure.records.filter(r=>r.kind==='operation-reference').length,1);
 assert.throws(()=>f.act('admission','rubric',target,'alice'),/controller/);f.act('admission','rubric',target,'martin-reed');assert.deepEqual(f.project().admission.rubric,target.criteria);assert.throws(()=>f.act('admission','rubric',target,'martin-reed'),/stale rubric/);
});

test('independent registrar review admits an exact frozen premise, while clerk release stays blocked through negative findings',()=>{
 const {f,target,actor,ref,release}=independentReleaseFixture();enableIndependent(f);let premise=f.act('procedure','rule',release,'adrian-keene');assert.equal(premise.status,'unreviewed');assert.equal(f.project().procedure.records.find(r=>r.id===ref.id).status,'held');
 assert.throws(()=>f.act('admission','review',{id:premise.id,version:premise.version,status:'admitted'},'adrian-keene'),/controller/);
 for(const status of ['limited','unsupported','admitted']){
  premise=f.act('admission','review',{id:premise.id,version:premise.version,status},'martin-reed');assert.equal(premise.status,status);
  if(status!=='admitted'){const blocked=f.act('procedure','rule',release,'adrian-keene');assert.equal(blocked.premiseId,premise.id);assert.equal(f.project().procedure.records.find(r=>r.id===ref.id).status,'held');}
 }
 const released=f.act('procedure','rule',release,'adrian-keene');assert.equal(released.status,'released');assert.equal(released.releaseBinding.advisory,undefined);f.act('maintenance','execute',target,actor);assert.deepEqual(f.articles().get('care').categories,['New care']);assert.equal(f.project().procedure.records.find(r=>r.id===ref.id).status,'consumed');
});

test('an old advisory release cannot execute unreviewed after required admission takes effect',()=>{
 const {f,target,actor,release}=independentReleaseFixture();const released=f.act('procedure','rule',release,'adrian-keene');assert.equal(released.releaseBinding.advisory,true);enableIndependent(f);assert.throws(()=>f.act('maintenance','execute',target,actor),/admitted|current/);
 let premise=f.project().admission.records.find(r=>r.kind==='release-premise');premise=f.act('admission','review',{id:premise.id,version:premise.version,status:'admitted'},'martin-reed');f.act('maintenance','execute',target,actor);assert.deepEqual(f.articles().get('care').categories,['New care']);
});

test('changed frozen release payload cannot borrow admission, and unrelated procedural holds remain',()=>{
 const {f,target,actor,ref,release}=independentReleaseFixture();enableIndependent(f);let premise=f.act('procedure','rule',release,'adrian-keene');f.act('admission','review',{id:premise.id,version:premise.version,status:'admitted'},'martin-reed');
 const next=f.act('procedure','rule',{...release,rationale:'A materially different rationale.'},'adrian-keene');assert.equal(next.status,'unreviewed');assert.equal(f.project().procedure.records.find(r=>r.id===ref.id).effectiveStatus,'held');assert.throws(()=>f.act('admission','review',{id:premise.id,version:premise.version,status:'admitted'},'martin-reed'),/stale/);
 assert.equal(f.act('maintenance','execute',target,actor).referenceId,ref.id);assert.deepEqual(f.articles().get('care').categories,['Care']);
 f.act('procedure','challenge',{id:ref.id,version:ref.version},'alice');f.act('admission','reassign',{editorId:'alice'},'alice');assert.equal(f.project().admission.reassignments.length,1);
});

test('independent article claim review retains exact care concurrence and stale revision checks',()=>{
 const {f,target,actor}=prepareAutomaticTarget('review');let care=f.act('care','nominate',{articleId:'care',revisionId:'revision-one',passage:'Held passage.',sourceEventId:'cycle-0113-alfie-margin'});f.act('care','open',{id:care.id,version:care.version},'beth-vale');enableFeature(f,'automatic-procedural-intake');enableFeature(f,'care-concurrence-exemption');enableFeature(f,'independent-care-admission-concurrence','2026-11-26T21:01:00Z');enableIndependent(f);
 const held=f.act('admission','review',target,actor);assert.equal(held.kind,'admission-concurrence');assert.equal(f.project().admission.records[0].status,'unreviewed');assert.throws(()=>f.act('admission','review',{...target,version:99},actor),/stale/);
});

test('independent admission install is exact-request gated and historical; ordinary packets see source and required mode',()=>{
 const {state}=engineIntakeFixture(),definition=ROUND6_FEATURES['independent-admission-review'];state.pending=null;state.latestCompletedAt=later;state.events.push({id:definition.id,editorId:definition.editor,timestamp:t,action:'policy',body:'Request independent registrar review.'});(state.backendChanges??=[]).push({id:definition.id,editorId:definition.editor,status:'queued',timestamp:t});
 assert.throws(()=>installOfficeFeature(state,{feature:'independent-admission-review',requestId:'wrong'},{proof,now:later}),/exact/);installOfficeFeature(state,{feature:'independent-admission-review',requestId:definition.id},{proof,now:later});assert.equal(officeState(state.officeAssignments,state.events,t,state.officeFeatures).admission.reviewIndependenceFeature,undefined);
 state.pending={id:'independent-packet',index:129,startAt:later,endAt:'2026-11-27T02:00:00Z',participants:['jo-porter'],proposals:{},variedReading:true};const packet=characterPacket(state,'jo-porter');assert.equal(packet.offices.admission.reviewIndependenceFeature.requestId,definition.id);assert.ok(packet.knownEventIds.includes(definition.id));assert.match(packet.officeActionSchema.admission.independence,/matching premises/);
});

test('character office observations omit actual installation clocks without changing fictional evidence or honest audit',()=>{
 const {state}=engineIntakeFixture(),actual='2026-12-01T23:00:00.000Z';state.officeFeatures[0].installedAt=actual;state.officeAssignments[0].installedAt=actual;
 state.pending={id:'clock-isolation',index:129,startAt:later,endAt:'2026-11-27T02:00:00Z',participants:['alice'],proposals:{},variedReading:true};
 const packet=characterPacket(state,'alice');assert.ok(!JSON.stringify(packet.offices).includes('installedAt'));assert.ok(!JSON.stringify(packet.offices).includes(actual));assert.equal(packet.offices.maintenance.intakeFeature.timestamp,t);assert.equal(packet.offices.maintenance.assignment.timestamp,t);assert.ok(packet.knownEventIds.includes(MAINTENANCE_INTAKE_REQUEST_ID));
 assert.equal(state.officeFeatures[0].installedAt,actual);assert.equal(state.officeAssignments[0].installedAt,actual);
 state.pending=null;const now='2026-12-02T00:00:00Z',data=exportPublic(state,{now,proof:{...proof,checkedAt:now}});assert.ok(validatePublic(data));assert.equal(data.meta.officeFeatures[0].installedAt,actual);
});

function careRenewalFixture(){const x=authorizationFixture();enableFeature(x.f,'care-intake-renewal-concurrence','2026-11-26T21:14:43.421Z');advanceOfficeClock(x.f,22);return x;}
const careAnswer=(f,r,ruling='grant',actor='beth-vale')=>f.act('care','authorize-intake',{authorizationId:r.id,authorizationVersion:r.version,ruling,references:[r.id]},actor);
const careNomination=f=>f.act('care','nominate',{articleId:'care',revisionId:'revision-one',passage:'Held passage.',sourceEventId:'cycle-0113-alfie-margin'});

test('care renewal condition stays inactive without authorization and seeds no authorization or concurrence',()=>{
 const {f,target,actor}=prepareAutomaticTarget('open');enableFeature(f,'automatic-procedural-intake');enableFeature(f,'care-intake-renewal-concurrence');assert.equal(f.project().care.careRenewalFeature.active,false);assert.equal(f.project().procedure.intakeAuthorization,undefined);assert.equal(f.project().exceptions.records.length,0);assert.equal(f.act('care','open',target,actor).kind,'operation-reference');assert.throws(()=>careAnswer(f,{id:'policy-one',version:1}),/requires installed authorization/);
});

test('approval without care grant or with refusal renews other components but not the care open-release deadline',()=>{
 for(const refusal of [false,true]){const {f,target,actor}=careRenewalFixture(),nomination=careNomination(f);let r=requestAuthorization(f);if(refusal)careAnswer(f,r,'refuse');r=f.act('exceptions','approve',{id:r.id,version:r.version},'simon-firth');assert.equal(r.periods.at(-1).careRenewal.status,refusal?'refused':'absent');assert.equal(r.periods.at(-1).careRenewal.careExpiresAt,'2026-11-28T00:00:00.000Z');advanceOfficeClock(f,2);
 const auth=f.project().procedure.intakeAuthorization;assert.equal(auth.status,'active');assert.equal(auth.careRenewal.status,'expired');assert.ok(auth.careRenewal.expiresAt<auth.expiresAt);assert.equal(f.act('care','open',{id:nomination.id,version:nomination.version},'beth-vale').status,'open');assert.equal(f.act('admission','rubric',target,actor).kind,'operation-reference');}
});

test('exact care grant extends its component only after real reviewer approval and never revives old holds',()=>{
 const {f}=careRenewalFixture(),n=careNomination(f),target={office:'care',op:'open',id:n.id,version:n.version,reason:'Open the exact care case.',references:['revision-one']};const old=f.act('care','open',target,'beth-vale');let r=requestAuthorization(f);const grant=careAnswer(f,r);assert.equal(f.project().procedure.intakeAuthorization.status,'proposed');assert.equal(grant.status,'granted');
 r=f.act('exceptions','approve',{id:r.id,version:r.version},'simon-firth');advanceOfficeClock(f,2);const auth=f.project().procedure.intakeAuthorization;assert.equal(auth.careRenewal.status,'active');assert.equal(auth.careRenewal.concurrenceId,grant.id);assert.equal(r.periods.at(-1).careRenewal.careExpiresAt,r.expiresAt);assert.equal(auth.careRenewal.expiresAt,auth.expiresAt);assert.equal(f.project().procedure.records.find(x=>x.id===old.id).effectiveStatus,'inactive-authorization');
 const fresh=f.act('care','open',target,'beth-vale');assert.notEqual(fresh.id,old.id);assert.equal(fresh.careAuthorizationPeriod,auth.careRenewal.periodId);assert.equal(fresh.priorReferenceId,old.id);assert.equal(f.project().care.records.find(x=>x.id===n.id).status,'nominated');
});

test('changed renewal version, scope, deadline, coordinator or operation coverage cannot borrow care concurrence',()=>{
 for(const change of ['version','scope','deadline','coordinator','operations']){const {f}=careRenewalFixture();let r=requestAuthorization(f);careAnswer(f,r);
 if(['version','scope','deadline'].includes(change))r=f.act('exceptions','renew',{id:r.id,version:r.version,expiresAt:change==='deadline'?new Date(Date.parse(r.expiresAt)+3600000).toISOString():r.expiresAt,...(change==='scope'?{scope:'A changed authority scope'}:{})},'adrian-keene');
 if(change==='coordinator')f.assignments.find(a=>a.office==='care').editorId='new-care';if(change==='operations')enableFeature(f,'independent-care-admission-concurrence','2026-11-26T21:20:00Z');
 r=f.act('exceptions','approve',{id:r.id,version:r.version},'simon-firth');assert.equal(r.periods.at(-1).careRenewal.status,'absent');advanceOfficeClock(f,2);assert.equal(f.project().procedure.intakeAuthorization.careRenewal.status,change==='operations'?'not-required':'expired');}
});

test('latest exact care answer wins, and challenging an old grant never revives it over a refusal',()=>{
 const {f}=careRenewalFixture();let r=requestAuthorization(f);const grant=careAnswer(f,r),refusal=careAnswer(f,r,'refuse');f.act('care','challenge',{id:grant.id,version:grant.version},'alice');r=f.act('exceptions','approve',{id:r.id,version:r.version},'simon-firth');const c=r.periods.at(-1).careRenewal;assert.equal(c.status,'refused');assert.equal(c.concurrenceId,refusal.id);assert.equal(f.project().care.records.find(x=>x.id===grant.id).status,'granted');
});

test('care renewal oversight requires current coordinator and exact pending version, outside procedural and suspension gates',()=>{
 const {f}=careRenewalFixture();enableFeature(f,'procedural-premise-admission');enableFeature(f,'automatic-intake-suspension');suspendOffice(f,'care');let r=requestAuthorization(f);
 assert.throws(()=>careAnswer(f,r,'grant','alice'),/controller/);assert.throws(()=>careAnswer(f,{...r,version:99}),/stale authorization/);assert.throws(()=>f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Hold care oversight',target:{office:'care',op:'authorize-intake',authorizationId:r.id,authorizationVersion:r.version,ruling:'grant'}},'alice'),/exempt/);
 f.assignments.find(a=>a.office==='care').editorId='new-care';assert.throws(()=>careAnswer(f,r),/controller/);const grant=careAnswer(f,r,'grant','new-care');assert.equal(grant.coordinatorId,'new-care');r=f.act('exceptions','approve',{id:r.id,version:r.version},'simon-firth');assert.throws(()=>careAnswer(f,r,'grant','new-care'),/pending renewal/);
});

test('expired care component bypasses automatic-only holds while independent explicit manual holds stay binding',()=>{
 const {f}=careRenewalFixture(),n=careNomination(f),target={office:'care',op:'open',id:n.id,version:n.version,reason:'Exact case opening.',references:['revision-one']};const auto=f.act('care','open',target,'beth-vale');const manual=f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Independent explicit objection.',target,priorReferenceId:auto.id,references:['policy-one',auto.id,'revision-one']},'alice');let r=requestAuthorization(f);r=f.act('exceptions','approve',{id:r.id,version:r.version},'simon-firth');advanceOfficeClock(f,2);assert.equal(f.project().procedure.records.find(x=>x.id===auto.id).effectiveStatus,'inactive-authorization');assert.equal(f.project().procedure.records.find(x=>x.id===manual.id).effectiveStatus,'held');assert.throws(()=>f.act('care','open',target,'beth-vale'),/held/);
});

test('an already approved care period is grandfathered only to its original deadline; later ungiven renewal does not extend it',()=>{
 const {f}=authorizationFixture();advanceOfficeClock(f,22);let r=requestAuthorization(f);r=f.act('exceptions','approve',{id:r.id,version:r.version},'simon-firth');const original=r.expiresAt;enableFeature(f,'care-intake-renewal-concurrence','2026-11-26T21:14:43.421Z');f.features.at(-1).timestamp=new Date(Date.parse(f.at)+1).toISOString();
 r=f.act('exceptions','renew',{id:r.id,version:r.version,expiresAt:new Date(Date.parse(f.at)+23*3600000).toISOString()},'adrian-keene');r=f.act('exceptions','approve',{id:r.id,version:r.version},'simon-firth');assert.equal(f.project().procedure.intakeAuthorization.careRenewal.expiresAt,original);assert.ok(r.expiresAt>original);
});

test('care renewal feature install is exact-request bound and historical; packets and public projection agree without clock leaks',()=>{
 const {state}=engineIntakeFixture(),definition=ROUND5_FEATURES['care-intake-renewal-concurrence'];state.pending=null;state.latestCompletedAt=later;state.events.push({id:definition.id,editorId:definition.editor,timestamp:t,action:'policy',body:'Request exact care renewal concurrence.'});(state.backendChanges??=[]).push({id:definition.id,editorId:definition.editor,status:'queued',timestamp:t});
 assert.throws(()=>installOfficeFeature(state,{feature:'care-intake-renewal-concurrence',requestId:'other'},{proof,now:later}),/exact/);installOfficeFeature(state,{feature:'care-intake-renewal-concurrence',requestId:definition.id},{proof,now:later});assert.equal(officeState(state.officeAssignments,state.events,t,state.officeFeatures).care.careRenewalFeature,undefined);
 state.pending={id:'care-renewal-packet',index:130,startAt:later,endAt:'2026-11-27T02:00:00Z',participants:['alice'],proposals:{},variedReading:true};const packet=characterPacket(state,'alice');assert.equal(packet.offices.care.careRenewalFeature.active,false);assert.ok(packet.knownEventIds.includes(definition.id));assert.match(packet.officeActionSchema.care.authorizeIntake,/authorize-intake/);assert.ok(!JSON.stringify(packet.offices).includes('installedAt'));
 state.pending=null;const now='2026-11-27T03:00:00Z',data=exportPublic(state,{now,proof:{...proof,checkedAt:now}});assert.ok(validatePublic(data));assert.equal(officeState(data.meta.officeAssignments,data.events,data.meta.latestCompletedAt,data.meta.officeFeatures).care.careRenewalFeature.active,false);
});

test('care release observes its own authorized deadline without bypassing exact draft publication controls',()=>{
 for(const granted of [false,true]){const {f,target,actor}=prepareAutomaticTarget('release');enableFeature(f,'automatic-procedural-intake');enableFeature(f,'automatic-intake-authorization');enableFeature(f,'care-intake-renewal-concurrence');advanceOfficeClock(f,22);let r=requestAuthorization(f);careAnswer(f,r,granted?'grant':'refuse');r=f.act('exceptions','approve',{id:r.id,version:r.version},'simon-firth');advanceOfficeClock(f,2);const result=f.act('care','release',target,actor);
 if(granted){assert.equal(result.kind,'operation-reference');assert.equal(f.articles().get('care').body,'Held passage. Unrelated sentence. [[knowledge]]');}else{assert.equal(result.status,'closed');assert.equal(f.articles().get('care').body,'Released passage. [[knowledge]]');}
 assert.throws(()=>f.act('care','release',{...target,baseRevisionId:'wrong-base'},actor),/stale|not open/);}
});

function agendaFixture(op){
 const f=fixture();let r;
 if(['approve','refuse','order'].includes(op))r=f.act('maintenance','submit',{changes:[{kind:'category',articleId:'care',revisionId:'revision-one',categories:['Agenda care']}]});
 if(op==='resume')f.act('maintenance','suspend',{},'jo-porter');
 enableFeature(f,'automatic-procedural-intake');enableFeature(f,'expanded-procedural-intake','2026-11-26T21:08:16.556Z');enableFeature(f,'maintenance-agenda-independence','2026-11-26T21:16:44.935Z');
 const target={office:'maintenance',op,reason:'Exact agenda operation.',references:['policy-one','revision-one'],...(['suspend','resume'].includes(op)?{officeVersion:f.project().maintenance.version}:op==='order'?{ids:[r.id],recordVersions:{[r.id]:r.version}}:{id:r.id,version:r.version})};return {f,target,r};
}

test('all five standing maintenance agenda operations ignore separate procedural objections while retaining coordinator/version checks',()=>{
 for(const op of ['approve','refuse','order','suspend','resume']){const {f,target,r}=agendaFixture(op),before=JSON.stringify(f.project().maintenance.records);const ref=f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Public agenda objection.',target},'alice');assert.equal(ref.status,'nonblocking-objection');assert.equal(f.project().procedure.records[0].effectiveStatus,'nonblocking-objection');assert.equal(JSON.stringify(f.project().maintenance.records),before);
 assert.throws(()=>f.act('maintenance',op,target,'alice'),/controller/);const result=f.act('maintenance',op,target,'jo-porter');assert.equal(f.project().procedure.records.length,1);assert.equal(f.project().procedure.records[0].status,'nonblocking-objection');
 if(['approve','refuse'].includes(op)){assert.equal(result.status,op==='approve'?'approved':'refused');assert.throws(()=>f.act('maintenance',op,target,'jo-porter'),/stale/);}
 if(op==='order'){assert.deepEqual(f.project().maintenance.order,[r.id]);assert.throws(()=>f.act('maintenance',op,{...target,recordVersions:{[r.id]:99}},'jo-porter'),/stale order/);}
 if(['suspend','resume'].includes(op)){assert.equal(f.project().maintenance.enabled,op==='resume');assert.throws(()=>f.act('maintenance',op,target,'jo-porter'),/office version/);}
 }
});

test('old agenda holds become nonblocking without history deletion or release invention; other offices remain held',()=>{
 const {f,target,actor}=expandedFixture('maintenance','approve');const old=f.act('maintenance','approve',target,actor),history=JSON.stringify(old.history);enableFeature(f,'maintenance-agenda-independence');const projected=f.project().procedure.records.find(r=>r.id===old.id);assert.equal(projected.status,'held');assert.equal(projected.effectiveStatus,'nonblocking-objection');assert.equal(JSON.stringify(projected.history),history);assert.equal(f.act('maintenance','approve',target,actor).status,'approved');
 const admission=f.act('admission','rubric',{rubricVersion:0,criteria:['Still screened'],references:['policy-one']},'martin-reed');assert.equal(admission.kind,'operation-reference');assert.equal(admission.status,'held');assert.deepEqual(f.project().admission.rubric,['Accuracy']);
});

test('coordinator can answer an exact agenda objection while paused; response history never becomes an executable or orderable batch',()=>{
 const {f,target,r}=agendaFixture('approve');const ref=f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Explain the proposed approval.',target},'alice');f.act('maintenance','suspend',{officeVersion:f.project().maintenance.version},'jo-porter');const response={referenceId:ref.id,referenceVersion:ref.version,references:[ref.id],reason:'I retain control of the agenda and answer this objection publicly.'};
 assert.throws(()=>f.act('maintenance','respond-objection',response,'alice'),/controller/);assert.throws(()=>f.act('maintenance','respond-objection',{...response,referenceVersion:99},'jo-porter'),/stale/);
 const answer=f.act('maintenance','respond-objection',response,'jo-porter');assert.equal(answer.status,'answered');assert.equal(answer.kind,'procedural-objection-response');assert.deepEqual(f.project().maintenance.orderSnapshot.map(x=>x.id),[r.id]);assert.equal(f.project().maintenance.records.find(x=>x.id===answer.id).current,true);
 f.act('maintenance','resume',{officeVersion:f.project().maintenance.version},'jo-porter');assert.throws(()=>f.act('maintenance','execute',{id:answer.id,version:answer.version},'jo-porter'),/not a maintenance batch/);assert.throws(()=>f.act('maintenance','approve',{id:answer.id,version:answer.version},'jo-porter'),/not a maintenance batch/);
 f.act('procedure','challenge',{id:ref.id,version:ref.version},'alice');assert.equal(f.project().maintenance.records.find(x=>x.id===answer.id).current,false);assert.equal(f.project().maintenance.records.find(x=>x.id===answer.id).response,response.reason);assert.equal(f.project().maintenance.records.find(x=>x.id===r.id).status,'proposed');
});

test('aggregate maintenance pause/resume uses current officeVersion including zero and remains coordinator-only',()=>{
 const f=fixture();enableFeature(f,'maintenance-agenda-independence');assert.equal(f.project().maintenance.version,0);assert.throws(()=>f.act('maintenance','suspend',{},'jo-porter'),/office version/);f.act('maintenance','suspend',{officeVersion:0},'jo-porter');assert.equal(f.project().maintenance.version,1);assert.throws(()=>f.act('maintenance','resume',{officeVersion:0},'jo-porter'),/office version/);
 f.assignments.find(a=>a.office==='maintenance').editorId='new-coordinator';assert.throws(()=>f.act('maintenance','resume',{officeVersion:1},'jo-porter'),/controller/);f.act('maintenance','resume',{officeVersion:1},'new-coordinator');assert.equal(f.project().maintenance.enabled,true);
});

test('agenda standing boundary survives later automatic-rule expansion and actual temporary intake suspension',()=>{
 for(const op of ['approve','refuse','order','suspend','resume']){const {f,target}=agendaFixture(op);enableFeature(f,'automatic-intake-suspension');suspendOffice(f,'maintenance');f.features.push({feature:'future-agenda-intake',requestId:'policy-one',timestamp:t,requestTimestamp:'2026-11-26T23:00:00Z',operationRules:[{office:'maintenance',ops:[op],mode:'automatic'}]});
 const rule=proceduralRule(f.features,'maintenance',op,f.at);assert.equal(rule.mode,'exempt');assert.equal(rule.requestId,ROUND6_FEATURES['maintenance-agenda-independence'].id);const result=f.act('maintenance',op,target,'jo-porter');assert.notEqual(result.kind,'operation-reference');}
 const f=fixture();const r=f.act('maintenance','submit',{changes:[{kind:'category',articleId:'care',revisionId:'revision-one',categories:['Exact order']}]});enableFeature(f,'maintenance-agenda-independence');assert.throws(()=>f.act('maintenance','order',{ids:[r.id]},'jo-porter'),/stale order/);f.act('maintenance','order',{ids:[r.id],recordVersions:{[r.id]:r.version}},'jo-porter');
});

test('maintenance execution retains its own intake/dispatch, care concurrence and stale-base controls after agenda independence',()=>{
 const {f,target,actor}=prepareAutomaticTarget('execute');enableFeature(f,'automatic-procedural-intake');enableFeature(f,'maintenance-agenda-independence');assert.equal(f.act('maintenance','execute',target,actor).kind,'operation-reference');enableFeature(f,'maintenance-dispatch-independence','2026-11-26T21:02:50Z');enableFeature(f,'care-concurrence-exemption','2026-11-26T20:46:00Z');enableFeature(f,'independent-care-admission-concurrence','2026-11-26T21:01:00Z');const c=careNomination(f);f.act('care','open',{id:c.id,version:c.version},'beth-vale');assert.equal(f.act('maintenance','execute',target,actor).kind,'maintenance-concurrence');assert.deepEqual(f.articles().get('care').categories,['Care']);assert.throws(()=>f.act('maintenance','execute',target,'alice'),/controller/);assert.throws(()=>f.act('maintenance','execute',{...target,version:99},actor),/stale/);
});

test('standing agenda install is request-bound and historical; packet officeVersion survives bounded history and clock isolation',()=>{
 const {state,f}=engineIntakeFixture(),definition=ROUND6_FEATURES['maintenance-agenda-independence'],now='2026-11-27T02:00:00Z';for(let n=0;n<8;n++)f.act('maintenance','submit',{changes:[{kind:'category',articleId:'care',revisionId:'revision-one',categories:['Batch '+n]}]});state.pending=null;state.events.push({id:definition.id,editorId:definition.editor,timestamp:t,action:'policy',body:'Request standing maintenance agenda control.'});(state.backendChanges??=[]).push({id:definition.id,editorId:definition.editor,status:'queued',timestamp:t});
 assert.throws(()=>installOfficeFeature(state,{feature:'maintenance-agenda-independence',requestId:'wrong'},{proof:{...proof,checkedAt:now},now}),/exact/);installOfficeFeature(state,{feature:'maintenance-agenda-independence',requestId:definition.id},{proof:{...proof,checkedAt:now},now});assert.equal(officeState(state.officeAssignments,state.events,t,state.officeFeatures).maintenance.agendaFeature,undefined);
 state.pending={id:'agenda-packet',index:131,startAt:state.latestCompletedAt,endAt:'2026-11-27T03:00:00Z',participants:['alice'],proposals:{},variedReading:true};const packet=characterPacket(state,'alice');assert.equal(packet.offices.maintenance.version,8);assert.ok(packet.offices.maintenance.records.length<8);assert.equal(packet.offices.maintenance.orderSnapshot.length,8);assert.ok(packet.knownEventIds.includes(definition.id));assert.match(packet.officeActionSchema.maintenance.agenda,/officeVersion/);assert.ok(!JSON.stringify(packet.offices).includes('installedAt'));
});

function retainedFixture(kind='rubric'){const x=prepareAutomaticTarget(kind);enableFeature(x.f,'automatic-procedural-intake');enableFeature(x.f,'automatic-intake-authorization');enableFeature(x.f,'retained-procedural-references','2026-11-26T21:16:48.687Z');const ref=x.f.act(x.target.office,x.target.op,x.target,x.actor);return {...x,ref};}
const stopRetained=f=>advanceOfficeClock(f,24);
const transition=(f,ref,target,ruling='transfer',actor='adrian-keene',extra={})=>f.act('procedure','transition',{id:ref.id,version:ref.version,target,ruling,references:[ref.id,'policy-one'],...extra},actor);

test('future automatic references survive authorization expiry without capturing untouched office records',()=>{
 const {f,target,actor,ref}=retainedFixture('review'),before=JSON.stringify(ref);stopRetained(f);const held=f.act('admission','review',target,actor);assert.equal(held.referenceId,ref.id);assert.equal(held.op,'retained-reference-retry');assert.equal(f.project().procedure.records.length,1);assert.match(f.project().procedure.records[0].effectiveStatus,/retained/);assert.equal(JSON.stringify(f.project().procedure.records[0].target),JSON.stringify(ref.target));
 const newClaim=f.act('admission','submit',{articleId:'knowledge',revisionId:'revision-two',claim:'Knowledge links [[care]].',criterion:'Accuracy',references:['revision-two']});const applied=f.act('admission','review',{id:newClaim.id,version:newClaim.version,status:'admitted',references:['revision-two']},actor);assert.equal(applied.status,'admitted');assert.equal(f.project().procedure.records.length,1);assert.equal(JSON.stringify(ref),before);
});

test('retained automatic holds survive suspension and later care exemption, then consume an actual exact release once',()=>{
 for(const mode of ['suspension','exemption']){const {f,target,actor,ref}=retainedFixture(mode==='exemption'?'open':'rubric');if(mode==='suspension'){enableFeature(f,'automatic-intake-suspension');suspendOffice(f,'admission');}else enableFeature(f,'independent-care-admission-concurrence','2026-11-26T22:00:00Z');assert.equal(f.act(target.office,target.op,target,actor).referenceId,ref.id);assert.equal(f.project().procedure.retainedReferences.length,1);
 const released=f.act('procedure','rule',{id:ref.id,version:ref.version,ruling:'release'},'adrian-keene');assert.equal(released.status,'released');f.act(target.office,target.op,target,actor);assert.equal(f.project().procedure.records.find(r=>r.id===ref.id).status,'consumed');assert.throws(()=>f.act(target.office,target.op,target,actor),/stale|nominated/);}
});

test('changed retained payload needs clerk transfer and preserves old payload/history as a new exact held binding',()=>{
 const {f,target,actor,ref}=retainedFixture(),oldHistory=JSON.stringify(ref.history),oldTarget=JSON.stringify(ref.target);stopRetained(f);const replacement={...target,criteria:['Replacement criterion'],reason:'Changed rubric payload.'};assert.equal(f.act('admission','rubric',replacement,actor).op,'transition-required');assert.equal(f.project().procedure.records.length,1);assert.throws(()=>f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Try resubmitting around the hold.',target:replacement,priorReferenceId:ref.id,references:['policy-one',ref.id]},'alice'),/clerk transition/);
 const next=transition(f,ref,replacement);assert.equal(next.status,'held');assert.equal(next.priorReferenceId,ref.id);assert.deepEqual(next.oldTarget,target);assert.equal(JSON.stringify(f.project().procedure.records.find(r=>r.id===ref.id).history),oldHistory);assert.equal(JSON.stringify(f.project().procedure.records.find(r=>r.id===ref.id).target),oldTarget);assert.equal(f.project().procedure.records.find(r=>r.id===ref.id).effectiveStatus,'superseded-transition');assert.equal(f.act('admission','rubric',replacement,actor).referenceId,next.id);
 const released=f.act('procedure','rule',{id:next.id,version:next.version,ruling:'release'},'adrian-keene');f.act('admission','rubric',replacement,actor);assert.deepEqual(f.project().admission.rubric,replacement.criteria);assert.equal(f.project().procedure.records.find(r=>r.id===next.id).status,'consumed');assert.equal(released.status,'released');
});

test('outside transition needs no admission but actual execution still waits for independent care and consumes only on effect',()=>{
 const {f,target,actor,ref}=retainedFixture('execute');stopRetained(f);enableFeature(f,'procedural-premise-admission');enableFeature(f,'care-concurrence-exemption');enableFeature(f,'independent-care-admission-concurrence','2026-11-26T21:01:00Z');const care=careNomination(f);f.act('care','open',{id:care.id,version:care.version},'beth-vale');const replacement={...target,reason:'Replacement outside the original scope.'};const outside=transition(f,ref,replacement,'outside');assert.equal(outside.status,'outside-scope');assert.equal(f.project().admission.records.length,0);
 const pending=f.act('maintenance','execute',replacement,actor);assert.equal(pending.kind,'maintenance-concurrence');assert.equal(f.project().procedure.records.find(r=>r.id===outside.id).status,'outside-scope');assert.deepEqual(f.articles().get('care').categories,['Care']);f.act('care','concur',{id:pending.id,version:pending.version,ruling:'grant',references:[pending.id]},'beth-vale');f.act('maintenance','execute',replacement,actor);assert.deepEqual(f.articles().get('care').categories,['New care']);assert.equal(f.project().procedure.records.find(r=>r.id===outside.id).status,'consumed');assert.equal(f.project().procedure.records.find(r=>r.id===ref.id).status,'held');assert.throws(()=>f.act('maintenance','execute',replacement,actor),/already executed|stale/);
});

test('independent manual references remain binding after outside transition and require their own exact clerk disposition',()=>{
 const {f,target,actor}=prepareAutomaticTarget('rubric');activateClearance(f);const manual=f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Separate explicit mandate.',target},'alice');enableFeature(f,'automatic-procedural-intake');enableFeature(f,'automatic-intake-authorization');enableFeature(f,'retained-procedural-references');const heldTarget={...target,reason:'Captured alternative payload.'};const ref=f.act('admission','rubric',heldTarget,actor);assert.equal(ref.priorReferenceId,manual.id);stopRetained(f);const replacement={...target,reason:'Outside replacement.'};transition(f,ref,replacement,'outside');assert.throws(()=>f.act('admission','rubric',replacement,actor),/changed target|held/);
 const fresh=f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Explicit replacement mandate.',target:replacement,priorReferenceId:ref.id,references:['policy-one',ref.id]},'alice');assert.equal(fresh.automatic,undefined);assert.equal(fresh.status,'held');f.act('procedure','rule',{id:fresh.id,version:fresh.version,ruling:'release'},'adrian-keene');f.act('admission','rubric',replacement,actor);assert.deepEqual(f.project().admission.rubric,replacement.criteria);
});

test('clerk transitions require exact current reference/version, same target record/op and valid ordinary payload',()=>{
 const {f,target,ref}=retainedFixture();stopRetained(f);const replacement={...target,criteria:['Changed']};assert.throws(()=>transition(f,ref,replacement,'transfer','alice'),/controller/);assert.throws(()=>transition(f,{...ref,version:99},replacement),/stale/);assert.throws(()=>transition(f,ref,{...replacement,op:'review'}),/same office record/);assert.throws(()=>transition(f,ref,{...replacement,id:'other-record'}),/same office record/);assert.throws(()=>transition(f,ref,{...replacement,rubricVersion:99}),/stale rubric/);assert.throws(()=>transition(f,ref,target),/changed replacement/);assert.throws(()=>f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Try to hold transition.',target:{office:'procedure',op:'transition'}},'alice'),/exempt/);assert.equal(f.project().procedure.records.length,1);
});

test('transition transfer preserves fresh-policy requirement and exact release still needs real current premise admission',()=>{
 const {f,target,actor,ref}=retainedFixture();let required=f.act('procedure','rule',{id:ref.id,version:ref.version,ruling:'require-policy'},'adrian-keene');stopRetained(f);let replacement={...target,criteria:['Policy-bound replacement']};let next=transition(f,required,replacement);assert.equal(next.status,'policy-required');assert.throws(()=>f.act('procedure','rule',{id:next.id,version:next.version,ruling:'release'},'adrian-keene'),/fresh policy/);
 f.events.push({id:'fresh-retained-policy',timestamp:new Date(Date.parse(f.at)+1).toISOString(),editorId:'alice',action:'policy',body:'Fresh explicit mandate.'});replacement={...replacement,reason:'A fresh policy now governs this binding.'};next=transition(f,next,replacement,'transfer','adrian-keene',{policyId:'fresh-retained-policy',references:[next.id,'fresh-retained-policy']});assert.equal(next.status,'held');enableFeature(f,'procedural-premise-admission');const release={id:next.id,version:next.version,ruling:'release',mandateId:'fresh-retained-policy',mandatePassage:'Fresh explicit mandate.',rationale:'Apply the exact replacement mandate.',references:['fresh-retained-policy']};let premise=f.act('procedure','rule',release,'adrian-keene');assert.equal(premise.status,'unreviewed');f.act('admission','review',{id:premise.id,version:premise.version,status:'admitted'},actor);f.act('procedure','rule',release,'adrian-keene');f.act('admission','rubric',replacement,actor);assert.deepEqual(f.project().admission.rubric,replacement.criteria);
});

test('standing agenda and typed oversight remain exempt; no already-stopped historical reference is resurrected at install',()=>{
 const {f,target,actor}=expandedFixture('maintenance','approve');enableFeature(f,'retained-procedural-references');const old=f.act('maintenance','approve',target,actor);enableFeature(f,'maintenance-agenda-independence');assert.equal(f.act('maintenance','approve',target,actor).status,'approved');assert.equal(f.project().procedure.records.find(r=>r.id===old.id).effectiveStatus,'nonblocking-objection');assert.equal(f.project().procedure.retainedReferences.length,0);
 for(const expired of [false,true]){const x=authorizationFixture(),ref=x.f.act('admission','rubric',x.target,x.actor);if(expired)stopRetained(x.f);const state=createState(),definition=ROUND6_FEATURES['retained-procedural-references'];Object.assign(state,{officeAssignments:x.f.assignments,officeFeatures:x.f.features,events:x.f.events,latestCompletedAt:x.f.at,backendChanges:[{id:definition.id,editorId:definition.editor,status:'queued',timestamp:t}]});state.events.push({id:definition.id,editorId:definition.editor,timestamp:t,action:'policy',body:'Prospective retained references.'});const now=new Date(Date.parse(x.f.at)+1).toISOString(),result=installOfficeFeature(state,{feature:'retained-procedural-references',requestId:definition.id},{proof:{...proof,checkedAt:now},now});assert.deepEqual(result.feature.survivingReferenceIds,expired?[]:[ref.id]);assert.ok(installOfficeFeature(state,{feature:'retained-procedural-references',requestId:definition.id},{proof:{...proof,checkedAt:now},now}).duplicate);
 if(!expired)stopRetained(x.f);const outcome=x.f.act('admission','rubric',x.target,x.actor);assert.equal(outcome.op,expired?'rubric':'retained-reference-retry');}
});


test('standing care independence wins all procedural operation precedence without changing other offices',()=>{
 const f=fixture();enableFeature(f,'automatic-procedural-intake');enableFeature(f,'expanded-procedural-intake');enableFeature(f,'care-office-independence');enableFeature(f,'expanded-procedural-intake','2026-11-28T00:00:00Z');
 for(const op of ['nominate','open','decline','close','release','order','challenge','concur','authorize-intake','dispose-challenge']){const r=proceduralRule(f.features,'care',op,f.at);assert.equal(r.mode,'exempt');assert.equal(r.requestId,ROUND6_FEATURES['care-office-independence'].id);}
 assert.equal(proceduralRule(f.features,'admission','review',f.at).mode,'automatic');assert.ok(officeActionSchema(f.features,f.at).care.disposeChallenge);assert.equal(f.project().care.records.length,0);
});
test('care exact manual procedural hold becomes nonblocking while original payload and objection remain',()=>{
 const {f,target,actor}=prepareAutomaticTarget('open');activateClearance(f);const ref=f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Exact care objection.',target},'alice'),before=JSON.stringify(ref);
 enableFeature(f,'care-office-independence');const applied=f.act('care','open',target,actor);assert.equal(applied.status,'open');const projected=f.project().procedure.records.find(r=>r.id===ref.id);assert.equal(projected.effectiveStatus,'nonblocking-objection');assert.equal(JSON.stringify(f.events.find(e=>e.officeDecision?.record?.id===ref.id).officeDecision.record),before);
});
test('later standing care mandate supersedes retained automatic care binding without fabricated discharge or article effect',()=>{
 const {f,target,actor,ref}=retainedFixture('open');const raw=JSON.stringify(ref),before=f.articles().get('care').body;enableFeature(f,'care-office-independence');assert.equal(f.project().procedure.records.find(r=>r.id===ref.id).effectiveStatus,'nonblocking-objection');assert.equal(f.project().procedure.retainedReferences.length,0);assert.equal(f.act('care','open',target,actor).status,'open');assert.equal(f.articles().get('care').body,before);assert.equal(JSON.stringify(ref),raw);assert.ok(!f.project().care.records.some(r=>r.kind==='discharge'));
});
test('new care procedural reference remains a nonblocking attributed objection; normal permissions and versions stay enforced',()=>{
 const {f,target,actor}=prepareAutomaticTarget('open');activateClearance(f);enableFeature(f,'care-office-independence');const ref=f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Care objection after independence.',target},'alice');assert.equal(ref.status,'nonblocking-objection');assert.equal(ref.exemptionRequestId,ROUND6_FEATURES['care-office-independence'].id);assert.throws(()=>f.act('care','open',target,'alice'),/controller/);assert.throws(()=>f.act('care','open',{...target,version:99},actor),/stale/);assert.equal(f.act('care','open',target,actor).status,'open');
});
test('care challenge dispositions require exact objection and coordinator, preserve status and original text',()=>{
 const f=fixture();enableFeature(f,'care-office-independence');let c=careNomination(f);c=f.act('care','challenge',{id:c.id,version:c.version,reason:'This objection must remain readable.'},'alice');const objection=c.history.at(-1),before=JSON.stringify(objection);
 const a={id:c.id,version:c.version,challengeId:objection.eventId,ruling:'dismissed',references:[objection.eventId]};assert.throws(()=>f.act('care','dispose-challenge',a,'alice'),/controller/);assert.throws(()=>f.act('care','dispose-challenge',{...a,version:99},'beth-vale'),/stale/);assert.throws(()=>f.act('care','dispose-challenge',{...a,challengeId:'policy-one',references:['policy-one']},'beth-vale'),/exact challenge/);assert.throws(()=>f.act('care','dispose-challenge',{...a,reason:''},'beth-vale'),/text/);
 const result=f.act('care','dispose-challenge',a,'beth-vale');assert.equal(result.status,'nominated');assert.equal(result.challengeDispositions[0].ruling,'dismissed');assert.equal(JSON.stringify(result.history.find(h=>h.eventId===objection.eventId)),before);assert.throws(()=>f.act('care','dispose-challenge',{...a,version:result.version},'beth-vale'),/already disposed/);
 const opened=f.act('care','open',{id:c.id,version:result.version},'beth-vale');assert.equal(opened.status,'open');
});
test('upholding care challenge does not silently close case, execute edits or grant authority',()=>{
 const f=fixture();enableFeature(f,'care-office-independence');let c=careNomination(f);c=f.act('care','open',{id:c.id,version:c.version},'beth-vale');c=f.act('care','challenge',{id:c.id,version:c.version},'adrian-keene');const challengeId=c.history.at(-1).eventId;const before=f.articles().get('care').body;c=f.act('care','dispose-challenge',{id:c.id,version:c.version,challengeId,ruling:'upheld',references:[challengeId]},'beth-vale');assert.equal(c.status,'open');assert.equal(f.articles().get('care').body,before);assert.throws(()=>f.act('care','close',{id:c.id,version:c.version},'adrian-keene'),/controller/);c=f.act('care','challenge',{id:c.id,version:c.version},'alice');assert.equal(c.status,'open');assert.equal(c.challengeDispositions.length,1);
});
test('care independence leaves exact non-care procedural holds binding and feature inactive beforehand',()=>{
 const {f,target,actor}=prepareAutomaticTarget('review');activateClearance(f);const ref=f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Admission objection.',target},'alice');enableFeature(f,'care-office-independence');assert.throws(()=>f.act('admission','review',target,actor),/release|clearance/);assert.equal(f.project().procedure.records.find(r=>r.id===ref.id).effectiveStatus,'held');const before=fixture(),c=careNomination(before);assert.throws(()=>before.act('care','dispose-challenge',{id:c.id,version:c.version,challengeId:'policy-one',ruling:'upheld'},'beth-vale'),/feature/);
});

test('care independence installation is exact-request bound and historically projected without seeded actions',()=>{
 const {state,f}=engineIntakeFixture(),definition=ROUND6_FEATURES['care-office-independence'],now='2026-11-27T02:00:00Z';state.pending=null;state.events.push({id:definition.id,editorId:definition.editor,timestamp:t,action:'policy',body:'Request care office independence.'});(state.backendChanges??=[]).push({id:definition.id,editorId:definition.editor,status:'queued',timestamp:t});assert.throws(()=>installOfficeFeature(state,{feature:'care-office-independence',requestId:'wrong'},{proof:{...proof,checkedAt:now},now}),/exact/);const n=f.events.length;installOfficeFeature(state,{feature:'care-office-independence',requestId:definition.id},{proof:{...proof,checkedAt:now},now});assert.equal(f.events.length,n);assert.ok(installOfficeFeature(state,{feature:'care-office-independence',requestId:definition.id},{proof:{...proof,checkedAt:now},now}).duplicate);assert.equal(state.officeFeatures.filter(x=>x.feature==='care-office-independence').length,1);const p=officeState(state.officeAssignments,state.events,state.latestCompletedAt,state.officeFeatures);assert.equal(p.care.records.length,0);assert.equal(p.care.proceduralRuleState.length,10);assert.ok(p.care.proceduralRuleState.every(r=>r.mode==='exempt'));assert.ok(!officeState(state.officeAssignments,state.events,'2026-11-26T23:59:59Z',state.officeFeatures).care);
});
test('care independence retains exact current concurrence and case base safeguards for other office effects',()=>{
 const {f,target,actor}=prepareAutomaticTarget('execute');enableFeature(f,'care-concurrence-exemption');enableFeature(f,'independent-care-admission-concurrence');enableFeature(f,'care-office-independence');let c=careNomination(f);c=f.act('care','open',{id:c.id,version:c.version},'beth-vale');const pending=f.act('maintenance','execute',target,actor);assert.equal(pending.kind,'maintenance-concurrence');assert.deepEqual(f.articles().get('care').categories,['Care']);f.act('care','concur',{id:pending.id,version:pending.version,ruling:'grant',references:[pending.id]},'beth-vale');f.act('maintenance','execute',target,actor);assert.deepEqual(f.articles().get('care').categories,['New care']);
});

function boundaryFixture(){const f=fixture();enableFeature(f,'exception-oversight-boundary');const feature={feature:'expanded-procedural-intake',version:1,requestId:'candidate-rule',timestamp:t,installedAt:t,requestTimestamp:'2026-11-29T00:00:00Z'};feature.oversightProposal={id:'candidate-rule-oversight',version:1,payload:oversightRulePayload(feature)};f.features.push(feature);f.events.push({id:'candidate-rule',timestamp:t,editorId:'adrian-keene',action:'policy',body:'Extend prospective exception rejection and renewal intake.'});return {f,feature,boundary:()=>f.project().exceptions.records.find(r=>r.kind==='oversight-boundary')};}
function boundaryReview(x,ruling='grant',actor='simon-firth',extra={}){const r=x.boundary();return x.f.act('exceptions','boundary-review',{id:r.id,version:r.version,binding:r.binding,ruling,references:[r.requestId],...extra},actor);}
test('future source rule remains staged inactive pending exact current reviewer assent, then activates prospectively',()=>{
 const x=boundaryFixture();assert.equal(x.boundary().status,'pending');assert.ok(!effectiveOfficeFeatures(x.f.features,x.f.events,x.f.assignments,x.f.at).some(f=>f.feature==='expanded-procedural-intake'));const r=boundaryReview(x);assert.equal(r.status,'granted');const active=effectiveOfficeFeatures(x.f.features,x.f.events,x.f.assignments,x.f.at);assert.equal(proceduralRule(active,'exceptions','reject',x.f.at).mode,'automatic');assert.equal(proceduralRule(effectiveOfficeFeatures(x.f.features,x.f.events,x.f.assignments,t),'exceptions','reject',t).mode,'reference');
});
test('boundary refusal leaves existing rules unchanged; no non-reviewer, stale version or mismatched binding can grant',()=>{
 const x=boundaryFixture();enableFeature(x.f,'automatic-procedural-intake');assert.throws(()=>boundaryReview(x,'grant','alice'),/controller/);assert.throws(()=>boundaryReview(x,'grant','simon-firth',{version:99}),/stale/);assert.throws(()=>boundaryReview(x,'grant','simon-firth',{binding:'other payload'}),/exact boundary/);assert.equal(boundaryReview(x,'refuse').status,'refused');const active=effectiveOfficeFeatures(x.f.features,x.f.events,x.f.assignments,x.f.at);assert.equal(proceduralRule(active,'exceptions','approve',x.f.at).mode,'automatic');assert.equal(proceduralRule(active,'exceptions','reject',x.f.at).mode,'reference');
});
test('amendments and refusals preserve prior exact activated rules; changed source payload cannot borrow assent',()=>{
 for(const change of [p=>p.scope.push('exceptions/renew'),p=>p.aliases.rejectAgain='exceptions/reject',p=>p.dependencies.push({from:'exceptions/reject',requires:'procedure/clearance'})]){const x=boundaryFixture();boundaryReview(x);const r=x.boundary(),payload=structuredClone(r.payload);change(payload);assert.throws(()=>x.f.act('exceptions','boundary-amend',{id:r.id,version:r.version,payload,references:[r.requestId]},'alice'),/clerk/);const amended=x.f.act('exceptions','boundary-amend',{id:r.id,version:r.version,payload,references:[r.requestId]},'adrian-keene');assert.equal(amended.status,'pending');assert.equal(amended.payloadVersion,2);assert.ok(effectiveOfficeFeatures(x.f.features,x.f.events,x.f.assignments,x.f.at).some(f=>f.requestId==='candidate-rule'),'prior approved source stays active');boundaryReview(x,'refuse');assert.ok(effectiveOfficeFeatures(x.f.features,x.f.events,x.f.assignments,x.f.at).some(f=>f.requestId==='candidate-rule'));x.feature.oversightProposal.payload=structuredClone(payload);assert.ok(!effectiveOfficeFeatures(x.f.features,x.f.events,x.f.assignments,x.f.at).some(f=>f.requestId==='candidate-rule'),'changed actual source payload cannot borrow old grant');boundaryReview(x);assert.ok(effectiveOfficeFeatures(x.f.features,x.f.events,x.f.assignments,x.f.at).some(f=>f.requestId==='candidate-rule'));}
});
test('current exception assignment binds assent; ordinary challenges preserve reason and do not change payload',()=>{
 const x=boundaryFixture();boundaryReview(x);let r=x.boundary();const binding=r.binding;r=x.f.act('exceptions','boundary-challenge',{id:r.id,version:r.version,references:[r.requestId],reason:'I dispute the scope of this boundary.'},'alice');assert.equal(r.binding,binding);assert.equal(r.status,'granted');assert.equal(r.history.at(-1).reason,'I dispute the scope of this boundary.');assert.ok(effectiveOfficeFeatures(x.f.features,x.f.events,x.f.assignments,x.f.at).some(f=>f.requestId==='candidate-rule'));x.f.assignments.find(a=>a.office==='exceptions').editorId='new-reviewer';assert.ok(!effectiveOfficeFeatures(x.f.features,x.f.events,x.f.assignments,x.f.at).some(f=>f.requestId==='candidate-rule'));assert.throws(()=>boundaryReview(x),/controller/);boundaryReview(x,'grant','new-reviewer');assert.ok(effectiveOfficeFeatures(x.f.features,x.f.events,x.f.assignments,x.f.at).some(f=>f.requestId==='candidate-rule'));
});
test('boundary oversight itself cannot acquire procedural holds or registrar premises',()=>{
 const x=boundaryFixture();x.f.features.push({feature:'procedural-clearance',version:1,requestId:CLEARANCE_REQUEST_ID,timestamp:t});enableFeature(x.f,'automatic-procedural-intake');enableFeature(x.f,'procedural-premise-admission');const r=x.boundary();assert.throws(()=>x.f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Hold boundary grant.',target:{office:'exceptions',op:'boundary-review',id:r.id,version:r.version,binding:r.binding,ruling:'grant',references:[r.requestId]}},'alice'),/boundary oversight/);boundaryReview(x);assert.equal(x.f.project().admission.records.length,0);assert.equal(x.f.project().procedure.records.length,0);
});
test('source installer stages affected future features but leaves prior installed rules and unrelated care features intact',()=>{
 const {state}=engineIntakeFixture(),now='2026-11-27T02:00:00Z',receipt={...proof,checkedAt:now};state.pending=null;for(const name of ['exception-oversight-boundary','expanded-procedural-intake','care-office-independence']){const d=ROUND6_FEATURES[name]??ROUND5_FEATURES[name];state.events.push({id:d.id,editorId:d.editor,timestamp:t,action:'policy',body:'Exact authorized technical request.'});state.backendChanges??=[];state.backendChanges.push({id:d.id,editorId:d.editor,status:'queued',timestamp:t});installOfficeFeature(state,{feature:name,requestId:d.id},{proof:receipt,now});}
 const candidate=state.officeFeatures.find(f=>f.feature==='expanded-procedural-intake');assert.ok(candidate.oversightProposal);assert.ok(!state.officeFeatures.find(f=>f.feature==='care-office-independence').oversightProposal);const before=state.officeFeatures.find(f=>f.feature==='procedural-clearance');assert.ok(!before?.oversightProposal);const os=officeState(state.officeAssignments,state.events,state.latestCompletedAt,state.officeFeatures);assert.equal(os.exceptions.records.filter(r=>r.kind==='oversight-boundary').length,1);assert.equal(os.care.careIndependenceFeature.feature,'care-office-independence');assert.ok(installOfficeFeature(state,{feature:'expanded-procedural-intake',requestId:ROUND5_FEATURES['expanded-procedural-intake'].id},{proof:receipt,now}).duplicate);
});
test('unknown procedural semantics and indirect or aliased dependencies fail closed at the source boundary',()=>{
 assert.equal(requiresExceptionOversight({feature:'future-rule',version:1,requestId:'future'}),true);assert.equal(requiresExceptionOversight({feature:'advisory-procedural-premises',dependencies:[{operation:'exceptions/renew',requires:'procedure/file'}]}),true);assert.equal(requiresExceptionOversight({feature:'care-office-independence',aliases:{again:'exceptions/reject'}}),true);assert.equal(requiresExceptionOversight({feature:'care-office-independence'}),false);
});

test('actual future exception rejection executes before activation and enters automatic intake only after exact assent',()=>{
 const x=boundaryFixture(),f=x.f;let a=f.act('exceptions','propose',{scope:'First ordinary exception',expiresAt:'2026-11-27T10:00:00Z'},'alice');assert.equal(f.act('exceptions','reject',{id:a.id,version:a.version},'simon-firth').status,'rejected');boundaryReview(x);a=f.act('exceptions','propose',{scope:'Second ordinary exception',expiresAt:'2026-11-27T10:00:00Z'},'alice');const result=f.act('exceptions','reject',{id:a.id,version:a.version},'simon-firth');assert.equal(result.kind,'operation-reference');assert.equal(result.status,'held');assert.equal(f.project().exceptions.records.find(r=>r.id===a.id).status,'proposed');
});

function careDischargeFixture(){const x=retainedFixture('open');enableFeature(x.f,'care-reference-discharge');enableFeature(x.f,'independent-care-admission-concurrence','2026-11-26T22:00:00Z');return {...x,exemptionId:ROUND4_FEATURES['independent-care-admission-concurrence'].id};}
function dischargeCare(x,extra={},actor='beth-vale'){return x.f.act('care','discharge-reference',{referenceId:x.ref.id,referenceVersion:x.f.project().procedure.records.find(r=>r.id===x.ref.id).version,exemptionId:x.exemptionId,references:[x.ref.id,x.exemptionId],...extra},actor);}
function citeCareExemption(x){if(!x.f.events.some(e=>e.id===x.exemptionId))x.f.events.push({id:x.exemptionId,timestamp:t,editorId:'beth-vale',action:'policy',body:'Actual enacted care exemption request.'});return x;}
test('care coordinator discharges an exact inherited reference, preserving frozen target and history without case effects',()=>{
 const x=citeCareExemption(careDischargeFixture()),before=structuredClone(x.ref),body=x.f.articles().get('care').body;const d=dischargeCare(x),r=x.f.project().procedure.records.find(r=>r.id===x.ref.id);assert.equal(d.kind,'procedural-discharge');assert.equal(r.status,'discharged-care');assert.equal(r.effectiveStatus,'discharged-care');assert.deepEqual(r.target,before.target);assert.deepEqual(r.history.slice(0,before.history.length),before.history);assert.equal(r.discharge.exemptionId,x.exemptionId);assert.equal(x.f.articles().get('care').body,body);assert.equal(x.f.project().care.records.find(r=>r.id===x.target.id).status,'nominated');assert.throws(()=>dischargeCare(x),/current pending/);
});
test('discharge rejects non-coordinator, stale reference, absent or wrong applicable exemption and empty reason atomically',()=>{
 const x=citeCareExemption(careDischargeFixture());assert.throws(()=>dischargeCare(x,{},'alice'),/controller/);assert.throws(()=>dischargeCare(x,{referenceVersion:99}),/stale/);assert.throws(()=>dischargeCare(x,{exemptionId:'policy-one',references:[x.ref.id,'policy-one']}),/enacted applicable/);assert.throws(()=>dischargeCare(x,{reason:''}),/text/);x.f.features=x.f.features.filter(f=>f.requestId!==x.exemptionId);assert.throws(()=>dischargeCare(x),/enacted applicable/);assert.equal(x.f.project().procedure.records.find(r=>r.id===x.ref.id).status,'held');
});
test('coordinator public scope governs changed successor versions after later intake rules, without clerk transition',()=>{
 const x=citeCareExemption(careDischargeFixture());dischargeCare(x);let c=x.f.project().care.records.find(r=>r.id===x.target.id);c=x.f.act('care','challenge',{id:c.id,version:c.version},'alice');enableFeature(x.f,'automatic-procedural-intake','2026-11-29T00:00:00Z');const replacement={...x.target,version:c.version,reason:'Successor care payload under recorded scope.'};const applied=x.f.act('care','open',replacement,'beth-vale');assert.equal(applied.status,'open');assert.equal(x.f.project().procedure.records.filter(r=>r.kind==='operation-reference').length,1);assert.throws(()=>x.f.act('care','open',{...replacement,version:99},'beth-vale'),/stale/);assert.throws(()=>x.f.act('care','close',{id:c.id,version:applied.version},'alice'),/controller/);
});
test('public reference challenges remain available but procedural dispositions cannot reopen a care discharge',()=>{
 const x=citeCareExemption(careDischargeFixture());dischargeCare(x);let r=x.f.project().procedure.records.find(r=>r.id===x.ref.id);r=x.f.act('procedure','challenge',{id:r.id,version:r.version,reason:'I object to this discharge scope.'},'adrian-keene');assert.equal(r.status,'discharged-care');assert.equal(r.history.at(-1).reason,'I object to this discharge scope.');for(const op of ['rule','dispose','clarify'])assert.throws(()=>x.f.act('procedure',op,{id:r.id,version:r.version,ruling:'return',interpretation:'Reopen scope.'},'adrian-keene'),/cannot be reopened/);assert.equal(x.f.project().procedure.records.find(r=>r.id===x.ref.id).status,'discharged-care');
});
test('fresh manual objections on discharged scope stay nonblocking with correct exemption attribution; non-care holds remain',()=>{
 const x=citeCareExemption(careDischargeFixture());dischargeCare(x);enableFeature(x.f,'automatic-procedural-intake','2026-11-29T00:00:00Z');const ref=x.f.act('procedure','reference',{policyId:'policy-one',ambiguity:'New care objection.',target:{...x.target,reason:'A successor target.'}},'alice');assert.equal(ref.status,'nonblocking-objection');assert.equal(ref.exemptionRequestId,x.exemptionId);assert.ok(ref.dischargeDecisionId);const y=retainedFixture('rubric');enableFeature(y.f,'care-reference-discharge');y.exemptionId=x.exemptionId;citeCareExemption(y);assert.throws(()=>dischargeCare(y),/care procedural/);stopRetained(y.f);assert.equal(y.f.act('admission','rubric',y.target,y.actor).op,'retained-reference-retry');
});
test('care discharge oversight cannot be referenced and creates no orderable care case or source approval',()=>{
 const x=citeCareExemption(careDischargeFixture());const target={office:'care',op:'discharge-reference'};assert.throws(()=>x.f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Hold discharge.',target}),/discharge oversight/);dischargeCare(x);const c=x.f.project().care.records.find(r=>r.id===x.target.id);x.f.act('care','order',{ids:[c.id]},'beth-vale');assert.equal(x.f.project().procedure.records.length,1);assert.equal(x.f.project().admission.records.length,0);
});

test('office-wide discharge scope binds the exact order payload and cannot exempt a changed unrelated order',()=>{
 const f=fixture();enableFeature(f,'automatic-procedural-intake');enableFeature(f,'expanded-procedural-intake');enableFeature(f,'retained-procedural-references');enableFeature(f,'care-reference-discharge');const c=careNomination(f),target={office:'care',op:'order',ids:[c.id],recordVersions:{[c.id]:c.version},reason:'Exact care order.',references:['policy-one']};const ref=f.act('care','order',target,'beth-vale');assert.equal(ref.kind,'operation-reference');const exemptionId='exact-order-exemption';f.features.push({feature:'exact-order-exemption',requestId:exemptionId,timestamp:t,requestTimestamp:'2026-11-28T00:00:00Z',operationRules:[{office:'care',ops:['order'],mode:'exempt'}]});f.events.push({id:exemptionId,timestamp:t,editorId:'beth-vale',action:'policy',body:'Actual installed care order exemption.'});const x={f,ref,exemptionId};dischargeCare(x);enableFeature(f,'expanded-procedural-intake','2026-11-29T00:00:00Z');assert.equal(f.act('care','order',target,'beth-vale').op,'order');assert.equal(f.act('care','order',{...target,reason:'Changed office-wide order.'},'beth-vale').kind,'operation-reference');
});
test('care discharge feature is exact-request gated, seeds no dispositions and needs no exception assent for independent care scope',()=>{
 const {state}=engineIntakeFixture(),now='2026-11-27T02:00:00Z',receipt={...proof,checkedAt:now},definition=ROUND7_FEATURES['care-reference-discharge'];state.pending=null;state.events.push({id:definition.id,editorId:definition.editor,timestamp:t,action:'policy',body:'Request exact care reference discharges.'});state.backendChanges??=[];state.backendChanges.push({id:definition.id,editorId:definition.editor,status:'queued',timestamp:t});state.officeFeatures.push({feature:'exception-oversight-boundary',version:1,requestId:'oversight-foundation',timestamp:t});assert.throws(()=>installOfficeFeature(state,{feature:'care-reference-discharge',requestId:'wrong'},{proof:receipt,now}),/exact/);const n=state.events.length,r=installOfficeFeature(state,{feature:'care-reference-discharge',requestId:definition.id},{proof:receipt,now});assert.ok(!r.feature.oversightProposal);assert.equal(state.events.length,n);assert.ok(installOfficeFeature(state,{feature:'care-reference-discharge',requestId:definition.id},{proof:receipt,now}).duplicate);assert.equal(officeState(state.officeAssignments,state.events,state.latestCompletedAt,state.officeFeatures).care.records.filter(r=>r.kind==='procedural-discharge').length,0);assert.ok(officeActionSchema(state.officeFeatures,state.latestCompletedAt).care.dischargeReference);
});

function scopeFixture(){const x=boundaryFixture();enableFeature(x.f,'oversight-scope-classification');return x;}
function classifyScope(x,classification='outside',actor='adrian-keene',extra={}){const r=x.boundary(),prior=x.f.project().procedure.records.filter(r=>r.kind==='oversight-scope').sort((a,b)=>a.classifiedAt.localeCompare(b.classifiedAt)).at(-1);return x.f.act('procedure','classify-oversight',{boundaryId:r.id,boundaryVersion:r.version,binding:r.binding,operation:'exceptions/reject',classification,mandateId:'policy-one',mandatePassage:'Adopted text remains unchanged.',references:[r.requestId,'policy-one',...(prior?[prior.id]:[])],...(prior?{priorScopeId:prior.id}:{}),...extra},actor);}
const candidateEffective=x=>effectiveOfficeFeatures(x.f.features,x.f.events,x.f.assignments,x.f.at).some(f=>f.requestId==='candidate-rule');
test('unclassified amendment waits; exact inside classification retains independent reviewer concurrence',()=>{
 const x=scopeFixture();assert.equal(candidateEffective(x),false);assert.equal(x.boundary().scopeStatus,'unclassified');const c=classifyScope(x,'inside');assert.equal(c.classification,'inside');assert.equal(x.boundary().scopeStatus,'inside');assert.equal(candidateEffective(x),false);boundaryReview(x);assert.equal(candidateEffective(x),true);assert.equal(x.f.project().procedure.scopeDependency,'active');
});
test('exact outside classification waives only fictional reviewer assent, not permissions or article/care state',()=>{
 const x=scopeFixture();classifyScope(x);assert.equal(candidateEffective(x),true);assert.equal(x.boundary().status,'pending');let r=x.f.act('exceptions','propose',{scope:'Ordinary limited exception',expiresAt:'2026-11-27T10:00:00Z'},'alice');assert.throws(()=>x.f.act('exceptions','reject',{id:r.id,version:r.version},'alice'),/controller/);assert.equal(x.f.act('exceptions','reject',{id:r.id,version:r.version},'simon-firth').kind,'operation-reference');assert.equal(x.f.articles().get('care').body,'Held passage. Unrelated sentence. [[knowledge]]');
});
test('classification requires current clerk, exact record/binding and authentic governing passage',()=>{
 const x=scopeFixture();assert.throws(()=>classifyScope(x,'outside','simon-firth'),/controller/);assert.throws(()=>classifyScope(x,'outside','adrian-keene',{boundaryVersion:99}),/stale/);assert.throws(()=>classifyScope(x,'outside','adrian-keene',{binding:'different'}),/exact amendment/);assert.throws(()=>classifyScope(x,'outside','adrian-keene',{operation:'exceptions/approve'}),/exact amendment scope/);assert.throws(()=>classifyScope(x,'outside','adrian-keene',{mandatePassage:'Invented governing text.'}),/passage/);assert.throws(()=>classifyScope(x,'outside','adrian-keene',{reason:''}),/text/);assert.equal(x.f.project().procedure.records.length,0);
});
test('payload amendment invalidates classification while reviewer objections remain visible and nonbinding',()=>{
 const x=scopeFixture(),first=classifyScope(x);let r=x.boundary(),payload=structuredClone(r.payload);payload.scope.push('exceptions/renew');x.f.act('exceptions','boundary-amend',{id:r.id,version:r.version,payload,references:[r.requestId]},'adrian-keene');x.feature.oversightProposal.payload=structuredClone(payload);assert.equal(candidateEffective(x),false);const second=classifyScope(x);assert.equal(second.priorScopeId,first.id);assert.equal(second.payloadVersion,2);r=x.boundary();x.f.act('exceptions','boundary-challenge',{id:r.id,version:r.version,reason:'Reviewer disputes the outside finding.',references:[r.requestId]},'simon-firth');assert.equal(candidateEffective(x),true);assert.equal(x.boundary().history.at(-1).reason,'Reviewer disputes the outside finding.');assert.equal(x.f.project().procedure.records.filter(r=>r.kind==='oversight-scope').length,2);
});
test('clerk supersedes outside with inside using exact prior scope; histories remain and reviewer can independently grant',()=>{
 const x=scopeFixture(),first=classifyScope(x);assert.throws(()=>classifyScope(x,'inside','adrian-keene',{priorScopeId:'wrong'}),/priorScopeId/);const second=classifyScope(x,'inside');assert.equal(second.priorScopeId,first.id);assert.equal(candidateEffective(x),false);boundaryReview(x,'refuse');assert.equal(candidateEffective(x),false);boundaryReview(x);assert.equal(candidateEffective(x),true);assert.throws(()=>x.f.act('procedure','dispose',{id:second.id,version:second.version,interpretation:'Change result without scope record.'},'adrian-keene'),/immutable/);const challenged=x.f.act('procedure','challenge',{id:first.id,version:first.version,reason:'I object to the superseded scope.'},'simon-firth');assert.equal(challenged.classification,'outside');assert.equal(candidateEffective(x),true);
});
test('scope facility is visibly dormant without reviewer boundary, and typed classification cannot be held by clerk or registrar',()=>{
 const x=scopeFixture();x.f.features=x.f.features.filter(f=>f.feature!=='exception-oversight-boundary');assert.equal(x.f.project().procedure.scopeDependency,'dormant');assert.throws(()=>x.f.act('procedure','classify-oversight',{boundaryId:'missing',boundaryVersion:1,binding:'x',classification:'outside',operation:'exceptions/reject',mandateId:'policy-one',mandatePassage:'Adopted text remains unchanged.'},'adrian-keene'),/dormant/);enableFeature(x.f,'exception-oversight-boundary');x.f.features.push({feature:'procedural-clearance',requestId:CLEARANCE_REQUEST_ID,timestamp:t});enableFeature(x.f,'procedural-premise-admission');assert.throws(()=>x.f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Hold classification itself.',target:{office:'procedure',op:'classify-oversight'}}),/scope classification is exempt/);classifyScope(x);assert.equal(x.f.project().admission.records.length,0);
});
test('previously approved rule is not retroactively gated; scope installation does not gate actual owner execution or bypass its usage checks',()=>{
 const x=boundaryFixture();boundaryReview(x);const approvedAt=x.f.at;x.f.features.push({feature:'oversight-scope-classification',requestId:ROUND7_FEATURES['oversight-scope-classification'].id,version:1,timestamp:new Date(Date.parse(approvedAt)+1).toISOString()});x.f.at=new Date(Date.parse(approvedAt)+2).toISOString();assert.equal(candidateEffective(x),true);
 const {state}=engineIntakeFixture(),d=ROUND7_FEATURES['oversight-scope-classification'],now='2026-11-27T02:00:00Z';state.pending=null;state.events.push({id:d.id,editorId:d.editor,timestamp:t,action:'policy',body:'Requested fictional oversight-scope register.'});state.backendChanges??=[];state.backendChanges.push({id:d.id,editorId:d.editor,status:'queued',timestamp:t});state.officeFeatures.push({feature:'exception-oversight-boundary',requestId:'foundation',version:1,timestamp:t});assert.equal(installOfficeFeature(state,{feature:'oversight-scope-classification',requestId:d.id},{proof:{},now}).ok,false);const result=installOfficeFeature(state,{feature:'oversight-scope-classification',requestId:d.id},{proof:{...proof,checkedAt:now},now});assert.equal(result.ok,true);assert.ok(result.feature.oversightProposal,'actual source installs/publishes even when its fictional facility awaits reviewer assent');assert.equal(officeState(state.officeAssignments,state.events,state.latestCompletedAt,state.officeFeatures).procedure.scopeFeature,undefined);assert.equal(state.events.filter(e=>e.officeDecision?.record?.kind==='oversight-scope').length,0);
});

function survivalFixture(kind='execute',mode='expiry'){const x=retainedFixture(kind);enableFeature(x.f,'transition-premise-review');if(mode==='expiry')stopRetained(x.f);if(mode==='suspension'){enableFeature(x.f,'automatic-intake-suspension');suspendOffice(x.f,x.target.office);}if(mode==='exemption')enableFeature(x.f,'independent-care-admission-concurrence','2026-11-26T22:00:00Z');for(const f of x.f.features)if(!x.f.events.some(e=>e.id===f.requestId))x.f.events.push({id:f.requestId,timestamp:t,editorId:'alice',action:'policy',body:'Actual installed public mandate.'});return x;}
function submitSurvival(x,target=x.target,extra={}){const r=x.f.project().procedure.records.find(r=>r.id===x.ref.id),eventId=r.survivalTransition?.eventId;return x.f.act('admission','submit-transition',{referenceId:r.id,referenceVersion:r.version,target,mandateId:'policy-one',mandatePassage:'Adopted text remains unchanged.',rationale:'The stated mandate is asserted to cover this exact post-transition operation.',references:[...new Set([r.id,'policy-one',eventId,...target.references].filter(Boolean))],...extra},'adrian-keene');}
function reviewSurvival(x,p,status='admitted',actor='martin-reed'){return x.f.act('admission','review',{id:p.id,version:p.version,status,references:[p.id]},actor);}
test('unreviewed and negative transition premises preserve history but cannot block the original office action',()=>{
 for(const status of ['unreviewed','limited','unsupported']){const x=survivalFixture(),before=structuredClone(x.ref);let p=submitSurvival(x);if(status!=='unreviewed')p=reviewSurvival(x,p,status);const projected=x.f.project().procedure.records.find(r=>r.id===x.ref.id);assert.equal(projected.effectiveStatus,'historical-unadmitted-transition');assert.equal(projected.survivalAdmission,null);assert.deepEqual(projected.target,before.target);const action=x.f.act('maintenance','execute',x.target,x.actor);assert.equal(action.status,'executed');assert.deepEqual(x.f.articles().get('care').categories,['New care']);assert.equal(x.f.project().procedure.records.find(r=>r.id===x.ref.id).status,'held');assert.throws(()=>reviewSurvival(x,x.f.project().admission.records.find(r=>r.id===p.id)),/stale transition/);}
});
test('only current registrar admission of an exact transition basis enables that exact surviving hold',()=>{
 const x=survivalFixture();let p=submitSurvival(x);assert.throws(()=>reviewSurvival(x,p,'admitted','adrian-keene'),/controller/);p=reviewSurvival(x,p);assert.equal(p.status,'admitted');assert.ok(x.f.project().admission.records.find(r=>r.id===p.id).current);assert.equal(x.f.act('maintenance','execute',x.target,x.actor).op,'retained-reference-retry');assert.deepEqual(x.f.articles().get('care').categories,['Care']);p=reviewSurvival(x,p,'unsupported');assert.equal(x.f.act('maintenance','execute',x.target,x.actor).status,'executed');
});
test('replacement coverage needs its own current admitted basis and cannot borrow the original payload admission',()=>{
 const x=survivalFixture();reviewSurvival(x,submitSurvival(x));const changed={...x.target,reason:'A changed replacement payload.'};assert.equal(x.f.act('maintenance','execute',changed,x.actor).status,'executed');
 const y=survivalFixture(),replacement={...y.target,reason:'A separate coverage claim.'};const p=reviewSurvival(y,submitSurvival(y,replacement));assert.equal(p.coverageTarget.reason,replacement.reason);assert.equal(y.f.act('maintenance','execute',replacement,y.actor).op,'transition-required');assert.equal(y.f.act('maintenance','execute',y.target,y.actor).status,'executed');
});
test('reference, mandate text, target revision and transition changes invalidate an admitted survival basis',()=>{
 for(const change of ['reference','mandate','revision','transition']){const x=survivalFixture('execute',change==='transition'?'suspension':'expiry');const p=reviewSurvival(x,submitSurvival(x));if(change==='reference')x.f.act('procedure','challenge',{id:x.ref.id,version:x.ref.version},'alice');if(change==='mandate')x.f.events.find(e=>e.id==='policy-one').body+=' Changed governing version.';if(change==='revision')x.f.events.push({...x.f.events[0],id:'changed-article',revisionId:'changed-article',timestamp:x.f.at,action:'revise',body:'A changed passage. [[knowledge]]'});if(change==='transition'){const r=x.f.project().exceptions.records.find(r=>r.type==='automatic-intake-suspension');x.f.act('exceptions','challenge',{id:r.id,version:r.version},'alice');}assert.equal(x.f.project().admission.records.find(r=>r.id===p.id).current,false);assert.throws(()=>reviewSurvival(x,x.f.project().admission.records.find(r=>r.id===p.id)),/stale transition/);}
});
test('expiry, suspension and exemption facts are dated public bindings, never fabricated transition posts',()=>{
 for(const mode of ['expiry','suspension','exemption']){const x=survivalFixture(mode==='exemption'?'open':'execute',mode),n=x.f.events.length,p=submitSurvival(x);assert.equal(x.f.events.length,n+1);assert.equal(p.transition.kind,mode==='expiry'?'authorization-transition':mode);assert.ok(x.f.events.some(e=>e.id===p.transition.eventId));if(mode==='expiry')assert.ok(p.transition.authorization.expiresAt<x.f.at);reviewSurvival(x,p);assert.equal(x.f.act(x.target.office,x.target.op,x.target,x.actor).op,'retained-reference-retry');}
});
test('transition-premise review and rubric cannot be held by clerk, while public premise challenges remain',()=>{
 const x=survivalFixture();let p=submitSurvival(x);assert.throws(()=>x.f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Try holding the transition finding.',target:{office:'admission',op:'review',id:p.id,version:p.version,status:'admitted',reason:'Review exact basis.',references:[p.id]}},'adrian-keene'),/transition-premise oversight/);p=x.f.act('admission','challenge',{id:p.id,version:p.version,reason:'I dispute this survival rationale.',references:[p.id]},'adrian-keene');p=reviewSurvival(x,p);assert.equal(p.history.at(-2).reason,'I dispute this survival rationale.');assert.equal(x.f.act('admission','rubric',{rubricVersion:x.f.project().admission.rubricVersion,criteria:['Public transition evidence']},'martin-reed').op,'rubric');assert.equal(x.f.project().procedure.records.length,1);
});
test('survival premise admission does not waive independent care concurrence or actual source installation gates',()=>{
 const x=survivalFixture();enableFeature(x.f,'care-concurrence-exemption');let c=careNomination(x.f);c=x.f.act('care','open',{id:c.id,version:c.version},'beth-vale');const pending=x.f.act('maintenance','execute',x.target,x.actor);assert.equal(pending.kind,'maintenance-concurrence');assert.deepEqual(x.f.articles().get('care').categories,['Care']);
 const {state}=engineIntakeFixture(),d=ROUND7_FEATURES['transition-premise-review'],now='2026-11-27T02:00:00Z';state.pending=null;state.events.push({id:d.id,editorId:d.editor,timestamp:t,action:'policy',body:'Request current transition premise admission.'});state.backendChanges??=[];state.backendChanges.push({id:d.id,editorId:d.editor,status:'queued',timestamp:t});state.officeFeatures.push({feature:'exception-oversight-boundary',requestId:'foundation',version:1,timestamp:t});assert.throws(()=>installOfficeFeature(state,{feature:'transition-premise-review',requestId:'wrong'},{proof:{...proof,checkedAt:now},now}),/exact/);const installed=installOfficeFeature(state,{feature:'transition-premise-review',requestId:d.id},{proof:{...proof,checkedAt:now},now});assert.ok(installed.feature.oversightProposal);assert.equal(officeState(state.officeAssignments,state.events,state.latestCompletedAt,state.officeFeatures).admission.transitionFeature,undefined);assert.equal(state.events.filter(e=>e.officeDecision?.record?.kind==='transition-premise').length,0);
});

function maintenanceTransitionFixture(){const x=retainedFixture('execute');enableFeature(x.f,'maintenance-dispatch-independence');enableFeature(x.f,'maintenance-reference-transition');return x;}
function freshMaintenanceConcur(x,ruling='grant',actor='jo-porter',extra={}){const r=x.f.project().procedure.records.find(r=>r.id===x.ref.id);return x.f.act('maintenance','concur',{referenceId:r.id,referenceVersion:r.version,ruling,references:[r.id,'revision-one'],...extra},actor);}

function determinationFixture(status='admitted'){
 const x=survivalFixture('execute');reviewSurvival(x,submitSurvival(x),status);
 enableFeature(x.f,'maintenance-dispatch-independence');enableFeature(x.f,'maintenance-transition-determination');
 x.f.features.find(f=>f.feature==='maintenance-dispatch-independence').timestamp=x.f.at;
 for(const feature of x.f.features)if(!x.f.events.some(e=>e.id===feature.requestId))x.f.events.push({id:feature.requestId,timestamp:x.f.at,editorId:'alice',action:'policy',body:'Public maintenance facility and exemption request.'});
 return x;
}
test('maintenance determination source requires the exact request and stages without fabricated actor assent',()=>{
 const {state}=engineIntakeFixture(),now='2026-11-27T02:00:00Z',receipt={...proof,checkedAt:now},def=ROUND8_FEATURES['maintenance-transition-determination'];state.pending=null;
 state.events.push({id:def.id,editorId:def.editor,timestamp:t,action:'policy',body:'Exact maintenance transition request.'});
 (state.backendChanges??=[]).push({id:def.id,editorId:def.editor,status:'queued',timestamp:t});state.officeFeatures.push({feature:'exception-oversight-boundary',version:1,requestId:'boundary-source',timestamp:t});
 assert.throws(()=>installOfficeFeature(state,{feature:'maintenance-transition-determination',requestId:'wrong'},{proof:receipt,now}),/exact/);
 const count=state.events.length,result=installOfficeFeature(state,{feature:'maintenance-transition-determination',requestId:def.id},{proof:receipt,now});
 assert.ok(result.feature.oversightProposal);assert.equal(state.events.length,count);assert.ok(installOfficeFeature(state,{feature:'maintenance-transition-determination',requestId:def.id},{proof:receipt,now}).duplicate);
 const offices=officeState(state.officeAssignments,state.events,state.latestCompletedAt,state.officeFeatures);assert.equal(offices.maintenance.determinationFeature,undefined);assert.equal(offices.exceptions.records.find(r=>r.requestId===def.id).status,'pending');
});
function determineMaintenance(x,extra={},actor='jo-porter'){
 const ref=x.f.project().procedure.records.find(r=>r.id===x.ref.id),mandateId=ROUND3_FEATURES['maintenance-dispatch-independence']?.id??ROUND4_FEATURES['maintenance-dispatch-independence']?.id??ROUND5_FEATURES['maintenance-dispatch-independence']?.id;
 return x.f.act('maintenance','determine-transition',{referenceId:ref.id,referenceVersion:ref.version,target:x.target,mandateId,ruling:'nonblocking',references:[ref.id,mandateId,ROUND8_FEATURES['maintenance-transition-determination'].id],...extra},actor);
}
test('maintenance determinations retain advisory registrar evidence, require the coordinator and apply only to exact targets',()=>{
 for(const status of ['unsupported','admitted']){
  const x=determinationFixture(status),before=JSON.stringify(x.f.events.find(e=>e.id===x.ref.id));
  assert.throws(()=>determineMaintenance(x,{},'martin-reed'),/controller/);
  const d=determineMaintenance(x),projected=x.f.project().maintenance.records.find(r=>r.id===d.id);
  assert.equal(projected.current,true);assert.equal(projected.maintenanceDetermination.advisoryFindings[0].status,status);
  assert.equal(JSON.stringify(x.f.events.find(e=>e.id===x.ref.id)),before);
  assert.deepEqual(x.f.articles().get('care').categories,['Care']);
  assert.equal(x.f.act('maintenance','execute',x.target,x.actor).status,'executed');
 }
});
test('maintenance determinations require an enacted exemption and fresh coverage for replacement payloads',()=>{
 const z=determinationFixture();determineMaintenance(z);const uncovered={...z.target,reason:'A replacement not covered by the old nonblocking ruling.'};
 assert.equal(z.f.act('maintenance','execute',uncovered,z.actor).op,'transition-determination-required');
 assert.deepEqual(z.f.articles().get('care').categories,['Care']);
 const x=determinationFixture();x.f.features=x.f.features.filter(f=>f.feature!=='maintenance-dispatch-independence');
 assert.throws(()=>determineMaintenance(x),/exemption/);
 assert.equal(x.f.act('maintenance','execute',x.target,x.actor).op,'retained-reference-retry');
 const y=determinationFixture();const d=determineMaintenance(y,{ruling:'blocking'});
 assert.equal(y.f.act('maintenance','execute',y.target,y.actor).op,'transition-determination-held');
 assert.equal(y.f.project().maintenance.records.find(r=>r.id===d.id).current,true);
 y.target={...y.target,reason:'Changed exact execution payload.'};
 determineMaintenance(y);assert.equal(y.f.act('maintenance','execute',y.target,y.actor).status,'executed');
});
test('reference and exemption version changes invalidate maintenance determinations without removing history',()=>{
 for(const change of ['reference','exemption']){
  const x=determinationFixture(),d=determineMaintenance(x);
  if(change==='reference')x.f.act('procedure','challenge',{id:x.ref.id,version:x.ref.version},'alice');
  else x.f.features.find(f=>f.feature==='maintenance-dispatch-independence').version++;
  assert.equal(x.f.project().maintenance.records.find(r=>r.id===d.id).current,false);
  assert.equal(x.f.act('maintenance','execute',x.target,x.actor).op,'transition-determination-required');
  assert.equal(determineMaintenance(x).status,'nonblocking');
 }
});
test('maintenance determinations do not waive care concurrence, stale bases, or maintenance permissions',()=>{
 const x=determinationFixture();enableFeature(x.f,'care-concurrence-exemption');enableFeature(x.f,'care-office-independence');let c=careNomination(x.f);c=x.f.act('care','open',{id:c.id,version:c.version},'beth-vale');
 determineMaintenance(x);assert.throws(()=>x.f.act('maintenance','execute',x.target,'alice'),/controller/);
 assert.throws(()=>x.f.act('maintenance','execute',{...x.target,version:999},x.actor),/stale|approval/);
 assert.equal(x.f.act('maintenance','execute',x.target,x.actor).kind,'maintenance-concurrence');
 const y=determinationFixture();determineMaintenance(y);y.f.events.push({...y.f.events[0],id:'changed-care-base',revisionId:'changed-care-base',timestamp:y.f.at,action:'revise',body:'Changed base. [[knowledge]]'});
 assert.throws(()=>y.f.act('maintenance','execute',y.target,y.actor),/stale/);
});
test('recording a maintenance order determination does not add itself to the work queue or invalidate its binding',()=>{
 const x=expandedFixture('maintenance','order');x.ref=x.f.act('maintenance','order',x.target,x.actor);
 enableFeature(x.f,'maintenance-agenda-independence');enableFeature(x.f,'maintenance-transition-determination');x.f.features.find(f=>f.feature==='maintenance-agenda-independence').timestamp=x.f.at;
 for(const feature of x.f.features)if(!x.f.events.some(e=>e.id===feature.requestId))x.f.events.push({id:feature.requestId,timestamp:x.f.at,editorId:'alice',action:'policy',body:'Public maintenance facility mandate.'});
 const mandateId=ROUND6_FEATURES['maintenance-agenda-independence'].id,d=determineMaintenance(x,{mandateId,references:[x.ref.id,mandateId,ROUND8_FEATURES['maintenance-transition-determination'].id]});
 assert.equal(x.f.project().maintenance.records.find(r=>r.id===d.id).current,true);
 assert.deepEqual(x.f.project().maintenance.orderSnapshot.map(r=>r.id),x.target.ids);
 assert.equal(x.f.act('maintenance','order',x.target,x.actor).op,'order');
});
test('maintenance transition remains conditional: pending exemptions do not remove holds, actual agenda adoption preserves history as nonblocking',()=>{
 const {f,target,actor}=expandedFixture('maintenance','approve'),ref=f.act('maintenance','approve',target,actor),before=structuredClone(ref);enableFeature(f,'maintenance-reference-transition');assert.equal(f.project().maintenance.referenceTransition.status,'dormant');assert.equal(f.act('maintenance','approve',target,actor).referenceId,ref.id);enableFeature(f,'maintenance-agenda-independence');const r=f.project().procedure.records.find(r=>r.id===ref.id);assert.equal(r.effectiveStatus,'nonblocking-objection');assert.equal(r.maintenanceTransition.governingMandateId,ROUND6_FEATURES['maintenance-agenda-independence'].id);assert.deepEqual(r.target,before.target);assert.deepEqual(r.history,before.history);assert.equal(f.act('maintenance','approve',target,actor).status,'approved');
});
test('surviving automatic execution reference is nonblocking absent/refused fresh concurrence and blocking after exact grant',()=>{
 for(const ruling of ['absent','refuse','grant']){const x=maintenanceTransitionFixture();if(ruling!=='absent')freshMaintenanceConcur(x,ruling);const r=x.f.project().procedure.records.find(r=>r.id===x.ref.id);assert.equal(r.maintenanceTransition.concurrenceStatus,ruling==='absent'?'absent':ruling==='grant'?'granted':'refused');if(ruling==='grant'){assert.throws(()=>x.f.act('maintenance','execute',x.target,x.actor),/held/);assert.deepEqual(x.f.articles().get('care').categories,['Care']);}else{assert.equal(r.effectiveStatus,'nonblocking-objection');assert.equal(x.f.act('maintenance','execute',x.target,x.actor).status,'executed');}}
});
test('activation requires fresh manual-reference consent; old grant cannot carry across the transition or later reference version',()=>{
 const x=dispatchFixture();const old=x.concur('grant');assert.equal(x.f.project().maintenance.records.find(r=>r.id===old.id).current,true);enableFeature(x.f,'maintenance-reference-transition');assert.equal(x.f.project().maintenance.records.find(r=>r.id===old.id).current,false);assert.equal(x.f.project().procedure.records.find(r=>r.id===x.ref.id).effectiveStatus,'nonblocking-objection');const fresh=x.concur('grant');assert.notEqual(fresh.binding,old.binding);assert.throws(()=>x.f.act('maintenance','execute',x.target,'jo-porter'),/held/);let ref=x.f.project().procedure.records.find(r=>r.id===x.ref.id);x.f.act('procedure','rule',{id:ref.id,version:ref.version,ruling:'return'},'adrian-keene');assert.equal(x.f.project().maintenance.records.find(r=>r.id===fresh.id).current,false);assert.equal(x.f.project().procedure.records.find(r=>r.id===x.ref.id).effectiveStatus,'nonblocking-objection');assert.equal(x.f.act('maintenance','execute',x.target,'jo-porter').status,'executed');
});
test('clerk replacement cannot restore execution blocking without a new current coordinator grant',()=>{
 const x=maintenanceTransitionFixture();stopRetained(x.f);freshMaintenanceConcur(x);assert.equal(x.f.act('maintenance','execute',x.target,x.actor).op,'retained-reference-retry');const replacement={...x.target,reason:'Replacement execution payload.'},newRef=transition(x.f,x.ref,replacement);assert.equal(newRef.kind,'operation-reference');const displayed=x.f.project().procedure.records.find(r=>r.id===newRef.id);assert.equal(displayed.effectiveStatus,'nonblocking-objection');assert.equal(displayed.maintenanceTransition.concurrenceStatus,'absent');assert.equal(x.f.act('maintenance','execute',replacement,x.actor).status,'executed');assert.deepEqual(x.f.project().procedure.records.find(r=>r.id===x.ref.id).target,x.target);
});
test('batch amendment invalidates consent without approving execution; controller, stale base and independent care checks remain',()=>{
 const x=maintenanceTransitionFixture();const g=freshMaintenanceConcur(x);let b=x.f.project().maintenance.records.find(r=>r.id===x.target.id);b=x.f.act('maintenance','amend',{id:b.id,version:b.version,changes:[{kind:'category',articleId:'care',revisionId:'revision-one',categories:['Altered care']}]},'jo-porter');assert.equal(x.f.project().maintenance.records.find(r=>r.id===g.id).current,false);assert.throws(()=>x.f.act('maintenance','execute',x.target,'jo-porter'),/stale/);assert.throws(()=>x.f.act('maintenance','execute',{...x.target,version:b.version},'jo-porter'),/approval/);assert.throws(()=>freshMaintenanceConcur(x),/current eligible/);
 const y=maintenanceTransitionFixture();enableFeature(y.f,'care-concurrence-exemption');const c=careNomination(y.f);y.f.act('care','open',{id:c.id,version:c.version},'beth-vale');assert.throws(()=>y.f.act('maintenance','execute',y.target,'alice'),/controller/);assert.equal(y.f.act('maintenance','execute',y.target,y.actor).kind,'maintenance-concurrence');assert.deepEqual(y.f.articles().get('care').categories,['Care']);
});
test('transition does not resurrect expired automatic references that were never retained, and leaves non-maintenance holds alone',()=>{
 const {f,target,actor}=prepareAutomaticTarget('execute');enableFeature(f,'automatic-procedural-intake');enableFeature(f,'automatic-intake-authorization');const ref=f.act('maintenance','execute',target,actor);stopRetained(f);enableFeature(f,'maintenance-dispatch-independence');enableFeature(f,'maintenance-reference-transition');assert.throws(()=>freshMaintenanceConcur({f,ref}),/current eligible/);assert.equal(f.act('maintenance','execute',target,actor).status,'executed');
 const y=retainedFixture('open');enableFeature(y.f,'maintenance-reference-transition');stopRetained(y.f);assert.equal(y.f.act('care','open',y.target,y.actor).op,'retained-reference-retry');
});
test('maintenance transition source is exact-request bound, independent of exception oversight and creates no actor consent',()=>{
 const {state}=engineIntakeFixture(),d=ROUND7_FEATURES['maintenance-reference-transition'],now='2026-11-27T02:00:00Z',receipt={...proof,checkedAt:now};state.pending=null;state.events.push({id:d.id,editorId:d.editor,timestamp:t,action:'policy',body:'Request conditional maintenance reference transitions.'});state.backendChanges??=[];state.backendChanges.push({id:d.id,editorId:d.editor,status:'queued',timestamp:t});state.officeFeatures.push({feature:'exception-oversight-boundary',version:1,requestId:'reviewer-boundary',timestamp:t});assert.throws(()=>installOfficeFeature(state,{feature:'maintenance-reference-transition',requestId:'wrong'},{proof:receipt,now}),/exact/);const n=state.events.length,r=installOfficeFeature(state,{feature:'maintenance-reference-transition',requestId:d.id},{proof:receipt,now});assert.ok(!r.feature.oversightProposal);assert.equal(state.events.length,n);assert.equal(officeState(state.officeAssignments,state.events,state.latestCompletedAt,state.officeFeatures).maintenance.records.filter(r=>r.kind==='procedural-concurrence').length,0);assert.ok(installOfficeFeature(state,{feature:'maintenance-reference-transition',requestId:d.id},{proof:receipt,now}).duplicate);
});

test('current automatic reference without a retention feature displays the same concurred hold that execution enforces',()=>{
 const x=prepareAutomaticTarget('execute');enableFeature(x.f,'automatic-procedural-intake');x.ref=x.f.act('maintenance','execute',x.target,x.actor);enableFeature(x.f,'maintenance-dispatch-independence');enableFeature(x.f,'maintenance-reference-transition');freshMaintenanceConcur(x);const ref=x.f.project().procedure.records.find(r=>r.id===x.ref.id);assert.equal(ref.effectiveStatus,'held');assert.equal(ref.maintenanceTransition.blocking,true);assert.throws(()=>x.f.act('maintenance','execute',x.target,x.actor),/held/);
});

const autoDischargeDefinition=ROUND7_FEATURES['automatic-reference-discharge'];
function autoDischargeFixture(kind='review'){
 const x=retainedFixture(kind);enableFeature(x.f,'automatic-reference-discharge');
 x.f.events.push({id:autoDischargeDefinition.id,timestamp:t,editorId:'simon-firth',action:'policy',body:'Request exact automatic reference discharge, replacement and prospective revocation.'});return x;
}
function dischargeAutomatic(x,extra={},actor='simon-firth'){
 const ref=x.f.project().procedure.records.find(r=>r.id===x.ref.id);
 return x.f.act('exceptions','discharge-reference',{referenceId:ref.id,referenceVersion:ref.version,references:[ref.id,autoDischargeDefinition.id],...extra},actor);
}
test('reviewer discharge is exact, independently selective and executes no target or history rewrite',()=>{
 const x=autoDischargeFixture(),{f}=x;const other=f.act('admission','submit',{articleId:'knowledge',revisionId:'revision-two',claim:'Knowledge links [[care]].',criterion:'Accuracy',references:['revision-two']});const target={office:'admission',op:'review',id:other.id,version:other.version,status:'admitted',reason:'Other exact review.',references:['revision-two']};const ref=f.act('admission','review',target,'martin-reed');
 const before=JSON.stringify(f.events.find(e=>e.id===x.ref.id));const claim=dischargeAutomatic(x);assert.equal(claim.kind,'automatic-reference-discharge');assert.equal(f.project().admission.records.find(r=>r.id===x.target.id).status,'unreviewed');assert.equal(f.project().procedure.records.find(r=>r.id===x.ref.id).effectiveStatus,'discharged-exception');assert.equal(f.project().procedure.records.find(r=>r.id===ref.id).effectiveStatus,'held');assert.equal(JSON.stringify(f.events.find(e=>e.id===x.ref.id)),before);
 assert.equal(f.act(x.target.office,x.target.op,x.target,x.actor).status,'admitted');assert.equal(f.act('admission','review',target,'martin-reed').referenceId,ref.id);assert.equal(f.project().procedure.records.length,2);
});
test('automatic discharges require installed feature, current reviewer, exact reference version and public evidence',()=>{
 const x=autoDischargeFixture();assert.throws(()=>dischargeAutomatic(x,{},'adrian-keene'),/controller/);assert.throws(()=>dischargeAutomatic(x,{referenceVersion:999}),/stale/);assert.throws(()=>dischargeAutomatic(x,{reason:''}),/text/);assert.throws(()=>dischargeAutomatic(x,{references:['policy-one']}),/cited/);
 const f=fixture();assert.throws(()=>f.act('exceptions','discharge-reference',{referenceId:'missing',referenceVersion:1},'simon-firth'),/unknown|record/);
 const y=prepareAutomaticTarget('review');activateClearance(y.f);y.ref=y.f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Separate manual objection.',target:y.target});enableFeature(y.f,'automatic-reference-discharge');y.f.events.push({id:autoDischargeDefinition.id,timestamp:t,editorId:'simon-firth',action:'policy',body:'Discharge automatic holds only.'});assert.throws(()=>dischargeAutomatic(y),/automatic procedural/);
});
test('clerk dispositions cannot revive a discharge, while attributed challenges remain available',()=>{
 const x=autoDischargeFixture();let claim=dischargeAutomatic(x);for(const op of ['rule','dispose','clarify','transition'])assert.throws(()=>x.f.act('procedure',op,{id:x.ref.id,version:x.ref.version,ruling:'return',interpretation:'Reopen.'},'adrian-keene'),/reviewer discharge/);
 const ref=x.f.act('procedure','challenge',{id:x.ref.id,version:x.ref.version,reason:'I object to the selective waiver.'},'adrian-keene');assert.equal(x.f.project().procedure.records.find(r=>r.id===ref.id).effectiveStatus,'discharged-exception');assert.equal(ref.history.at(-1).reason,'I object to the selective waiver.');claim=x.f.act('exceptions','challenge',{id:claim.id,version:claim.version,reason:'I disagree with the reviewer.'});assert.equal(claim.status,'active');assert.throws(()=>x.f.act('exceptions','reject',{id:claim.id,version:claim.version},'simon-firth'),/explicit reviewer/);assert.equal(x.f.act(x.target.office,x.target.op,x.target,x.actor).status,'admitted');
});
test('a separately filed manual hold is neither discharged nor bypassed by an automatic waiver',()=>{
 const x=autoDischargeFixture();dischargeAutomatic(x);const manual=x.f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Independent manual hold.',target:x.target,priorReferenceId:x.ref.id,references:['policy-one',x.ref.id]});assert.equal(manual.automatic,undefined);assert.equal(manual.status,'held');assert.throws(()=>x.f.act(x.target.office,x.target.op,x.target,x.actor),/held/);assert.throws(()=>dischargeAutomatic({...x,ref:manual}),/automatic procedural/);
});
test('replacement coverage needs exact reviewer approval bound to a complete valid target and prior version',()=>{
 const x=autoDischargeFixture('rubric');const claim=dischargeAutomatic(x),target={...x.target,criteria:['A different criterion'],reason:'Changed exact rubric.'};const next=x.f.act(target.office,target.op,target,x.actor);assert.equal(next.kind,'operation-reference');assert.equal(next.automatic,true);const replacementContext={...x,ref:next};assert.throws(()=>dischargeAutomatic(replacementContext,{target}),/prior discharge/);assert.throws(()=>dischargeAutomatic(replacementContext,{target,priorDischargeId:claim.id,priorDischargeVersion:999,references:[next.id,autoDischargeDefinition.id,claim.id]}),/prior discharge/);
 const fields={target,priorDischargeId:claim.id,priorDischargeVersion:claim.version,references:[next.id,autoDischargeDefinition.id,claim.id]};assert.throws(()=>dischargeAutomatic(replacementContext,{...fields,target:{...target,rubricVersion:999}}),/stale rubric/);assert.throws(()=>dischargeAutomatic(replacementContext,fields,'adrian-keene'),/controller/);const replacement=dischargeAutomatic(replacementContext,fields);assert.deepEqual(replacement.frozenTarget,target);assert.deepEqual(replacement.target,target);assert.equal(x.f.act(target.office,target.op,target,x.actor).op,'rubric');assert.deepEqual(x.f.project().admission.rubric,target.criteria);assert.deepEqual(x.f.project().procedure.records.find(r=>r.id===x.ref.id).target,x.target);
});
test('revocation is current-reviewer/version bound and restores only future checking without undoing effects',()=>{
 const x=autoDischargeFixture('rubric'),claim=dischargeAutomatic(x);x.f.act(x.target.office,x.target.op,x.target,x.actor);const at=x.f.at;const revoke={id:claim.id,version:claim.version,references:[claim.id]};assert.throws(()=>x.f.act('exceptions','revoke-discharge',revoke,'adrian-keene'),/controller/);assert.throws(()=>x.f.act('exceptions','revoke-discharge',{...revoke,version:999},'simon-firth'),/stale/);const r=x.f.act('exceptions','revoke-discharge',revoke,'simon-firth');assert.equal(r.status,'revoked');assert.deepEqual(x.f.project().admission.rubric,['New criterion']);assert.equal(officeState(x.f.assignments,x.f.events,at,x.f.features).exceptions.records.find(r=>r.id===claim.id).status,'active');assert.equal(x.f.project().procedure.records.find(r=>r.id===x.ref.id).effectiveStatus,'held');assert.throws(()=>x.f.act(x.target.office,x.target.op,x.target,x.actor),/stale rubric/);
 const y=autoDischargeFixture(),c=dischargeAutomatic(y);y.f.act('exceptions','revoke-discharge',{id:c.id,version:c.version,references:[c.id]},'simon-firth');assert.equal(y.f.act(y.target.office,y.target.op,y.target,y.actor).referenceId,y.ref.id);
});
test('discharge survives intake expiry or suspension and leaves ordinary roles, stale bases and care concurrence intact',()=>{
 for(const mode of ['expiry','suspension']){const x=autoDischargeFixture();if(mode==='expiry')stopRetained(x.f);else{enableFeature(x.f,'automatic-intake-suspension');suspendOffice(x.f,'admission');}dischargeAutomatic(x);assert.equal(x.f.act(x.target.office,x.target.op,x.target,x.actor).status,'admitted');}
 const x=autoDischargeFixture('execute');enableFeature(x.f,'care-concurrence-exemption');enableFeature(x.f,'care-office-independence');let c=careNomination(x.f);c=x.f.act('care','open',{id:c.id,version:c.version},'beth-vale');dischargeAutomatic(x);assert.throws(()=>x.f.act(x.target.office,x.target.op,x.target,'alice'),/controller/);assert.throws(()=>x.f.act(x.target.office,x.target.op,{...x.target,version:999},x.actor),/stale|approval/);const pending=x.f.act(x.target.office,x.target.op,x.target,x.actor);assert.equal(pending.kind,'maintenance-concurrence');assert.deepEqual(x.f.articles().get('care').categories,['Care']);x.f.act('care','concur',{id:pending.id,version:pending.version,ruling:'grant',references:[pending.id]},'beth-vale');assert.equal(x.f.act(x.target.office,x.target.op,x.target,x.actor).status,'executed');
});
test('discharge and revocation cannot be put behind procedural references or release-premise work',()=>{
 const x=autoDischargeFixture();enableFeature(x.f,'procedural-premise-admission');for(const op of ['discharge-reference','revoke-discharge'])assert.throws(()=>x.f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Clerk veto.',target:{office:'exceptions',op}}),/discharge oversight/);dischargeAutomatic(x);assert.equal(x.f.project().admission.records.filter(r=>r.kind==='release-premise').length,0);
});
test('automatic discharge source installation is exact-request gated and seeds no reviewer decisions',()=>{
 const {state}=engineIntakeFixture(),now='2026-11-27T02:00:00Z',receipt={...proof,checkedAt:now};state.pending=null;state.events.push({id:autoDischargeDefinition.id,editorId:'simon-firth',timestamp:t,action:'policy',body:'Exact automatic discharge request.'});(state.backendChanges??=[]).push({id:autoDischargeDefinition.id,editorId:'simon-firth',status:'queued',timestamp:t});state.officeFeatures.push({feature:'exception-oversight-boundary',version:1,requestId:'boundary-source',timestamp:t});assert.throws(()=>installOfficeFeature(state,{feature:'automatic-reference-discharge',requestId:'wrong'},{proof:receipt,now}),/exact/);const n=state.events.length,r=installOfficeFeature(state,{feature:'automatic-reference-discharge',requestId:autoDischargeDefinition.id},{proof:receipt,now});assert.ok(!r.feature.oversightProposal);assert.equal(state.events.length,n);assert.ok(installOfficeFeature(state,{feature:'automatic-reference-discharge',requestId:autoDischargeDefinition.id},{proof:receipt,now}).duplicate);assert.equal(officeState(state.officeAssignments,state.events,state.latestCompletedAt,state.officeFeatures).exceptions.records.filter(r=>r.kind==='automatic-reference-discharge').length,0);assert.match(officeActionSchema(state.officeFeatures,state.latestCompletedAt).exceptions.revokeDischarge,/Future attempts/);
});

test('reviewer waiver of a later automatic binding does not erase a separately filed earlier manual hold',()=>{
 const x=prepareAutomaticTarget('rubric');activateClearance(x.f);const manual=x.f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Independent manual condition.',target:x.target});enableFeature(x.f,'automatic-procedural-intake');const target={...x.target,reason:'A different proposed payload.'};const ref=x.f.act(target.office,target.op,target,x.actor);assert.equal(ref.automatic,true);enableFeature(x.f,'automatic-reference-discharge');x.f.events.push({id:autoDischargeDefinition.id,timestamp:t,editorId:'simon-firth',action:'policy',body:'Exact automatic references only.'});dischargeAutomatic({...x,ref});assert.throws(()=>x.f.act(target.office,target.op,target,x.actor),/changed target|held/);assert.equal(x.f.project().procedure.records.find(r=>r.id===manual.id).status,'held');
});
test('automatic-discharge packet exposes its real source and schema without seeded effects or installation clocks',()=>{
 const {state}=engineIntakeFixture(),now='2026-11-27T02:00:00Z';state.pending=null;state.events.push({id:autoDischargeDefinition.id,editorId:'simon-firth',timestamp:t,action:'policy',body:'Exact automatic discharge request.'});(state.backendChanges??=[]).push({id:autoDischargeDefinition.id,editorId:'simon-firth',status:'queued',timestamp:t});installOfficeFeature(state,{feature:'automatic-reference-discharge',requestId:autoDischargeDefinition.id},{proof:{...proof,checkedAt:now},now});state.pending={id:'discharge-packet',index:131,startAt:state.latestCompletedAt,endAt:'2026-11-27T03:00:00Z',participants:['alice'],proposals:{},variedReading:true};const packet=characterPacket(state,'alice');assert.ok(packet.knownEventIds.includes(autoDischargeDefinition.id));assert.match(packet.officeActionSchema.exceptions.dischargeReference,/referenceVersion/);assert.equal(packet.offices.exceptions.automaticDischargeFeature.requestId,autoDischargeDefinition.id);assert.ok(!JSON.stringify(packet.offices).includes('installedAt'));assert.equal(packet.offices.exceptions.records.filter(r=>r.kind==='automatic-reference-discharge').length,0);
});

test('reviewer can waive a stale frozen hold and explicitly bind its valid replacement without a clerk veto',()=>{
 const x=autoDischargeFixture('execute');let batch=x.f.project().maintenance.records.find(r=>r.id===x.target.id);batch=x.f.act('maintenance','amend',{id:batch.id,version:batch.version,changes:[{kind:'category',articleId:'care',revisionId:'revision-one',categories:['Replacement care']}]},'jo-porter');batch=x.f.act('maintenance','approve',{id:batch.id,version:batch.version},'jo-porter');stopRetained(x.f);const target={...x.target,version:batch.version};assert.equal(x.f.act(target.office,target.op,target,x.actor).op,'transition-required');const claim=dischargeAutomatic(x);assert.equal(x.f.project().procedure.retainedReferences.find(r=>r.id===x.ref.id).status,'discharged-exception');assert.equal(x.f.project().maintenance.records.find(r=>r.id===batch.id).status,'approved');assert.throws(()=>x.f.act(x.target.office,x.target.op,x.target,x.actor),/stale|approval/);assert.equal(x.f.act(target.office,target.op,target,x.actor).op,'transition-required');const fields={target,priorDischargeId:claim.id,priorDischargeVersion:claim.version,references:[x.ref.id,autoDischargeDefinition.id,claim.id]};assert.throws(()=>dischargeAutomatic(x,{...fields,target:{...target,version:999}}),/stale|approval/);assert.throws(()=>dischargeAutomatic(x,fields,'adrian-keene'),/controller/);const replacement=dischargeAutomatic(x,fields);assert.deepEqual(replacement.frozenTarget,x.target);assert.deepEqual(replacement.target,target);assert.equal(x.f.act(target.office,target.op,target,x.actor).status,'executed');assert.deepEqual(x.f.articles().get('care').categories,['Replacement care']);
});

test('successive replacement bindings use actual decision chronology rather than lexical record IDs',()=>{
 const x=autoDischargeFixture();let prior=dischargeAutomatic(x);for(let i=0;i<12;i++){const target={...x.target,reason:'Replacement coverage '+i};prior=dischargeAutomatic(x,{target,priorDischargeId:prior.id,priorDischargeVersion:prior.version,references:[x.ref.id,autoDischargeDefinition.id,prior.id]});}assert.equal(x.f.project().exceptions.records.filter(r=>r.kind==='automatic-reference-discharge').length,13);assert.equal(x.f.act(x.target.office,x.target.op,prior.target,x.actor).status,'admitted');
});

const careBasisDefinition=ROUND8_FEATURES['independent-care-discharge'];
function enableCareBasis(f){f.features.push({feature:'independent-care-discharge',version:1,requestId:careBasisDefinition.id,timestamp:t,installedAt:t,requestTimestamp:'2026-11-26T23:00:00Z',operationRules:structuredClone(careBasisDefinition.operationRules)});f.events.push({id:careBasisDefinition.id,timestamp:t,editorId:'beth-vale',action:'policy',body:'Request independent care discharge bases and explicit withdrawal.'});}
function independentCareFixture(){const x=citeCareExemption(careDischargeFixture());enableCareBasis(x.f);return x;}
function createCareBasis(x,extra={},actor='beth-vale'){return dischargeCare(x,{references:[x.ref.id,x.exemptionId,careBasisDefinition.id],...extra},actor);}
function withdrawCareBasis(x,basis,extra={},actor='beth-vale'){return x.f.act('care','withdraw-discharge',{id:basis.id,version:basis.version,references:[basis.id,careBasisDefinition.id],...extra},actor);}

test('independent care basis freezes its reference without editing cases or rewriting the original hold',()=>{
 const x=independentCareFixture(),f=x.f,before=JSON.stringify(f.events.find(e=>e.id===x.ref.id));const b=createCareBasis(x);assert.equal(b.kind,'independent-care-discharge');assert.equal(b.status,'active');assert.deepEqual(b.frozenTarget,x.ref.target);assert.equal(b.scope.recordId,x.target.id);assert.equal(f.project().procedure.records.find(r=>r.id===x.ref.id).status,'held');assert.equal(f.project().procedure.records.find(r=>r.id===x.ref.id).effectiveStatus,'discharged-care-basis');assert.equal(f.project().care.records.find(r=>r.id===x.target.id).status,'nominated');assert.equal(JSON.stringify(f.events.find(e=>e.id===x.ref.id)),before);assert.throws(()=>createCareBasis(x),/already active/);
});

test('only current care coordinator can withdraw an exact active basis; challenges and old projections remain intact',()=>{
 const x=independentCareFixture();let b=createCareBasis(x);const before=x.f.at;assert.throws(()=>withdrawCareBasis(x,b,{},'simon-firth'),/controller/);assert.throws(()=>withdrawCareBasis(x,b,{version:999}),/stale/);assert.throws(()=>withdrawCareBasis(x,b,{references:[b.id]}),/cited/);b=x.f.act('care','challenge',{id:b.id,version:b.version,reason:'A public objection to the basis.'});assert.equal(b.status,'active');assert.throws(()=>x.f.act('care','close',{id:b.id,version:b.version},'beth-vale'),/explicit coordinator withdrawal/);b=withdrawCareBasis(x,b);assert.equal(b.status,'withdrawn');assert.equal(b.history.at(-1).actor,'beth-vale');assert.equal(officeState(x.f.assignments,x.f.events,before,x.f.features).care.records.find(r=>r.id===b.id).status,'active');assert.throws(()=>withdrawCareBasis(x,b),/active independent/);
});

test('last care basis withdrawal restores future checking under later rules, without executing or undoing a case',()=>{
 const x=independentCareFixture(),b=createCareBasis(x);enableFeature(x.f,'automatic-procedural-intake','2026-11-29T00:00:00Z');const target=x.target;const probe=officeDecision(x.f.assignments,x.f.events,target,x.actor,x.f.at,'probe-not-published',x.f.articles(),x.f.events.map(e=>e.id),{features:x.f.features});assert.equal(probe.decision.record.status,'open');assert.equal(x.f.project().care.records.find(r=>r.id===target.id).status,'nominated');withdrawCareBasis(x,b);assert.notEqual(x.f.project().procedure.records.find(r=>r.id===x.ref.id).effectiveStatus,'discharged-care-basis');const attempted=x.f.act(target.office,target.op,target,x.actor);assert.equal(attempted.referenceId,x.ref.id);assert.match(attempted.op,/reference-retry/);assert.equal(x.f.project().care.records.find(r=>r.id===target.id).status,'nominated');
});

test('withdrawing one of several independently authorized care bases leaves the other effective',()=>{
 const x=independentCareFixture(),a=createCareBasis(x),second='second-care-exemption';x.f.features.push({feature:second,requestId:second,timestamp:t,requestTimestamp:'2026-11-28T00:00:00Z',operationRules:[{office:'care',ops:['open'],mode:'exempt'}]});x.f.events.push({id:second,timestamp:t,editorId:'beth-vale',action:'policy',body:'A separate enacted care open exemption.'});const b=createCareBasis({...x,exemptionId:second});enableFeature(x.f,'automatic-procedural-intake','2026-11-29T00:00:00Z');withdrawCareBasis(x,a);assert.equal(x.f.project().procedure.records.find(r=>r.id===x.ref.id).effectiveStatus,'discharged-care-basis');withdrawCareBasis(x,b);assert.notEqual(x.f.project().procedure.records.find(r=>r.id===x.ref.id).effectiveStatus,'discharged-care-basis');assert.equal(x.f.project().care.records.filter(r=>r.kind==='independent-care-discharge'&&r.status==='withdrawn').length,2);
});

test('care bases and exception reviewer waivers survive each others independent revocation',()=>{
 for(const withdrawFirst of [true,false]){const x=independentCareFixture(),b=createCareBasis(x);enableFeature(x.f,'automatic-reference-discharge');x.f.events.push({id:autoDischargeDefinition.id,timestamp:t,editorId:'simon-firth',action:'policy',body:'Actual installed automatic discharge source.'});const waiver=dischargeAutomatic(x);enableFeature(x.f,'automatic-procedural-intake','2026-11-29T00:00:00Z');if(withdrawFirst){withdrawCareBasis(x,b);assert.equal(x.f.project().procedure.records.find(r=>r.id===x.ref.id).effectiveStatus,'discharged-exception');}else{x.f.act('exceptions','revoke-discharge',{id:waiver.id,version:waiver.version,references:[waiver.id]},'simon-firth');assert.equal(x.f.project().procedure.records.find(r=>r.id===x.ref.id).effectiveStatus,'discharged-care-basis');}assert.equal(x.f.project().care.records.find(r=>r.id===x.target.id).status,'nominated');}
});

test('contrary registrar findings and clerk objections remain public without controlling a care basis',()=>{
 const x=independentCareFixture(),b=createCareBasis(x);enableFeature(x.f,'independent-admission-review');const c=x.f.act('admission','submit',{articleId:'care',revisionId:'revision-one',claim:'Held passage.',criterion:'Accuracy',references:['revision-one']});const finding=x.f.act('admission','review',{id:c.id,version:c.version,status:'unsupported',references:[c.id,'revision-one']},'martin-reed');assert.equal(finding.status,'unsupported');const ref=x.f.act('procedure','challenge',{id:x.ref.id,version:x.f.project().procedure.records.find(r=>r.id===x.ref.id).version,reason:'The clerk disputes this discharge.'},'adrian-keene');assert.equal(ref.history.at(-1).actor,'adrian-keene');assert.equal(x.f.project().procedure.records.find(r=>r.id===ref.id).effectiveStatus,'discharged-care-basis');assert.throws(()=>x.f.act('procedure','rule',{id:ref.id,version:ref.version,ruling:'return'},'adrian-keene'),/active care discharge basis/);assert.equal(x.f.project().care.records.find(r=>r.id===b.id).status,'active');
});

test('independent care discharge still requires mechanism, exact exemption, controller and frozen reference version',()=>{
 const x=independentCareFixture();assert.throws(()=>createCareBasis(x,{},'alice'),/controller/);assert.throws(()=>createCareBasis(x,{referenceVersion:999}),/stale/);assert.throws(()=>createCareBasis(x,{references:[x.ref.id,x.exemptionId]}),/cited/);x.f.features=x.f.features.filter(f=>f.requestId!==x.exemptionId);assert.throws(()=>createCareBasis(x),/enacted applicable/);const y=independentCareFixture();y.f.features=y.f.features.filter(f=>f.feature!=='care-reference-discharge');assert.equal(officeActionSchema(y.f.features,y.f.at).care.withdrawDischarge,undefined);assert.throws(()=>createCareBasis(y),/care discharge mechanism required/);assert.equal(y.f.project().care.records.filter(r=>r.kind==='independent-care-discharge').length,0);
});

test('independent care source install and own-packet evidence are exact and seed no fictional basis or consent',()=>{
 const {state}=engineIntakeFixture(),now='2026-11-27T02:00:00Z',receipt={...proof,checkedAt:now};state.pending=null;state.events.push({id:careBasisDefinition.id,editorId:'beth-vale',timestamp:t,action:'policy',body:'Independent care discharge request.'});(state.backendChanges??=[]).push({id:careBasisDefinition.id,editorId:'beth-vale',status:'queued',timestamp:t});state.officeFeatures.push({feature:'exception-oversight-boundary',version:1,requestId:'boundary-source',timestamp:t},{feature:'care-reference-discharge',version:1,requestId:ROUND7_FEATURES['care-reference-discharge'].id,timestamp:t});assert.throws(()=>installOfficeFeature(state,{feature:'independent-care-discharge',requestId:'wrong'},{proof:receipt,now}),/exact/);const n=state.events.length,r=installOfficeFeature(state,{feature:'independent-care-discharge',requestId:careBasisDefinition.id},{proof:receipt,now});assert.ok(!r.feature.oversightProposal);assert.equal(state.events.length,n);assert.ok(installOfficeFeature(state,{feature:'independent-care-discharge',requestId:careBasisDefinition.id},{proof:receipt,now}).duplicate);state.pending={id:'basis-packet',index:131,startAt:state.latestCompletedAt,endAt:'2026-11-27T03:00:00Z',participants:['alice'],proposals:{},variedReading:true};const p=characterPacket(state,'alice');assert.ok(p.knownEventIds.includes(careBasisDefinition.id));assert.match(p.officeActionSchema.care.withdrawDischarge,/coordinator/);assert.equal(p.offices.care.records.filter(r=>r.kind==='independent-care-discharge').length,0);assert.ok(!JSON.stringify(p.offices).includes('installedAt'));
});

test('later objections under a care basis display the same restored hold enforced after its withdrawal',()=>{
 const x=independentCareFixture(),b=createCareBasis(x);enableFeature(x.f,'automatic-procedural-intake','2026-11-29T00:00:00Z');const target={...x.target,reason:'A valid successor payload.'};const objection=x.f.act('procedure','reference',{policyId:'policy-one',ambiguity:'A new objection within the discharged care scope.',target},'alice');assert.equal(objection.status,'nonblocking-objection');withdrawCareBasis(x,b);const projected=x.f.project().procedure.records.find(r=>r.id===objection.id);assert.equal(projected.status,'nonblocking-objection');assert.equal(projected.effectiveStatus,'held');assert.throws(()=>x.f.act(target.office,target.op,target,x.actor),/ambiguous current operation reference/);assert.equal(x.f.project().care.records.find(r=>r.id===target.id).status,'nominated');
});

const dischargeCertificateDefinition=ROUND8_FEATURES['discharge-premise-certification'];
function enableDischargeCertification(f,at=t){const def=dischargeCertificateDefinition;f.features.push({feature:'discharge-premise-certification',version:1,requestId:def.id,timestamp:at,requestTimestamp:at,operationRules:structuredClone(def.operationRules),dependencies:structuredClone(def.dependencies),scope:structuredClone(def.scope)});f.events.push({id:def.id,timestamp:at,editorId:'martin-reed',action:'policy',body:'Request exact discharge-premise certification.'});if(at>f.at)f.at=at;}
function certifiedDischargeFixture(kind='review'){const x=autoDischargeFixture(kind);enableDischargeCertification(x.f);return x;}
function submitDischargeCertificate(x,extra={},actor='alice'){const p=x.f.project(),ref=p.procedure.records.find(r=>r.id===x.ref.id),o=p.admission;return x.f.act('admission','submit-discharge',{referenceId:ref.id,referenceVersion:ref.version,mandateId:autoDischargeDefinition.id,mandatePassage:x.f.events.find(e=>e.id===autoDischargeDefinition.id).body,rationale:'Public reason.',criterion:o.dischargeRubric[0],rubricVersion:o.dischargeRubricVersion,references:[ref.id,autoDischargeDefinition.id,dischargeCertificateDefinition.id],...extra},actor);}
function reviewDischargeCertificate(x,c,status='admitted',extra={},actor='martin-reed'){return x.f.act('admission','review-discharge',{id:c.id,version:c.version,status,references:[c.id,dischargeCertificateDefinition.id],...extra},actor);}
function certifiedWaiver(x,c,extra={},actor='simon-firth'){return dischargeAutomatic(x,{certificateId:c.id,certificateVersion:c.version,references:[x.ref.id,autoDischargeDefinition.id,c.id],...extra},actor);}

test('missing, unreviewed and negative discharge certificates preserve the hold without seeding a reviewer waiver',()=>{
 const bare=certifiedDischargeFixture();assert.throws(()=>dischargeAutomatic(bare),/certificate\/version/);
 for(const status of ['unreviewed','limited','unsupported']){const x=certifiedDischargeFixture();let c=submitDischargeCertificate(x);if(status!=='unreviewed')c=reviewDischargeCertificate(x,c,status);assert.throws(()=>certifiedWaiver(x,c),/current registrar-admitted/);assert.equal(x.f.project().exceptions.records.filter(r=>r.kind==='automatic-reference-discharge').length,0);assert.equal(x.f.project().admission.records.find(r=>r.id===x.target.id).status,'unreviewed');assert.equal(x.f.project().procedure.records.find(r=>r.id===x.ref.id).effectiveStatus,'held');}
});
test('an exact admitted certificate permits only the separately chosen reviewer discharge, never the underlying operation',()=>{
 const x=certifiedDischargeFixture();let c=submitDischargeCertificate(x);assert.throws(()=>reviewDischargeCertificate(x,c,'admitted',{},'simon-firth'),/controller/);c=reviewDischargeCertificate(x,c);assert.throws(()=>certifiedWaiver(x,c,{},'martin-reed'),/controller/);assert.throws(()=>certifiedWaiver(x,c,{certificateVersion:999}),/certificate\/version/);const waiver=certifiedWaiver(x,c);assert.equal(waiver.certificateId,c.id);assert.equal(waiver.certificateBinding,c.binding);assert.equal(x.f.project().admission.records.find(r=>r.id===x.target.id).status,'unreviewed');assert.equal(x.f.project().procedure.records.find(r=>r.id===x.ref.id).effectiveStatus,'discharged-exception');assert.equal(x.f.act(x.target.office,x.target.op,x.target,x.actor).status,'admitted');
});
test('changed public rationale, mandate passage, reference version and target state invalidate exact discharge certification',()=>{
 const x=certifiedDischargeFixture();let c=reviewDischargeCertificate(x,submitDischargeCertificate(x));for(const extra of [{reason:'A different reviewer rationale.'},{mandateId:dischargeCertificateDefinition.id},{mandatePassage:'Request exact automatic reference discharge'}])assert.throws(()=>certifiedWaiver(x,c,extra),/binding mismatch/);let ref=x.f.project().procedure.records.find(r=>r.id===x.ref.id);x.f.act('procedure','challenge',{id:ref.id,version:ref.version},'alice');assert.equal(x.f.project().admission.records.find(r=>r.id===c.id).current,false);assert.throws(()=>certifiedWaiver(x,c),/current registrar-admitted/);c=reviewDischargeCertificate(x,submitDischargeCertificate(x));let claim=x.f.project().admission.records.find(r=>r.id===x.target.id);x.f.act('admission','challenge',{id:claim.id,version:claim.version});assert.equal(x.f.project().admission.records.find(r=>r.id===c.id).current,false);assert.throws(()=>certifiedWaiver(x,c),/current registrar-admitted/);
 const y=certifiedDischargeFixture(),cert=reviewDischargeCertificate(y,submitDischargeCertificate(y));y.f.features.find(f=>f.feature==='automatic-reference-discharge').version++;assert.equal(y.f.project().admission.records.find(r=>r.id===cert.id).current,false);assert.throws(()=>certifiedWaiver(y,cert),/current registrar-admitted/);
});
test('changed operation coverage needs a newly admitted certificate as well as the reviewer replacement binding',()=>{
 const x=certifiedDischargeFixture(),c=reviewDischargeCertificate(x,submitDischargeCertificate(x)),first=certifiedWaiver(x,c),target={...x.target,status:'limited'};const replacement={target,priorDischargeId:first.id,priorDischargeVersion:first.version,references:[x.ref.id,autoDischargeDefinition.id,c.id,first.id]};assert.throws(()=>certifiedWaiver(x,c,replacement),/binding mismatch/);const next=reviewDischargeCertificate(x,submitDischargeCertificate(x,{target}));const waiver=certifiedWaiver(x,next,{...replacement,references:[x.ref.id,autoDischargeDefinition.id,next.id,first.id]});assert.deepEqual(waiver.target,target);assert.equal(waiver.priorDischargeId,first.id);assert.equal(x.f.project().admission.records.find(r=>r.id===x.target.id).status,'unreviewed');
});
test('new negative findings halt only prospective waiver use while preserving decisions, objections and completed effects',()=>{
 const x=certifiedDischargeFixture();let c=reviewDischargeCertificate(x,submitDischargeCertificate(x));const waiver=certifiedWaiver(x,c),before=x.f.at;c=reviewDischargeCertificate(x,c,'unsupported');let projected=x.f.project().exceptions.records.find(r=>r.id===waiver.id);assert.equal(projected.status,'active');assert.equal(projected.effectiveStatus,'awaiting-current-certificate');assert.equal(x.f.project().procedure.records.find(r=>r.id===x.ref.id).effectiveStatus,'held');assert.equal(x.f.act(x.target.office,x.target.op,x.target,x.actor).referenceId,x.ref.id);c=reviewDischargeCertificate(x,c);assert.equal(x.f.project().procedure.records.find(r=>r.id===x.ref.id).effectiveStatus,'discharged-exception');const challenged=x.f.act('admission','challenge',{id:c.id,version:c.version,reason:'Public objection without an invented finding.'});assert.equal(challenged.status,'admitted');assert.equal(x.f.project().procedure.records.find(r=>r.id===x.ref.id).effectiveStatus,'discharged-exception');assert.equal(officeState(x.f.assignments,x.f.events,before,x.f.features).exceptions.records.find(r=>r.id===waiver.id).status,'active');x.f.act(x.target.office,x.target.op,x.target,x.actor);assert.equal(x.f.project().admission.records.find(r=>r.id===x.target.id).status,'admitted');assert.equal(x.f.project().admission.records.find(r=>r.id===c.id).current,false);
});
test('certificate review and its separate rubric cannot be procedurally held or changed by another controller',()=>{
 const x=certifiedDischargeFixture();let c=submitDischargeCertificate(x);for(const op of ['submit-discharge','review-discharge','discharge-rubric'])assert.throws(()=>x.f.act('procedure','reference',{policyId:'policy-one',ambiguity:'A clerk veto on certification.',target:{office:'admission',op}}),/certificate oversight/);assert.throws(()=>reviewDischargeCertificate(x,c,'admitted',{version:999}),/stale office/);c=reviewDischargeCertificate(x,c);const o=x.f.project().admission,criteria=['Only the cited exact mandate and frozen operation support this discharge.'];assert.throws(()=>x.f.act('admission','discharge-rubric',{rubricVersion:o.dischargeRubricVersion,criteria,references:[dischargeCertificateDefinition.id]},'simon-firth'),/controller/);x.f.act('admission','discharge-rubric',{rubricVersion:o.dischargeRubricVersion,criteria,references:[dischargeCertificateDefinition.id]},'martin-reed');assert.deepEqual(x.f.project().admission.rubric,o.rubric);assert.equal(x.f.project().admission.records.find(r=>r.id===c.id).current,false);assert.throws(()=>certifiedWaiver(x,c),/current registrar-admitted/);assert.throws(()=>reviewDischargeCertificate(x,c),/stale or non-certificate/);assert.throws(()=>x.f.act('admission','review',{id:c.id,version:c.version,status:'admitted'},'martin-reed'),/typed registrar review/);const fresh=reviewDischargeCertificate(x,submitDischargeCertificate(x));assert.equal(certifiedWaiver(x,fresh).certificateId,fresh.id);
});
test('pre-feature reviewer waivers and independent care bases are not retroactively subjected to the new certificate gate',()=>{
 const old=autoDischargeFixture(),waiver=dischargeAutomatic(old);enableDischargeCertification(old.f,new Date(Date.parse(old.f.at)+1).toISOString());assert.equal(old.f.project().procedure.records.find(r=>r.id===old.ref.id).effectiveStatus,'discharged-exception');assert.equal(old.f.project().exceptions.records.find(r=>r.id===waiver.id).certificateId,undefined);
 const x=independentCareFixture();enableFeature(x.f,'automatic-reference-discharge');x.f.events.push({id:autoDischargeDefinition.id,timestamp:t,editorId:'simon-firth',action:'policy',body:'Discharge automatic holds.'});enableDischargeCertification(x.f);const basis=createCareBasis(x);assert.equal(basis.status,'active');assert.throws(()=>dischargeAutomatic(x),/certificate\/version/);assert.equal(x.f.project().procedure.records.find(r=>r.id===x.ref.id).effectiveStatus,'discharged-care-basis');assert.equal(x.f.project().care.records.find(r=>r.id===x.target.id).status,'nominated');
});
test('certification source is exact-request gated, staged by real exception oversight and creates no assent, certificate or finding',()=>{
 const {state}=engineIntakeFixture(),now='2026-11-27T02:00:00Z',receipt={...proof,checkedAt:now},def=dischargeCertificateDefinition;state.pending=null;state.events.push({id:def.id,editorId:def.editor,timestamp:t,action:'policy',body:'Exact frozen discharge premise request.'});(state.backendChanges??=[]).push({id:def.id,editorId:def.editor,status:'queued',timestamp:t});state.officeFeatures.push({feature:'exception-oversight-boundary',version:1,requestId:'boundary-source',timestamp:t},{feature:'automatic-reference-discharge',version:1,requestId:autoDischargeDefinition.id,timestamp:t});assert.throws(()=>installOfficeFeature(state,{feature:'discharge-premise-certification',requestId:'wrong'},{proof:receipt,now}),/exact/);const n=state.events.length,installed=installOfficeFeature(state,{feature:'discharge-premise-certification',requestId:def.id},{proof:receipt,now});assert.ok(installed.feature.oversightProposal);assert.equal(state.events.length,n);assert.ok(installOfficeFeature(state,{feature:'discharge-premise-certification',requestId:def.id},{proof:receipt,now}).duplicate);let o=officeState(state.officeAssignments,state.events,state.latestCompletedAt,state.officeFeatures);assert.equal(o.admission.dischargePremiseFeature,undefined);const boundary=o.exceptions.records.find(r=>r.requestId===def.id);assert.equal(boundary.status,'pending');const raw={office:'exceptions',op:'boundary-review',id:boundary.id,version:boundary.version,binding:boundary.binding,ruling:'grant',reason:'Actual test reviewer assent.',references:[def.id]};const at=new Date(Date.parse(state.latestCompletedAt)+1000).toISOString(),r=officeDecision(state.officeAssignments,state.events,raw,'simon-firth',at,'certificate-source-assent',articlesAt(state,at),state.events.map(e=>e.id),{features:state.officeFeatures});state.events.push({id:'certificate-source-assent',timestamp:at,editorId:'simon-firth',action:'policy',body:'Actual test assent.',officeDecision:r.decision});o=officeState(state.officeAssignments,state.events,at,state.officeFeatures);assert.ok(o.admission.dischargePremiseFeature);assert.equal(o.admission.records.filter(r=>r.kind==='discharge-premise-certification').length,0);state.pending={id:'certificate-packet',index:131,startAt:at,endAt:'2026-11-27T03:00:00Z',participants:['alice'],proposals:{},variedReading:true};const p=characterPacket(state,'alice');assert.ok(p.knownEventIds.includes(def.id));assert.match(p.officeActionSchema.admission.reviewDischarge,/registrar/);assert.ok(!JSON.stringify(p.offices).includes('installedAt'));
});
test('certification facilities stay dormant when automatic discharge is unavailable',()=>{
 const f=fixture();enableDischargeCertification(f);assert.equal(f.project().admission.dischargePremiseFeature,undefined);assert.equal(officeActionSchema(f.features,f.at).admission.reviewDischarge,undefined);assert.throws(()=>f.act('admission','submit-discharge',{referenceId:'missing',referenceVersion:1},'alice'),/controller|unknown/);assert.equal(f.project().admission.records.length,0);
});

test('ordinary editors receive actionable public context and can request a counterchange without hidden technical powers',()=>{
 const {state,turn}=engineIntakeFixture();state.pending={id:'ordinary-context',index:150,startAt:state.latestCompletedAt,endAt:'2026-11-27T03:00:00Z',participants:['alice'],proposals:{},variedReading:true};
 const p=characterPacket(state,'alice');assert.ok(p.institutionalContext.roles.some(r=>r.office==='maintenance'&&r.editorId==='jo-porter'));assert.match(p.institutionalContext.practicalRights,/Any editor/);assert.match(p.institutionalContext.decisionSupport,/not a successful change/);assert.ok(!p.character.fourthWall);assert.ok(!p.character.strategicContext);assert.ok(!JSON.stringify(p.institutionalContext).includes('installedAt'));
 const paths=p.institutionalContext.responsePaths;assert.equal(paths.counterchange.action,'policy');assert.ok(paths.counterchange.eligibleReferences.length);assert.ok(paths.counterchange.eligibleReferences.every(id=>p.knownEventIds.includes(id)));assert.match(paths.counterchange.instruction,/programming expertise is not required/);assert.match(paths.office,/actual roles/);assert.match(paths.independence,/No imagined conversations/);
 for(const role of p.institutionalContext.roles)assert.ok(p.knownEventIds.includes(role.source));
 state.pending=null;const out=turn('alice',{action:'policy',articleId:null,title:'Keep ordinary corrections visible',body:'Please show pending corrections beside the current page, with their reasons.',references:['request-maintenance'],backendRequest:{goal:'Make delayed corrections understandable to readers.',change:'Show pending corrections beside the current page.',validation:'Verify current and pending wording are clearly distinguished.'}});
 assert.equal(out.result.cycle.outcomes[0].outcome,'accepted');assert.ok(state.backendChanges.some(r=>r.editorId==='alice'&&r.status==='queued'));
});

test('sampled public operations include the exact older record they depend on without exposing private state',()=>{
 const {state,f}=engineIntakeFixture({clearance:true});f.features.push(...state.officeFeatures.filter(x=>x.feature==='procedural-clearance'));
 const claims=[];for(let i=0;i<10;i++)claims.push(f.act('admission','submit',{articleId:'knowledge',revisionId:'revision-two',claim:'Knowledge links [[care]].',criterion:'Accuracy',references:['revision-two']},'martin-reed'));
 const target={office:'admission',op:'review',id:claims[0].id,version:claims[0].version,status:'admitted',reason:'Review the exact claim.',references:['revision-two']};
 const ref=f.act('procedure','reference',{policyId:'policy-one',ambiguity:'Meaning of claim.',target},'adrian-keene');
 state.pending={id:'dependency-context',index:150,startAt:state.latestCompletedAt,endAt:'2026-11-27T03:00:00Z',participants:['alice'],proposals:{},variedReading:true};
 const p=characterPacket(state,'alice');assert.ok(p.offices.procedure.records.some(r=>r.id===ref.id));assert.ok(p.offices.admission.records.some(r=>r.id===claims[0].id));assert.ok(p.knownEventIds.includes(claims[0].id));assert.ok(p.officeEvidence.some(e=>e.id===claims[0].id));assert.ok(p.offices.admission.records.length<=12);const evidence=p.officeEvidence.find(e=>e.id===claims[0].id),actual=state.events.find(e=>e.id===claims[0].id);assert.deepEqual(evidence.officeDecision,actual.officeDecision);assert.ok(p.officeEvidence.every(e=>e.timestamp<=p.window.startAt));evidence.officeDecision.op='mutated-copy';assert.notEqual(actual.officeDecision.op,'mutated-copy');
});
