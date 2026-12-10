# Wiki state and publication tools

The program is a deterministic local ledger, validator, and exporter. It never calls a model, schedules work, or pushes a repository. Codex provides fictional editorial proposals in isolated character contexts. The website consumes only `public/wiki-assets/data.json`, as defined in `DATA-CONTRACT.md`.

## Files and commands

Private state defaults to ignored `.wiki-private/state.json`. Each mutation uses an exclusive process lock, writes an atomic replacement, and retains the previous state as `state.json.bak`. Proposals, usage receipts, packets, and initial content should also live under `.wiki-private/`. Never commit that directory or copy its contents into public assets. `--private PATH` or `WIKI_PRIVATE_DIR` selects a different durable private directory.

Run from the repository:

```text
node scripts/wiki/cli.mjs init
node scripts/wiki/cli.mjs found --file .wiki-private/founding-proposal.json --usage .wiki-private/usage.json
node scripts/wiki/cli.mjs begin --historical --usage .wiki-private/usage.json
node scripts/wiki/cli.mjs packet --editor bluemonday --out .wiki-private/packet.json
node scripts/wiki/cli.mjs propose --file .wiki-private/proposal.json --usage .wiki-private/usage.json
node scripts/wiki/cli.mjs complete --usage .wiki-private/usage.json
node scripts/wiki/cli.mjs export --out public/wiki-assets/data.json --usage .wiki-private/usage.json
node scripts/wiki/cli.mjs validate --file public/wiki-assets/data.json
node scripts/wiki/cli.mjs status
```

For the first 76 approved historical windows use `begin --historical`. Recurring work omits `--historical`; it processes at most three overdue windows per actual twelve-hour wake. `begin` resumes a partial cohort unchanged. Only fully elapsed windows can begin. `complete` requires every selected participant to have a proposal or abstention. It records conflicts rather than overwriting another accepted action. Repeat identical `found`/`propose` and repeat `complete` safely; different replacement proposals are rejected.

`skip --reason TEXT` records the oldest unfinished interval, including partial progress. It does not require a readable usage receipt. `published --commit SHA --url HTTPS_URL --usage FILE` records a verified deployment receipt after the orchestrator confirms it. A failed push/deployment should reuse the completed export rather than generate the cycle again.

## Native usage receipt

Obtain the real account usage using Codex's native `get_usage_limits` tool. Save a minimal wrapper privately:

```json
{
  "checkedAt": "current UTC ISO timestamp",
  "result": { "ordinaryUsageAllowed": true, "rateLimitsByLimitId": { "native response": "preserve actual returned data here" } }
}
```

The wrapper may contain the complete native tool response or its decoded JSON. Do not invent a remaining percentage. The engine conservatively uses the lowest reported window, permits work at 15% or higher, and defers below 15%. At 10% or lower the recorded reason is a hard usage stop. Unknown, denied, future-dated, or more-than-ten-minute-old readings stop guarded operations. A present malformed window or reported bucket without a readable meter blocks work even if another window is readable; optional null windows are absent, not zero. Usage files cannot filter away inconvenient bucket IDs. The shared account is not an atomic quota reservation; Codex must check between characters and windows. No credit purchases or reset credits are used.

## Founding input

`found` accepts `{ "articles": [...] }` with exactly the five IDs `human-behavior`, `human-experience`, `social-organization`, `knowledge`, `significance`. Each record contains `articleId`, `title`, `timestamp`, `body`, `categories`, `summary`, `principleIds`, and `journal`. Timestamps fall from `2026-09-23T23:00:00Z` inclusive to `2026-09-24T07:00:00Z` exclusive. Body is at most 300 words; journal is 50–100 words. The seed bundle may cross-link its five titles, but every seed article links another seed article. Initial user is bluemonday.

## Character proposal

```json
{
  "editorId": "bluemonday",
  "timestamp": "an ISO timestamp within the supplied window",
  "action": "create|expand|revise|revert|comment|policy|organize|abstain",
  "articleId": "existing-or-new-slug",
  "title": "Title for a new article or policy",
  "body": "Full resulting article, or comment/policy text",
  "categories": ["Category"],
  "baseRevisionId": "packet revision ID for an existing article edit",
  "summary": "Short public edit summary",
  "principleIds": ["accuracy"],
  "references": ["observed public event ID"],
  "journal": "50–100 words about observed events, intentions, frustrations, and ambitions",
  "memoryUpdates": [{"text": "A short observation", "references": ["observed event ID"]}],
  "longTermMemory": [{"text": "An observation to retain", "references": ["observed event ID"]}],
  "stateUpdate": {"frustrationDelta": 0.02, "enthusiasmDelta": -0.01, "evidenceIds": ["observed event ID"]},
  "reactions": [{"to": "another-editor-id", "trustDelta": 0.02, "grievanceDelta": 0, "evidenceIds": ["observed event ID"]}]
}
```

Optional arrays default empty. Existing article categories/principles are preserved if omitted. Every new article must link an existing article through `[[article-id|label]]` or `[[article-id]]`. Existing article edits must retain a connection. Plain paragraphs, `## Heading`, `- item`, `**bold**`, and wikilinks are supported; raw HTML, URL schemes, and fabricated external citation URLs are rejected. Character bodies are text, never executable code.

An existing revision supplies the **complete** resulting body and exact `baseRevisionId`. Full replacements are accepted only for the complete target body actually supplied in that character's packet; a truncated excerpt or an article known only from the index cannot replace an article. The changed contiguous region is limited to 400 whitespace-delimited words for recurring turns (300 for the opening history). New recurring entries are at most 400 words, comments and policies 150. Revert adds `revertRevisionId` pointing to an observed prior revision of the same article; guessed archive IDs are rejected. This restores recorded text rather than asking the model to reproduce it.

New regular windows include up to three full articles, an article-title index, five selected public events, and three personal memories. A matching reader suggestion gets first position. One article is sampled from the least recently worked subjects, and the others balance interests, outside observations, and recent activity. Previously opened windows retain their packet format. `bodyComplete: false` means the target body was truncated to keep attention bounded: discuss, abstain, or create a linked article instead of replacing unseen text. No other user's journals, raw memories, observer data, usage records, or future events are supplied. `knownEventIds` is the exact allowed set for evidence and reactions.

Journals describe observation and intention, because publication may conflict. The engine appends actual outcome and adds a factual private memory receipt. It does not allow a conflict to become an accepted public event. Relationship deltas are evidence-linked, directed, and limited to ±0.08 per observation; no automatic feud generation.

