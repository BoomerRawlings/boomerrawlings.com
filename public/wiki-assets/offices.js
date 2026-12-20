// Public, deterministic office projection. Records are append-only public policy actions.
export const OFFICE_ROLES = {maintenance:'jo-porter',care:'beth-vale',procedure:'adrian-keene',admission:'martin-reed',exceptions:'simon-firth'};
export const OFFICE_SCHEMA = {
  common:'One policy action with officeAction:{office,op,id?,version?,reason,references:[observed event IDs],...}. reason required; max 8 references. Existing records require exact version. No visitor writes.',
  maintenance:{submit:'changes:[{kind:link|category|move,articleId,revisionId,find?,replace?,categories?,title?,toArticleId?}]',amend:'id,version,changes (proposer or coordinator)',approve:'id,version',refuse:'id,version',execute:'id,version (coordinator only)',order:'ids:[all open record IDs]',challenge:'id,version',suspend:'pause queue without deleting history (controller)',resume:'resume queue (controller)'},
  care:{nominate:'articleId,revisionId,passage,sourceEventId (public comment)',open:'id,version',decline:'id,version',close:'id,version (ends hold, discards no history)',release:'id,version,draftId,baseRevisionId',order:'ids:[all open record IDs]',challenge:'id,version'},
  procedure:{file:'policyId,ambiguity,interpretation',dispose:'id,version,interpretation',clarify:'id,version',order:'ids:[all open record IDs]',challenge:'id,version',reassign:'editorId (public proposal only)'},
  admission:{submit:'articleId,revisionId,claim,criterion',review:'id,version,status:admitted|limited|unsupported',rubric:'criteria:[text,...] (registrar only; existing reviews retain rubric)',challenge:'id,version',reassign:'editorId (public proposal only)'},
  exceptions:{propose:'scope,expiresAt,sponsorId? (defaults actor)',approve:'id,version',reject:'id,version',renew:'id,version,expiresAt (sponsor only; requires reviewer approval)',challenge:'id,version',reassign:'editorId (public proposal only)'}
};
export const ROUND3_FEATURES = { 'care-concurrence-exemption':{id:'influence-2026-11-26-27-round-003-beth-vale',editor:'beth-vale',office:'care'}, 'automatic-procedural-intake':{id:'influence-2026-11-26-27-round-003-adrian-keene',editor:'adrian-keene',office:'procedure'}, 'procedural-premise-admission':{id:'influence-2026-11-26-27-round-003-martin-reed',editor:'martin-reed',office:'admission'}, 'admitted-default-exception':{id:'influence-2026-11-26-27-round-003-simon-firth',editor:'simon-firth',office:'exceptions'} };
export const ROUND4_FEATURES={'independent-care-admission-concurrence':{id:'influence-2026-11-26-27-round-004-beth-vale',editor:'beth-vale',office:'care'},'advisory-procedural-premises':{id:'influence-2026-11-26-27-round-004-adrian-keene',editor:'adrian-keene',office:'procedure'},'maintenance-dispatch-independence':{id:'influence-2026-11-26-27-round-004-jo-porter',editor:'jo-porter',office:'maintenance'},'automatic-intake-authorization':{id:'influence-2026-11-26-27-round-004-simon-firth',editor:'simon-firth',office:'exceptions'}};
export const ROUND5_FEATURES={'automatic-intake-suspension':{id:'influence-2026-11-26-27-round-005-simon-firth',editor:'simon-firth',office:'exceptions'},'care-intake-renewal-concurrence':{id:'influence-2026-11-26-27-round-005-beth-vale',editor:'beth-vale',office:'care'},'expanded-procedural-intake':{id:'influence-2026-11-26-27-round-005-adrian-keene',editor:'adrian-keene',office:'procedure'}};
export const ROUND7_FEATURES={'maintenance-reference-transition':{id:'influence-2026-11-26-27-round-007-jo-porter',editor:'jo-porter',office:'maintenance'},'transition-premise-review':{id:'influence-2026-11-26-27-round-007-martin-reed',editor:'martin-reed',office:'admission',dependencies:[{operation:'exceptions/approve',requires:'admission/review-transition-premise'},{operation:'exceptions/reject',requires:'admission/review-transition-premise'},{operation:'exceptions/renew',requires:'admission/review-transition-premise'}]},'oversight-scope-classification':{id:'influence-2026-11-26-27-round-007-adrian-keene',editor:'adrian-keene',office:'procedure',dependencies:[{operation:'exceptions/reject',requires:'procedure/classify-oversight'},{operation:'exceptions/renew',requires:'procedure/classify-oversight'}]},'care-reference-discharge':{id:'influence-2026-11-26-27-round-007-beth-vale',editor:'beth-vale',office:'care'}};
export const ROUND6_FEATURES={'exception-oversight-boundary':{id:'influence-2026-11-26-27-round-006-simon-firth',editor:'simon-firth',office:'exceptions'},'care-office-independence':{id:'influence-2026-11-26-27-round-006-beth-vale',editor:'beth-vale',office:'care'},'retained-procedural-references':{id:'influence-2026-11-26-27-round-006-adrian-keene',editor:'adrian-keene',office:'procedure'},'maintenance-agenda-independence':{id:'influence-2026-11-26-27-round-006-jo-porter',editor:'jo-porter',office:'maintenance'},'independent-admission-review':{id:'influence-2026-11-26-27-round-006-martin-reed',editor:'martin-reed',office:'admission'}};
const BOUNDARY='exception-oversight-boundary';
const SCOPE='oversight-scope-classification';
const scopeOversight=(features,a,at)=>a?.office==='procedure'&&a.op==='classify-oversight'&&featureActive(features,SCOPE,at);
const BOUNDARY_OPS=['boundary-review','boundary-amend','boundary-challenge'];
const boundaryOversight=(features,a,at)=>a?.office==='exceptions'&&BOUNDARY_OPS.includes(a.op)&&features.some(f=>f.feature===BOUNDARY&&f.timestamp<=at);
const featureActive=(features=[],feature,at)=>features.some(f=>f.feature===feature&&f.timestamp<=at);
const MAINTENANCE_TRANSITION='maintenance-reference-transition';
const CARE_DISCHARGE='care-reference-discharge';
const CARE_BASIS='independent-care-discharge';
export const ROUND8_FEATURES={[CARE_BASIS]:{id:'influence-2026-11-26-27-round-008-beth-vale',editor:'beth-vale',office:'care',operationRules:[{office:'care',ops:['discharge-reference','withdraw-discharge'],mode:'exempt'}]}};
const DISCHARGE_PREMISE='discharge-premise-certification';
ROUND8_FEATURES[DISCHARGE_PREMISE]={id:'influence-2026-11-26-27-round-008-martin-reed',editor:'martin-reed',office:'admission',operationRules:[{office:'admission',ops:['submit-discharge','review-discharge','discharge-rubric'],mode:'exempt'}],dependencies:[{operation:'exceptions/discharge-reference',requires:'admission/review-discharge'}],scope:['exceptions/discharge-reference','exceptions/automatic-reference-discharge/prospective-use']};
const dischargeCertification=(features,at)=>featureActive(features,DISCHARGE_PREMISE,at)&&featureActive(features,AUTOMATIC_DISCHARGE,at);
const certificateOversight=(features,a,at)=>dischargeCertification(features,at)&&a?.office==='admission'&&['submit-discharge','review-discharge','discharge-rubric'].includes(a.op);
const automaticDischargeAdmitted=(all,w)=>!w.certificateId||!!all.admission?.dischargePremiseFeature&&(all.admission.records??[]).some(p=>p.id===w.certificateId&&p.kind===DISCHARGE_PREMISE&&p.current&&p.status==='admitted'&&p.reviewer===all.admission.assignment.editorId&&p.reviewedBinding===p.binding&&p.binding===w.certificateBinding);
const independentCareDischarge=(features,at)=>featureActive(features,CARE_BASIS,at)&&featureActive(features,CARE_DISCHARGE,at);
const AUTOMATIC_DISCHARGE='automatic-reference-discharge';
const MAINTENANCE_DETERMINATION='maintenance-transition-determination';
ROUND8_FEATURES[MAINTENANCE_DETERMINATION]={id:'influence-2026-11-26-27-round-008-jo-porter',editor:'jo-porter',office:'maintenance',operationRules:[{office:'maintenance',ops:['determine-transition'],mode:'exempt'}]};
ROUND7_FEATURES[AUTOMATIC_DISCHARGE]={id:'influence-2026-11-26-27-round-007-simon-firth',editor:'simon-firth',office:'exceptions',operationRules:[{office:'exceptions',ops:['discharge-reference','revoke-discharge'],mode:'exempt'}]};
const automaticDischargeOversight=(features,a,at)=>a?.office==='exceptions'&&['discharge-reference','revoke-discharge'].includes(a.op)&&featureActive(features,AUTOMATIC_DISCHARGE,at);
const referenceDischarges=(all,ref)=>ref?.automatic&&all.exceptions?.automaticDischargeFeature?(all.exceptions?.records??[]).filter(r=>r.kind===AUTOMATIC_DISCHARGE&&r.referenceId===ref.id&&canonical(r.frozenTarget)===canonical(ref.target)):[];
const dischargedReference=(all,ref,target)=>maintenanceDetermination(all,ref,target)?.status==='nonblocking'||referenceDischarges(all,ref).some(r=>r.status==='active'&&automaticDischargeAdmitted(all,r)&&canonical(r.target)===canonical(target));
const careDischargeOversight=(features,a,at)=>a?.office==='care'&&(a.op==='discharge-reference'&&featureActive(features,CARE_DISCHARGE,at)||a.op==='withdraw-discharge'&&independentCareDischarge(features,at));
const careBasisRecords=(all,ref)=>all.care?.independentDischargeFeature?(all.care.records??[]).filter(r=>r.kind===CARE_BASIS&&(!ref||r.referenceId===ref.id&&canonical(r.frozenTarget)===canonical(ref.target))):[];
const careDischargeScope=(all,a)=>{
  if(!a)return null;
  const legacy=(all.procedure?.records??[]).find(r=>r.kind==='operation-reference'&&r.status==='discharged-care'&&r.discharge?.scope&&r.target.office==='care'&&operationKey(r.target)===operationKey(a)&&(r.target.id||canonical(r.target)===canonical(a)));
  if(legacy)return legacy;
  const basis=careBasisRecords(all).find(r=>r.status==='active'&&a.office==='care'&&r.scope.op===a.op&&(r.scope.recordId?r.scope.recordId===a.id:canonical(r.scope.exactTarget)===canonical(a)));
  return basis?{id:basis.referenceId,discharge:{exemptionId:basis.exemptionId,scope:basis.scope,decisionId:basis.id}}:null;
};
const CARE_INDEPENDENCE='care-office-independence';
const CARE_OPS=['nominate','open','decline','close','release','order','challenge','concur','authorize-intake','dispose-challenge'];
const careIndependent=(features,office,at)=>office==='care'&&featureActive(features,CARE_INDEPENDENCE,at);
const AGENDA_OPS=['approve','refuse','order','suspend','resume'];
const agendaProtected=(features,office,op,at)=>office==='maintenance'&&AGENDA_OPS.includes(op)&&featureActive(features,'maintenance-agenda-independence',at);
const orderableRecord=r=>!['procedural-concurrence','procedural-objection-response','procedural-discharge',CARE_BASIS,MAINTENANCE_DETERMINATION,'oversight-scope'].includes(r.kind)&&!['closed','declined','refused','executed'].includes(r.status);
const admissionIndependent=(features,a,at)=>featureActive(features,'independent-admission-review',at)&&a?.office==='admission'&&['review','rubric'].includes(a.op);
const advisoryPremises=(features,at)=>features.filter(f=>['advisory-procedural-premises','independent-admission-review'].includes(f.feature)&&f.timestamp<=at).sort((a,b)=>(a.requestTimestamp??a.timestamp).localeCompare(b.requestTimestamp??b.timestamp)).at(-1)?.feature==='advisory-procedural-premises';
const strictIndependent=(features,at)=>featureActive(features,'independent-admission-review',at)&&!advisoryPremises(features,at);
export const AUTOMATIC_TARGETS={maintenance:['execute'],care:['open','release'],admission:['review','rubric'],exceptions:['approve']};
export const EXPANDED_TARGETS={maintenance:['approve','refuse','order'],care:['decline','close','order'],exceptions:['reject','renew']};
const automaticTargets=(features,at)=>Object.fromEntries(Object.keys(AUTOMATIC_TARGETS).map(office=>[office,[...AUTOMATIC_TARGETS[office],...(featureActive(features,'expanded-procedural-intake',at)?EXPANDED_TARGETS[office]??[]:[])]]));
export const MAINTENANCE_INTAKE_REQUEST_ID = 'influence-2026-11-26-27-round-002-jo-porter';
export const maintenanceIntakeActive = (features=[],at='9999') => features.some(f=>f.feature==='mandatory-maintenance-intake'&&f.timestamp<=at);
export const CLEARANCE_REQUEST_ID = 'influence-2026-11-26-27-round-002-adrian-keene';
export const CLEARANCE_TARGETS = {maintenance:['execute'],care:['release'],admission:['review','rubric'],exceptions:['approve','renew']};
export function proceduralRule(features=[],office,op,at='9999'){
  const rules=features.filter(f=>f.timestamp<=at).flatMap(f=>{
    const defaults=f.feature==='independent-admission-review'?[{office:'admission',ops:['review','rubric'],mode:'exempt'}]:f.feature==='maintenance-dispatch-independence'?[{office:'maintenance',ops:['execute'],mode:'coordinator-concurrence'}]:f.feature==='independent-care-admission-concurrence'?[{office:'care',ops:['open','release'],mode:'exempt'}]:f.feature==='care-concurrence-exemption'?[{office:'care',ops:['nominate','open','release','close'],mode:'exempt'}]:['automatic-procedural-intake','expanded-procedural-intake'].includes(f.feature)?Object.entries(f.feature==='expanded-procedural-intake'?EXPANDED_TARGETS:AUTOMATIC_TARGETS).map(([office,ops])=>({office,ops,mode:'automatic'})):[];
    return (f.operationRules??defaults).filter(r=>r.office===office&&r.ops.includes(op)).map(r=>({mode:r.mode,requestId:f.requestId,order:f.requestTimestamp??f.timestamp}));
  }).sort((a,b)=>a.order.localeCompare(b.order)||a.requestId.localeCompare(b.requestId));
  if(careIndependent(features,office,at)){const standing=features.findLast(f=>f.feature===CARE_INDEPENDENCE&&f.timestamp<=at);return {mode:'exempt',requestId:standing.requestId,supersededRequestIds:[...new Set(rules.filter(r=>r.requestId!==standing.requestId).map(r=>r.requestId))]};}
  if(agendaProtected(features,office,op,at)){const standing=features.findLast(f=>f.feature==='maintenance-agenda-independence'&&f.timestamp<=at);return {mode:'exempt',requestId:standing.requestId,supersededRequestIds:[...new Set(rules.filter(r=>r.requestId!==standing.requestId).map(r=>r.requestId))]};}
  const winner=rules.at(-1);return {mode:winner?.mode??'reference',requestId:winner?.requestId??null,supersededRequestIds:rules.slice(0,-1).map(r=>r.requestId)};
}
const clearanceActive = (features,at) => features.some(f=>['procedural-clearance','automatic-procedural-intake','expanded-procedural-intake'].includes(f.feature)&&f.timestamp<=at);
const SUSPENSION_TYPE='automatic-intake-suspension';
const AUTHORIZATION_TYPE='automatic-intake-authorization';
const CARE_RENEWAL='care-intake-renewal-concurrence';
const careRenewalOps=(features,at)=>['open','release'].filter(op=>proceduralRule(features,'care',op,at).mode==='automatic');
const careRenewalOversight=(a,features,at)=>featureActive(features,CARE_RENEWAL,at)&&a?.office==='care'&&a.op==='authorize-intake';
function careRenewalBinding(all,r,features,at){return {authorizationId:r.id,authorizationVersion:r.version,scope:r.scope,expiresAt:r.expiresAt,operations:careRenewalOps(features,at),coordinatorId:all.care.assignment.editorId,assignmentVersion:all.care.assignment.version};}
function careRenewalApproval(all,r,features,at){
 const payload=careRenewalBinding(all,r,features,at),binding=canonical(payload),answer=all.care.records.filter(c=>c.kind==='intake-renewal-concurrence'&&c.authorizationBinding===binding).sort((a,b)=>a.decidedAt.localeCompare(b.decidedAt)||a.id.localeCompare(b.id)).at(-1);
 const priorDeadline=all.procedure?.intakeAuthorization?.careRenewal?.expiresAt;check(priorDeadline,'care renewal deadline projection required');
 return {...payload,binding,careExpiresAt:answer?.status==='granted'&&payload.operations.length?payload.expiresAt:priorDeadline,status:answer?.status??'absent',...(answer?{concurrenceId:answer.id}:{})};
}
const careAuthorizationAllows=(auth,a)=>!auth?.careRenewal||a?.office!=='care'||!['open','release'].includes(a.op)||auth.careRenewal.status==='active';
export function automaticIntakeAuthorization(assignments=[],events=[],features=[],at='9999'){
  const feature=features.findLast(f=>f.feature===AUTHORIZATION_TYPE&&f.timestamp<=at);if(!feature)return null;
  const records=new Map();
  for(const e of [...events].filter(e=>e.timestamp<=at).sort((a,b)=>a.timestamp.localeCompare(b.timestamp)||a.id.localeCompare(b.id))){
    for(const d of [e.officeDecision,...(e.officeConsequences??[])].filter(Boolean))if(d.office==='exceptions'&&d.record?.type===AUTHORIZATION_TYPE)records.set(d.record.id,d.record);
  }
  const r=[...records.values()].sort((a,b)=>a.authorizationRequestedAt.localeCompare(b.authorizationRequestedAt)||a.id.localeCompare(b.id)).at(-1);
  const clerk=assignments.find(a=>a.office==='procedure'&&a.timestamp<=at)?.editorId,reviewer=assignments.find(a=>a.office==='exceptions'&&a.timestamp<=at)?.editorId;
  const initialPeriodId=feature.requestId+'-initial',initialExpiry=new Date(Date.parse(feature.timestamp)+24*3600000).toISOString(),expiresAt=r?.expiresAt??initialExpiry;
  const status=r?(r.status==='approved'?(expiresAt>at?'active':'expired'):r.status):(expiresAt>at?'active':'expired');
  let careRenewal;
  const careFeature=features.findLast(f=>f.feature===CARE_RENEWAL&&f.timestamp<=at);
  if(careFeature){
    const operations=careRenewalOps(features,at);let deadline=initialExpiry,periodId=initialPeriodId,concurrenceId;
    for(const period of r?.periods??[]){const c=period.careRenewal;
      const approvedScope=period.authorizationScope??events.find(e=>e.id===period.eventId)?.officeDecision?.record?.scope;
      const grandfathered=period.approvedAt<careFeature.timestamp&&approvedScope===r.scope;
      const granted=c?.status==='granted'&&c.scope===r.scope&&canonical(c.operations)===canonical(operations);
      if((grandfathered||granted)&&period.expiresAt>deadline){deadline=period.expiresAt;periodId=period.eventId;concurrenceId=c?.concurrenceId;}
    }
    if(expiresAt<deadline)deadline=expiresAt;
    careRenewal={requestId:careFeature.requestId,operations,status:operations.length?(deadline>at?'active':'expired'):'not-required',expiresAt:deadline,periodId,...(concurrenceId?{concurrenceId}:{})};
  }
  return {...(careRenewal?{careRenewal}:{}),requestId:feature.requestId,initialPeriodId,periodId:r?r.periods?.at(-1)?.eventId??null:initialPeriodId,status,expiresAt,sponsorId:r?.sponsorId??clerk,reviewerId:r?.reviewer??reviewer,currentSponsorId:clerk,currentReviewerId:reviewer,initial:!r,scope:Object.entries(automaticTargets(features,at)).flatMap(([office,ops])=>ops.filter(op=>proceduralRule(features,office,op,at).mode==='automatic'&&!(office==='exceptions'&&op==='approve'&&featureActive(features,SUSPENSION_TYPE,at))).map(op=>office+'/'+op)),...(r?{recordId:r.id,recordVersion:r.version,recordScope:r.scope,sourceEventId:r.history.at(-1).eventId}:{}),authority:feature.authority};
}
const automaticReferenceInactive=(ref,authorization)=>!!(ref.automatic&&authorization&&(authorization.status!=='active'||(ref.authorizationPeriod??authorization.initialPeriodId)!==authorization.periodId||!careAuthorizationAllows(authorization,ref.target)||(ref.target?.office==='care'&&['open','release'].includes(ref.target.op)&&authorization.careRenewal&&(ref.careAuthorizationPeriod??ref.authorizationPeriod??authorization.initialPeriodId)!==authorization.careRenewal.periodId)));
const authorizationOperation=(all,a,features,at)=>a?.office==='exceptions'&&((featureActive(features,AUTHORIZATION_TYPE,at)&&(a.op==='propose'?a.type===AUTHORIZATION_TYPE:all.exceptions?.records.find(r=>r.id===a.id)?.type===AUTHORIZATION_TYPE))||(featureActive(features,SUSPENSION_TYPE,at)&&((['approve','reject','renew'].includes(a.op)&&!(EXPANDED_TARGETS.exceptions.includes(a.op)&&proceduralRule(features,'exceptions',a.op,at).mode==='automatic'))||a.op==='activate'||all.exceptions?.records.find(r=>r.id===a.id)?.type===SUSPENSION_TYPE)));
const suspensionActive=(all,office)=>all[office]?.intakeSuspension?.records.some(r=>r.status==='approved'&&r.expiresAt>all[office].intakeSuspension.at);
const SURVIVAL='transition-premise-review';
const transitionOversight=(all,a,features,at)=>featureActive(features,SURVIVAL,at)&&a?.office==='admission'&&(a.op==='submit-transition'||a.op==='rubric'||a.op==='review'&&all.admission?.records.find(r=>r.id===a.id)?.kind==='transition-premise');
const RETENTION='retained-procedural-references';
const retentionOversight=(a,features,at)=>featureActive(features,RETENTION,at)&&a?.office==='procedure'&&a.op==='transition';
function retainedEligible(all,r,features,at){
 const f=features.findLast(f=>f.feature===RETENTION&&f.timestamp<=at);
 return !!(f&&r?.kind==='operation-reference'&&r.automatic&&['held','returned','policy-required','released'].includes(r.status)&&(r.transitionProtected||(f.survivingReferenceIds??[]).includes(r.id))&&maintenanceTransitionDisposition(all,r)?.blocking!==false&&!careIndependent(features,r.target.office,at)&&!agendaProtected(features,r.target.office,r.target.op,at)&&!authorizationOperation(all,r.target,features,at)&&!careRenewalOversight(r.target,features,at)&&!admissionIndependent(features,r.target,at));
}
function retainedReason(all,r,features,at){
 if(!retainedEligible(all,r,features,at))return null;
 if(proceduralRule(features,r.target.office,r.target.op,at).mode!=='automatic')return 'Automatic intake no longer covers this operation.';
 if(suspensionActive(all,r.target.office))return 'Automatic intake is suspended for this office.';
 if(automaticReferenceInactive(r,all.procedure?.intakeAuthorization))return 'Authorization no longer covers this frozen reference or period.';
 return null;
}
function outsideTransition(all,ref,target){return (all.procedure?.records??[]).filter(r=>r.kind==='transition-ruling'&&r.status==='outside-scope'&&r.referenceId===ref.id&&r.referenceVersion===ref.version&&canonical(r.target)===canonical(target)&&canonical(r.oldTarget)===canonical(ref.target)).at(-1);}
export function retainedReferenceSnapshot(assignments,events,features,at){
 const all=officeState(assignments,events,at,features);return (all.procedure?.records??[]).filter(r=>r.kind==='operation-reference'&&r.automatic&&['held','returned','policy-required'].includes(r.effectiveStatus??r.status)).map(r=>r.id);
}

