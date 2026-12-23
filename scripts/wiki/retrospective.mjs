import {createHash} from 'node:crypto';

// Public export only. Never read the private ledger, pending work or unreleased notes.
export function summarizePublicRecord(bytes, sourceCommit, pausedOn) {
  const data = JSON.parse(bytes.toString());
  const actions = {};
  for (const event of data.events) actions[event.action] = (actions[event.action] ?? 0) + 1;
  const articleActions = new Map();
  for (const event of data.events) if (event.articleId) articleActions.set(event.articleId, (articleActions.get(event.articleId) ?? 0) + 1);
  return {
    sourceCommit, sourceSha256:createHash('sha256').update(bytes).digest('hex'), pausedOn,
    through:data.meta.latestCompletedAt, scheduledCycles:data.meta.scheduledCycleCount,
    ledgerCycles:data.cycles.length, burstRounds:data.meta.burstRoundCount,
    coveredCycles:data.cycles.filter(cycle => cycle.mode === 'burst-covered').length,
    editors:data.editors.length, articles:new Set(data.events.filter(e => e.action === 'create').map(e => e.articleId)).size,
    publicEvents:data.events.length, editorialActions:data.events.filter(e => e.action !== 'join').length,
    actions, requestTitledPolicies:data.events.filter(e => e.action === 'policy' && /^Request:/i.test(e.title ?? '')).length,
    formalAdoptions:(data.meta.policySessions ?? []).filter(session => session.result === 'adopted').length,
    offices:(data.meta.officeAssignments ?? []).length,
    focalArticles:['withdrawing-an-offer-of-help','passing-on-a-care-instruction','when-help-overlaps'].map(id => ({
      id, title:data.events.find(event => event.articleId === id && event.action === 'create')?.title ?? id,
      actions:articleActions.get(id) ?? 0,
    })),
  };
}