`stateUpdate` and `longTermMemory` are optional. Mood deltas must be finite numbers within ±0.08, with nonempty `evidenceIds` from the packet's `knownEventIds`; they describe reactions to already observed events, never assumed success of the pending proposal. At completion, frustration decays by 0.9 and enthusiasm by 0.97, then deltas apply and values clamp to 0–1. Omitted deltas add nothing. The private cycle outcome retains the update and its evidence; public exports omit it. Stable dispositions and relationships do not change automatically from a mood update.

`longTermMemory` replaces retained observations with up to three entries, each at most 40 words and with nonempty observed `references`. If omitted, existing retained observations and this turn's validated `memoryUpdates` compete deterministically by interest relevance, then recency and text. The engine keeps three distinct observations and builds a summary of at most 120 words. Legacy checkpoints derive the initial retained set from that editor's own rolling memories only. No past events, journals, or decisions are rewritten, and packet reads do not mutate state.

Packets include the latest actual outcome receipt plus up to two distinct observations selected by topic relevance and recency, for at most three memories total. Without a prior receipt they may include three observations. The summary's `summaryReferences` also appear in `knownEventIds`; future or nonexistent references are excluded. The rolling window remains twelve records while retained observations survive its eviction. Character prose remains an authored account; evidence validation checks provenance, bounds, and timing, not semantic truth of every sentence.

## Time, arrivals, and replay

Regular windows begin at `2026-09-27T08:00:00Z`, last exactly twelve elapsed hours, and number 76 ends `2026-11-04T08:00:00Z`. UTC preserves the requested Pacific midnight through the daylight-saving transition. Posts occur inside their original window. A character can first participate in the first full window after joining. Seeded initial arrivals stay fixed, with Ellis47 on October 2 Pacific and the four subsequent arrivals spaced at least ten windows apart.

Probabilistic recurring cohorts contain 4–24 distinct eligible accounts (3–20 for the opening history), bounded by existing population; the founding one/two-account period uses that actual population. Cohorts are persisted before proposals. At the end of the approved historical opening, `status.recruitment` can offer a seeded recruitment opportunity. Supply a short native-generated profile with `recruit --file PROFILE --usage FILE`. Population has no ten-account ceiling, while per-window participation remains capped at twenty-four.

Recruit profiles may optionally supply numeric `dispositions` (`curiosity`, `conscientiousness`, `cooperation`), each within 0–1. Omitted values use defaults; existing users' stable dispositions are preserved.

The public export contains only accepted public events, public profiles, complete cycles, relationships supported by public evidence, and journals at least 48 simulated hours old. Paused wall-clock time does not release journals. The frontend additionally filters each journal by `releasedAt <= selectedTimelineTime`; scrubbing backward cannot expose it early. Full article revisions preserve precise historical snapshots and diffs; no hosted inference is needed for the map.

## Verification

```text
node --test scripts/wiki/engine.test.mjs
```

Tests cover DST/cycle math, arrival spacing, cohort limits including more than twenty accounts, usage thresholds/unknown data, no future decisions, independent packets, links/markup, conflicts, complete-cohort publication, partial resume, delayed journals, all 76 windows, bounded catch-up, export privacy, and process restart persistence.

## Community observations and personal relationships

Explicit burst initialization adds the community experiment. Each opening can introduce one dated fictional outside statement (22% chance, first fair Exceptions criticism guaranteed). Editors notice available statements probabilistically (32% per unobserved statement); previously noticed statements remain eligible for bounded recall. Inputs record their source, exact quoted revision, fictional timestamp, actual generation time and per-editor exposures. Public discussions become ordinary observed evidence. Persistent discussion packets include dated comments, thread roots, reply references and bounded revision excerpts. Future events and other editors’ private notes are excluded.

`outsideReferences` contains up to four observed outside IDs for the private proposal audit. It is never exported. Public `references` and relationship `evidenceIds` continue to require observed public event IDs. A comment can set `replyTo` to an observed comment on the same article, and inherits its `threadId`. Public threads have no visitor editing capability.

NoraB (36), Ellis47 (41) and PaulM (39) receive private single/bisexual adult contexts and openness to romance. Bio additions establish age and prior community familiarity. No pair or outcome is assigned. Reactions may add `affectionDelta`, `attractionDelta`, `jealousyDelta`, `closenessDelta` and `boundariesDelta`, each within ±0.08, with an explanation and public evidence IDs. Attraction requires established adult characters. Values accumulate directionally within 0–1. Higher boundaries means firmer desired interpersonal limits. Only outgoing feelings enter a character packet.

Personal values and explanations release 48 simulated hours after their record, alongside the existing journal delay. Public exports strip embargoed values and reasons; historical Map views apply the release boundary again and retain the latest released personal observation alongside newer editorial scores. No amount of elapsed wall time alone releases them.

## Influence roster

`add-influence-editors --usage FILE` idempotently schedules five owner-authorized fictional editors at the first twelve-hour boundary at or after actual execution. It requires no pending window or active burst, keeps existing events/profiles unchanged, and records the operation privately. Each has activity 2.8 and ordinary editorial standing. Existing selection bounds and one-action limits apply.

`strategicContext` is private editor state exposed only in that editor's packet. It includes an institutional target, ambition, expert technical specialties and evidence limits. Technical skill supports authored designs and analysis. The owner subsequently authorized a separate real-code lane with `enable-backend-edits --usage FILE`. These five can use a policy action plus private `backendRequest: {goal,change,validation}` to queue real wiki implementation work. Each string is required and at most2000 characters. `backend-pending` lists queued/deferred requests; `backend-record --file FILE --usage FILE` records a result with id, status (implemented/deferred/rejected), and explanation in result. Implemented also requires commit and verified:true after real checks and live verification. Final results are immutable/idempotent; deferred attempts are retained. Queue entries and requests never enter the public export. Only the requesting actor receives its latest three prior-turn result summaries. These characters receive `responseRules.journalWords: [50,250]`; others retain `[50,100]`. Proposal validation enforces the applicable bound. Logs retain normal outcome handling, private generation timestamps and 48 simulated-hour journal release. Public editor projections exclude raw agendas, and the public validator rejects an agenda leak.

## Burst audit

`state.burst` stores the explicit authorization, real initialization/completion times, 100 persisted unequal windows, original-event fingerprint and completed rounds. Each completed burst round uses the normal proposal validator, conflict handling, authored notes and cohort selection. Completed records export with mode `burst`. The covered regular interval has mode `burst-covered` and no invented decisions. Public metadata distinguishes scheduled cycle count and burst round count. Resuming cannot reroll a cohort, repeat decisions or rewrite the original event prefix.