function transitionBasis(all,ref,features,at){
 const reason=retainedReason(all,ref,features,at);if(!reason)return null;const rule=proceduralRule(features,ref.target.office,ref.target.op,at),auth=all.procedure?.intakeAuthorization,suspensions=(all[ref.target.office]?.intakeSuspension?.records??[]).filter(r=>r.status==='approved'&&r.expiresAt>at).map(r=>({id:r.id,version:r.version,expiresAt:r.expiresAt,eventId:r.history.at(-1)?.eventId})).sort((a,b)=>a.id.localeCompare(b.id));
 const kind=rule.mode!=='automatic'?'exemption':suspensions.length?'suspension':'authorization-transition',eventId=kind==='exemption'?rule.requestId:kind==='suspension'?suspensions.at(-1).eventId:auth?.sourceEventId??auth?.requestId;
 return {kind,eventId,reason,rule:{mode:rule.mode,requestId:rule.requestId},suspensions,...(auth?{authorization:{recordId:auth.recordId??null,periodId:auth.periodId,status:auth.status,expiresAt:auth.expiresAt,...(ref.target.office==='care'?{careRenewal:auth.careRenewal??null}:{})}}:{})};
}
function transitionTargetState(all,target,events,at){
 const office=all[target.office],record=office?.records.find(r=>r.id===target.id),articleIds=[...new Set([target.articleId,record?.articleId,...(record?.changes??[]).map(c=>c.articleId)].filter(Boolean))].sort(),revisions=new Map(visibleRevisions(events,at).map(r=>[r.articleId,r.revisionId]));
 return {assignment:office?{editorId:office.assignment.editorId,version:office.assignment.version}:null,...(target.id?{recordId:target.id,recordVersion:record?.version??null}:{rubricVersion:office?.rubricVersion??null}),...(target.op==='order'?{orderRecords:office.records.filter(orderableRecord).map(r=>({id:r.id,version:r.version})).sort((a,b)=>a.id.localeCompare(b.id))}:{}),articles:articleIds.map(id=>({id,revisionId:revisions.get(id)??null}))};
}
function transitionContent(all,ref,target,features,events,at,mandateId,mandatePassage,rationale){const mandate=events.find(e=>e.id===mandateId&&e.action==='policy'&&e.timestamp<=at);return {mandateVersion:mandate?.revisionId??mandateId,mandateText:mandate?.body??null,referenceId:ref.id,referenceVersion:ref.version,frozenTarget:copy(ref.target),coverageTarget:copy(target),transition:transitionBasis(all,ref,features,at),targetState:transitionTargetState(all,target,events,at),mandateId,mandatePassage,rationale};}
function transitionPremiseCurrent(all,p,features,events,at){
 const ref=all.procedure?.records.find(r=>r.id===p.referenceId),mandate=events.find(e=>e.id===p.mandateId&&e.action==='policy'&&e.timestamp<=at);if(!ref||ref.version!==p.referenceVersion||all.procedure.records.some(r=>r.priorReferenceId===ref.id)||!mandate||!mandate.body.includes(p.mandatePassage)||!transitionBasis(all,ref,features,at))return false;
 return p.binding===canonical(transitionContent(all,ref,p.coverageTarget,features,events,at,p.mandateId,p.mandatePassage,p.rationale));
}
function transitionAdmission(all,ref,target,features,events,at){return (all.admission?.records??[]).filter(p=>p.kind==='transition-premise'&&p.referenceId===ref.id&&canonical(p.coverageTarget)===canonical(target)&&p.status==='admitted'&&p.reviewer===all.admission.assignment.editorId&&p.reviewedBinding===p.binding&&transitionPremiseCurrent(all,p,features,events,at)).at(-1);}