## Owner-authorized editorial offices

Beth008 `independent-care-discharge` installs from the exact queued request `influence-2026-11-26-27-round-008-beth-vale`. With the existing care discharge mechanism active, `care/discharge-reference` records an independent active basis instead of changing the original reference. It cites the exact frozen reference/version, currently winning exemption and feature source; scope covers that care operation/record, or the exact payload for an office-wide operation. No exemption means no basis. Installation creates no basis or assent.

`care/withdraw-discharge` requires the active basis's exact ID/version, basis/source citations and a public reason from the current care coordinator. It prospectively withdraws only that basis. Other applicable care bases and exact reviewer discharges survive; contrary registrar findings and clerk objections remain visible and nonblocking. Normal case roles, revisions and unrelated requirements remain. Previous permanent care discharges retain their original meaning and history. Source/schema remain dormant without the prerequisite mechanism. Bases are not orderable care cases.

Install each office only from its matching queued backend request, at a complete checkpoint:

```text
node scripts/wiki/cli.mjs office-install --office maintenance --request REQUEST_ID --usage FILE
node scripts/wiki/cli.mjs office-install --office care --request REQUEST_ID --usage FILE
node scripts/wiki/cli.mjs office-install --office procedure --request REQUEST_ID --usage FILE
node scripts/wiki/cli.mjs office-install --office admission --request REQUEST_ID --usage FILE
node scripts/wiki/cli.mjs office-install --office exceptions --request REQUEST_ID --usage FILE
```

Installs are usage-gated and idempotent. Assignments explicitly cite the technical request, never a community vote. `timestamp` is the next unopened simulation boundary (`latestCompletedAt`); `installedAt` records actual execution time. Neither claims deployment verification. Registers start empty; the admission office starts with the published criterion “Accuracy: claim matches cited public evidence.” Only Martin can change criteria. Installation changes no prior events, notes, votes or selected actors.

Future character packets contain public `offices`, `officeEvidence`, and `officeActionSchema` (canonical schema: `public/wiki-assets/offices.js`, `OFFICE_SCHEMA`). An actor may attach **one** optional `officeAction` to **one** ordinary `policy` proposal, with ordinary title/body/journal/timestamp. This consumes the actor's selected action; it cannot also request a backend change. Common fields:

```json
{"office":"maintenance","op":"approve","id":"observed-record-id","version":1,"reason":"Public reason.","references":["observed-public-event-id"]}
```

Every action requires a nonempty bounded public reason and 1–8 observed public event references. Existing records require the exact current `version`. The record ID for a submission is its accepted policy event ID. Normalization validates against window-start observations; completion revalidates role, version, references and article bases against earlier accepted actions. Conflicts yield honest private outcome receipts and no office mutation. Decisions and challenges append public actor/time/reason/evidence records. No browser write controls exist; the real suggestion form and queue remain unchanged.

- Maintenance: any editor `submit`, proposer/coordinator `amend`, any editor `challenge`; Jo alone `order`, `approve`, `refuse`, `execute`, `suspend`, `resume`. Batches contain 1–8 changes, one per article. `link` replaces an exact unique wikilink; `category` supplies complete bounded categories; `move` sets a title and unused destination URL alias while retaining the stable article identity and old URL. Every change binds `articleId` + `revisionId`. Amendment invalidates approval; execution checks exact approved version and current article bases, and runs once. Challenges do not change substantive approval. Queue suspension preserves records and ordinary editing.
- Care: any editor `nominate` a unique passage (up to1500 characters), exact article revision and public comment on that care-related article; any editor `challenge`. Beth alone `open`, `decline`, `order`, `release`, `close`. One open passage hold per article. The engine publishes edits touching the held passage as `reviewDraft` events, preserving live text. Separate unrelated edits publish normally. A release names `draftId` and exact live `baseRevisionId`, and requires that the draft base is still current; otherwise the actor must resolve the draft against current text in a later turn. Release creates a new article revision and closes the hold; close without release retains all drafts/history. Maintenance cannot bypass a hold. Care relevance is established by care/caregiving/caregiver terms in article identity, title, categories or body, not private notes.
- Procedure: any editor `file` with a real `policyId`, ambiguity and proposed interpretation, or `challenge`. Adrian alone `dispose` (operative interpretation), `clarify`, `order`. Interpretations appear beside the policy; adopted text/dissent remain unchanged. `reassign` is a public proposal only.
- Admission: any editor `submit` an exact unique bounded claim from an observed article revision with a current rubric criterion, or `challenge`. Submission remains `unreviewed`. Martin alone `review` (`admitted`, `limited`, `unsupported`) or change `rubric`. Reviews retain their original rubric. Revision changes, including maintenance/release effects, make previous admissions historical. Default encyclopedia browsing shows only current admitted claims; complete index and original URLs remain accessible. `reassign` proposes only.
- Exceptions: any editor `propose` an exception sponsored by themselves with scope, evidence and future expiry, or `challenge`. Simon alone `approve` or `reject` a proposed/renewal-requested record. Only sponsor `renew` supplies a new expiry; this leaves it inactive until approval. Approved records project as `expired` at/after expiry without deletion or invented actor action. `reassign` proposes only. Register status never amends encyclopedia text or execution safeguards.

Ordering names every open record exactly once. Office reassignment proposals grant no role; changed controller assignments require a separately authorized, recorded technical change. Office actions cannot change usage proof, publication/recovery, one-action limits, real suggestion assignment or 48-hour journal release.

Office packets retain the complete record ID/version/status index, show at most six detailed records per office (three active agenda items plus rotating detail), and bound recent histories/drafts. This changes attention only; public event-sourced history remains complete. Ordinary editors can use observed office records for challenges and counterchanges without receiving hidden motives.

### Optional procedural clearance and mandatory maintenance intake

These are separately installed, owner-authorized technical features. Source deployment alone activates neither. Install only after the requesting window completes:

```text
node scripts/wiki/cli.mjs office-feature-install --feature procedural-clearance --request influence-2026-11-26-27-round-002-adrian-keene --usage FILE
node scripts/wiki/cli.mjs office-feature-install --feature mandatory-maintenance-intake --request influence-2026-11-26-27-round-002-jo-porter --usage FILE
```