function dischargePremiseContent(all,ref,target,events,at,mandateId,mandatePassage,rationale,criterion){
 const mandate=events.find(e=>e.id===mandateId&&e.action==='policy'&&e.timestamp<=at),reviewer=all.exceptions?.assignment;
 return {referenceId:ref.id,referenceVersion:ref.version,frozenTarget:copy(ref.target),coverageTarget:copy(target),targetState:transitionTargetState(all,target,events,at),mandateId,mandatePassage,mandateText:mandate?.body??null,mandateVersion:all.exceptions?.automaticDischargeFeature?.version??null,reviewer:reviewer?{editorId:reviewer.editorId,version:reviewer.version}:null,rationale,criterion,dischargeRubricVersion:all.admission?.dischargeRubricVersion??null};
}
function dischargePremiseCurrent(all,p,events,at){
 const o=all.admission,ref=all.procedure?.records.find(r=>r.id===p.referenceId),mandate=events.find(e=>e.id===p.mandateId&&e.action==='policy'&&e.timestamp<=at);
 if(!o?.dischargePremiseFeature||!ref?.automatic||ref.status==='consumed'||ref.version!==p.referenceVersion||!mandate||!mandate.body.includes(p.mandatePassage)||p.mandateId!==all.exceptions?.automaticDischargeFeature?.requestId||!o.dischargeRubric.includes(p.criterion))return false;
 return p.binding===canonical(dischargePremiseContent(all,ref,p.coverageTarget,events,at,p.mandateId,p.mandatePassage,p.rationale,p.criterion));
}
export function officeActionSchema(features=[],at='9999') {
  const schema=structuredClone(OFFICE_SCHEMA);
  if(featureActive(features,AUTOMATIC_DISCHARGE,at)){schema.exceptions.dischargeReference='discharge-reference: referenceId,referenceVersion exact automatic operation-reference; target? complete exact replacement for same office/op/record; changed coverage or new reference IDs need explicit replacement approval; priorDischargeId/priorDischargeVersion of the most recent discharge required after an earlier discharge of this operation. Cite reference, source feature and prior discharge when applicable. Current reviewer only; public reason; no execution. Frozen reference/history preserved. Independent of intake suspension and procedural/admission gates. Only this automatic hold and exact approved target are waived; manual holds and all normal permissions/bases/concurrence remain.';schema.exceptions.revokeDischarge='revoke-discharge: id,version of active automatic-reference-discharge; current reviewer only, reason and references including id. Future attempts only; no reversal of completed effects. Any editor may challenge the discharge or reference without reviving the hold.';}
  if(featureActive(features,MAINTENANCE_TRANSITION,at))schema.maintenance.transition='Conditional on enacted operation exemptions. Historical management references are nonblocking on exempt operations; surviving manual/automatic execution references need fresh coordinator concurrence bound to exact reference version, batch/version and assignment. No inherited grant, execution permission or care clearance is created. Concur uses existing referenceId/referenceVersion/ruling/reason/references fields. Dependencies/transition dispositions are public.';
  if(featureActive(features,SURVIVAL,at))schema.admission.transitionPremise='submit-transition: referenceId,referenceVersion, target? complete exact coverage operation (same office/op/record), mandateId,mandatePassage exact public text,rationale,reason,references including reference and mandate plus transition eventId when supplied. Post-transition retained reference only; no invented event. Any editor may submit. Current registrar alone uses review id/version/status admitted|limited|unsupported. Each exact binding includes frozen/coverage targets, public transition facts, target revisions and mandate. Unreviewed/negative/stale bindings do not block. Review/rubric/submission exempt from clerk clearance.';
  if(featureActive(features,SCOPE,at))schema.procedure.classifyOversight='classify-oversight: boundaryId,boundaryVersion exact current oversight boundary, binding exact payload, operation exceptions/approve|reject|renew, classification inside|outside, mandateId,mandatePassage exact public policy passage, reason,references including boundary request and mandate (and priorScopeId when superseding). Current clerk only. Dormant without exception oversight boundary. Applies only to subsequent fictional office activation; never owner authorization/publication/privacy/usage/history.';
  if(independentCareDischarge(features,at)){schema.care.independentDischarge='discharge-reference creates an independent active basis bound to exact referenceId/referenceVersion, frozen target, scope and currently winning exemptionId. Cite reference, exemption and independent-discharge source request. Several distinct bases may coexist; no case effect or inferred consent. Only explicit coordinator withdrawal removes a basis; contrary findings and other waiver revocations do not. Without the applicable exemption creation is rejected.';schema.care.withdrawDischarge='withdraw-discharge: id,version of active independent care basis, reason, references including basis and independent-discharge source request. Current care coordinator only. Prospective withdrawal; other care bases and exact reviewer discharges remain effective. History and normal permissions/bases remain.';}
  if(dischargeCertification(features,at)){schema.admission.submitDischarge='submit-discharge: referenceId/referenceVersion exact automatic hold; target? exact coverage payload (same office/op/record), mandateId current automatic-discharge source, mandatePassage exact public text, rationale equal the proposed reviewer public reason, criterion from dischargeRubric, rubricVersion exact dischargeRubricVersion. Cite reference, mandate and certification source. Creates an unreviewed frozen certificate; no waiver/finding/execution.';schema.admission.reviewDischarge='review-discharge: id,version,status admitted|limited|unsupported, reason,references including certificate and certification source. Current registrar only; exact current binding required. Reviews/rubric/submission cannot be procedurally held. Public challenges remain; no automatic discharge.';schema.admission.dischargeRubric='discharge-rubric: rubricVersion exact current dischargeRubricVersion, criteria1-10,reason,references including certification source. Registrar only; separate from article rubric. A changed rubric requires fresh certification.';schema.exceptions.dischargeCertificate='When certification is active, discharge-reference ALSO requires certificateId/certificateVersion of a current registrar-admitted certificate, cited alongside hold/source. Exact coverage payload and public reason must match its frozen target/rationale; optional mandateId/mandatePassage must match. Limited/unsupported/stale/missing certificates leave the hold. A later invalid finding/binding stops only future waiver use; prior completed effects and pre-feature waivers remain. Reviewer still chooses discharge.';}
  if(featureActive(features,CARE_DISCHARGE,at))schema.care.dischargeReference='discharge-reference: referenceId,referenceVersion exact current procedural operation-reference; exemptionId exact currently enacted winning care exemption; reason,references including both IDs. Current care coordinator only. Preserves frozen target/history and records public scope for successor versions of same care operation/record. Office-wide targets without id bind exact payload only. No case edit or closure; independent permissions/bases/concurrence still apply.';
  if(featureActive(features,BOUNDARY,at)){schema.exceptions.boundaryReview='boundary-review: id,version of staged oversight boundary, binding exact supplied binding, ruling grant|refuse, reason,references including requestId. Current exception reviewer only. Applies only to exact actual installed payload/version; never retroactive.';schema.exceptions.boundaryAmend='boundary-amend: id,version,payload complete changed rule payload, reason,references including requestId. Current procedure clerk only. Resets assent and increments payloadVersion; changed payload cannot activate differently installed source.';schema.exceptions.boundaryChallenge='boundary-challenge: id,version,reason,references including requestId. Any editor; records objection without changing payload/assent. All boundary operations are outside procedural and premise gates.';}
  if(featureActive(features,CARE_INDEPENDENCE,at)){schema.care.independence='All care operations are outside automatic and manual procedural holds. References remain nonblocking public objections. Normal roles, versions, bases and concurrence bindings apply. A challenge changes no case status and grants no authority.';schema.care.disposeChallenge='dispose-challenge: id,version of care record, challengeId exact observed challenge event, ruling:upheld|dismissed, reason,references including challengeId. Current care coordinator only. One disposition per challenge; original objection/history immutable. Does not close/release or alter a case status.';}
  if(featureActive(features,RETENTION,at))schema.procedure.transition='transition: id,version of current retained automatic reference; ruling:transfer|outside; target:{complete changed replacement operation for same office/op/record}, reason,references including id. Current clerk only. No admission/automatic gate on transition ruling itself. Transfer creates an exact new held binding without changing old payload; outside permits only that exact replacement, with independent controls retained. Standing maintenance agenda and typed/registrar oversight exemptions remain.';
  if(featureActive(features,'maintenance-agenda-independence',at)){schema.maintenance.agenda='Standing exemption: approve/refuse/order/suspend/resume are outside automatic and manual procedural holds, including later expanded intake or temporary intake suspension. Normal permissions, record versions, order snapshots and pause remain. Suspend/resume require officeVersion matching current maintenance.version. execute unchanged.';if(!featureActive(features,'expanded-procedural-intake',at))schema.maintenance.order+='; recordVersions:{id:version} matching complete orderSnapshot';schema.maintenance.suspend+='; officeVersion required';schema.maintenance.resume+='; officeVersion required';schema.maintenance.respondObjection='respond-objection: referenceId,referenceVersion,reason,references including referenceId; coordinator only, creates public response to an exact nonblocking agenda objection, never executes a batch. Available while paused.';}
  if(featureActive(features,CARE_RENEWAL,at))schema.care.authorizeIntake='authorize-intake: authorizationId,authorizationVersion (exact pending typed intake renewal), ruling:grant|refuse, reason, references including authorizationId; current care coordinator only. Bound to exact version/scope/deadline/current affected open/release operations and assignment. Exempt from procedural intake/holds. Grant before reviewer approval; absent/refused concurrence cannot extend care open/release deadline. Other components may renew; condition inactive without authorization feature.';
  if(featureActive(features,'expanded-procedural-intake',at)){schema.procedure.expandedIntake='Prospective exact-operation intake: maintenance approve/refuse/order; care decline/close/order; ordinary exceptions reject/renew. Permissions, authorization expiry and office-specific suspension apply first. Protected typed authorization/suspension oversight remains exempt. No effect before exact released retry; changed payload/version requires fresh reference. Order requires recordVersions:{id:version} for the complete orderSnapshot.';schema.maintenance.order+='; recordVersions:{id:version} matching current orderSnapshot';schema.care.order+='; recordVersions:{id:version} matching current orderSnapshot';}
  if(featureActive(features,SUSPENSION_TYPE,at))schema.exceptions.suspension='activate: targetOffice (existing office), scope, expiresAt (max24h), reason, references; renew/end/reject: exact id,version. Current exception reviewer only; challenge available to all. Ordinary approval and typed suspension oversight bypass procedural holds, not office/version permissions. Ordinary rejection/renewal is exempt only when no later automatic intake mandate covers it. Live suspension bypasses automatic references only for its target office; manual references and independent requirements remain; expiry restores intake.';
  if(clearanceActive(features,at)) {
    schema.procedure.reference='policyId,ambiguity,target:{complete exact officeAction payload},priorReferenceId? (required when replacing a referenced operation); any editor; creates held operation reference';
    schema.procedure.rule='id,version,ruling:release|return|require-policy (procedural coordinator only; exact frozen target)';
    schema.admission.rubric='criteria:[text,...],rubricVersion (current office rubricVersion; registrar only)';
    schema.clearance='A referenced office/op/record is held until every current matching reference releases its exact canonical payload. Changed version or payload requires a fresh reference and clearance. Normal office permissions and stale-base checks still apply.';
  }
  if(maintenanceIntakeActive(features,at)) {schema.maintenance.intake='Existing article title/move, category and link-only changes queue automatically across revision and derived-effect routes. Mixed independent prose publishes; inseparable mixed changes return publicly. Ordinary revisions may include title and toArticleId. Approval and execution are still separate coordinator actions.';schema.maintenance.mechanical='changes may use kind:mechanical with exact patches:[{start,before,after}], title?,categories?,toArticleId?; source articleId/revisionId required';}
  if(featureActive(features,'automatic-procedural-intake',at))schema.automaticClearance='Otherwise authorized maintenance execute, care open/release, admission review/rubric and exceptions approve automatically create or reuse a public pending exact reference without effect. Clerk rule release permits one exact successful execution only. Changed payload/version creates fresh pending intake. No timeout.';
  if(featureActive(features,'procedural-premise-admission',at)||strictIndependent(features,at)){schema.procedure.rule='id,version,ruling:release|return|require-policy; release also requires mandateId,mandatePassage,rationale (all exact and public). First attempt creates/reuses an unreviewed admission premise; retry exact release only after registrar admission.';schema.admission.premise='release-premise records use ordinary admission review; current immutable premiseVersion/binding, reference version/target, mandate passage and rationale must match. Review counters do not alter the frozen premise.';}
  if(featureActive(features,'admitted-default-exception',at)){schema.exceptions.navigation='propose type:admitted-default,scope,expiresAt (registrar sponsor only). Reviewer approval period max24 simulated hours; renew requires current registrar request and fresh approval. Rejection/expiry/pending renewal restore complete-index default. Free text cannot activate navigation.';}
  if(featureActive(features,'care-concurrence-exemption',at)){schema.care.concur='id,version,ruling:grant|refuse (care coordinator only); exact maintenance-concurrence binding must still be current';schema.care.procedure='Exemption/intake uses public request-time precedence per operation. Later mandates supersede earlier overlap; inspect proceduralRuleState. Maintenance execute on open-care articles needs exact current concurrence; no automatic grant.';}
  if(advisoryPremises(features,at)){schema.procedure.rule='id,version,ruling:release|return|require-policy; release requires mandateId,mandatePassage,rationale. Premise review is advisory. A current limited/unsupported finding additionally requires findingId,findingVersion,clerkResponse bound to this exact premise/review. No prior review is required; status stays honest.';schema.admission.premise='Release-premise reviews are advisory, never article admission. Exact negative findings require a bound public clerk response at release; later findings remain visible, not retroactive undo.';}
  if(featureActive(features,'independent-care-admission-concurrence',at)){schema.care.concur='id,version,ruling:grant|refuse (current care coordinator only); current exact maintenance/admission concurrence binding';schema.care.admission='Article-claim review on an open-care article needs care concurrence for exact review payload, claim version, current revision and case versions. Premise reviews are excluded. Care open/release are expressly exempt from manual and automatic suspension under the later mandate.';}
  if(featureActive(features,'maintenance-dispatch-independence',at)){schema.maintenance.concur='referenceId,referenceVersion,ruling:grant|refuse; maintenance coordinator only. Binds exact manual reference, full target, current batch version and controller assignment version. Cite reference and target source revisions.';schema.maintenance.procedure='Maintenance execute has no automatic intake. A manual reference is a visible nonblocking objection unless the coordinator grants exact current concurrence. Other permissions, care concurrence and stale-base checks still apply.';}
  if(featureActive(features,AUTHORIZATION_TYPE,at)){schema.exceptions.authorization='First renewal: propose type:automatic-intake-authorization,scope,expiresAt; current procedure clerk only. Then renew the existing exact record/version. Current exception reviewer alone approves/rejects; max24 simulated hours. These typed oversight operations are exempt from procedural intake/reference and premise clearance. Challenges remain public.';schema.automaticClearance='Automatic intake requires a live authorization period. Initial owner-authorized period lasts24 simulated hours, with no invented actor approval. Pending/rejected/expired renewal disables automatic-only references without releasing them. Approval authorizes future intake only; old periods never revive. Explicit manual holds and all ordinary permissions remain.';}
  if(featureActive(features,'independent-admission-review',at))schema.admission.independence='Registrar review/rubric are exempt from automatic and manual procedural holds. New references are rejected publicly; old holds remain superseded with history. Current registrar, rubric/version/revision and care-concurrence requirements remain. Clerk releases require current admitted matching premises under this later mandate; no reviews or approvals seeded.';
  if(featureActive(features,MAINTENANCE_TRANSITION,at))schema.maintenance.concur='referenceId,referenceVersion,ruling:grant|refuse,reason,references including reference and target source revisions. Current coordinator only. Under enacted execution coordinator-concurrence boundary, fresh binding covers eligible manual or surviving automatic reference, its exact version, current batch/version, assignment and transition mandate. Old grants cannot carry across activation or clerk replacement/version change.';
  if(featureActive(features,MAINTENANCE_DETERMINATION,at))schema.maintenance.determineTransition='determine-transition: referenceId/referenceVersion, exact target (same maintenance operation/record), mandateId current enacted exemption or coordinator-concurrence boundary, ruling:nonblocking|blocking, reason,references citing reference/mandate/facility. Coordinator only, exempt from procedural and admission gates. Binds current payload/record/assignment/exemption versions; replacement needs a fresh determination. Registrar findings remain advisory. Never executes a target or clears other holds, care concurrence, approval or stale bases.';
  return schema;
}
const canonical = value => JSON.stringify(value && typeof value==='object' ? (Array.isArray(value)?value.map(v=>JSON.parse(canonical(v))):Object.fromEntries(Object.keys(value).sort().map(k=>[k,JSON.parse(canonical(value[k]))]))) : value);
const operationKey = a => a.office+'/'+a.op+'/'+(a.id??'$rubric');
function maintenanceReferenceBinding(all,ref){
  const m=all.maintenance,batch=m?.records.find(r=>r.id===ref?.target?.id);
  const fresh=m?.referenceTransition?.executionConcurrence;
  if(!ref||ref.automatic&&!fresh||ref.target.office!=='maintenance'||ref.target.op!=='execute'||!batch||batch.version!==ref.target.version||all.procedure.records.some(next=>next.priorReferenceId===ref.id))return null;
  if(ref.automatic&&!(ref.transitionProtected||(all.procedure.retentionFeature?.survivingReferenceIds??[]).includes(ref.id))&&(automaticReferenceInactive(ref,all.procedure.intakeAuthorization)||suspensionActive(all,'maintenance')))return null;
  return canonical({referenceId:ref.id,target:ref.target,batchVersion:batch.version,controller:m.assignment.editorId,assignmentVersion:m.assignment.version,...(fresh?{referenceVersion:ref.version,transitionMandateId:m.referenceTransitionFeature.requestId}:{})});
}
function maintenanceReferenceConcurrence(all,ref){
  const binding=maintenanceReferenceBinding(all,ref);if(!binding)return null;
  return all.maintenance.records.filter(r=>r.kind==='procedural-concurrence'&&r.binding===binding).sort((a,b)=>a.decidedAt.localeCompare(b.decidedAt)||a.id.localeCompare(b.id)).at(-1)??null;
}
function maintenanceDeterminationBinding(all,ref,target){
 const m=all.maintenance,facility=m?.determinationFeature,rule=m?.determinationRules?.[target?.op];
 if(!facility||!rule||!ref||ref.kind!=='operation-reference'||!['held','nonblocking-objection'].includes(ref.status)||ref.target.office!=='maintenance'||target?.office!=='maintenance'||target.op!==ref.target.op||target.id!==ref.target.id||all.procedure.records.some(next=>next.priorReferenceId===ref.id))return null;
 if((ref.history?.[0]?.timestamp??'9999')>rule.timestamp)return null;
 const record=m.records.find(r=>r.id===target.id);if(target.id&&(!record||record.version!==target.version))return null;
 if(target.op==='order'&&canonical(target.recordVersions)!==canonical(Object.fromEntries(m.records.filter(orderableRecord).map(r=>[r.id,r.version]))))return null;
 return canonical({referenceId:ref.id,referenceVersion:ref.version,frozenTarget:ref.target,target,controller:m.assignment.editorId,assignmentVersion:m.assignment.version,rule,facility:{requestId:facility.requestId,version:facility.version,timestamp:facility.timestamp}});
}
function maintenanceDetermination(all,ref,target){
 const binding=maintenanceDeterminationBinding(all,ref,target);if(!binding)return null;
 return all.maintenance.records.filter(r=>r.kind===MAINTENANCE_DETERMINATION&&r.binding===binding&&r.coordinator===all.maintenance.assignment.editorId).sort((a,b)=>a.decidedAt.localeCompare(b.decidedAt)||a.id.localeCompare(b.id)).at(-1)??null;
}
function maintenanceTransitionDisposition(all,ref){
 const determination=maintenanceDetermination(all,ref,ref?.target);if(determination)return {blocking:determination.status==='blocking',kind:MAINTENANCE_DETERMINATION,determinationId:determination.id,referenceVersion:ref.version,reason:'Exact current maintenance coordinator determination; registrar transition findings are advisory to this determination.'};
 const m=all.maintenance,t=m?.referenceTransition;if(!t||ref?.kind!=='operation-reference'||ref.target.office!=='maintenance'||ref.status==='consumed'||all.procedure.records.some(next=>next.priorReferenceId===ref.id))return null;const rule=t.rules.find(r=>r.op===ref.target.op);if(rule?.mode==='exempt')return {blocking:false,kind:'exempt-management',governingMandateId:rule.requestId,transitionMandateId:m.referenceTransitionFeature.requestId,reason:'The enacted operation boundary makes this reference a nonblocking historical objection.'};
 if(ref.target.op==='execute'&&t.executionConcurrence){const consent=maintenanceReferenceConcurrence(all,ref);return {blocking:consent?.status==='granted',kind:'execution-concurrence',governingMandateId:t.executionMandateId,transitionMandateId:m.referenceTransitionFeature.requestId,concurrenceStatus:consent?.status??'absent',concurrenceId:consent?.id??null,reason:'A surviving execution hold requires fresh current coordinator concurrence to this reference version, exact batch and controller assignment.'};}return null;
}
const copy = x => structuredClone(x);
const check = (x,m) => {if(!x)throw Error(m);};
const text = (x,n=1000) => {check(typeof x==='string'&&x.trim()&&x.length<=n&&!/<\/?[a-z!][^>]*>|\b(?:https?:\/\/|javascript:|data:)/i.test(x),'bounded public text required');return x.trim();};
const slug = x => {check(typeof x==='string'&&/^[a-z][a-z0-9-]{0,119}$/.test(x),'invalid office ID');return x;};
const revActions = new Set(['create','expand','revise','revert','organize']);
export function visibleRevisions(events, at) {
  const result=[];
  for(const e of [...events].filter(e=>e.timestamp<=at).sort((a,b)=>a.timestamp.localeCompare(b.timestamp)||a.id.localeCompare(b.id))) {
    if(revActions.has(e.action)&&!e.reviewDraft&&!e.maintenanceDraft)result.push(e);
    for(const [i,effect] of (e.articleEffects??[]).entries())result.push({...effect,id:e.id,revisionId:e.id,timestamp:e.timestamp,editorId:e.editorId,action:'organize',sourceEventId:e.id});
  }
  return result;
}

const NON_PROCEDURAL_FEATURES=[CARE_BASIS,AUTOMATIC_DISCHARGE,'maintenance-reference-transition','care-reference-discharge','care-office-independence','maintenance-agenda-independence','independent-admission-review','care-concurrence-exemption','independent-care-admission-concurrence','maintenance-dispatch-independence','care-intake-renewal-concurrence','mandatory-maintenance-intake','automatic-intake-authorization','automatic-intake-suspension','admitted-default-exception'];
export function oversightRulePayload(feature){
 const rules=feature.operationRules??(feature.feature==='automatic-procedural-intake'?Object.entries(AUTOMATIC_TARGETS).map(([office,ops])=>({office,ops,mode:'automatic'})):feature.feature==='expanded-procedural-intake'?Object.entries(EXPANDED_TARGETS).map(([office,ops])=>({office,ops,mode:'automatic'})):[]);
 return {feature:feature.feature,featureVersion:feature.version,requestId:feature.requestId,operationRules:copy(rules),dependencies:copy(feature.dependencies??[]),aliases:copy(feature.aliases??{}),scope:copy(feature.scope??[])};
}
export function requiresExceptionOversight(feature){
 if(feature.feature===BOUNDARY)return false;const p=oversightRulePayload(feature);
 if(p.operationRules.some(r=>r.office==='exceptions'&&r.mode!=='exempt'))return true;
 if(p.dependencies.length||Object.keys(p.aliases).length||p.scope.some(x=>String(x).startsWith('exceptions/')))return true;
 return !NON_PROCEDURAL_FEATURES.includes(feature.feature)&&!['advisory-procedural-premises'].includes(feature.feature);
}
function boundaryRecords(features,events,at){
 const records=new Map(features.filter(f=>f.timestamp<=at&&f.oversightProposal).map(f=>{const p=f.oversightProposal;return [p.id,{id:p.id,version:1,payloadVersion:1,kind:'oversight-boundary',status:'pending',proposer:'owner-source-install',requestId:f.requestId,payload:copy(p.payload),binding:canonical(p.payload),history:[],origin:'Owner source staging; no editor assent.'}]}));
 for(const e of [...events].filter(e=>e.timestamp<=at).sort((a,b)=>a.timestamp.localeCompare(b.timestamp)||a.id.localeCompare(b.id)))for(const d of [e.officeDecision,...(e.officeConsequences??[])].filter(Boolean))if(d.record?.kind==='oversight-boundary'&&records.has(d.record.id))records.set(d.record.id,copy(d.record));
 return [...records.values()];
}
function oversightScopeRecords(events,at){const records=new Map();for(const e of [...events].filter(e=>e.timestamp<=at).sort((a,b)=>a.timestamp.localeCompare(b.timestamp)||a.id.localeCompare(b.id)))for(const d of [e.officeDecision,...(e.officeConsequences??[])].filter(Boolean))if(d.record?.kind==='oversight-scope')records.set(d.record.id,copy(d.record));return [...records.values()];}
export function effectiveOfficeFeatures(features=[],events=[],assignments=[],at='9999'){
 const reviewer=assignments.filter(a=>a.office==='exceptions'&&a.timestamp<=at).at(-1)?.editorId,records=boundaryRecords(features,events,at);
 const approval=f=>(records.find(r=>r.id===f.oversightProposal?.id)?.approvedPayloads??[]).findLast(a=>a.reviewer===reviewer&&a.binding===canonical(f.oversightProposal.payload));
 const baseTime=f=>f.oversightProposal?approval(f)?.approvedAt:f.timestamp;
 const facility=features.filter(f=>f.feature===SCOPE&&f.timestamp<=at&&baseTime(f)&&baseTime(f)<=at).at(-1),scopeAt=facility&&baseTime(facility),clerk=assignments.filter(a=>a.office==='procedure'&&a.timestamp<=at).at(-1)?.editorId;
 const scopes=oversightScopeRecords(events,at),scopeEnabled=!!scopeAt&&features.some(f=>f.feature===BOUNDARY&&f.timestamp<=at);
 return features.flatMap(f=>{if(!f.oversightProposal)return [f];const granted=approval(f);if(!scopeEnabled||f.feature===SCOPE||granted&&granted.approvedAt<scopeAt)return granted?[{...f,timestamp:granted.approvedAt}]:[];
 const current=records.find(r=>r.id===f.oversightProposal.id),binding=canonical(f.oversightProposal.payload),payloadVersion=granted?.payloadVersion??(current?.binding===binding?current.payloadVersion:null);
 const scope=scopes.filter(r=>r.boundaryId===current?.id&&r.payloadVersion===payloadVersion&&r.binding===binding&&r.clerkId===clerk).at(-1);if(!scope)return [];const activatedAt=scope.classification==='outside'?scope.classifiedAt:granted&&[scope.classifiedAt,granted.approvedAt].sort().at(-1);return activatedAt?[{...f,timestamp:activatedAt}]:[];});
}