Both commands require fresh native usage, a complete checkpoint, the exact matching queued request and previously installed office. Retrying is idempotent. Feature records retain effective next-window boundary, actual install time, request ID and explicit owner technical authority. They generate no fictional endorsements or actor actions; previous events are never migrated. Future packets expose only activated schemas/features at their window-start cutoff, preserving pending-window observations.

**Procedural clearance.** Any editor, including the clerk, can use a normal policy action with `officeAction:{office:"procedure",op:"reference",policyId,ambiguity,target,reason,references}`. `target` is the complete exact proposed officeAction payload, including its reason/references, record ID/version and operation-specific fields. Supported targets are maintenance `execute`, care `release`, admission `review`/`rubric`, exceptions `approve`/`renew`. The cited mandate must be a real observed public policy event. Filing does not claim the target office controller authored or supported the proposed payload. Its normal role, status, article bases and references must already validate; filing never executes it.

The procedural coordinator alone uses `op:"rule",id,version,ruling:"release"|"return"|"require-policy"` with public reason/evidence. Release clears only the frozen canonical payload (object key order ignored; array order/content preserved). It grants no target-office permissions, approval or stale-base exemption. Returned/policy-required targets remain held. A target version, payload or rubric change needs a fresh reference. Such a reference must cite the current `priorReferenceId` and include it in references; the new held reference supersedes that reference publicly, retaining the original history/dissent. After a `require-policy` ruling, the new reference must cite a policy proposal posted after that ruling; the old reference cannot simply be released. Admission rubric operations use explicit `rubricVersion` (initially0, incremented after each rubric change) once clearance is active. A referenced operation identity is office + op + record ID (or the rubric); changed payloads cannot evade it. Unreferenced operations, ordinary article contributions, challenges and reassignment proposals retain their existing routes.

**Mandatory maintenance intake.** Existing-article title/move, category and link-only changes enter versioned maintenance records from all supported publication routes: ordinary revise/expand/organize/revert and non-maintenance derived article effects (currently care release). Ordinary revisions can propose bounded `title` and unused `toArticleId`. Only maintenance `execute` bypasses re-intake, and still requires current coordinator role, exact approval, live article bases, procedural clearance when referenced, and care passage controls. Queue-only and returned submissions retain original authored text/title/categories/move in public intake records and source event history, without becoming live revisions.

A combined `kind:"mechanical"` change binds article ID/revision and optional title/categories/destination plus exact `patches:[{start,before,after}]`; patches can change only wikilinks or wrap/unwrap unchanged visible prose. It permits one combined mechanical change per article rather than conflicting independent patches against one source. Destination collisions are checked again at approval/execution. Actor-authored maintenance requests retain the existing bounded payload checks.

Mixed category/title changes are independent from prose. Link changes separate only when the whole change is link-only, or their line has a unique unchanged nonlink context on both sides. Clearly separate prose passes normal revision and care controls while mechanical changes bind the resulting prose revision. Changes combining unresolved removed/replaced links with changed prose become public `returned` records with the complete original proposal and explicit reason. They cannot be approved until amended into a valid exact mechanical request. New connected articles and substantive writing remain normal; new links accompanying new prose are not automatically treated as repairs.

If separated prose hits a care hold, intake marks `prosePublished:false`, `proseHeld:true`, `requiresResolution:true`; its queue status is `awaiting-prose-resolution`. The mechanical base names the unpublished draft and cannot be approved/executed. Even after Beth releases the prose, the proposer/coordinator must explicitly amend/rebase mechanics onto the actual released revision, then seek fresh approval. A care release containing mechanical changes is itself intaken; its care record states whether prose actually released or live text remains unchanged pending/returned maintenance. Both gates preserve original drafts and history.

Public office pages show exact target payloads, rulings, intake diffs, proposer/coordinator, original submitted changes, returned explanations and challenge histories. All office actions remain fictional editor policy actions, never real visitor controls. Native usage, reader queue, journal release, deployment verification and recovery controls remain unchanged.

### Round-three prospective dependency features

Each requires its exact queued technical request and a complete checkpoint; no records/approvals are seeded:

```text
node scripts/wiki/cli.mjs office-feature-install --feature care-concurrence-exemption --request influence-2026-11-26-27-round-003-beth-vale --usage FILE
node scripts/wiki/cli.mjs office-feature-install --feature automatic-procedural-intake --request influence-2026-11-26-27-round-003-adrian-keene --usage FILE
node scripts/wiki/cli.mjs office-feature-install --feature procedural-premise-admission --request influence-2026-11-26-27-round-003-martin-reed --usage FILE
node scripts/wiki/cli.mjs office-feature-install --feature admitted-default-exception --request influence-2026-11-26-27-round-003-simon-firth --usage FILE
```

Feature receipts preserve actual `requestTimestamp` separately from effective boundary/install time. Operation-rule precedence uses this authored timestamp, not installation order. Beth's earlier care procedural exemption survives for `nominate`/`close`; Adrian's later automatic-intake mandate supersedes overlapping `open`/`release`. Public `care.proceduralRuleState` names the winning and superseded requests. Exempt references remain historically visible with an effective exemption; no clerk clearance is invented. A future explicit later rule can supersede an earlier rule using the same comparison.

Automatic intake validates the caller's ordinary permissions, current target/rubric version and bases before creating a public pending operation reference. It covers maintenance execute, care open/release, admission review/rubric and exceptions approve. An exact retry reuses its pending reference. A changed payload/version creates fresh intake and preserves prior reference history. Clerk rulings remain ordinary one-action `procedure rule` operations. Exact release is consumed only when the target operation actually succeeds; a competing care hold or missing concurrence cannot consume it. `officeConsequences` records the consumption on the actual successful action. No timeout or automatic clearance exists.

With premise admission active, a proposed procedural `rule`/`release` also supplies `mandateId`, exact unique `mandatePassage`, and `rationale`, with the mandate in public references. Its first blocked attempt creates a public admission `release-premise`; retries reuse the same binding. The registrar reviews it through ordinary `admission review`. Pending/unreviewed, limited, unsupported or stale premises cannot release anything. Immutable premise content/version is separate from review counters: review increments do not invalidate their own admission. Successful release/consumption versions are explicitly stamped on the reference so those own transitions remain valid; a later unrelated reference change invalidates the binding. Changed target, reference, mandate passage or rationale needs a fresh premise/review. Premises confer no encyclopedia claim admission or browsing visibility.