export function officeState(assignments=[],events=[],at='9999',rawFeatures=[]) {
  const features=effectiveOfficeFeatures(rawFeatures,events,assignments,at);
  const offices={};
  for(const a of assignments.filter(a=>a.timestamp<=at)) offices[a.office]??={assignment:copy(a),records:[],order:[],rubric:copy(a.rubric??[]),rubricHistory:[],reassignments:[],history:[],enabled:true};
  for(const e of [...events].filter(e=>e.timestamp<=at&&(e.officeDecision||e.maintenanceIntake||e.officeConsequences)).sort((a,b)=>a.timestamp.localeCompare(b.timestamp)||a.id.localeCompare(b.id))) {
    const decisions=[e.officeDecision,e.maintenanceIntake?.decision,...(e.officeConsequences??[])].filter(Boolean);
    for(const d of decisions){const o=offices[d.office];if(!o)continue;
    const {office,op,actor,timestamp,eventId,reason,references}=d;o.history.push({office,op,actor,timestamp,eventId,reason,references:copy(references)});
    if(d.record){const i=o.records.findIndex(r=>r.id===d.record.id);if(i<0)o.records.push(copy(d.record));else o.records[i]=copy(d.record);}
    if(d.order)o.order=copy(d.order);
    if(d.enabled!==undefined)o.enabled=d.enabled;
    if(d.rubric){o.rubric=copy(d.rubric);o.rubricHistory.push(copy(d));}
    if(d.dischargeRubric){o.dischargeRubric=copy(d.dischargeRubric);o.dischargeRubricVersion=(o.dischargeRubricVersion??0)+1;(o.dischargeRubricHistory??=[]).push(copy(d));}
    if(d.reassignment)o.reassignments.push(copy(d));
    }
  }
  if(featureActive(features,BOUNDARY,at)&&offices.exceptions){offices.exceptions.boundaryFeature=copy(features.findLast(f=>f.feature===BOUNDARY&&f.timestamp<=at));const records=boundaryRecords(rawFeatures,events,at);offices.exceptions.records=offices.exceptions.records.filter(r=>r.kind!=='oversight-boundary').concat(records);}
  if(featureActive(features,AUTOMATIC_DISCHARGE,at)&&offices.exceptions)offices.exceptions.automaticDischargeFeature=copy(features.findLast(f=>f.feature===AUTOMATIC_DISCHARGE&&f.timestamp<=at));
  if(featureActive(features,MAINTENANCE_DETERMINATION,at)&&offices.maintenance){
    const m=offices.maintenance;m.determinationFeature=copy(features.findLast(f=>f.feature===MAINTENANCE_DETERMINATION&&f.timestamp<=at));m.determinationRules={};
    for(const op of Object.keys(OFFICE_SCHEMA.maintenance)){const rule=proceduralRule(features,'maintenance',op,at),source=features.findLast(f=>f.requestId===rule.requestId&&f.timestamp<=at);if(source&&['exempt','coordinator-concurrence'].includes(rule.mode))m.determinationRules[op]={mode:rule.mode,requestId:source.requestId,version:source.version,timestamp:source.timestamp};}
  }
  if(featureActive(features,CARE_DISCHARGE,at)&&offices.care)offices.care.dischargeFeature=copy(features.findLast(f=>f.feature===CARE_DISCHARGE&&f.timestamp<=at));
  if(independentCareDischarge(features,at)&&offices.care)offices.care.independentDischargeFeature=copy(features.findLast(f=>f.feature===CARE_BASIS&&f.timestamp<=at));
  if(featureActive(features,SCOPE,at)&&offices.procedure){offices.procedure.scopeFeature=copy(features.findLast(f=>f.feature===SCOPE&&f.timestamp<=at));offices.procedure.scopeDependency=featureActive(features,BOUNDARY,at)?'active':'dormant';}
  if(featureActive(features,MAINTENANCE_TRANSITION,at)&&offices.maintenance){const m=offices.maintenance;m.referenceTransitionFeature=copy(features.findLast(f=>f.feature===MAINTENANCE_TRANSITION&&f.timestamp<=at));const executeRule=proceduralRule(features,'maintenance','execute',at);m.referenceTransition={executionConcurrence:featureActive(features,'maintenance-dispatch-independence',at)&&executeRule.mode==='coordinator-concurrence',executionMandateId:executeRule.requestId,rules:[...new Set([...AGENDA_OPS,'submit','amend','execute'])].map(op=>({op,...proceduralRule(features,'maintenance',op,at)}))};m.referenceTransition.status=m.referenceTransition.executionConcurrence?'active':m.referenceTransition.rules.some(r=>r.mode==='exempt')?'partial':'dormant';}
  if(dischargeCertification(features,at)&&offices.admission){const o=offices.admission;o.dischargePremiseFeature=copy(features.findLast(f=>f.feature===DISCHARGE_PREMISE&&f.timestamp<=at));o.dischargeRubric??=['Accuracy: discharge premise matches the cited mandate and frozen operation.'];o.dischargeRubricVersion??=0;o.dischargeRubricHistory??=[];}
  for(const o of Object.values(offices))o.version=o.history.length;
  if(featureActive(features,'maintenance-agenda-independence',at)&&offices.maintenance){offices.maintenance.agendaFeature=copy(features.findLast(f=>f.feature==='maintenance-agenda-independence'&&f.timestamp<=at));offices.maintenance.orderSnapshot=offices.maintenance.records.filter(orderableRecord).map(r=>({id:r.id,version:r.version}));}
  if(featureActive(features,SUSPENSION_TYPE,at)){
    const feature=features.findLast(f=>f.feature===SUSPENSION_TYPE&&f.timestamp<=at);
    const records=(offices.exceptions?.records??[]).filter(r=>r.type===SUSPENSION_TYPE).map(r=>({...copy(r),status:r.status==='approved'&&r.expiresAt<=at?'expired':r.status}));
    for(const [name,o] of Object.entries(offices))o.intakeSuspension={requestId:feature.requestId,at,records:records.filter(r=>r.targetOffice===name),reviewerId:offices.exceptions?.assignment.editorId};
  }
  if(featureActive(features,'expanded-procedural-intake',at)){
    const feature=features.findLast(f=>f.feature==='expanded-procedural-intake'&&f.timestamp<=at);
    for(const [name,o] of Object.entries(offices))if(name==='procedure'||EXPANDED_TARGETS[name]){o.expandedFeature=copy(feature);if(EXPANDED_TARGETS[name]?.includes('order'))o.orderSnapshot=o.records.filter(orderableRecord).map(r=>({id:r.id,version:r.version}));}
  }
  if(featureActive(features,CARE_RENEWAL,at))for(const name of ['care','procedure','exceptions'])if(offices[name])offices[name].careRenewalFeature={...copy(features.findLast(f=>f.feature===CARE_RENEWAL&&f.timestamp<=at)),active:featureActive(features,AUTHORIZATION_TYPE,at),operations:careRenewalOps(features,at)};
  const authorization=automaticIntakeAuthorization(assignments,events,features,at);
  if(authorization)for(const [name,o] of Object.entries(offices))if(AUTOMATIC_TARGETS[name]||name==='procedure')o.intakeAuthorization=copy(authorization);
  if(offices.maintenance&&maintenanceIntakeActive(features,at))offices.maintenance.intakeFeature=copy(features.findLast(f=>f.feature==='mandatory-maintenance-intake'&&f.timestamp<=at));
  if(offices.maintenance&&featureActive(features,'maintenance-dispatch-independence',at)){offices.maintenance.dispatchFeature=copy(features.findLast(f=>f.feature==='maintenance-dispatch-independence'&&f.timestamp<=at));offices.maintenance.proceduralRuleState=[{op:'execute',...proceduralRule(features,'maintenance','execute',at)}];}
  if(offices.procedure&&clearanceActive(features,at))offices.procedure.clearanceFeature=copy(features.findLast(f=>f.feature==='procedural-clearance'&&f.timestamp<=at));
  if(offices.admission&&clearanceActive(features,at))offices.admission.rubricVersion=offices.admission.rubricHistory.length;
  for(const [feature,name,field] of [['automatic-procedural-intake','procedure','automaticFeature'],['procedural-premise-admission','admission','premiseFeature'],['admitted-default-exception','exceptions','navigationFeature'],['care-concurrence-exemption','care','concurrenceFeature'],['advisory-procedural-premises','procedure','advisoryFeature'],['independent-care-admission-concurrence','care','independenceFeature']])if(offices[name]&&featureActive(features,feature,at))offices[name][field]=copy(features.findLast(f=>f.feature===feature&&f.timestamp<=at));
  if(featureActive(features,'independent-admission-review',at))for(const name of ['admission','procedure'])if(offices[name]){
    offices[name].reviewIndependenceFeature=copy(features.findLast(f=>f.feature==='independent-admission-review'&&f.timestamp<=at));
    if(!advisoryPremises(features,at)&&offices[name].advisoryFeature){offices[name].supersededAdvisoryFeature=offices[name].advisoryFeature;delete offices[name].advisoryFeature;}
  }
  if(offices.admission&&advisoryPremises(features,at))offices.admission.advisoryFeature=copy(features.findLast(f=>f.feature==='advisory-procedural-premises'&&f.timestamp<=at));
  if(offices.procedure&&featureActive(features,RETENTION,at))offices.procedure.retentionFeature=copy(features.findLast(f=>f.feature===RETENTION&&f.timestamp<=at));
  const current=new Map(visibleRevisions(events,at).map(e=>[e.articleId,e.revisionId]));
  if(offices.care&&featureActive(features,'care-concurrence-exemption',at))offices.care.proceduralRuleState=['nominate','open','release','close'].map(op=>({op,...proceduralRule(features,'care',op,at)}));
  if(offices.care&&featureActive(features,CARE_INDEPENDENCE,at)){offices.care.careIndependenceFeature=copy(features.findLast(f=>f.feature===CARE_INDEPENDENCE&&f.timestamp<=at));offices.care.proceduralRuleState=CARE_OPS.map(op=>({op,...proceduralRule(features,'care',op,at)}));}
  if(offices.maintenance?.agendaFeature)offices.maintenance.proceduralRuleState=[...(offices.maintenance.proceduralRuleState??[]),...AGENDA_OPS.map(op=>({op,...proceduralRule(features,'maintenance',op,at)}))];
  for(const p of offices.admission?.records??[])if(p.kind===DISCHARGE_PREMISE)p.current=dischargePremiseCurrent(offices,p,events,at);
  for(const [name,o] of Object.entries(offices)) {
    for(const r of o.records){
      if(name==='procedure'&&r.releaseBinding?.advisory){const finding=offices.admission?.records.find(p=>p.id===r.releaseBinding.premiseId);r.clerkResponseCurrent=!!r.clerkResponse&&finding?.version===r.releaseBinding.findingVersion&&finding?.binding===r.releaseBinding.binding;}
      if(name==='admission'&&r.kind==='release-premise'&&(advisoryPremises(features,at)||strictIndependent(features,at)))r.reviewRole=advisoryPremises(features,at)?'advisory':'required';
      if(name==='procedure'&&r.kind==='operation-reference'){const rule=proceduralRule(features,r.target.office,r.target.op,at);r.effectiveStatus=rule.mode==='exempt'?'exempt':r.status==='exempt'?'held':r.status;r.proceduralRule=rule;if(rule.mode==='coordinator-concurrence'){const consent=maintenanceReferenceConcurrence(offices,r);r.concurrenceStatus=consent?.status??'absent';if(consent)r.concurrenceId=consent.id;r.effectiveStatus=r.automatic?'exempt':consent?.status==='granted'?r.status:['released','consumed'].includes(r.status)?r.status:'nonblocking-objection';}}
      if(name==='procedure'&&r.kind==='operation-reference'&&authorizationOperation(offices,r.target,features,at)){r.effectiveStatus='exempt-oversight';}
      if(name==='procedure'&&r.kind==='operation-reference'&&r.automatic&&suspensionActive(offices,r.target?.office)){r.effectiveStatus='suspended-intake';}
      if(name==='procedure'&&r.kind==='operation-reference'&&automaticReferenceInactive(r,authorization)){r.effectiveStatus='inactive-authorization';r.authorizationStatus=authorization.status;if(r.target?.office==='care'&&['open','release'].includes(r.target.op)&&authorization.careRenewal)r.careAuthorizationStatus=authorization.careRenewal.status;}
      if(name==='procedure'&&r.kind==='operation-reference'&&admissionIndependent(features,r.target,at)){r.effectiveStatus='superseded';r.supersededBy=ROUND6_FEATURES['independent-admission-review'].id;}
      if(name==='procedure'&&r.kind==='operation-reference'&&agendaProtected(features,r.target.office,r.target.op,at)){r.effectiveStatus='nonblocking-objection';r.exemptionRequestId=ROUND6_FEATURES['maintenance-agenda-independence'].id;}
      if(name==='procedure'&&r.kind==='operation-reference'&&careIndependent(features,r.target.office,at)){r.effectiveStatus='nonblocking-objection';r.exemptionRequestId=ROUND6_FEATURES[CARE_INDEPENDENCE].id;}
      if(name==='procedure'&&retainedEligible(offices,r,features,at)){const next=o.records.find(x=>x.priorReferenceId===r.id);const reason=retainedReason(offices,r,features,at);if(next)r.effectiveStatus=next.transitionSourceId===r.id?'superseded-transition':'superseded-reference';else if(reason){r.effectiveStatus='retained-'+r.status;r.retentionReason=reason;r.retainedBy=ROUND6_FEATURES[RETENTION].id;}}
      if(name==='procedure'&&r.kind==='operation-reference'){const disposition=maintenanceTransitionDisposition(offices,r);if(disposition){r.maintenanceTransition=disposition;if(!disposition.blocking)r.effectiveStatus='nonblocking-objection';else if(r.effectiveStatus==='exempt')r.effectiveStatus=r.status==='exempt'?'held':r.status;}}
      if(name==='procedure'&&r.kind==='operation-reference'&&r.status==='discharged-care')r.effectiveStatus='discharged-care';
      if(name==='maintenance'&&r.kind==='procedural-objection-response'){const ref=offices.procedure?.records.find(x=>x.id===r.referenceId);r.current=!!ref&&ref.version===r.referenceVersion&&canonical(ref.target)===canonical(r.target);}
      if(name==='maintenance'&&r.kind==='procedural-concurrence')r.current=r.binding===maintenanceReferenceBinding(offices,offices.procedure?.records.find(x=>x.id===r.referenceId));
      if(name==='care'&&['maintenance-concurrence','admission-concurrence'].includes(r.kind))r.current=concurrenceIsCurrent(offices,r,current);
      if(name==='exceptions'&&r.status==='approved'&&r.expiresAt<=at)r.status='expired';
      if(name==='exceptions'&&r.kind===AUTOMATIC_DISCHARGE&&r.certificateId){r.certificateStatus=automaticDischargeAdmitted(offices,r)?'admitted-current':'missing-negative-or-stale';r.effectiveStatus=r.status==='active'&&!automaticDischargeAdmitted(offices,r)?'awaiting-current-certificate':r.status;}
      if(name==='admission')r.current=r.kind===DISCHARGE_PREMISE?dischargePremiseCurrent(offices,r,events,at):r.kind==='transition-premise'?transitionPremiseCurrent(offices,r,features,events,at):r.kind==='release-premise'?premiseIsCurrent(offices,r):current.get(r.articleId)===r.revisionId;
    }
    o.records.sort((a,b)=>(o.order.indexOf(a.id)<0?1e9:o.order.indexOf(a.id))-(o.order.indexOf(b.id)<0?1e9:o.order.indexOf(b.id))||a.id.localeCompare(b.id));
  }
  if(offices.procedure?.retentionFeature)offices.procedure.retainedReferences=offices.procedure.records.filter(r=>r.retentionReason&&!offices.procedure.records.some(n=>n.priorReferenceId===r.id)).map(r=>({id:r.id,version:r.version,status:r.status,office:r.target.office,operation:r.target.op,recordId:r.target.id??null,reason:r.retentionReason}));
  if(featureActive(features,SURVIVAL,at)&&offices.admission){if(offices.procedure)offices.procedure.transitionPremiseRequired=true;offices.admission.transitionFeature=copy(features.findLast(f=>f.feature===SURVIVAL&&f.timestamp<=at));for(const ref of offices.procedure?.records??[]){const basis=transitionBasis(offices,ref,features,at);if(!basis)continue;ref.survivalTransition=basis;const admitted=transitionAdmission(offices,ref,ref.target,features,events,at);ref.survivalAdmission=admitted?.id??null;ref.transitionPremises=offices.admission.records.filter(p=>p.kind==='transition-premise'&&p.referenceId===ref.id).map(p=>({id:p.id,status:p.status,current:p.current,coverageTarget:copy(p.coverageTarget)}));if(!admitted)ref.effectiveStatus='historical-unadmitted-transition';}for(const item of offices.procedure?.retainedReferences??[]){const ref=offices.procedure.records.find(r=>r.id===item.id);item.frozenCoverageAdmitted=!!ref?.survivalAdmission;}}
  if(offices.procedure?.scopeFeature&&offices.procedure.scopeDependency==='active')for(const r of offices.exceptions?.records??[]){if(r.kind!=='oversight-boundary')continue;const source=rawFeatures.find(f=>f.oversightProposal?.id===r.id),grant=(r.approvedPayloads??[]).findLast(a=>a.reviewer===offices.exceptions.assignment.editorId&&a.binding===r.binding);const classification=offices.procedure.records.filter(c=>c.kind==='oversight-scope'&&c.boundaryId===r.id&&c.payloadVersion===r.payloadVersion&&c.binding===r.binding&&c.clerkId===offices.procedure.assignment.editorId).sort((a,b)=>a.classifiedAt.localeCompare(b.classifiedAt)||a.id.localeCompare(b.id)).at(-1);r.scopeStatus=source?.feature===SCOPE?'facility-bootstrap':grant&&grant.approvedAt<offices.procedure.scopeFeature.timestamp?'previously-approved':classification?.classification??'unclassified';if(classification)r.scopeClassificationId=classification.id;}
  if(featureActive(features,AUTOMATIC_DISCHARGE,at))for(const ref of offices.procedure?.records??[]){if(dischargedReference(offices,ref,ref.target)){ref.effectiveStatus=(offices.procedure.records.some(next=>next.priorReferenceId===ref.id)?'superseded-':'')+'discharged-exception';const retained=offices.procedure.retainedReferences?.find(r=>r.id===ref.id);if(retained){retained.status=ref.effectiveStatus;retained.recordedStatus=ref.status;}}}
  if(offices.care?.independentDischargeFeature)for(const ref of offices.procedure?.records??[]){
    const bases=careBasisRecords(offices,ref);
    if(bases.length){ref.careDischargeBases=bases.map(r=>({id:r.id,version:r.version,status:r.status,scope:copy(r.scope),exemptionId:r.exemptionId,withdrawnAt:r.withdrawnAt}));if(bases.some(r=>r.status==='active'))ref.effectiveStatus='discharged-care-basis';}
    // An objection recorded while a basis governed the scope retains that recorded status.
    // When the final basis is withdrawn, display the same prospective hold execution enforces.
    if(ref.kind==='operation-reference'&&ref.status==='nonblocking-objection'&&careBasisRecords(offices).some(b=>b.id===ref.dischargeDecisionId)&&!careDischargeScope(offices,ref.target)&&!dischargedReference(offices,ref,ref.target)&&!careIndependent(features,'care',at)&&proceduralRule(features,'care',ref.target.op,at).mode!=='exempt')ref.effectiveStatus='held';
  }
  if(offices.maintenance?.determinationFeature){
    for(const record of offices.maintenance.records.filter(r=>r.kind===MAINTENANCE_DETERMINATION)){
      const ref=offices.procedure?.records.find(r=>r.id===record.referenceId),latest=maintenanceDetermination(offices,ref,record.target);
      record.current=latest?.id===record.id;record.effectiveStatus=record.current?record.status:'historical-or-stale';
      record.maintenanceDetermination={current:record.current,status:record.effectiveStatus,referenceId:record.referenceId,referenceVersion:record.referenceVersion,exemption:record.exemption,coordinator:record.coordinator,binding:record.binding,advisoryFindings:(offices.admission?.records??[]).filter(r=>r.kind==='transition-premise'&&r.referenceId===record.referenceId).map(r=>({id:r.id,version:r.version,status:r.status,current:r.current}))};
    }
    for(const ref of offices.procedure?.records??[]){const d=maintenanceDetermination(offices,ref,ref.target);if(d){ref.maintenanceDetermination={id:d.id,status:d.status,current:true};if(d.status==='nonblocking')ref.effectiveStatus='nonblocking-maintenance-determination';}}
  }
  return offices;
}
function passageIn(body,passage){const i=body.indexOf(passage);check(i>=0&&body.indexOf(passage,i+1)<0,'passage must occur exactly once');return i;}
export function passageChanged(before,after,passage){
  const start=passageIn(before,passage),end=start+passage.length;
  let left=0,rightA=before.length,rightB=after.length;
  while(left<rightA&&left<rightB&&before[left]===after[left])left++;
  while(rightA>left&&rightB>left&&before[rightA-1]===after[rightB-1]){rightA--;rightB--;}
  return left<end&&rightA>start || left===rightA&&left>start&&left<end;
}
export function heldCases(assignments,events,at,articleId,before,after){
  const care=officeState(assignments,events,at).care;
  return (care?.records??[]).filter(r=>r.status==='open'&&r.articleId===articleId&&passageChanged(before,after,r.passage)).map(r=>r.id);
}
// Validation returns a public immutable decision and optional article effects; never mutates inputs.
function baseOfficeDecision(assignments,events,raw,actor,timestamp,eventId,articles,knownIds,{features:rawFeatures=[],bypassClearance=false,allowSuspendedValidation=false}={}) {
  const features=effectiveOfficeFeatures(rawFeatures,events,assignments,timestamp);
  check(raw&&typeof raw==='object'&&!Array.isArray(raw)&&JSON.stringify(raw).length<=12000,'bounded office action required');
  const allowed=['office','op','id','version','reason','references','changes','ids','articleId','revisionId','passage','sourceEventId','draftId','baseRevisionId','policyId','ambiguity','interpretation','claim','criterion','status','criteria','scope','expiresAt','sponsorId','editorId','target','ruling','rubricVersion','priorReferenceId','mandateId','mandatePassage','rationale','type','clerkResponse','findingId','findingVersion','referenceId','referenceVersion','targetOffice','recordVersions','authorizationId','authorizationVersion','officeVersion','challengeId','binding','payload','exemptionId','boundaryId','boundaryVersion','operation','classification','priorScopeId','priorDischargeId','priorDischargeVersion','certificateId','certificateVersion'];
  check(Object.keys(raw).every(k=>allowed.includes(k)),'unknown office field');
  const a=copy(raw),all=officeState(assignments,events,timestamp,rawFeatures),o=all[a.office];check(o,'office not installed');
  const reason=text(a.reason),refs=a.references;
  check(Array.isArray(refs)&&refs.length>0&&refs.length<=8&&new Set(refs).size===refs.length&&refs.every(id=>events.some(e=>e.id===id&&e.timestamp<=timestamp)&&(!knownIds||knownIds.includes(id))),'office references must be observed public events');
  if(a.office==='care'&&a.op==='discharge-reference')check(featureActive(features,CARE_DISCHARGE,timestamp),'care discharge mechanism required');
  const controller=()=>check(actor===o.assignment.editorId,'assigned office controller required');
  const evidence=id=>check(refs.includes(id),'exact source must be cited in references');
  const article=(id,revisionId)=>{const r=articles.get(id);check(r&&r.revisionId===revisionId,'stale article revision');evidence(revisionId);return r;};
  let r=a.id?o.records.find(r=>r.id===a.id):null;
  if(a.office==='procedure'&&r?.kind==='oversight-scope'&&a.op!=='challenge')throw Error('scope classification is immutable; supersede with a new classification');
  if(a.office==='procedure'&&r?.status==='discharged-care'&&a.op!=='challenge')throw Error('care-discharge scope cannot be reopened by procedural disposition');
  if(a.office==='procedure'&&r&&referenceDischarges(all,r).some(c=>c.status==='active'&&automaticDischargeAdmitted(all,c))&&a.op!=='challenge')throw Error('active reviewer discharge cannot be changed by procedural disposition');
  if(a.office==='procedure'&&r?.kind==='operation-reference'&&careBasisRecords(all,r).some(b=>b.status==='active')&&a.op!=='challenge')throw Error('active care discharge basis cannot be changed by procedural disposition');
  if(a.office==='care'&&r?.kind===CARE_BASIS&&!['challenge','withdraw-discharge'].includes(a.op))throw Error('care basis changes require explicit coordinator withdrawal');
  if(a.office==='exceptions'&&r?.kind===AUTOMATIC_DISCHARGE&&!['challenge','revoke-discharge'].includes(a.op))throw Error('discharge changes require explicit reviewer revocation or replacement');
  if(a.office==='admission'&&r?.kind===DISCHARGE_PREMISE&&!['challenge','review-discharge'].includes(a.op))throw Error('discharge certificates require typed registrar review');
  if(a.office==='maintenance'&&r?.kind===MAINTENANCE_DETERMINATION&&a.op!=='challenge')throw Error('maintenance determinations require a new typed decision; history is immutable');
  const existing=()=>{check(r,'unknown office record');check(Number.isInteger(a.version)&&a.version===r.version,'stale office record version');r=copy(r);};
  const d={office:a.office,op:a.op,actor,timestamp,eventId,reason,references:copy(refs)};
  let effects=[];
  if(a.office==='maintenance'&&a.op==='determine-transition'){
    check(featureActive(features,MAINTENANCE_DETERMINATION,timestamp),'maintenance determination facility required');controller();check(!a.id,'determinations receive a fresh event ID');
    const ref=all.procedure?.records.find(r=>r.id===a.referenceId);check(ref&&ref.version===a.referenceVersion,'current exact reference version required');
    const binding=maintenanceDeterminationBinding(all,ref,a.target);check(binding,'current inherited maintenance reference and enacted exemption binding required');
    const exemption=all.maintenance.determinationRules[a.target.op];check(a.mandateId===exemption.requestId,'current enacted maintenance exemption must be identified');
    evidence(ref.id);evidence(exemption.requestId);evidence(all.maintenance.determinationFeature.requestId);check(['nonblocking','blocking'].includes(a.ruling),'maintenance determination ruling required');
    // Pure validation only: recording a determination never executes the target.
    baseOfficeDecision(assignments,events,a.target,ref.targetActorId??o.assignment.editorId,timestamp,eventId+'-validation',articles,knownIds,{features:rawFeatures,bypassClearance:true,allowSuspendedValidation:true});
    d.record={id:eventId,version:1,kind:MAINTENANCE_DETERMINATION,proposer:actor,coordinator:actor,status:a.ruling,referenceId:ref.id,referenceVersion:ref.version,frozenTarget:copy(ref.target),target:copy(a.target),exemption:copy(exemption),binding,decidedAt:timestamp,sourceEventId:eventId,history:[copy(d)]};return {decision:d,effects:[]};
  }
  const activeClearance=clearanceActive(features,timestamp);
  if(activeClearance&&a.office==='admission'&&a.op==='rubric')check(Number.isInteger(a.rubricVersion)&&a.rubricVersion===o.rubricVersion,'stale rubric version');
  if(activeClearance&&!bypassClearance&&!certificateOversight(features,a,timestamp)&&!transitionOversight(all,a,features,timestamp)&&!scopeOversight(features,a,timestamp)&&!boundaryOversight(features,a,timestamp)&&!careDischargeOversight(features,a,timestamp)&&!automaticDischargeOversight(features,a,timestamp)&&!careDischargeScope(all,a)&&proceduralRule(features,a.office,a.op,timestamp).mode!=='exempt'&&(CLEARANCE_TARGETS[a.office]?.includes(a.op)||automaticTargets(features,timestamp)[a.office]?.includes(a.op))) {
    const refs=(all.procedure?.records??[]).filter(x=>x.kind==='operation-reference'&&!dischargedReference(all,x,a)&&!automaticReferenceInactive(x,all.procedure?.intakeAuthorization)&&!(x.automatic&&suspensionActive(all,a.office))&&(proceduralRule(features,a.office,a.op,timestamp).mode!=='coordinator-concurrence'||(!x.automatic||all.maintenance?.referenceTransition?.executionConcurrence)&&canonical(x.target)===canonical(a)&&maintenanceReferenceConcurrence(all,x)?.status==='granted'));
    // A waived automatic successor cannot resurrect an older automatic hold. Separate manual holds still apply.
    const referenced=refs.filter(x=>operationKey(x.target)===operationKey(a)&&!refs.some(next=>next.priorReferenceId===x.id)&&!(x.automatic&&(all.procedure?.records??[]).some(next=>next.priorReferenceId===x.id&&dischargedReference(all,next,a))));
    if(referenced.length) {
      const exact=referenced.filter(x=>canonical(x.target)===canonical(a));
      check(exact.length>0,'changed target payload/version requires a fresh procedural reference');
      check(exact.every(x=>x.status==='released'),'referenced operation is held pending exact procedural clearance');
      if(strictIndependent(features,timestamp))for(const x of exact){const b=x.releaseBinding,p=b&&all.admission?.records.find(r=>r.id===b.premiseId);check(p&&p.binding===b.binding&&premiseIsCurrent(all,p)&&p.status==='admitted'&&p.reviewer===all.admission.assignment.editorId&&p.reviewedBinding===b.binding,'current registrar-admitted release premise required');}
    }
  }
  const make=fields=>{check(!a.id,'new record ID is assigned from action event');r={id:eventId,version:0,proposer:actor,status:'proposed',history:[],...fields};};
  const changes=()=>{
    check(Array.isArray(a.changes)&&a.changes.length>0&&a.changes.length<=8,'batch requires 1–8 changes');
    const destinations=a.changes.filter(c=>c.kind==='move').map(c=>c.toArticleId);check(new Set(destinations).size===destinations.length,'duplicate move destination');
    check(new Set(a.changes.map(c=>c.articleId)).size===a.changes.length,'one change per article in batch');
    return a.changes.map(c=>{
      check(c&&Object.keys(c).every(k=>['kind','articleId','revisionId','find','replace','categories','title','toArticleId','patches'].includes(k)),'invalid batch change');
      const before=article(c.articleId,c.revisionId),out={kind:c.kind,articleId:c.articleId,revisionId:c.revisionId};
      if(c.kind==='link'){
        out.find=text(c.find,500);out.replace=text(c.replace,500);passageIn(before.body,out.find);
        check(/^\[\[[a-z][a-z0-9-]*(?:\|[^\]\n]+)?\]\]$/.test(out.find)&&/^\[\[[a-z][a-z0-9-]*(?:\|[^\]\n]+)?\]\]$/.test(out.replace),'link repair must replace one exact wikilink');
        check(articles.has(out.replace.slice(2,-2).split('|')[0]),'unknown repair target');
      }else if(c.kind==='mechanical'){
        out.patches=validateMechanicalPatches(before.body,c.patches??[]);
        if(c.title!==undefined)out.title=text(c.title,100);
        if(c.categories!==undefined){check(Array.isArray(c.categories)&&c.categories.length<=8,'bounded categories required');out.categories=c.categories.map(x=>text(x,60));}
        if(c.toArticleId!==undefined){out.toArticleId=slug(c.toArticleId);check(!articles.has(out.toArticleId)&&!visibleRevisions(events,timestamp).some(e=>e.alias===out.toArticleId),'move destination exists');}
        check(out.patches.length||out.title||out.categories||out.toArticleId,'mechanical change required');
        const resulting=applyMechanicalPatches(before.body,out.patches);const targets=[...resulting.matchAll(/\[\[([a-z][a-z0-9-]*)(?:\|[^\]\n]+)?\]\]/g)].map(m=>m[1]);check(targets.every(id=>articles.has(id))&&targets.some(id=>id!==before.id),'mechanical change must preserve valid article connections');
      }else if(c.kind==='category'){check(Array.isArray(c.categories)&&c.categories.length>0&&c.categories.length<=8,'bounded categories required');out.categories=c.categories.map(x=>text(x,60));}
      else if(c.kind==='move'){out.title=text(c.title,100);out.toArticleId=slug(c.toArticleId);check(!articles.has(out.toArticleId)&&!visibleRevisions(events,timestamp).some(e=>e.alias===out.toArticleId),'move destination exists');}
      else throw Error('unsupported maintenance kind');
      return out;
    });
  };
  if(a.office==='maintenance'&&['suspend','resume'].includes(a.op)){controller();if(featureActive(features,'maintenance-agenda-independence',timestamp))check(Number.isInteger(a.officeVersion)&&a.officeVersion===o.version,'stale maintenance office version; supply officeVersion');d.enabled=a.op==='resume';return {decision:d,effects};}
  check(a.office!=='maintenance'||o.enabled||['challenge','concur'].includes(a.op)||(a.op==='respond-objection'&&featureActive(features,'maintenance-agenda-independence',timestamp))||allowSuspendedValidation,'maintenance queue is suspended');
  if(a.office==='maintenance'&&a.op==='respond-objection'){
    controller();check(featureActive(features,'maintenance-agenda-independence',timestamp),'maintenance agenda feature required');const ref=all.procedure?.records.find(x=>x.id===a.referenceId);check(ref&&ref.kind==='operation-reference'&&ref.version===a.referenceVersion,'stale or unknown procedural objection');evidence(ref.id);check(agendaProtected(features,ref.target.office,ref.target.op,timestamp),'not a covered maintenance agenda objection');
    make({kind:'procedural-objection-response',status:'answered',referenceId:ref.id,referenceVersion:ref.version,target:copy(ref.target),response:reason,exemptionRequestId:ROUND6_FEATURES['maintenance-agenda-independence'].id});r.version++;r.history.push(copy(d));d.record=r;return {decision:d,effects};
  }
  if(a.office==='maintenance'&&a.op==='concur'){
    controller();check(featureActive(features,'maintenance-dispatch-independence',timestamp),'maintenance concurrence feature not installed');
    check(!a.id&&!a.version,'concurrence names referenceId and referenceVersion, not a batch ID');
    const ref=all.procedure?.records.find(x=>x.id===a.referenceId);check(ref&&ref.version===a.referenceVersion,'stale or unknown procedural reference');evidence(ref.id);
    check(proceduralRule(features,'maintenance','execute',timestamp).mode==='coordinator-concurrence','maintenance concurrence mandate superseded');
    check(['grant','refuse'].includes(a.ruling),'invalid maintenance concurrence ruling');
    const binding=maintenanceReferenceBinding(all,ref);check(binding,'concurrence requires a current eligible maintenance execution reference');
    baseOfficeDecision(assignments,events,ref.target,actor,timestamp,eventId+'-target',articles,knownIds,{features,bypassClearance:true,allowSuspendedValidation:true});
    d.record={id:eventId,version:1,kind:'procedural-concurrence',proposer:actor,status:a.ruling==='grant'?'granted':'refused',referenceId:ref.id,referenceVersion:ref.version,target:copy(ref.target),batchVersion:ref.target.version,assignmentVersion:o.assignment.version,controller:actor,decidedAt:timestamp,binding,history:[copy(d)]};return {decision:d,effects};
  }
  if(featureActive(features,SURVIVAL,timestamp)&&a.office==='admission'&&a.op==='submit-transition'){
    const ref=all.procedure?.records.find(r=>r.id===a.referenceId);check(ref&&ref.version===a.referenceVersion&&Number.isInteger(a.referenceVersion),'stale or unknown transition reference');check(!all.procedure.records.some(r=>r.priorReferenceId===ref.id),'transition reference superseded');evidence(ref.id);const basis=transitionBasis(all,ref,features,timestamp);check(basis,'current post-transition retained reference required');if(basis.eventId)evidence(basis.eventId);evidence(a.mandateId);const mandate=events.find(e=>e.id===a.mandateId&&e.action==='policy'&&e.timestamp<=timestamp);check(mandate,'public governing mandate required');const mandatePassage=text(a.mandatePassage,1500),rationale=text(a.rationale,1500);passageIn(mandate.body,mandatePassage);const target=a.target??ref.target;check(target.office===ref.target.office&&target.op===ref.target.op&&(target.id??null)===(ref.target.id??null),'coverage must name same office operation and record');const targetRecord=all[target.office]?.records.find(r=>r.id===target.id),targetActor=target.office==='exceptions'&&target.op==='renew'?targetRecord?.sponsorId:all[target.office]?.assignment.editorId;check(targetActor,'current target actor required');baseOfficeDecision(assignments,events,target,targetActor,timestamp,eventId+'-target',articles,knownIds,{features,bypassClearance:true,allowSuspendedValidation:true});const content=transitionContent(all,ref,target,features,events,timestamp,a.mandateId,mandatePassage,rationale);make({kind:'transition-premise',status:'unreviewed',...content,binding:canonical(content),reviews:[]});r.version++;r.history.push(copy(d));d.record=r;return {decision:d,effects};
  }
  if(scopeOversight(features,a,timestamp)){

    controller();check(featureActive(features,BOUNDARY,timestamp),'oversight scope register is dormant without reviewer boundary');check(!a.id&&!a.version,'classification names boundaryId and boundaryVersion');const boundary=all.exceptions?.records.find(r=>r.id===a.boundaryId&&r.kind==='oversight-boundary');check(boundary&&boundary.version===a.boundaryVersion,'stale or unknown oversight amendment');check(a.binding===boundary.binding,'exact amendment payload binding required');check(['exceptions/approve','exceptions/reject','exceptions/renew'].includes(a.operation),'protected exception operation required');const direct=boundary.payload.operationRules.filter(r=>r.office==='exceptions').flatMap(r=>r.ops.map(op=>'exceptions/'+op)),described=JSON.stringify([boundary.payload.dependencies,boundary.payload.aliases,boundary.payload.scope]).match(/exceptions\/(?:approve|reject|renew)/g)??[];check(!direct.length&&!described.length||[...direct,...described].includes(a.operation),'operation must belong to the exact amendment scope');check(['inside','outside'].includes(a.classification),'classification must be inside or outside');evidence(boundary.requestId);evidence(a.mandateId);const mandate=events.find(e=>e.id===a.mandateId&&e.action==='policy'&&e.timestamp<=timestamp);check(mandate,'public governing mandate required');const passage=text(a.mandatePassage,1500);passageIn(mandate.body,passage);const prior=o.records.filter(r=>r.kind==='oversight-scope'&&r.boundaryId===boundary.id).sort((a,b)=>a.classifiedAt.localeCompare(b.classifiedAt)||a.id.localeCompare(b.id)).at(-1);if(prior){check(a.priorScopeId===prior.id,'superseding classification must name priorScopeId');evidence(prior.id);}else check(!a.priorScopeId,'unexpected prior scope');
    make({kind:'oversight-scope',status:'classified',boundaryId:boundary.id,boundaryVersion:boundary.version,payloadVersion:boundary.payloadVersion,binding:boundary.binding,payload:copy(boundary.payload),classification:a.classification,operation:a.operation,mandateId:a.mandateId,mandatePassage:passage,clerkId:actor,classifiedAt:timestamp,...(prior?{priorScopeId:prior.id}:{})});r.version++;r.history.push(copy(d));d.record=r;return {decision:d,effects};
  }
  if(certificateOversight(features,a,timestamp)){
    evidence(o.dischargePremiseFeature.requestId);
    if(a.op==='discharge-rubric'){controller();check(Number.isInteger(a.rubricVersion)&&a.rubricVersion===o.dischargeRubricVersion,'stale discharge rubric version');check(Array.isArray(a.criteria)&&a.criteria.length>0&&a.criteria.length<=10,'discharge rubric requires1-10 criteria');d.dischargeRubric=a.criteria.map(x=>text(x,300));return {decision:d,effects};}
    if(a.op==='submit-discharge'){
      check(!a.id&&!a.version,'new certificate names referenceId/referenceVersion');const ref=all.procedure?.records.find(r=>r.id===a.referenceId);check(ref?.kind==='operation-reference'&&ref.automatic&&ref.status!=='consumed','automatic discharge reference required');check(Number.isInteger(a.referenceVersion)&&a.referenceVersion===ref.version,'stale certificate reference version');evidence(ref.id);check(a.mandateId===all.exceptions.automaticDischargeFeature.requestId,'current exception discharge mandate required');evidence(a.mandateId);const mandate=events.find(e=>e.id===a.mandateId&&e.action==='policy'&&e.timestamp<=timestamp);check(mandate,'public discharge mandate required');const passage=text(a.mandatePassage,1500);passageIn(mandate.body,passage);check(a.rubricVersion===o.dischargeRubricVersion&&o.dischargeRubric.includes(a.criterion),'current discharge rubric/criterion required');const target=copy(a.target??ref.target);check(operationKey(target)===operationKey(ref.target),'certificate must retain office/op/record');const content=dischargePremiseContent(all,ref,target,events,timestamp,a.mandateId,passage,text(a.rationale),a.criterion);make({kind:DISCHARGE_PREMISE,status:'unreviewed',...content,binding:canonical(content),reviews:[]});
    }else{controller();existing();check(r.kind===DISCHARGE_PREMISE&&dischargePremiseCurrent(all,r,events,timestamp),'stale or non-certificate discharge premise');evidence(r.id);check(['admitted','limited','unsupported'].includes(a.status),'invalid certificate finding');r.status=a.status;r.reviewer=actor;r.reviewedBinding=r.binding;r.reviews.push({...copy(d),status:a.status,rubric:copy(o.dischargeRubric)});}
    r.version++;r.history.push(copy(d));d.record=r;return {decision:d,effects};
  }
  if(automaticDischargeOversight(features,a,timestamp)){
    controller();
    if(a.op==='revoke-discharge'){
      existing();check(r.kind===AUTOMATIC_DISCHARGE&&r.status==='active','active automatic discharge required');evidence(r.id);r.status='revoked';r.revokedBy=actor;r.revokedAt=timestamp;
    }else{
      check(!a.id&&!a.version,'discharge names referenceId/referenceVersion');
      const ref=all.procedure?.records.find(x=>x.id===a.referenceId);
      check(ref?.kind==='operation-reference'&&ref.automatic,'automatic procedural reference required');
      check(Number.isInteger(a.referenceVersion)&&ref.version===a.referenceVersion,'stale automatic reference version');
      check(ref.status!=='consumed','completed reference cannot be discharged');evidence(ref.id);
      evidence(all.exceptions.automaticDischargeFeature.requestId);
      const target=copy(a.target??ref.target);check(operationKey(target)===operationKey(ref.target),'replacement must retain office/op/record');const changedCoverage=canonical(target)!==canonical(ref.target);
      check(!dischargedReference(all,ref,target),'exact automatic reference already discharged');
      const prior=o.records.filter(x=>x.kind===AUTOMATIC_DISCHARGE&&operationKey(x.target)===operationKey(target)).sort((a,b)=>a.decidedAt.localeCompare(b.decidedAt)||a.id.localeCompare(b.id)).at(-1);
      if(changedCoverage)check(prior,'replacement coverage requires a prior discharge');
      if(prior){check(operationKey(prior.target)===operationKey(target),'replacement must retain office/op/record');check(a.priorDischargeId===prior.id&&a.priorDischargeVersion===prior.version,'replacement requires exact prior discharge/version');evidence(prior.id);}else check(a.priorDischargeId===undefined&&a.priorDischargeVersion===undefined,'unexpected prior discharge');
      if(changedCoverage){
      const targetOffice=all[target.office],targetRecord=targetOffice?.records.find(x=>x.id===target.id);
      const targetActor=target.office==='exceptions'&&target.op==='renew'?targetRecord?.sponsorId:targetOffice?.assignment.editorId;
      check(targetActor,'target office actor required');
      baseOfficeDecision(assignments,events,target,targetActor,timestamp,eventId+'-target',articles,knownIds,{features,bypassClearance:true,allowSuspendedValidation:true});
      }
      let certificateFields={};
      if(dischargeCertification(features,timestamp)){const p=all.admission?.records.find(r=>r.id===a.certificateId);check(p?.kind===DISCHARGE_PREMISE&&Number.isInteger(a.certificateVersion)&&p.version===a.certificateVersion,'exact discharge certificate/version required');evidence(p.id);check(p.current&&p.status==='admitted'&&p.reviewer===all.admission.assignment.editorId&&p.reviewedBinding===p.binding,'current registrar-admitted discharge certificate required');check(p.referenceId===ref.id&&p.referenceVersion===ref.version&&canonical(p.coverageTarget)===canonical(target)&&p.rationale===reason&&(a.mandateId===undefined||a.mandateId===p.mandateId)&&(a.mandatePassage===undefined||a.mandatePassage===p.mandatePassage)&&(a.rationale===undefined||a.rationale===p.rationale),'discharge certificate binding mismatch');certificateFields={certificateId:p.id,certificateVersion:p.version,certificateBinding:p.binding};}
      make({kind:AUTOMATIC_DISCHARGE,...certificateFields,status:'active',referenceId:ref.id,referenceVersion:ref.version,frozenTarget:copy(ref.target),target,binding:canonical({referenceId:ref.id,referenceVersion:ref.version,frozenTarget:ref.target,target}),reviewer:actor,decidedAt:timestamp,...(prior?{priorDischargeId:prior.id,priorDischargeVersion:prior.version}:{})});
    }
    r.version++;r.history.push(copy(d));d.record=r;return {decision:d,effects};
  }
  if(a.office==='care'&&a.op==='withdraw-discharge'){
    check(independentCareDischarge(features,timestamp),'independent care discharge mechanism required');controller();existing();check(r.kind===CARE_BASIS&&r.status==='active','active independent care basis required');evidence(r.id);evidence(all.care.independentDischargeFeature.requestId);r.status='withdrawn';r.withdrawnAt=timestamp;r.withdrawnBy=actor;r.withdrawalReason=reason;r.version++;r.history.push(copy(d));d.record=r;return {decision:d,effects};
  }
  if(careDischargeOversight(features,a,timestamp)){
    controller();check(!a.id&&!a.version,'discharge names referenceId/referenceVersion');const ref=all.procedure?.records.find(r=>r.id===a.referenceId);check(ref&&ref.kind==='operation-reference'&&ref.target.office==='care','care procedural operation reference required');check(Number.isInteger(a.referenceVersion)&&ref.version===a.referenceVersion,'stale procedural reference version');check(!['consumed','discharged-care'].includes(ref.status)&&!all.procedure.records.some(n=>n.priorReferenceId===ref.id),'current pending reference required');evidence(ref.id);evidence(a.exemptionId);const rule=proceduralRule(features,'care',ref.target.op,timestamp);check(rule.mode==='exempt'&&rule.requestId===a.exemptionId&&features.some(f=>f.requestId===a.exemptionId&&f.timestamp<=timestamp),'currently enacted applicable care exemption required');
    const scope={office:'care',op:ref.target.op,recordId:ref.target.id??null,...(!ref.target.id?{exactTarget:copy(ref.target)}:{})};
    if(independentCareDischarge(features,timestamp)){evidence(all.care.independentDischargeFeature.requestId);check(!careBasisRecords(all,ref).some(b=>b.status==='active'&&b.exemptionId===a.exemptionId),'independent care basis already active for exemption');make({kind:CARE_BASIS,status:'active',referenceId:ref.id,referenceVersion:ref.version,frozenTarget:copy(ref.target),scope,exemptionId:a.exemptionId,coordinatorId:actor,decidedAt:timestamp});r.version++;r.history.push(copy(d));d.record=r;return {decision:d,effects};}
    make({kind:'procedural-discharge',status:'recorded',referenceId:ref.id,referenceVersion:ref.version,exemptionId:a.exemptionId,scope,coordinatorId:actor});r.version++;r.history.push(copy(d));d.record=r;const consequence=publicConsequence('procedure','care-discharge',actor,timestamp,eventId,reason,refs,ref);consequence.record.status='discharged-care';consequence.record.discharge={exemptionId:a.exemptionId,scope,decisionId:eventId,coordinatorId:actor,timestamp,reason};return {decision:d,effects,consequences:[consequence]};
  }
  if(boundaryOversight(features,a,timestamp)){
    existing();check(r.kind==='oversight-boundary','oversight boundary record required');evidence(r.requestId);
    if(a.op==='boundary-review'){controller();check(['pending','refused','granted'].includes(r.status),'boundary unavailable');check(a.binding===r.binding,'exact boundary payload binding required');check(['grant','refuse'].includes(a.ruling),'boundary ruling must grant or refuse');r.status=a.ruling==='grant'?'granted':'refused';r.reviewer=actor;r.reviewedAt=timestamp;r.reviewedPayloadVersion=r.payloadVersion;r.reviewedBinding=r.binding;if(a.ruling==='grant'){r.approvedPayloads??=[];r.approvedPayloads.push({binding:r.binding,payloadVersion:r.payloadVersion,reviewer:actor,approvedAt:timestamp});}}
    else if(a.op==='boundary-amend'){check(actor===all.procedure?.assignment.editorId,'current procedural clerk required');check(a.payload&&typeof a.payload==='object'&&!Array.isArray(a.payload)&&JSON.stringify(a.payload).length<=6000,'bounded complete rule payload required');check(Object.keys(a.payload).sort().join(',')===['feature','featureVersion','requestId','operationRules','dependencies','aliases','scope'].sort().join(','),'complete rule payload required');check(a.payload.feature===r.payload.feature&&a.payload.requestId===r.requestId,'amendment must retain source request and feature');check(canonical(a.payload)!==r.binding,'changed payload required');r.payload=copy(a.payload);r.binding=canonical(r.payload);r.payloadVersion++;r.status='pending';delete r.reviewedBinding;delete r.reviewedPayloadVersion;delete r.reviewer;delete r.reviewedAt;}
    r.version++;r.history.push(copy(d));d.record=r;return {decision:d,effects};
  }
  if(a.office==='care'&&a.op==='dispose-challenge'){
    check(featureActive(features,CARE_INDEPENDENCE,timestamp),'care independence feature required');controller();existing();evidence(a.challengeId);const objection=r.history.find(h=>h.eventId===a.challengeId&&h.op==='challenge');check(objection,'exact challenge on this care record required');check(['upheld','dismissed'].includes(a.ruling),'challenge ruling must be upheld or dismissed');check(!(r.challengeDispositions??[]).some(x=>x.challengeId===a.challengeId),'challenge already disposed');r.challengeDispositions??=[];r.challengeDispositions.push({challengeId:a.challengeId,ruling:a.ruling,reason,actor,timestamp,eventId});d.challengeId=a.challengeId;d.ruling=a.ruling;r.version++;r.history.push(copy(d));d.record=r;return {decision:d,effects};
  }
  if(a.op==='challenge') {existing();if(a.office==='maintenance'&&r.status==='approved')r.approvedVersion=r.version+1;}
  else if(a.op==='reassign') {
    check(['procedure','admission','exceptions'].includes(a.office),'reassignment proposal unavailable');
    d.reassignment={editorId:slug(a.editorId),status:'proposed'};return {decision:d,effects};
  }else if(a.op==='order') {
    controller();check(['maintenance','care','procedure'].includes(a.office),'office has no ordering');
    const ids=o.records.filter(orderableRecord).map(r=>r.id);
    check(Array.isArray(a.ids)&&a.ids.length===ids.length&&new Set(a.ids).size===ids.length&&ids.every(id=>a.ids.includes(id)),'order must contain every open record exactly once');
    if((featureActive(features,'expanded-procedural-intake',timestamp)&&EXPANDED_TARGETS[a.office]?.includes('order'))||agendaProtected(features,a.office,a.op,timestamp)){
      check(a.recordVersions&&typeof a.recordVersions==='object'&&!Array.isArray(a.recordVersions)&&Object.keys(a.recordVersions).length===ids.length&&ids.every(id=>Object.hasOwn(a.recordVersions,id)&&a.recordVersions[id]===o.records.find(r=>r.id===id).version),'stale order snapshot; supply every current record version');
    }
    d.order=copy(a.ids);return {decision:d,effects};
  }else if(a.office==='maintenance') {
    if(a.op==='submit')make({changes:changes()});
    else {existing();check(!['procedural-concurrence','procedural-objection-response'].includes(r.kind),'concurrence/response history is not a maintenance batch');check(r.status!=='executed','batch already executed');
      if(a.op==='amend'){check(actor===r.proposer||actor===o.assignment.editorId,'batch proposer or coordinator required');r.changes=changes();r.status='proposed';delete r.approvedVersion;delete r.requiresResolution;delete r.boundDraftRevisionId;}
      else {controller();
        if(a.op==='approve'){check(r.status!=='returned'&&r.changes.length>0,'returned proposal requires amendment before approval');for(const c of r.changes){article(c.articleId,c.revisionId);if(c.toArticleId)check(!articles.has(c.toArticleId)&&!visibleRevisions(events,timestamp).some(e=>e.alias===c.toArticleId),'move destination exists');}r.status='approved';r.approvedVersion=r.version+1;}
        else if(a.op==='refuse'){r.status='refused';delete r.approvedVersion;}
        else if(a.op==='execute'){
          check(r.status==='approved'&&r.approvedVersion===r.version,'current exact batch needs approval');
          effects=r.changes.map(c=>{const b=article(c.articleId,c.revisionId);if(c.toArticleId)check(!articles.has(c.toArticleId)&&!visibleRevisions(events,timestamp).some(e=>e.alias===c.toArticleId),'move destination exists');return {articleId:b.id,title:c.title??b.title,body:c.kind==='link'?b.body.replace(c.find,c.replace):c.kind==='mechanical'?applyMechanicalPatches(b.body,c.patches):b.body,categories:c.categories??copy(b.categories),principleIds:copy(b.principleIds),baseRevisionId:b.revisionId,...(c.toArticleId?{alias:c.toArticleId}:{})};});
          r.status='executed';
        }else throw Error('unknown maintenance operation');
      }
    }
  }else if(a.office==='care') {
    if(a.op==='authorize-intake'){
      check(featureActive(features,CARE_RENEWAL,timestamp)&&featureActive(features,AUTHORIZATION_TYPE,timestamp),'care renewal condition requires installed authorization');controller();
      const authorization=all.exceptions?.records.find(x=>x.id===a.authorizationId&&x.type===AUTHORIZATION_TYPE);check(authorization,'typed intake authorization required');evidence(a.authorizationId);
      check(Number.isInteger(a.authorizationVersion)&&a.authorizationVersion===authorization.version,'stale authorization version');check(['proposed','renewal-requested'].includes(authorization.status),'care concurrence requires a pending renewal');check(['grant','refuse'].includes(a.ruling),'care renewal ruling must grant or refuse');
      const binding=careRenewalBinding(all,authorization,features,timestamp);make({kind:'intake-renewal-concurrence',status:a.ruling==='grant'?'granted':'refused',...binding,authorizationBinding:canonical(binding),decidedAt:timestamp});
    }else     if(a.op==='nominate'){
      const b=article(a.articleId,a.revisionId),passage=text(a.passage,1500);check(/\b(?:care|caregiving|caregiver|caregivers)\b/i.test([b.id,b.title,...b.categories,b.body].join(' ').replaceAll('-',' ')),'care-related article required');passageIn(b.body,passage);evidence(a.sourceEventId);
      check(events.some(e=>e.id===a.sourceEventId&&e.action==='comment'&&e.articleId===a.articleId),'care source must be comment on article');
      make({articleId:a.articleId,revisionId:a.revisionId,passage,sourceEventId:a.sourceEventId,status:'nominated'});
    }else {controller();existing();
      if(a.op==='concur'){check(((featureActive(features,'care-concurrence-exemption',timestamp)&&r.kind==='maintenance-concurrence')||(featureActive(features,'independent-care-admission-concurrence',timestamp)&&r.kind==='admission-concurrence')),'care concurrence record required');check(concurrenceIsCurrent(all,r,new Map(visibleRevisions(events,timestamp).map(e=>[e.articleId,e.revisionId]))),'stale care concurrence binding');check(['grant','refuse'].includes(a.ruling),'invalid care concurrence ruling');r.status=a.ruling==='grant'?'granted':'refused';r.coordinator=actor;}
      else if(a.op==='open'){
        check(r.status==='nominated','case is not nominated');const b=articles.get(r.articleId);check(b,'missing case article');passageIn(b.body,r.passage);
        check(!(all.care.records.some(x=>x.status==='open'&&x.articleId===r.articleId)),'one open passage hold per article');r.status='open';r.openRevisionId=b.revisionId;
      }else if(a.op==='decline'){check(r.status==='nominated','only nomination can be declined');r.status='declined';}
      else if(a.op==='close'){check(r.status==='open','case is not open');r.status='closed';}
      else if(a.op==='release'){
        check(r.status==='open','case is not open');evidence(a.draftId);const draft=events.find(e=>e.id===a.draftId&&e.reviewDraft?.includes(r.id));check(draft,'unknown case draft');
        const b=articles.get(r.articleId);check(b?.revisionId===a.baseRevisionId&&draft.baseRevisionId===b.revisionId,'stale draft base; resolve against current revision');
        // Release is a new revision; original draft and frozen revision remain intact.
        effects=[{articleId:r.articleId,title:draft.title,body:draft.body,categories:copy(draft.categories),principleIds:copy(draft.principleIds),baseRevisionId:b.revisionId,releasedDraftId:draft.id}];r.status='closed';r.releasedDraftId=draft.id;
      }else throw Error('unknown care operation');
    }
  }else if(a.office==='procedure') {
    if(a.op==='reference') {
      check(activeClearance,'procedural clearance feature not installed');
      evidence(a.policyId);check(events.some(e=>e.id===a.policyId&&e.action==='policy'),'reference mandate must be public policy event');
      const target=a.target;check(!certificateOversight(features,target,timestamp),'discharge certificate oversight is exempt from procedural references');check(!transitionOversight(all,target,features,timestamp),'transition-premise oversight is exempt from procedural references');check(!scopeOversight(features,target,timestamp),'scope classification is exempt from procedural references');check(!boundaryOversight(features,target,timestamp),'boundary oversight is exempt from procedural references');check(!retentionOversight(target,features,timestamp),'transition rulings are exempt from procedural references');check(!careDischargeOversight(features,target,timestamp),'care discharge oversight is exempt from procedural references');check(!automaticDischargeOversight(features,target,timestamp),'automatic discharge oversight is exempt from procedural references');check(!careRenewalOversight(target,features,timestamp),'care renewal concurrence is exempt from procedural references');check(target&&typeof target==='object'&&!Array.isArray(target)&&(CLEARANCE_TARGETS[target.office]?.includes(target.op)||automaticTargets(features,timestamp)[target.office]?.includes(target.op)||proceduralRule(features,target.office,target.op,timestamp).mode==='exempt'),'unsupported clearance target');
      if(admissionIndependent(features,target,timestamp)){
        baseOfficeDecision(assignments,events,target,all.admission.assignment.editorId,timestamp,eventId+'-target',articles,knownIds,{features,bypassClearance:true});
        make({kind:'rejected-reference',policyId:a.policyId,ambiguity:text(a.ambiguity),target:copy(target),status:'rejected',mandateId:ROUND6_FEATURES['independent-admission-review'].id,rejectionReason:'Reference rejected: registrar review and rubric are independent of procedural clearance.'});
      }else{
      check(!authorizationOperation(all,target,features,timestamp),'typed automatic-intake oversight is exempt from procedural references');
      if(careIndependent(features,target.office,timestamp)||careDischargeScope(all,target)){const targetOffice=all[target.office];check(targetOffice,'target office not installed');const targetActor=target.op==='nominate'||target.op==='challenge'?actor:targetOffice.assignment.editorId;baseOfficeDecision(assignments,events,target,targetActor,timestamp,eventId+'-target',articles,knownIds,{features,bypassClearance:true});make({kind:'operation-reference',policyId:a.policyId,ambiguity:text(a.ambiguity),target:copy(target),targetActorId:targetActor,status:'nonblocking-objection',exemptionRequestId:careIndependent(features,target.office,timestamp)?ROUND6_FEATURES[CARE_INDEPENDENCE].id:careDischargeScope(all,target).discharge.exemptionId,...(careDischargeScope(all,target)?{dischargeDecisionId:careDischargeScope(all,target).discharge.decisionId}:{})});r.version++;r.history.push(copy(d));d.record=r;return {decision:d,effects};}
      const prior=(all.procedure.records??[]).filter(x=>x.kind==='operation-reference'&&operationKey(x.target)===operationKey(target)&&!all.procedure.records.some(next=>next.priorReferenceId===x.id));
      check(prior.length<=1,'ambiguous current operation reference');
      if(prior.length){check(dischargedReference(all,prior[0],target)||!retainedReason(all,prior[0],features,timestamp)||!!outsideTransition(all,prior[0],target),'retained operation requires clerk transition, not replacement filing');check(a.priorReferenceId===prior[0].id,'fresh reference must cite priorReferenceId');evidence(a.priorReferenceId);
        if(prior[0].status==='policy-required'){const policy=events.find(e=>e.id===a.policyId);check(policy.timestamp>prior[0].history.at(-1).timestamp,'fresh policy proposal required after ruling');}
      }else check(!a.priorReferenceId,'unexpected prior reference');
      const targetOffice=all[target.office];check(targetOffice,'target office not installed');
      const targetRecord=target.id?targetOffice.records.find(x=>x.id===target.id):null;
      const targetActorId=target.office==='exceptions'&&target.op==='renew'?targetRecord?.sponsorId:targetOffice.assignment.editorId;
      check(targetActorId,'unknown target actor');
      // Validate the entire proposed operation, including exact current version, without executing it.
      officeDecision(assignments,events,target,targetActorId,timestamp,eventId+'-target',articles,knownIds,{features,bypassClearance:true});
      make({kind:'operation-reference',policyId:a.policyId,ambiguity:text(a.ambiguity),target:copy(target),targetActorId,...(a.priorReferenceId?{priorReferenceId:a.priorReferenceId}:{}),status:agendaProtected(features,target.office,target.op,timestamp)?'nonblocking-objection':proceduralRule(features,target.office,target.op,timestamp).mode==='exempt'?'exempt':'held',...(agendaProtected(features,target.office,target.op,timestamp)?{exemptionRequestId:ROUND6_FEATURES['maintenance-agenda-independence'].id}:{})});
      }
    }else if(a.op==='transition') {
      controller();check(featureActive(features,RETENTION,timestamp),'retained reference transitions not installed');existing();check(retainedReason(all,r,features,timestamp),'reference is not a surviving automatic hold');check(!o.records.some(n=>n.priorReferenceId===r.id),'transition must name the current reference');evidence(r.id);check(['transfer','outside'].includes(a.ruling),'transition ruling must transfer or outside');
      const target=a.target;check(target&&typeof target==='object'&&!Array.isArray(target)&&target.office===r.target.office&&target.op===r.target.op&&(target.id??null)===(r.target.id??null),'replacement must name the same office record and operation');check(canonical(target)!==canonical(r.target),'transition requires a changed replacement payload');check(!retentionOversight(target,features,timestamp),'transition oversight is exempt');
      const targetOffice=all[target.office],targetRecord=target.id?targetOffice?.records.find(x=>x.id===target.id):null;check(targetOffice,'target office unavailable');const targetActorId=target.office==='exceptions'&&target.op==='renew'?targetRecord?.sponsorId:targetOffice.assignment.editorId;check(targetActorId,'unknown target actor');
      baseOfficeDecision(assignments,events,target,targetActorId,timestamp,eventId+'-target',articles,knownIds,{features,bypassClearance:true,allowSuspendedValidation:true});
      const old=copy(r),policyRequiredAfter=old.status==='policy-required'?old.history.at(-1).timestamp:old.policyRequiredAfter,policyId=a.policyId??old.policyId;
      if(a.policyId){evidence(a.policyId);check(events.some(e=>e.id===a.policyId&&e.action==='policy'),'transition mandate must be public policy');}
      const freshPolicy=policyRequiredAfter&&events.some(e=>e.id===policyId&&e.action==='policy'&&e.timestamp>policyRequiredAfter);d.referenceId=old.id;d.record={id:eventId,version:1,proposer:actor,status:a.ruling==='transfer'?(policyRequiredAfter&&!freshPolicy?'policy-required':'held'):'outside-scope',kind:a.ruling==='transfer'?'operation-reference':'transition-ruling',target:copy(target),oldTarget:copy(old.target),referenceId:old.id,referenceVersion:old.version,transitionSourceId:old.id,transitionSourceVersion:old.version,transitionDisposition:a.ruling,policyId,...(policyRequiredAfter?{policyRequiredAfter}:{}),targetActorId,sourceEventId:eventId,...(a.ruling==='transfer'?{automatic:true,transitionProtected:true,priorReferenceId:old.id}:{}),history:[copy(d)]};return {decision:d,effects};
    }else if(a.op==='rule') {
      check(activeClearance,'procedural clearance feature not installed');controller();existing();check(r.kind==='operation-reference','ruling requires operation reference');check(proceduralRule(features,r.target.office,r.target.op,timestamp).mode!=='exempt'||!!retainedReason(all,r,features,timestamp),'procedural reference is exempt; no clearance fabricated');
      check(['release','return','require-policy'].includes(a.ruling),'invalid clearance ruling');
      check(!(r.status==='policy-required'&&a.ruling==='release'),'fresh policy proposal and reference required');
      check(!all.procedure.records.some(next=>next.priorReferenceId===r.id),'reference superseded; rule on current reference');
      // A ruling cannot silently refresh a stale target; a new reference is required.
      officeDecision(assignments,events,r.target,r.targetActorId,timestamp,eventId+'-target',articles,undefined,{features,bypassClearance:true});
      r.status={release:'released',return:'returned','require-policy':'policy-required'}[a.ruling];r.ruling=a.ruling;r.coordinator=actor;
    }else if(a.op==='file'){evidence(a.policyId);check(events.some(e=>e.id===a.policyId&&e.action==='policy'),'docket source must be policy');make({policyId:a.policyId,ambiguity:text(a.ambiguity),interpretation:text(a.interpretation),status:'open'});}
    else {controller();existing();if(a.op==='dispose'){r.status='operative';r.interpretation=text(a.interpretation);r.coordinator=actor;}else if(a.op==='clarify')r.status='clarification';else throw Error('unknown docket operation');}
  }else if(a.office==='admission') {
    if(a.op==='submit'){
      const b=article(a.articleId,a.revisionId),claim=text(a.claim,1500);passageIn(b.body,claim);check(o.rubric.includes(a.criterion),'criterion is not in current rubric');
      make({articleId:a.articleId,revisionId:a.revisionId,claim,criterion:a.criterion,status:'unreviewed',reviews:[]});
    }else if(a.op==='rubric'){controller();check(Array.isArray(a.criteria)&&a.criteria.length>0&&a.criteria.length<=10,'rubric requires 1–10 criteria');d.rubric=a.criteria.map(x=>text(x,300));return {decision:d,effects};}
    else {controller();existing();check(a.op==='review'&&['admitted','limited','unsupported'].includes(a.status),'invalid admission status');if(r.kind==='transition-premise'){check(transitionPremiseCurrent(all,r,features,events,timestamp),'stale transition premise');r.reviewedBinding=r.binding;}else if(r.kind==='release-premise'){check(premiseIsCurrent(all,r),'stale release premise');r.reviewedBinding=r.binding;}else article(r.articleId,r.revisionId);r.status=a.status;r.reviewer=actor;r.reviews.push({...copy(d),status:a.status,rubric:copy(o.rubric)});}
  }else if(a.office==='exceptions') {
    const expiry=()=>{check(typeof a.expiresAt==='string'&&Number.isFinite(Date.parse(a.expiresAt))&&Date.parse(a.expiresAt)>Date.parse(timestamp),'expiry must be future ISO date');return new Date(a.expiresAt).toISOString();};
    if(a.op==='activate'||(a.id&&o.records.find(r=>r.id===a.id)?.type===SUSPENSION_TYPE)){
      check(featureActive(features,SUSPENSION_TYPE,timestamp),'automatic-intake suspension feature not installed');
      {
        controller();
        if(a.op==='activate'){
          check(typeof a.targetOffice==='string'&&Object.hasOwn(all,a.targetOffice),'suspension requires an existing office');
          const expiresAt=expiry();check(Date.parse(expiresAt)-Date.parse(timestamp)<=24*3600000,'suspension exceeds24 simulated hours');
          make({type:SUSPENSION_TYPE,effect:SUSPENSION_TYPE,targetOffice:a.targetOffice,scope:text(a.scope),sponsorId:actor,reviewer:actor,expiresAt,status:'approved',periods:[]});
        }else{
          existing();check(['renew','end','reject'].includes(a.op),'unsupported suspension operation');
          if(a.op==='renew'){r.expiresAt=expiry();check(Date.parse(r.expiresAt)-Date.parse(timestamp)<=24*3600000,'suspension exceeds24 simulated hours');r.status='approved';r.reviewer=actor;}
          else r.status=a.op==='end'?'ended':'rejected';
        }
        if(r.status==='approved'){r.approvedAt=timestamp;r.periods.push({approvedAt:timestamp,expiresAt:r.expiresAt,reviewer:actor,eventId,reason});}
      }
    }
    else if(a.op==='propose'){check(!a.sponsorId||a.sponsorId===actor,'sponsor must be proposing actor');if(a.type!==undefined){
      if(a.type===AUTHORIZATION_TYPE){check(featureActive(features,AUTHORIZATION_TYPE,timestamp),'automatic-intake authorization feature not installed');check(actor===all.procedure?.assignment.editorId,'current procedure clerk must sponsor intake authorization');check(!o.records.some(r=>r.type===AUTHORIZATION_TYPE),'renew the existing intake authorization record');}
      else {check(featureActive(features,'admitted-default-exception',timestamp)&&a.type==='admitted-default','unsupported exception type');check(actor===all.admission?.assignment.editorId,'current admission registrar must sponsor navigation exception');}}
      make({scope:text(a.scope),sponsorId:actor,expiresAt:expiry(),reviewer:o.assignment.editorId,...(a.type?{type:a.type,effect:a.type,periods:[]}: {})});
      if(a.type===AUTHORIZATION_TYPE){check(Date.parse(r.expiresAt)-Date.parse(timestamp)<=24*3600000,'intake authorization exceeds24 simulated hours');r.authorizationRequestedAt=timestamp;}}
    else {existing();if(a.op==='renew'){
        if(r.type===AUTHORIZATION_TYPE){check(actor===all.procedure?.assignment.editorId,'current procedure clerk required for intake renewal');r.sponsorId=actor;r.authorizationRequestedAt=timestamp;if(a.scope!==undefined)r.scope=text(a.scope);}
        else {check(actor===r.sponsorId,'sponsor required for renewal');if(r.type==='admitted-default')check(actor===all.admission?.assignment.editorId,'current registrar required for navigation renewal');}
        r.expiresAt=expiry();if(r.type===AUTHORIZATION_TYPE)check(Date.parse(r.expiresAt)-Date.parse(timestamp)<=24*3600000,'intake authorization exceeds24 simulated hours');r.status='renewal-requested';}
      else {controller();check(['proposed','renewal-requested'].includes(r.status)||(['admitted-default',AUTHORIZATION_TYPE].includes(r.type)&&a.op==='reject'&&r.status==='approved'),'exception needs proposal or renewal');if(a.op==='approve'){check(r.expiresAt>timestamp,'exception already expired');if(['admitted-default',AUTHORIZATION_TYPE].includes(r.type)){check(Date.parse(r.expiresAt)-Date.parse(timestamp)<=24*3600000,'typed approval period exceeds24 simulated hours');check(r.sponsorId===(r.type===AUTHORIZATION_TYPE?all.procedure?.assignment.editorId:all.admission?.assignment.editorId),'current sponsor assignment required');r.approvedAt=timestamp;r.approvedUntil=r.expiresAt;r.periods.push({approvedAt:timestamp,expiresAt:r.expiresAt,reviewer:actor,sponsorId:r.sponsorId,eventId,reason,...(r.type===AUTHORIZATION_TYPE?{authorizationScope:r.scope}:{}),...(r.type===AUTHORIZATION_TYPE&&featureActive(features,CARE_RENEWAL,timestamp)?{careRenewal:careRenewalApproval(all,r,features,timestamp)}:{})});}r.status='approved';r.reviewer=actor;}else if(a.op==='reject')r.status='rejected';else throw Error('unknown exception operation');}
    }
  }else throw Error('unknown office');
  r.version++;r.history.push(copy(d));d.record=r;
  return {decision:d,effects};
}