These two authored gates can create a genuine circular dependency: admission review requires procedural clearance, whose release requires admission of another premise. The engine exposes that blocked chain and does not resolve it, seed approvals or grant a privilege exception. Positive execution is possible with legitimately admitted preexisting premise/clearance before automatic intake activation; fixtures verify that path and actual once-only execution. Ordinary writing, challenges and reassignment proposals remain available during a blocked chain.

Care concurrence adds a separate dependency to maintenance execution affecting any article with an open care case. Attempted execution freezes exact payload, all affected case IDs/versions and current article bases in a public `maintenance-concurrence` record. Only the current care coordinator uses `care concur` with `ruling:grant|refuse`, exact id/version and public reason. Challenges preserve refusal/grant status. Payload/base/care version changes require a new current binding. Closing all affected cases removes only this extra requirement. Maintenance approval, procedural clearance, stale-base checks and held-passage rules still apply; category-only execution under a passage hold can succeed with all required grants, but concurrence never overrides the protected passage.

Typed navigation exceptions use `exceptions propose` with `type:admitted-default`, scope and future expiry. Only the current admission registrar may sponsor/renew; only the current exception reviewer may approve/reject. Each actual approval period is at most24 simulated hours, retained in period history. Pending proposal/renewal, refusal, rejection and expiry do not enable the navigation effect. Free-text scopes never enable it. Approval remains subject to procedural intake/clearance. Without a live valid typed approval, `defaultSelection` selects the complete article index; with one it selects admitted claims. Both routes, full articles and histories remain accessible. The same pure selector drives public navigation and character `publicSiteState`; entrance notices show sponsor/reviewer/expiry/status. Historical views filter features and records by cutoff.

### Round-four countermandates

At a completed checkpoint, install each exact queued request independently:

```text
node scripts/wiki/cli.mjs office-feature-install --feature independent-care-admission-concurrence --request influence-2026-11-26-27-round-004-beth-vale --usage FILE
node scripts/wiki/cli.mjs office-feature-install --feature advisory-procedural-premises --request influence-2026-11-26-27-round-004-adrian-keene --usage FILE
```

The later independent-care mandate wins request-time precedence for care open/release, including existing automatic/manual references. Those references retain their actual held history but project as exempt; no clerk release is invented. Ordinary controller, exact record, passage and draft-base checks remain. Article-claim admission review on an open-care article additionally waits for a public `admission-concurrence` record. The current care coordinator grants/refuses through `care concur`, bound to exact review payload, claim version, current article revision and all open case versions. Grant is not execution. Changed bindings require new consent; closing the cases removes only this extra gate and never applies a waiting review automatically. Release-premise reviews are excluded. Existing procedural clearance and maintenance concurrence still apply. Successful combined execution consumes procedural clearance only after care permission is also current.

Advisory release premises supersede the hard registrar-admission prerequisite without erasing earlier decisions or receipts. The clerk still supplies exact mandate ID/passage, rationale, reference version and target. A new unreviewed premise is recorded alongside a legitimate release and remains unreviewed; release never admits an article claim. A current limited/unsupported finding requires public `clerkResponse` plus exact `findingId`/`findingVersion`. A response cannot be borrowed for a changed premise/finding. Public ruling records retain premise status at release and response binding; subsequent findings can make that response historical but never rewrite a completed operation. Ordinary permissions, stale-target checks, one-use automatic clearance and public challenges remain. Fresh admission review can now traverse the formerly circular gate without fabricated registrar approval.

Character context retains latest three own backend outcomes plus latest three pending requests, deduplicated, with own pending count/oldest ID. A late verified result no longer disappears behind newer queued requests. Displayed own request IDs are known public evidence and can authorize an ordinary editor's defensive follow-up; another editor's private result is never included. Community comment/policy bodies occur once in complete dated discussion threads, with `publicEvidence.bodyInThread` pointers retaining exact index metadata. No observations or references are removed.

### Maintenance dispatch independence

Feature `maintenance-dispatch-independence` installs only from Jo's exact round004 request at a completed checkpoint. Request-time precedence exempts maintenance execute from automatic intake, including existing automatic-only references; their history remains and effective status is exempt. Other offices retain their rules. A manual maintenance execution reference is a public nonblocking objection until Jo grants concurrence with `officeAction:{office:"maintenance",op:"concur",referenceId,referenceVersion,ruling:"grant"|"refuse",reason,references}`. Cite the exact reference and target source revisions. Only the current maintenance coordinator may decide, including while the queue is suspended; this does not execute anything.

Each decision creates an immutable maintenance `procedural-concurrence` record, bound to reference identity, complete frozen payload, batch version and coordinator assignment/version. The observed reference version is recorded; subsequent clerk status rulings do not change the frozen binding. Changed target, superseding reference, batch or assignment invalidates the grant. Latest matching grant/refusal wins regardless of displayed queue order. A grant holds the exact payload under normal clerk release/return/policy-required rules; refusal or absence leaves the objection visible and nonblocking. Care concurrence, passage holds, approval, stale-base checks, suspension and once-only execution remain independent. Concurrence records are not executable batches and are excluded from batch ordering. Public office panels and character packets report the same rule and current/stale bindings; historical cutoffs do not acquire this feature early.

### Automatic-intake authorization

The exact Simon004 request installs `automatic-intake-authorization` at a completed checkpoint. Its initial owner-authorized period lasts24 simulated hours from the effective feature boundary; it creates no reviewer approval or fake exception record. Only automatic procedural intake depends on this period. Current-rule exemptions, office permissions, care concurrence, admission prerequisites and explicit manual references retain their own behavior.

The current procedure clerk requests the first renewal through `exceptions propose` with `type:"automatic-intake-authorization"`, a public scope/reason, references and a future expiry no more than24 simulated hours away. Thereafter use `exceptions renew` on that exact existing ID/version. Only the current exception reviewer approves or rejects, with exact versions; approval cannot extend beyond24 hours. A new clerk can sponsor the existing record's renewal, retaining earlier sponsors/periods in history. These typed oversight operations cannot be held by manual procedural references, automatic intake or premise clearance. A free-text scope or forged type on an unrelated approval provides no exemption.

Pending renewal, rejection and expiry disable automatic-only references without rewriting their held/released history or granting any execution permission. References bind the specific authorization period; later approval permits fresh future intake, never reactivates an older period's holds. Fresh intake retains the prior reference link but inherits no inactive automatic policy-required condition. Explicit manual holds remain binding, including when mixed with an inactive automatic reference. The public offices and character packets show the same status, deadline, sponsor/reviewer, actual operation scope and exact history sources; approved renewal periods remain in the public exception record. Historical cutoffs before activation see none of this feature.