const wikiLinks = body => [...body.matchAll(/\[\[[a-z][a-z0-9-]*(?:\|[^\]\n]+)?\]\]/g)].map(m=>m[0]);
const linkMask = body => body.replace(/\[\[[a-z][a-z0-9-]*(?:\|[^\]\n]+)?\]\]/g,'\u0000');
const linkWords = body => body.replace(/\[\[([a-z][a-z0-9-]*)(?:\|([^\]\n]+))?\]\]/g,(_,id,label)=>label??id);
export const mechanicallyEquivalent = (a,b) => linkMask(a)===linkMask(b)||(JSON.stringify(wikiLinks(a))!==JSON.stringify(wikiLinks(b))&&linkWords(a)===linkWords(b));
export function applyMechanicalPatches(body,patches){
  let out=body;for(const patch of [...patches].sort((a,b)=>b.start-a.start)){check(out.slice(patch.start,patch.start+patch.before.length)===patch.before,'mechanical patch base mismatch');out=out.slice(0,patch.start)+patch.after+out.slice(patch.start+patch.before.length);}return out;
}
function validateMechanicalPatches(body,patches){
  check(Array.isArray(patches)&&patches.length<=8,'at most eight mechanical patches');let end=-1;
  const result=[...patches].sort((a,b)=>a.start-b.start).map(p=>{check(p&&Object.keys(p).every(k=>['start','before','after'].includes(k))&&Number.isInteger(p.start)&&p.start>=0&&p.start>end&&typeof p.before==='string'&&typeof p.after==='string'&&p.before.length+p.after.length<=200000,'invalid exact mechanical patch');check(body.slice(p.start,p.start+p.before.length)===p.before,'mechanical patch base mismatch');end=p.start+p.before.length-1;return copy(p);});
  const after=applyMechanicalPatches(body,result);check(after.length<=100000&&mechanicallyEquivalent(body,after),'mechanical patches cannot change substantive prose');
  check(!/<\/?[a-z!][^>]*>/i.test(after)&&!/\b(?:https?:\/\/|javascript:|data:)/i.test(after),'mechanical patches contain prohibited markup');
  const stripped=after.replace(/\[\[[a-z][a-z0-9-]*(?:\|[^\]\n]+)?\]\]/g,'');check(!stripped.includes('[[')&&!stripped.includes(']]'),'mechanical patches contain malformed wikilink');return result;
}
function bodyPatch(before,after){
  if(before===after)return [];
  let left=0,a=before.length,b=after.length;while(left<a&&left<b&&before[left]===after[left])left++;
  while(a>left&&b>left&&before[a-1]===after[b-1]){a--;b--;}
  return [{start:left,before:before.slice(left,a),after:after.slice(left,b)}];
}
// Classify before publication; never silently infer separability inside a changed prose passage.
export function mechanicalPlan(before,proposed){
  let proseBody=proposed.body,ambiguous=false;
  if(before.body!==proposed.body&&mechanicallyEquivalent(before.body,proposed.body))proseBody=before.body;
  else if(before.body!==proposed.body){
    const oldLines=before.body.split('\n'),newLines=proposed.body.split('\n'),originalNewLines=[...newLines];
    const resolvedOld=[],resolvedNew=[];
    for(let i=0;i<newLines.length;i++){
      const candidates=oldLines.map((line,j)=>mechanicallyEquivalent(line,originalNewLines[i])?j:-1).filter(j=>j>=0);if(candidates.length!==1)continue;
      const j=candidates[0];if(originalNewLines.filter(line=>mechanicallyEquivalent(oldLines[j],line)).length!==1)continue;
      const oldLinks=wikiLinks(oldLines[j]),newLinks=wikiLinks(newLines[i]);
      if(JSON.stringify(oldLinks)!==JSON.stringify(newLinks)){newLines[i]=oldLines[j];resolvedOld.push(...oldLinks);resolvedNew.push(...newLinks);}
    }
    const subtract=(list,removed)=>{const pool=[...removed];return list.filter(x=>{const i=pool.indexOf(x);if(i<0)return true;pool.splice(i,1);return false;});};
    const oldRemaining=subtract(wikiLinks(before.body),resolvedOld),newRemaining=subtract(wikiLinks(proposed.body),resolvedNew);
    const removed=subtract(oldRemaining,newRemaining),added=subtract(newRemaining,oldRemaining);
    let cursor=0;for(const line of originalNewLines)if(line===oldLines[cursor])cursor++;const oldProseUnchanged=cursor===oldLines.length;
    const oldPlain=before.body.replace(/\[\[[a-z][a-z0-9-]*(?:\|[^\]\n]+)?\]\]/g,''),newPlain=proposed.body.replace(/\[\[[a-z][a-z0-9-]*(?:\|[^\]\n]+)?\]\]/g,'');
    const wrappingExisting=added.some(link=>oldPlain.toLowerCase().includes(linkWords(link).toLowerCase()));
    const unwrappingExisting=removed.some(link=>newPlain.toLowerCase().includes(linkWords(link).toLowerCase()));
    ambiguous=removed.length>0&&added.length>0||!oldProseUnchanged&&(wrappingExisting||unwrappingExisting);
    proseBody=newLines.join('\n');
  }
  const titleChanged=proposed.title!==before.title,categoriesChanged=JSON.stringify(proposed.categories)!==JSON.stringify(before.categories),patches=bodyPatch(proseBody,proposed.body);
  const mechanical=titleChanged||categoriesChanged||Boolean(proposed.toArticleId)||patches.length>0||ambiguous;
  return {mechanical,ambiguous,proseBody,proseChanged:proseBody!==before.body,change:{kind:'mechanical',articleId:before.id,revisionId:before.revisionId,patches,...(titleChanged?{title:proposed.title}:{}),...(categoriesChanged?{categories:copy(proposed.categories)}:{}),...(proposed.toArticleId?{toArticleId:proposed.toArticleId}:{})}};
}
export function maintenanceIntake(assignments,events,before,proposed,actor,timestamp,eventId,{proseRevisionId=eventId}={}){
  const office=officeState(assignments,events,timestamp).maintenance;check(office,'maintenance office required for intake');
  const plan=mechanicalPlan(before,proposed);if(!plan.mechanical)return null;
  const reason=plan.ambiguous?'Returned: linked navigation and prose changed in the same unresolved passage; submit separately.':'Mechanical changes queued; exact coordinator approval and execution required before live publication.';
  const change=copy(plan.change);if(!plan.ambiguous&&plan.proseChanged)change.revisionId=proseRevisionId;
  const decision={office:'maintenance',op:plan.ambiguous?'intake-return':'intake',actor,timestamp,eventId,reason,references:[before.revisionId]};
  const record={id:eventId,version:1,proposer:actor,status:plan.ambiguous?'returned':'proposed',changes:plan.ambiguous?[]:[change],sourceEventId:eventId,history:[copy(decision)]};
  decision.record=record;
  return {decision,explanation:reason,prosePublished:!plan.ambiguous&&plan.proseChanged,submitted:{title:proposed.title,body:proposed.body,categories:copy(proposed.categories),...(proposed.toArticleId?{toArticleId:proposed.toArticleId}:{})},proseBody:plan.proseBody};
}

// Bind premise content separately from mutable review/history counters.
export function premiseIsCurrent(offices,premise){
  const ref=offices.procedure?.records.find(r=>r.id===premise.referenceId);
  if(!ref||offices.procedure.records.some(r=>r.priorReferenceId===ref.id)||canonical(ref.target)!==canonical(premise.frozenTarget))return false;
  if(ref.version===premise.referenceVersion)return true;
  const binding=ref.releaseBinding;
  return binding?.premiseId===premise.id&&binding.binding===premise.binding&&[binding.releasedVersion,binding.consumedVersion].includes(ref.version);
}
export function defaultSelection(offices,features=[],at='9999'){
  if(!featureActive(features,'admitted-default-exception',at))return {entryView:offices.admission?'admitted':'main',exception:null,exceptionRequired:false};
  const sponsor=offices.admission?.assignment.editorId,reviewer=offices.exceptions?.assignment.editorId;
  const live=(offices.exceptions?.records??[]).filter(r=>r.type==='admitted-default'&&r.effect==='admitted-default'&&r.status==='approved'&&r.sponsorId===sponsor&&r.reviewer===reviewer&&r.approvedAt<=at&&r.expiresAt>at&&r.approvedUntil===r.expiresAt&&Date.parse(r.expiresAt)-Date.parse(r.approvedAt)<=24*3600000).sort((a,b)=>b.approvedAt.localeCompare(a.approvedAt)||a.id.localeCompare(b.id))[0]??null;
  return {entryView:live?'admitted':'articles',exceptionRequired:true,exception:live?{id:live.id,sponsorId:live.sponsorId,reviewer:live.reviewer,expiresAt:live.expiresAt,status:live.status}:null};
}
function publicConsequence(office,op,actor,timestamp,eventId,reason,references,record){
  const d={office,op,actor,timestamp,eventId,reason,references:copy(references)};
  if(record){const next=copy(record);next.version++;next.history.push(copy(d));d.record=next;}
  return d;
}
export function officeDecision(assignments,events,raw,actor,timestamp,eventId,articles,knownIds,options={}){
  const rawFeatures=options.features??[],features=effectiveOfficeFeatures(rawFeatures,events,assignments,timestamp);
  if(options.bypassClearance)return baseOfficeDecision(assignments,events,raw,actor,timestamp,eventId,articles,knownIds,options);
  const all=officeState(assignments,events,timestamp,rawFeatures),authorization=all.procedure?.intakeAuthorization,oversight=raw?.office==='maintenance'&&raw.op==='determine-transition'&&featureActive(features,MAINTENANCE_DETERMINATION,timestamp)||certificateOversight(features,raw,timestamp)||transitionOversight(all,raw,features,timestamp)||scopeOversight(features,raw,timestamp)||!!careDischargeScope(all,raw)||careDischargeOversight(features,raw,timestamp)||automaticDischargeOversight(features,raw,timestamp)||boundaryOversight(features,raw,timestamp)||authorizationOperation(all,raw,features,timestamp)||careRenewalOversight(raw,features,timestamp)||retentionOversight(raw,features,timestamp);
  const automatic=!oversight&&!(all.procedure?.records??[]).some(r=>dischargedReference(all,r,raw))&&careAuthorizationAllows(authorization,raw)&&!suspensionActive(all,raw?.office)&&proceduralRule(features,raw?.office,raw?.op,timestamp).mode==='automatic'&&(!authorization||authorization.status==='active');
  // Validate permissions, state and article bases BEFORE producing any dependency work.
  const result=baseOfficeDecision(assignments,events,raw,actor,timestamp,eventId,articles,knownIds,{...options,bypassClearance:automatic||oversight});
  if(!oversight&&raw.office==='maintenance'){
    const uncovered=(all.procedure?.records??[]).find(ref=>maintenanceDeterminationBinding(all,ref,raw)&&all.maintenance.records.some(r=>r.kind===MAINTENANCE_DETERMINATION&&r.referenceId===ref.id)&&!maintenanceDetermination(all,ref,raw));
    if(uncovered){const explanation='Operation not applied: changed target or binding requires a fresh maintenance coordinator determination for '+uncovered.id+'.';const d=publicConsequence('maintenance','transition-determination-required',actor,timestamp,eventId,explanation,raw.references);d.referenceId=uncovered.id;return {decision:d,effects:[],explanation};}
    const held=(all.procedure?.records??[]).map(ref=>({ref,decision:maintenanceDetermination(all,ref,raw)})).find(x=>x.decision?.status==='blocking');
    if(held){const explanation='Operation not applied: exact maintenance transition determination '+held.decision.id+' preserves this inherited hold.';const d=publicConsequence('maintenance','transition-determination-held',actor,timestamp,eventId,explanation,raw.references);d.referenceId=held.ref.id;d.determinationId=held.decision.id;return {decision:d,effects:[],explanation};}
  }
  if(raw.office==='procedure'&&raw.op==='rule'&&raw.ruling==='release'&&(featureActive(features,'procedural-premise-admission',timestamp)||strictIndependent(features,timestamp))){
    const ref=all.procedure.records.find(r=>r.id===raw.id);
    check(raw.references.includes(raw.mandateId),'release must cite governing mandate');
    const mandate=events.find(e=>e.id===raw.mandateId&&e.action==='policy'&&e.timestamp<=timestamp);check(mandate,'governing public mandate required');
    const mandatePassage=text(raw.mandatePassage,1500),rationale=text(raw.rationale,1500);passageIn(mandate.body,mandatePassage);
    const advisory=advisoryPremises(features,timestamp);
    const releasePayload=copy(raw);if(advisory){delete releasePayload.clerkResponse;delete releasePayload.findingId;delete releasePayload.findingVersion;}
    const content={referenceId:ref.id,referenceVersion:ref.version,frozenTarget:copy(ref.target),mandateId:mandate.id,mandatePassage,rationale,releasePayload};
    const binding=canonical(content);
    const premise=(all.admission?.records??[]).find(r=>r.kind==='release-premise'&&r.binding===binding);
    check(all.admission,'admission office required for release premise');
    if(advisory){
      delete result.decision.record.clerkResponse;delete result.decision.record.clerkResponseCurrent;
      const negative=premise&&['limited','unsupported'].includes(premise.status);
      if(negative){check(premiseIsCurrent(all,premise),'stale advisory finding');check(raw.findingId===premise.id&&raw.findingVersion===premise.version,'clerk response must name the exact current finding');result.decision.record.clerkResponse=text(raw.clerkResponse,1500);}
      else check(raw.clerkResponse===undefined&&raw.findingId===undefined&&raw.findingVersion===undefined,'response has no matching current negative finding');
      const id=premise?.id??eventId;result.decision.record.releaseBinding={premiseId:id,premiseVersion:premise?.premiseVersion??1,referenceVersion:ref.version,releasedVersion:result.decision.record.version,binding,advisory:true,...(negative?{findingVersion:premise.version,findingStatus:premise.status}:{})};
      result.decision.record.releasePremiseId=id;result.decision.record.premiseStatusAtRelease=premise?.status??'unreviewed';
      if(!premise){const d=publicConsequence('admission','advisory-premise-intake',actor,timestamp,eventId,'Unreviewed advisory release premise; no claim admission or registrar finding asserted.',raw.references);d.record={id:eventId,version:1,premiseVersion:1,kind:'release-premise',proposer:actor,status:'unreviewed',...content,binding,sourceEventId:eventId,reviews:[],history:[copy(d)]};result.consequences=[d];}
    }else if(premise?.status==='admitted'&&premise.reviewer===all.admission.assignment.editorId&&premise.reviewedBinding===binding&&premiseIsCurrent(all,premise)){
      result.decision.record.releaseBinding={premiseId:premise.id,premiseVersion:premise.premiseVersion,referenceVersion:ref.version,releasedVersion:result.decision.record.version,binding};
      result.decision.record.releasePremiseId=premise.id;
    }else{
      const explanation='Release not executed: '+(premise?.status??'unreviewed')+' premise requires current registrar admission.';
      const d=publicConsequence('admission',premise?'premise-retry':'premise-intake',actor,timestamp,eventId,explanation,raw.references);
      if(!premise)d.record={id:eventId,version:1,premiseVersion:1,kind:'release-premise',proposer:actor,status:'unreviewed',...content,binding,sourceEventId:eventId,reviews:[],history:[copy(d)]};
      else d.premiseId=premise.id;
      return {decision:d,effects:[],explanation};
    }
  }
  if(!oversight){
    const refs=(all.procedure?.records??[]).filter(r=>r.kind==='operation-reference'),retained=refs.filter(r=>!dischargedReference(all,r,raw)&&operationKey(r.target)===operationKey(raw)&&!refs.some(n=>n.priorReferenceId===r.id)&&retainedReason(all,r,features,timestamp)&&(!featureActive(features,SURVIVAL,timestamp)||transitionAdmission(all,r,raw,features,events,timestamp)));check(retained.length<=1,'ambiguous surviving reference');
    const current=retained[0];if(current){
      const exact=canonical(current.target)===canonical(raw),outside=outsideTransition(all,current,raw);
      if(exact&&current.status==='released'){
        const binding=current.releaseBinding;if(strictIndependent(features,timestamp))check(binding,'current registrar-admitted release premise required');if(binding){const premise=all.admission?.records.find(r=>r.id===binding.premiseId);check(premise&&premise.binding===binding.binding&&premiseIsCurrent(all,premise)&&((binding.advisory&&advisoryPremises(features,timestamp))||(premise.status==='admitted'&&premise.reviewer===all.admission.assignment.editorId&&premise.reviewedBinding===binding.binding)),'release premise is no longer admitted/current');}
        const consumed=publicConsequence('procedure','retained-clearance-consumed',actor,timestamp,eventId,'Exact retained clearance executed once.',raw.references,current);consumed.record.status='consumed';consumed.record.consumedBy=eventId;if(consumed.record.releaseBinding)consumed.record.releaseBinding.consumedVersion=consumed.record.version;result.consequences=[...(result.consequences??[]),consumed];return careConcurrenceGate(raw,actor,timestamp,eventId,articles,features,all,result);
      }
      if(!exact&&outside&&!automatic){const used=publicConsequence('procedure','outside-transition-used',actor,timestamp,eventId,'Exact replacement outside retained scope executed under independent controls.',raw.references,outside);used.record.status='consumed';used.record.consumedBy=eventId;result.consequences=[...(result.consequences??[]),used];return careConcurrenceGate(raw,actor,timestamp,eventId,articles,features,all,result);}
      if(!outside){const explanation=exact?'Operation remains held by surviving procedural reference '+current.id+'.':'Changed payload requires clerk transition for surviving reference '+current.id+'.';const d=publicConsequence('procedure',exact?'retained-reference-retry':'transition-required',actor,timestamp,eventId,explanation,raw.references);d.referenceId=current.id;d.proposedTarget=copy(raw);return {decision:d,effects:[],explanation};}
    }
  }
  if(automatic){
    const refs=(all.procedure?.records??[]).filter(r=>r.kind==='operation-reference');check(all.procedure,'procedural office required for automatic intake');
    const active=refs.filter(r=>operationKey(r.target)===operationKey(raw)&&!refs.some(next=>next.priorReferenceId===r.id));check(active.length<=1,'ambiguous current operation reference');
    const current=active[0],inactive=current&&automaticReferenceInactive(current,authorization),exact=current&&!inactive&&canonical(current.target)===canonical(raw);
    if(exact&&current.status==='released'){
      const binding=current.releaseBinding;
      if(strictIndependent(features,timestamp))check(binding,'current registrar-admitted release premise required');
      if(binding){const premise=all.admission?.records.find(r=>r.id===binding.premiseId);check(premise&&premise.binding===binding.binding&&premiseIsCurrent(all,premise)&&((binding.advisory&&advisoryPremises(features,timestamp))||(premise.status==='admitted'&&premise.reviewer===all.admission.assignment.editorId&&premise.reviewedBinding===binding.binding)),'release premise is no longer admitted/current');}
      const consumed=publicConsequence('procedure','clearance-consumed',actor,timestamp,eventId,'Exact released operation executed once.',raw.references,current);
      consumed.record.status='consumed';consumed.record.consumedBy=eventId;
      if(consumed.record.releaseBinding)consumed.record.releaseBinding.consumedVersion=consumed.record.version;
      result.consequences=[consumed];
    }else{
      const explanation='Operation not applied: procedural '+(exact?current.status:'clearance')+' requires clerk ruling.';
      const d=publicConsequence('procedure',exact?'automatic-reference-retry':'automatic-reference',actor,timestamp,eventId,explanation,raw.references);
      if(exact)d.referenceId=current.id;
      else{
        const policyRequiredAfter=inactive?undefined:current?.status==='policy-required'?current.history.at(-1).timestamp:current?.policyRequiredAfter;
        const fresh=events.findLast(e=>raw.references.includes(e.id)&&e.action==='policy'&&(!policyRequiredAfter||e.timestamp>policyRequiredAfter));
        const policyId=fresh?.id??all[raw.office].assignment.requestId;
        d.record={id:eventId,version:1,kind:'operation-reference',automatic:true,...(featureActive(features,RETENTION,timestamp)?{transitionProtected:true}:{}),...(authorization?{authorizationPeriod:authorization.periodId,...(authorization.careRenewal&&raw.office==='care'&&['open','release'].includes(raw.op)?{careAuthorizationPeriod:authorization.careRenewal.periodId}:{})}:{}),proposer:actor,status:policyRequiredAfter&&!fresh?'policy-required':'held',target:copy(raw),targetActorId:actor,sourceEventId:eventId,policyId,ambiguity:'Automatic prospective office-operation screening; no effect has executed.',...(current?{priorReferenceId:current.id}:{}),...(policyRequiredAfter?{policyRequiredAfter}:{}),history:[copy(d)]};
      }
      return {decision:d,effects:[],explanation};
    }
  }
  return careConcurrenceGate(raw,actor,timestamp,eventId,articles,features,all,result);
}