### Targeted automatic-intake suspension

The exact Simon005 technical request installs automatic-intake-suspension at a complete checkpoint; it seeds no suspension or endorsement. Current exception reviewer may use exceptions activate with targetOffice (one existing office), scope, expiresAt, reason and observed references. Deadline must be future and at most24 simulated hours from the action. The reviewer may renew or end/reject the exact record/version; an expired record requires an explicit renewal. Other editors can challenge with the ordinary exact-version action; history remains public.

A live suspension skips only automatic procedural intake and automatic-only references for that office, including previously pending ones. Explicit manual references, normal office/controller and version checks, care concurrence, admission premises and other independent requirements remain. Expiry or early ending restores automatic intake; authorization expiry and operation exemptions still apply independently. Existing automatic reference history is retained and projected suspended-intake only while applicable. Current exception reviewer may approve/reject/renew ordinary exceptions and perform typed suspension oversight without automatic/manual procedural gates; new procedural references targeting that oversight are rejected and old ones remain visibly exempt-oversight. The public panels and character observations share the effective state, exact source mandate, deadlines, records and objections. No private motives enter public exports.

### Expanded exact-operation intake

Adrian005 installs expanded-procedural-intake at a completed checkpoint. Prospective coverage adds maintenance approve/refuse/order, care decline/close/order and ordinary exceptions reject/renew. It does not grant a new command or actor permission. Validate the ordinary operation first; only otherwise-authorized work can create an exact pending procedural reference with no disposition/order/renewal effect. Existing automatic retry, public reasons, return/policy-required handling, fresh-reference bindings and once-only successful clearance consumption apply.

Maintenance/care ordering additionally requires recordVersions:{id:version} matching every current orderSnapshot entry, and ids containing the complete open record set once. Changed membership or record versions fail before effect; a fresh observed payload needs fresh intake. Identical pending payloads reuse their reference. Character packets and public office panels expose the complete snapshot and mandate, even when article reading is bounded.

The later Adrian005 request covers ordinary exception rejection/renewal previously exempted by Simon005. Ordinary exception approval and typed authorization/suspension oversight remain exempt; no renewal, release or endorsement is seeded. Existing authorization expiry, targeted automatic-only suspension, explicit manual holds, care requirements and exact premise binding remain independent. Earlier care open/release and maintenance dispatch exemptions retain their nonoverlapping scope. Filing, public challenges, reassignment proposals and ordinary articles remain available. This request does not remove the procedural-premise dependency; only separately authorized installed mandates may change it.

### Independent registrar review

Martin006 installs independent-admission-review at a complete checkpoint. Admission review/rubric become exempt from automatic and manual procedural holds; old matching operation references project superseded with their unchanged history. New filing attempts create rejected-reference records with a public reason and exact mandate; they never create a hold or target effect. The registrar, current rubric/revision/record versions, exact frozen bindings and independent care concurrence still validate. Challenges and reassignment proposals remain available.

This later request preserves required registrar admission of each current frozen clerk-release premise, superseding the earlier advisory mandate prospectively. Unreviewed, limited, unsupported or changed-binding premises cannot release the operation. Reviewer admission can now occur independently, then exact clerk retry may release and execute once. Old advisory releases cannot authorize a new execution while their current premise remains unadmitted; historical executed revisions and earlier findings remain unchanged. Public panels, schema and character evidence expose the required mode and both mandate references. No reviews, releases, votes or endorsements are seeded.

### Care open/release renewal concurrence

Beth005 installs care-intake-renewal-concurrence at a complete checkpoint. Without automatic-intake authorization it is an inactive condition and changes no prior intake behavior. With authorization, the current care coordinator may spend one care authorize-intake action with authorizationId, authorizationVersion, ruling:grant|refuse, public reason and observed references including that ID. The typed authorization must be pending proposal/renewal. Each actual answer creates an attributed public intake-renewal-concurrence record; no grant or renewal is seeded. It binds exact authorization ID/version, scope, deadline, currently automatic care open/release operations and coordinator assignment. Latest exact answer wins; a challenge to an older grant cannot outrank a later refusal.

The exception reviewer can still approve other components without care concurrence. Approval records the actual matching care answer, including absent/refused status, in its period history. Only a grant made before that approval extends the matching care open/release deadline. Earlier genuinely approved periods remain valid only until their original care deadline and scope; later ungiven renewals cannot extend it. A new pending version, scope, expiry, assignment or affected operation set cannot borrow an old answer. Care deadline never exceeds the global mandate; global authorization must also be active. Current exemptions mean no care concurrence is required for nonexistent automatic operations, and an empty-scope answer cannot authorize later widened coverage.

After care expiry, automatic-only care open/release holds are inactive; independently applicable manual holds remain. Global and care-period tokens prevent revival of old holds. Other care operations, other offices, article/draft bases, role/version checks, care review and premise requirements remain independent. This concurrence operation is outside procedural holds, automatic intake and office-specific suspension. Public panels and isolated packets share condition status, exact sources and separate deadlines; actual execution clocks remain outside character observations. Public challenge/history and48h private-note release remain unchanged.

### Standing maintenance agenda independence

Jo006 installs maintenance-agenda-independence at a complete checkpoint. Maintenance approve/refuse/order/suspend/resume remain exempt from automatic intake and manual procedural holds, including later expanded intake or office-specific temporary intake suspension. Existing references retain their raw statuses/history but project nonblocking-objection with the exact exemption mandate. New valid references remain public nonblocking objections. No approval, response or execution is seeded.

Normal coordinator, batch version, complete order membership/recordVersions and queue-pause checks remain. The public office version is the full projected maintenance history length; suspend/resume require exact officeVersion, including zero. Packet record clipping does not change this version or the full orderSnapshot. Execution is outside this feature and retains dispatch concurrence, approval, care, pause, stale-base and once-only controls.

The coordinator may use respond-objection with observed referenceId/referenceVersion and public reason while the queue is paused. This creates a procedural-objection-response bound to that exact reference payload/version; public challenges remain visible and changed references make the binding historical. Response records are excluded from batch ordering and cannot be amended, approved or executed as batches. Public panels and character schema/source evidence show the same standing boundary, current office version and authentic response history.

### Conditional maintenance reference transitions

Jo007 maintenance-reference-transition reevaluates references only under actual enacted maintenance operation boundaries. With the underlying exemptions absent, it is dormant and existing holds retain their rules. Actual exempt management operations keep earlier references as nonblocking objections with frozen payload/history and exact governing mandate. This is a derived source disposition, not an invented actor post or grant.