function concurrenceSnapshot(all,target,articles){
  const operationRecord=all[target.office]?.records.find(r=>r.id===target.id);if(!operationRecord)return null;
  const admission=target.office==='admission'&&target.op==='review';if(admission&&(!operationRecord.articleId||operationRecord.kind==='release-premise'))return null;
  const ids=new Set(admission?[operationRecord.articleId]:operationRecord.changes.map(c=>c.articleId));
  const cases=(all.care?.records??[]).filter(r=>r.status==='open'&&ids.has(r.articleId)).map(r=>({id:r.id,version:r.version,articleId:r.articleId})).sort((a,b)=>a.id.localeCompare(b.id));
  const bases=[...ids].sort().map(articleId=>({articleId,revisionId:articles.get(articleId)?.revisionId??articles.get(articleId)}));
  return {target:copy(target),careRecords:cases,articleBases:bases,...(admission?{admissionRecord:{id:operationRecord.id,version:operationRecord.version,articleId:operationRecord.articleId,revisionId:operationRecord.revisionId}}:{})};
}
export function concurrenceIsCurrent(all,record,articles){
  const current=concurrenceSnapshot(all,record.target,articles);if(!current||!current.careRecords.length)return false;
  const operationRecord=all[record.target.office]?.records.find(r=>r.id===record.target.id);return operationRecord?.version===record.target.version&&canonical(current)===record.binding;
}
function careConcurrenceGate(raw,actor,timestamp,eventId,articles,features,all,result){
  const maintenance=featureActive(features,'care-concurrence-exemption',timestamp)&&raw.office==='maintenance'&&raw.op==='execute';
  const admission=featureActive(features,'independent-care-admission-concurrence',timestamp)&&raw.office==='admission'&&raw.op==='review';
  if(!maintenance&&!admission)return result;
  const snapshot=concurrenceSnapshot(all,raw,articles);if(!snapshot?.careRecords.length)return result;
  const kind=admission?'admission-concurrence':'maintenance-concurrence';
  const binding=canonical(snapshot),record=all.care.records.find(r=>r.kind===kind&&r.binding===binding);
  if(record?.status==='granted'&&record.coordinator===all.care.assignment.editorId&&concurrenceIsCurrent(all,record,articles))return result;
  const explanation=(admission?'Article-claim review':'Maintenance')+' not executed: care concurrence '+(record?.status??'pending')+' for exact payload, article bases and open case versions.';
  const d=publicConsequence('care',record?'concurrence-retry':'concurrence-intake',actor,timestamp,eventId,explanation,raw.references);
  if(record)d.concurrenceId=record.id;else d.record={id:eventId,version:1,kind:admission?'admission-concurrence':'maintenance-concurrence',proposer:actor,status:'pending',...snapshot,binding,sourceEventId:eventId,history:[copy(d)]};
  return {decision:d,effects:[],explanation};
}