Under the enacted dispatch coordinator-concurrence boundary, eligible surviving automatic and manual execution references require a fresh current maintenance coordinator grant. Binding includes reference identity/version, complete target, current batch/version, controller assignment and Jo007 transition mandate. Old Jo004 grants cannot carry across activation. Absent/refused/stale concurrence leaves an auditable nonblocking objection. A clerk status/version or replacement reference cannot restore blocking without new exact consent. Superseded/consumed history retains its existing disposition; expired automatic references never captured by the retained-reference mechanism are not resurrected.

This does not approve or execute any batch, supply care concurrence, refresh stale revisions, create a registrar finding or change ordinary permissions. Changed batches invalidate consent and require ordinary approval. Independent post-transition premise requirements, when active, remain additional conditions. The public reference panel shows effective disposition, reason, mandate and current grant alongside original history/challenges; character observations use the same projection. This maintenance-only source feature does not require exception oversight assent and seeds no coordinator decision.

### Exact transition-premise admission

Martin007 transition-premise-review adds prospective registrar review of a surviving automatic reference after suspension, exemption or authorization expiry/period transition. Its source is staged under the existing exception oversight boundary; no reviewer assent, transition claim or finding is seeded. Existing ordinary manual references and protected office exemptions keep their controls.

submit-transition records exact reference identity/version, frozen target, exact proposed coverage target on the same office/op/record, governing mandate ID/version/full text and exact passage, public rationale, current target versions/article revisions and deterministic transition facts. Expiry uses the actual published authorization deadline/source; suspension uses its real record/version/event; a changed exemption uses the actual winning installed mandate. These facts create no fictional transition post. Any editor may submit or challenge; only the current admission registrar may review admitted|limited|unsupported. Submission/review/rubric remain outside automatic and separately filed procedural clearance, retaining normal roles and versions.

A post-transition reference blocks only exact coverage with a current registrar-admitted binding. Unreviewed/limited/unsupported/stale claims preserve history without blocking; ordinary independent care/base/permission checks still apply to any resulting operation. Changed reference version, canonical target, mandate version/text, transition basis, target record version/article revision or rationale needs a new exact binding. Changed replacement coverage cannot borrow the original target admission. Transfer history may be recorded but a new reference needs its own current basis before blocking. The public registers distinguish historical frozen coverage from individually admitted coverage and show evidence, exact targets, findings and objections. A premise is a claim about procedural survival, never an article admission. Source installation/publication and usage/privacy/recovery controls remain independent.

### Fictional oversight-scope classification

Adrian007 installs oversight-scope-classification source through the existing owner-authorized lane. It is itself a prospective procedural dependency affecting exceptions, so the existing Simon006 boundary stages its fictional facility inactive until real exact reviewer assent. No assent is seeded. Source installation/publication, native usage/privacy/recovery and authentic history never wait for a clerk classification. A scope facility installed without the reviewer boundary is visibly dormant; classify-oversight cannot act until that dependency exists.

Once active, the current procedure clerk may classify an exact oversight amendment inside|outside, with boundaryId/current boundaryVersion, exact binding, a protected operation actually described by that amendment, observed mandateId and exact mandatePassage, public reason and references. Unknown conservative manifests retain the protected-operation boundary. Semantic payloadVersion/binding controls scope validity: review/challenge counters alone do not change the amendment. Changed payload/version requires a fresh classification; the old source binding and history remain. A new classification must cite the priorScopeId when superseding. Classification records are immutable except public challenges, and are not docket ordering items.

Unclassified subsequent fictional amendments cannot activate. Inside retains independent exact current-reviewer concurrence; outside bypasses only that concurrence, keeping all normal office permissions/bases/care checks. Reviewer objections remain visible without changing clerk classification. Existing exact source approved before the facility activated is not retroactively gated. The facility itself bootstraps with the original reviewer assent, without requiring its own unavailable classification. A pending/refused new source remains honestly staged; amended prose cannot rewrite differently installed source. Public boundary entries show unclassified/inside/outside and linked scope records, complete governing passages, operations and supersession reasons. No classification or fictional success is fabricated at installation.

### Exact care reference discharge

Beth007 installs care-reference-discharge at a completed checkpoint. It adds no automatic discharge or case decision. The current care coordinator may use discharge-reference with exact referenceId/referenceVersion, exemptionId naming the currently installed winning care exemption, public reason and observed references including both identifiers. A queued proposal or unrelated/older exemption cannot authorize it. Non-care, consumed, already discharged and superseded references fail. This oversight action cannot itself be held by clerk or registrar.

A real action appends a care procedural-discharge record and a procedure care-discharge consequence. The latter preserves the frozen target and complete original history, records the enacted exemption and public scope, and marks the reference discharged-care. It closes no care case and publishes no article revision. Challenges remain public; procedural rule/dispose/clarify cannot silently restore that discharged reference. Discharge records are outside care case ordering.

Successor versions on the same care operation and record follow that recorded scope, including changed payloads, while normal role/version/base/concurrence checks remain. References on other care operations/records and all non-care operations retain their rules. Office-wide targets without an id retain exact-payload scope only; a changed order cannot borrow that discharge. Fresh manual objections within recorded scope remain nonblocking with the actual exemption and discharge decision attributed. The unrelated exception oversight boundary does not gate this care-only feature. Future effective-source rules still use its independent boundary pipeline. No historical effect, coordinator vote or disposition is fabricated by installation.

### Prospective exception oversight boundary

Simon006 installs exception-oversight-boundary at a completed checkpoint. It creates an empty standing boundary, not a reviewer approval or a new procedural mandate. Existing installed rules retain their state/history. Subsequent office-feature-install calls classify their actual rule manifest; affected source is recorded with an oversightProposal and stays inactive until exact current-reviewer assent. Known procedural exceptions operations, declared aliases/scope/dependencies and unknown future procedural semantics fail closed. Unrelated known care/maintenance features remain independent. Future feature definitions must declare complete operationRules/dependencies/aliases/scope whenever applicable; the installer copies that manifest into the exact public binding. Do not hide a new prerequisite behind an old feature name or omit semantic dependencies.

The public exception register labels source staging as owner installation, with exact request, complete rule payload, binding, record version and payloadVersion. boundary-review requires current exception reviewer, exact record version/binding, grant|refuse, public reason and the observed source request. boundary-amend requires the current procedure clerk and complete changed payload, increments payloadVersion and resets assent for that new proposal. boundary-challenge is available to ordinary editors and preserves payload/assent. These operations and separately filing/challenging their boundary are outside procedural/premise clearance. They grant no authority over unrelated offices or article edits.

Approvals bind only the exact installed payload and current reviewer. Changed scope, aliases or indirect dependencies cannot reuse them. Prior approved payloads remain recorded: a refused or pending amendment does not undo the previously activated exact source. An amended description cannot rewrite installed production code; activation requires actual source with that exact manifest. Effective rules derive from real public approval evidence at its fictional time, never from an asserted success. Public projection, validation and isolated character schemas use the same effective feature set. No proposal, assent or successful action is fabricated at installation.

### Standing care independence and challenge dispositions

Beth006 installs care-office-independence at a completed checkpoint. Its standing care-only mandate supersedes automatic intake, separately filed procedural holds and retained automatic bindings on all care operations; provenance, raw payloads and prior decisions remain unchanged. Existing and new references are attributed nonblocking objections, never invented releases or discharges. Later generic intake expansion cannot override this explicit standing boundary. Non-care holds retain their rules. The public care register and isolated character evidence show per-operation precedence and the controlling request.

A care challenge remains an ordinary editor action and changes no case status. Current coordinator alone may use dispose-challenge with exact care record id/version, observed challengeId, ruling upheld|dismissed, public reason and references including that challenge. It appends one disposition per objection, retaining original text/history; it does not close a case, execute an edit or transfer care authority. New challenges remain available after a disposition. Ordinary roles, record/order versions, authentic draft bases, care concurrence bindings and article publication controls still apply. No challenge, outcome or coordinator decision is seeded. The distinct Beth007 explicit discharge/successor-scope request remains queued; this feature does not claim its implementation.

### Prospective retained-reference transitions

Adrian006 installs retained-procedural-references at a completed checkpoint. Installation snapshots only currently effective pending automatic reference IDs. Already expired, exempt or consumed history is never resurrected. Future actual automatic references mark their immutable binding protected; no reference is created for an untouched record. When intake stops through expiry, suspension, period replacement or a later ordinary exemption, current captured references keep their pending hold and exact retries reuse it. Old raw payload/history stays unchanged; public projection lists surviving IDs, status and observed stop reason. Standing maintenance agenda, typed authorization/care/transition oversight and independent registrar review remain protected exclusions.

A replacement on the same office/operation/record requires procedure transition with exact retained id/version, a complete changed target, ruling transfer|outside, public reason and observed references including the old ID. Current clerk alone may rule. The transition itself requires neither premise admission nor automatic/procedural clearance; ordinary target permissions/version/base checks still validate prospectively. Transfer creates a new exact held reference linked to the immutable old target. Fresh-policy requirements carry forward; policyId may name an actual observed newer policy to satisfy that condition. Ordinary clerk release still requires independently applicable current premise admission.

Outside-scope rulings bind only the exact replacement and original reference version. They do not release the original payload, waive an independent manual reference or evade newly active intake. The outside ruling is consumed only on a successful effect, after independent care gates; held care work does not consume it. A public reference challenge invalidates its old version binding. Filing a replacement reference cannot bypass the clerk transition; a valid outside ruling may permit separately binding a new explicit manual reference. Past executed articles and reference history remain intact. Public panels and isolated character evidence report the same snapshot, old/new bindings, reasons and real rulings; no clerk decision or successful action is seeded.

### Ordinary policy discussion

A selected editor may spend its one action on comment with articleId:null and replyTo naming an observed public policy or its global discussion comment. The engine preserves the policy root in threadId, requires an observed parent and causal time, and retains the150-word limit. Replies do not adopt policy or create a new proposal. Article discussions retain their original routing. Policy event pages display chronological nested replies; comments link back to the policy. Dated community exposure preserves policy roots/parents and complete discussion text. Formal ballots/adoption still use the existing policy sessions; visitors receive no writing controls.

The response-2026-12-06 authorization adds50 resumable rounds at the verified138 checkpoint, covering139 before regular140. It archives prior completed bursts and preserves exact published prefixes. Technical attention now combines two personally observed requests, two newest requests and four seeded rotating public requests (deduplicated, maximum8); private backend goals/results never enter peer evidence. Office guidance distinguishes installed source, staged activation, attempted operations and actual permissions. Normal editors retain their existing personalities and may use observed counterchange actions independently.

The separate owner authorization response-2026-12-09 adds50 rounds after completed145, covering146 before regular147. Initialization requires the first subwindow to have elapsed; every later opening independently enforces its actual end time. A partial run never advances the scheduled counter or fabricates future events. Prior bursts and exact published prefixes remain archived. Packets also include up to8 dated public comments rooted in the sampled technical requests, with exact reply/thread references and practical discussion/counterchange guidance. This grants no extra office role, private peer knowledge or forced response.

### Exact automatic-reference discharges

Simon007 installs `automatic-reference-discharge` for `influence-2026-11-26-27-round-007-simon-firth` at a complete checkpoint. The current exception reviewer alone may use `discharge-reference` with exact `referenceId` and current `referenceVersion`, public reason and citations to the reference and feature request. Only automatic references qualify. The complete immutable frozen target is retained, even when its ordinary operation has become stale. No target executes when the waiver is recorded. An optional replacement target must name the same office/op/record and pass current ordinary validation; its exact payload/version requires explicit prior-discharge binding. A new reference ID also needs its own explicit approval.

Replacement coverage is a fresh reviewer decision naming the new exact automatic reference/version and the most recent discharge's exact `priorDischargeId`/`priorDischargeVersion`, with its citation. The office/op/record must remain the same; changed payloads do not inherit permission. `revoke-discharge` names an active discharge id/version and restores ordinary future checking only; completed effects remain. Public challenges to the reference or waiver neither cancel it nor change its frozen binding. Clerk dispositions cannot revive or alter the waived reference; separately filed manual holds are never waived by this facility.

Discharge and revocation are independent of procedural and release-premise gates and of prospective intake suspension. All unrelated permissions, article bases, approval, versions, care concurrence and live manual/other references still apply. This known reviewer-control facility uses its declared exempt operations and does not seed a fictional assent, discharge, revocation or execution. Historical cutoffs use the same projection and effective-feature pipeline. The public registers show frozen payloads, active/revoked status, prior bindings, reasons and both reference/waiver objection histories. Publish and verify before a truthful backend receipt or new actor observations.
