import { cassiCues, isCassiVoice } from './cassiopeia-voice.mjs';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { buildSync } from 'esbuild';
import { gunzipSync } from 'node:zlib';

const output = 'dist';
if (!existsSync(output)) throw new Error('dist/ does not exist; run the build first');

const files = [];
function walk(directory) {
  for (const name of readdirSync(directory)) {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) walk(path);
    else files.push(path);
  }
}
walk(output);

const htmlFragmentPaths = new Set([join('ead', 'workspace.html')]);
const verificationFile = 'google2d4dfdd31b0a0b0c.html';
const htmlFiles = files.filter((file) => extname(file) === '.html'
  && !htmlFragmentPaths.has(relative(output, file))
  && relative(output, file) !== '404.html'
  && relative(output, file) !== verificationFile);
if (htmlFiles.length === 0) throw new Error('build produced no HTML');

const redirectTargets = new Map([
  [join('cassiopeia', 'index.html'), '/Cassiopeia/'],
  [join('cbs8', 'index.html'), '/ICE/'],
  [join('ice', 'index.html'), '/ICE/'],
  [join('cannonball', 'index.html'), 'https://ucsdcannonball.com/'],
  [join('data-analysis', 'index.html'), '/writing/data-analysis/'],
  [join('data-analysis', 'crime-and-heat', 'index.html'), '/writing/data-analysis/crime-and-heat/'],
  [join('archive', 'index.html'), '/all/'],
  [join('photography', 'index.html'), '/all/'],
  [join('work', 'horizonos', 'index.html'), '/work/horizon/'],
  [join('work', 'icloud-media-archive', 'index.html'), '/work/organizing-icloud-media/'],
  [join('work', 'personal-archive', 'index.html'), '/work/organizing-icloud-media/'],
]);
const teachingRegistry = buildSync({entryPoints:['src/data/brain/teaching-library.ts'],bundle:true,write:false,platform:'node',format:'esm'}).outputFiles[0].text;
const {modules: teachingModules} = await import(`data:text/javascript;base64,${Buffer.from(teachingRegistry).toString('base64')}`);
const brainTeachingPaths = new Set([
  join('brain','lectures','index.html'),
  join('brain','psyc108','index.html'),
  join('brain','105','practice','index.html'),
  join('brain','105','exam','index.html'),
  ...teachingModules.flatMap(module=>module.assets.map(asset=>join('brain','psyc108',module.id,asset.id,'index.html'))),
]);
const hubEntry = join('hub', 'index.html');
const unlistedContentPaths = new Set([
  hubEntry,
  join('Cassiopeia', 'index.html'),
  join('blackbook', 'index.html'),
  ...brainTeachingPaths,
  join('0311', 'index.html'),
  join('aristotter', 'index.html'),
  join('deckle', 'index.html'),
  join('swc', 'index.html'),
  join('ead', 'index.html'),
  join('subs', 'index.html'),
  join('psyc', 'index.html'),
  join('brain', 'index.html'),
  join('chem', 'index.html'),
  join('BoomerKarma', 'index.html'),
  join('BoomerKarma', 'Kemberton', 'index.html'),
  join('ICE', 'index.html'),
  join('ICE2', 'index.html'),
  join('ICE2', 'background', 'index.html'),
  join('ICE', 'background', 'index.html'),
  join('cbs8', 'osint', 'index.html'),
  join('cbs8', 'archive', 'index.html'),
  join('writing', 'data-analysis', 'sex-and-the-moon', 'index.html'),
]);
// Portable examples own their document shell; portfolio metadata/Pip rules stay unchanged.
const standaloneContentPaths = new Set([join('workflow-display', 'index.html'), join('documents', 'scads-2026', 'workflow.html'), join('ACF', 'index.html'), join('stars', 'index.html'), join('stars', 'jumpin', 'index.html'), join('stars-assets', 'workflow.html'), join('wiki', 'index.html'), join('wiki', 'map', 'index.html'), join('wiki', 'map', 'learned', 'index.html'), join('work', 'tss-better-booking', 'index.html'), join('cs', 'index.html'), join('do-i-understand', 'index.html')]);
const contentHtmlFiles = htmlFiles.filter(
  (file) => {
    const path = relative(output, file);
    return !redirectTargets.has(path) && !unlistedContentPaths.has(path) && !standaloneContentPaths.has(path);
  },
);
const unlistedHtmlFiles = htmlFiles.filter(
  (file) => unlistedContentPaths.has(relative(output, file)),
);
const standaloneHtmlFiles = htmlFiles.filter(
  (file) => standaloneContentPaths.has(relative(output, file)),
);
const builtPaths = new Set(htmlFiles.map(file => relative(output, file)));
const missingRegisteredPages = [...standaloneContentPaths, ...unlistedContentPaths, ...redirectTargets.keys()]
  .filter(path => !builtPaths.has(path)).sort();
const unmatchedPortfolioCandidates = contentHtmlFiles.filter(file => {
  const html = readFileSync(file, 'utf8');
  return !html.includes('data-pip-guide');
}).map(file => relative(output, file)).sort();
if (contentHtmlFiles.length !== 35 || missingRegisteredPages.length) {
  throw new Error([
    `Page inventory mismatch: expected 35 portfolio pages, found ${contentHtmlFiles.length}.`,
    missingRegisteredPages.length && `Missing registered routes: ${missingRegisteredPages.join(', ')}`,
    unmatchedPortfolioCandidates.length && `Routes to check for missing classification or portfolio metadata: ${unmatchedPortfolioCandidates.join(', ')}`,
    'Review the named routes and their intended visibility. Do not register a private route as standalone public or change the count to hide an error.',
  ].filter(Boolean).join('\n'));
}

const failures = [];
const cassiPath = join(output, 'Cassiopeia', 'index.html');
const cassiHtml = readFileSync(cassiPath, 'utf8');
const cassiAlias = readFileSync(join(output, 'cassiopeia', 'index.html'), 'utf8');
if (!cassiAlias.includes('noindex,nofollow,noarchive,nosnippet')) {
  failures.push('Cassiopeia: the lowercase redirect must remain unlisted');
}
const cassiAssets = [
  'room.css', 'room.js', 'world.css', 'atlas.css', 'sprite.webp', 'cassi.svg', 'cassiopeia.svg',
  'model/cassiopeia.glb', ...cassiCues.map(name => `voice/${name}.mp3`),
];
if (!['pause-life', 'atlas', 'life-note', 'reset-life'].every(id => cassiHtml.includes(`id="${id}"`))
  || !cassiHtml.includes('model/cassiopeia.glb?v=2') || !cassiHtml.includes('id="sound"')
  || !cassiHtml.includes('noindex,nofollow,noarchive,nosnippet') || cassiAssets.some(file => !existsSync(join(output, 'Cassiopeia', file)))) {
  failures.push('Cassiopeia: unlisted metadata or room asset missing');
} else if (!cassiCues.every(name => isCassiVoice(output, join(output, 'Cassiopeia', 'voice', name + '.mp3')))) {
  failures.push('Cassiopeia: the built voice bank does not match its reviewed files');
}
const understandingDir = join(output, 'do-i-understand');
const understandingPage = readFileSync(join(understandingDir, 'index.html'), 'utf8');
if (!understandingPage.includes('href="./SKILL.md" download')
  || !understandingPage.includes('href="./style.css"')
  || !existsSync(join(understandingDir, 'style.css'))
  || !/^---\r?\nname: do-i-understand\r?\ndescription: [^\r\n]+\r?\n---/.test(readFileSync(join(understandingDir, 'SKILL.md'), 'utf8'))) {
  failures.push('Do I Understand: missing portable skill, download link, or stylesheet');
}

const blackbookPath = join(output, 'blackbook', 'index.html');
const blackbookHtml = readFileSync(blackbookPath, 'utf8');
if (!blackbookHtml.includes('<meta name="robots" content="noindex,nofollow,noarchive">')
  || !blackbookHtml.includes('<script src="./blackbook.js?v=2" defer></script>')
  || !existsSync(join(output, 'blackbook', 'blackbook.js'))) {
  failures.push('Blackbook: missing unlisted metadata or the external journal script');
}

const publishedBytes=files.reduce((total,file)=>total+statSync(file).size,0);
if(publishedBytes>1_000_000_000)failures.push(`Pages build exceeds 1 GB: ${publishedBytes} bytes`);
const hubDir = join(output, 'hub');
const hubHtmlPath = join(output, hubEntry);
const hubFiles = ['hub.css', 'hub.mjs', 'index.html', 'notebook.json'];
if (JSON.stringify(readdirSync(hubDir).sort()) !== JSON.stringify(hubFiles)) {
  failures.push('Hub: publish only the generic shell, same-origin assets, and ciphertext envelope');
}
const hubHtml = readFileSync(hubHtmlPath, 'utf8');
const hubScripts = hubHtml.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) ?? [];
if (!hubHtml.includes('<meta name="robots" content="noindex,nofollow,noarchive">')
  || !hubHtml.includes('<meta name="referrer" content="no-referrer">')
  || !hubHtml.includes("default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'")
  || hubScripts.length !== 1
  || hubScripts[0] !== '<script src="/hub/hub.mjs" type="module"></script>') {
  failures.push('Hub: the entry must stay unindexed and use only the isolated same-origin script');
}
const hubEnvelope = JSON.parse(readFileSync(join(hubDir, 'notebook.json'), 'utf8'));
if (JSON.stringify(Object.keys(hubEnvelope).sort()) !== JSON.stringify(['data', 'iv', 'v'])
  || hubEnvelope.v !== 1
  || typeof hubEnvelope.iv !== 'string' || !/^[A-Za-z0-9_-]{16}$/.test(hubEnvelope.iv)
  || typeof hubEnvelope.data !== 'string' || !/^[A-Za-z0-9_-]{24,}$/.test(hubEnvelope.data)) {
  failures.push('Hub: notebook.json must be an AES-GCM ciphertext envelope without plaintext fields');
}
const roomiePath = join(output, '0311', 'index.html');
const roomieHtml = readFileSync(roomiePath, 'utf8');
if (!roomieHtml.includes('<meta name="robots" content="noindex,nofollow,noarchive,noimageindex">')
  || !roomieHtml.includes('<meta name="referrer" content="no-referrer">')) {
  failures.push('0311/index.html: unlisted booking page metadata is incomplete');
}
for (const path of brainTeachingPaths) {
  const html = readFileSync(join(output,path),'utf8');
  if(!html.includes('<meta name="robots" content="noindex,nofollow,noarchive,noimageindex">'))failures.push(`${path}: teaching/lecture route must remain unindexed`);
  for(const [,href] of html.matchAll(/href="(\/[^"#?]*)"/g)) {
    const target=href.endsWith('/')?join(output,href,'index.html'):join(output,href);
    if(!existsSync(target))failures.push(`${path}: broken teaching link ${href}`);
  }
}

// The sole public doorway is served by a separate authenticated Worker.
// Keep its directory and assets entirely outside the GitHub Pages artifact.
const practiceBank = join(output, 'brain', '105', 'bank.json');
const practiceData = existsSync(practiceBank) ? JSON.parse(readFileSync(practiceBank, 'utf8')) : null;
if (practiceData?.mc?.length !== 265 || practiceData.mc.filter(question => question.key.length).length !== 255
    || practiceData?.short?.length !== 136
    || practiceData.short.some(question => !question.quotes?.length || !question.quotes.every(excerpt => excerpt.t) || !question.source?.includes('#heading=')) || existsSync(join(output, 'brain', '105', 'bank.enc'))
    || !existsSync(join(output, 'brain', '105', 'practice.js'))) {
  failures.push('PSYC 105: missing the public practice bank or stale locked assets remain');
}
const examHtml = readFileSync(join(output, 'brain', '105', 'exam', 'index.html'), 'utf8');
const examScript = examHtml.match(/<script>([\s\S]+?)<\/script>/)?.[1] ?? '';
const examDigest = createHash('sha256').update(examScript).digest('base64');
if (!examHtml.includes(`script-src 'sha256-${examDigest}'`)
    || !examHtml.includes('id="question-bank"')
    || !examScript.includes('From Geller’s lecture')
    || /Keyword check|Practice self-check/.test(examScript)) {
  failures.push('PSYC 105: the exam must be self-contained and show lecture excerpts without rubric scoring');
}
const observatoryPath = '/observatory/';
const observatoryConfig = JSON.parse(readFileSync(join('workers', 'observatory', 'wrangler.jsonc'), 'utf8'));
const observatoryRoutes = observatoryConfig.routes?.map((route) => route.pattern).sort();
if (JSON.stringify(observatoryRoutes) !== JSON.stringify(['boomerrawlings.com/observatory', 'boomerrawlings.com/observatory/*'])
  || observatoryConfig.assets?.run_worker_first !== true
  || observatoryConfig.workers_dev !== false || observatoryConfig.preview_urls !== false) {
  failures.push('Observatory: the doorway must use only its exact authenticated Worker routes');
}
if (files.some((file) => /(?:^|[\\/])(?:observatory|_protected|\.private)(?:[\\/]|$)/i.test(relative(output, file)))) {
  failures.push('Observatory: protected Worker assets or private data entered the public Pages build');
}
const pageCaseManifest = JSON.parse(readFileSync(join(output, 'page-case-routes.json'), 'utf8'));
const observatoryRouteKey = createHash('sha256').update(observatoryPath).digest('hex');
if (Object.hasOwn(pageCaseManifest.routes ?? {}, observatoryRouteKey)) {
  failures.push('Observatory: the private Worker route must not enter the public page-case lookup');
}
for (const file of htmlFiles) {
  const links = [...readFileSync(file, 'utf8').matchAll(/<a\b[^>]*\bhref=["'](?:https:\/\/boomerrawlings\.com)?\/observatory(?:[\/"'?#])[^>]*>/gi)];
  const isHome = relative(output, file) === 'index.html';
  if (links.length !== (isHome ? 1 : 0)) {
    failures.push(`${relative(output, file)}: expected ${isHome ? 'one' : 'no'} Observatory discovery link`);
  }
  if (isHome && links.length === 1) {
    const link = links[0][0];
    if (!/\bhref="\/observatory\/"/.test(link)
      || !/\bdata-pip-direct(?:\s|=|>)/.test(link)
      || !/\brel="[^"]*\bnofollow\b[^"]*"/.test(link)
      || !/\baria-label="[^"]*\bobservatory\b[^"]*"/i.test(link)
      || /\b(?:tabindex="-1"|aria-hidden="true"|hidden(?:\s|=|>))/.test(link)) {
      failures.push('Observatory: the home doorway must be a named, keyboard-accessible, nofollow link directly to its gate');
    }
  }
}

const verificationPath = join(output, verificationFile);
if (!existsSync(verificationPath)
  || readFileSync(verificationPath, 'utf8').trim() !== `google-site-verification: ${verificationFile}`) {
  failures.push('Google Search Console: verification file is missing or incorrect');
}

for (const fragmentPath of htmlFragmentPaths) {
  const path = join(output, fragmentPath);
  if (!existsSync(path)) {
    failures.push(`${fragmentPath}: deferred workspace fragment is missing`);
    continue;
  }
  const html = readFileSync(path, 'utf8');
  if (!html.includes('<meta name="robots" content="noindex,nofollow,noarchive,noimageindex">')
    || !html.includes('<meta name="referrer" content="no-referrer">')) {
    failures.push(`${fragmentPath}: unlisted fragment metadata is incomplete`);
  }
}

const karmaPath = join(output, 'BoomerKarma', 'index.html');
if (!existsSync(karmaPath)) {
  failures.push('BoomerKarma/index.html: exact-case unlisted route is missing');
} else {
  const karmaHtml = readFileSync(karmaPath, 'utf8');
  const karmaLedger = JSON.parse(readFileSync(join('src', 'data', 'boomer-karma.json'), 'utf8'));
  const ledgerKeys = ['openingBalance', 'updatedAt', 'status', 'entries'];
  const entryKeys = ['points', 'note', 'detail'];
  if (Object.keys(karmaLedger).some(key => !ledgerKeys.includes(key))
    || !Number.isSafeInteger(karmaLedger.openingBalance)
    || !Array.isArray(karmaLedger.entries)
    || karmaLedger.entries.some(entry => Object.keys(entry).some(key => !entryKeys.includes(key))
      || !Number.isSafeInteger(entry.points) || typeof entry.note !== 'string' || typeof entry.detail !== 'string')) {
    failures.push('BoomerKarma: ledger must contain valid points and bureau notes, without account identity fields');
  } else {
    const ledgerScore = karmaLedger.entries.reduce((total, entry) => total + entry.points, karmaLedger.openingBalance);
    const renderedScore = karmaHtml.match(/<strong\b[^>]*\bid=["']karma-score["'][^>]*>\s*(-?\d+)\s*<\/strong>/)?.[1];
    if (renderedScore === undefined || Number(renderedScore) !== ledgerScore) {
      failures.push('BoomerKarma: visible score must equal the source ledger balance, without requiring JavaScript');
    }
    const ledgerHtml = karmaHtml.match(/<ol\b[^>]*\bclass="ledger"[^>]*>([\s\S]*?)<\/ol>/)?.[1] ?? '';
    const ledgerRows = [...ledgerHtml.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(([, row]) => row);
    const escapeText = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    if (ledgerRows.length !== karmaLedger.entries.length + (karmaLedger.openingBalance === 0 ? 0 : 1)
      || [...karmaLedger.entries].reverse().some((entry, index) => {
        const row = ledgerRows[index] ?? '';
        const signedPoints = `${entry.points > 0 ? '+' : ''}${entry.points}`;
        return !row.includes(`>${signedPoints}</span>`)
          || !row.includes(`<h3>${escapeText(entry.note)}</h3>`)
          || !row.includes(`<p>${escapeText(entry.detail)}</p>`);
      })) {
      failures.push('BoomerKarma: every published ledger entry must preserve its source points, note and detail');
    }
  }
  if (!karmaHtml.includes('<meta name="robots" content="noindex,nofollow,noarchive,noimageindex">')
    || !karmaHtml.includes('<meta name="referrer" content="no-referrer">')) {
    failures.push('BoomerKarma: unlisted page metadata is incomplete');
  }
  for (const script of ['boomer-karma-bureau.js', 'karma-bureau-desk.js', 'boomer-karma-delivery.js', 'karma-application.js', 'boomer-karma.js']) {
    const scriptPath = join(output, 'scripts', script);
    const revision = existsSync(scriptPath) ? createHash('sha256').update(readFileSync(scriptPath)).digest('hex').slice(0, 12) : '';
    if (!revision || !karmaHtml.includes(`src="/scripts/${script}?v=${revision}"`)) {
      failures.push(`BoomerKarma: required interaction script ${script} is missing`);
    }
  }
  const gateAttributes = karmaHtml.match(/<section\b([^>]*\bid="report-gate"[^>]*)>/)?.[1];
  const reportAttributes = karmaHtml.match(/<section\b([^>]*\bid="report"[^>]*)>/)?.[1];
  const applicationSteps = [...karmaHtml.matchAll(/<fieldset\b[^>]*\bdata-step="(\d+)"[^>]*>/g)].map(([, step]) => Number(step));
  if (!gateAttributes || /\bhidden(?:\s|=|$)/.test(gateAttributes)
    || !reportAttributes || !/\bhidden(?:\s|=|$)/.test(reportAttributes)
    || applicationSteps.join(',') !== '0,1,2,3,4,5,6,7,8') {
    failures.push('BoomerKarma: new visits must show the gate and all nine application steps before revealing the report');
  }
  if (karmaHtml.indexOf('src="/scripts/boomer-karma-delivery.js?') > karmaHtml.indexOf('src="/scripts/karma-application.js?')
    || !karmaHtml.includes("connect-src 'self' https://formsubmit.co")
    || /Nothing is sent or saved|No application is sent anywhere|Your answers stay in this tab and are not sent/i.test(karmaHtml)) {
    failures.push('BoomerKarma: delivery dependency, content policy or submission disclosure is inconsistent');
  }
  if (/<(?:img|picture|video|iframe)\b|(?:codex-remote-attachments|iMessage|Photo[- ]\d)|(?:href=["'](?:mailto|tel|sms):)|(?:type=["'](?:email|tel)["'])/i.test(karmaHtml)) {
    failures.push('BoomerKarma: source conversation media or personal contact details must not be published');
  }
}

const ice2Html = readFileSync(join(output, 'ICE2', 'index.html'), 'utf8');
const ice2Data = JSON.parse(gunzipSync(readFileSync(join(output, 'ICE2', 'cases.json.gz'))));
const allowedDocket = (value) => !value || /^https:\/\/(?:habeasdockets\.org\/dockets\/docket\/\d+\/|(?:www\.)?courtlistener\.com\/docket\/\d+\/)(?:#entry[-_]\d+)?$/.test(value);
const allowedBriefSource = (url,id) => {
  if (allowedDocket(url)) return true;
  const key = 'USCOURTS-casd-' + id.replace(':','_');
  const prefix = 'https://www.govinfo.gov/content/pkg/' + key + '/pdf/' + key + '-';
  return url.startsWith(prefix) && /^\d{1,3}\.pdf#page=[1-9]\d{0,2}$/.test(url.slice(prefix.length));
};
if (!ice2Html.includes('href="https://boomerrawlings.com/ICE2/"')
  || !ice2Html.includes('noindex')
  || !ice2Html.includes('src="/ICE2/ice2-grid.js')
  || !existsSync(join(output, 'ICE2', 'ice2-grid.js'))
  || ice2Data.schema !== 1
  || ice2Data.cases.length !== 4429
  || new Set(ice2Data.cases.map((row) => row.id)).size !== 4429
  || new Set(ice2Data.cases.map((row) => row.title)).size !== 4429
  || ice2Data.cases.some((row) => !row.description || row.description.length > 145)
  || ice2Data.cases.some((row) => !row.summary || !allowedDocket(row.docketUrl) || row.facets.some((facet) => !allowedDocket(facet.url))
    || !Array.isArray(row.brief) || !row.brief.length || row.brief.some((part) => !part.label || !part.text || /(?:…|\.\.\.)$/.test(part.text) || !allowedBriefSource(part.source?.url,row.id)))) {
  failures.push('ICE2: expected standalone unlisted page, 4,429 unique case notes, and docket-only URLs');
}

const ice2BackgroundHtml = readFileSync(join(output, 'ICE2', 'background', 'index.html'), 'utf8');
const ice2BackgroundSources = JSON.parse(readFileSync(join(output, 'ICE2', 'background', 'background-sources.json'), 'utf8'));
if (!ice2Html.includes('href="/ICE2/background/"')
  || !ice2BackgroundHtml.includes('href="https://boomerrawlings.com/ICE2/background/"')
  || !ice2BackgroundHtml.includes('href="/ICE2/"')
  || !ice2BackgroundHtml.includes('noindex')
  || !ice2BackgroundHtml.includes('src="/ICE2/background/background.js')
  || !ice2BackgroundHtml.includes('id="timeline"')
  || !ice2BackgroundHtml.includes('id="outcomes"')
  || ice2BackgroundSources.milestones.length < 5
  || !existsSync(join(output, 'ICE2', 'background', 'background.js'))) {
  failures.push('ICE2 background: the timeline, silhouette view, source data or route navigation is missing');
}

const iceTrackerHtml = readFileSync(join(output, 'ICE', 'index.html'), 'utf8');
const iceBackgroundHtml = readFileSync(join(output, 'ICE', 'background', 'index.html'), 'utf8');
const icePeopleTotal = Number(iceBackgroundHtml.match(/data-people-total="([0-9]+)"/)?.[1] || 0);
const icePeopleHeads = [...iceBackgroundHtml.matchAll(/<use\b[^>]*href="#custody-person"/g)].length;
const icePeopleSubtotals = [...iceBackgroundHtml.matchAll(/data-custody="[^"]+"\s+data-count="([0-9]+)"/g)].map(m=>Number(m[1]));
if (!iceBackgroundHtml.includes('id="people"') || !icePeopleTotal || icePeopleTotal !== icePeopleHeads || icePeopleSubtotals.length !== 9 || icePeopleSubtotals.reduce((a,b)=>a+b,0) !== icePeopleTotal) {
  failures.push('ICE Background: person silhouettes do not match the labeled subtotals');
}
const iceBackgroundDockets = [...iceBackgroundHtml.matchAll(/data-docket="([^"]+)"/g)].map(match=>match[1]);
const iceBackgroundData = JSON.parse(readFileSync(join(output,'scripts','ice-docket-data-v2.js'),'utf8')
  .trim().replace(/^globalThis\.ICE_DOCKET_REVIEW\s*=\s*/,'').replace(/;$/,'')).cases;
if (!iceTrackerHtml.includes('href="/ICE/background/"')
  || !iceBackgroundHtml.includes('href="/ICE/"')
  || !iceBackgroundHtml.includes('noindex,nofollow,noarchive,noimageindex')
  || !iceBackgroundHtml.includes('Recorded encounters by month')
  || !iceBackgroundHtml.includes('Show monthly counts')
  || !iceBackgroundHtml.includes('Marine Corps: Camp Pendleton security initiative')
  || iceBackgroundDockets.length !== iceBackgroundData.length
  || new Set(iceBackgroundDockets).size !== iceBackgroundData.length
  || iceBackgroundData.some(record=>!iceBackgroundDockets.includes(record.id))) {
  failures.push('ICE Background: missing navigation, sources, robots policy, chart, or matching dockets');
}
const previousTrackerRedirect = readFileSync(join(output, 'cbs8', 'index.html'), 'utf8');
const lowercaseTrackerRedirect = readFileSync(join(output, 'ice', 'index.html'), 'utf8');
const cbs8Html = readFileSync(join(output, 'cbs8', 'archive', 'index.html'), 'utf8');
if (!iceTrackerHtml.includes('<title>San Diego ICE Detention Cases</title>')
  || !existsSync(join(output, 'assets', 'docket-desk-header.webp'))
  || !existsSync(join(output, 'assets', 'ice-title-wordmark.webp'))
  || !iceTrackerHtml.includes('href="https://boomerrawlings.com/ICE/"')
  || /cbs\s*8|kfmb/i.test(iceTrackerHtml)
  || !previousTrackerRedirect.includes('content="0;url=/ICE/"')
  || !lowercaseTrackerRedirect.includes('content="0;url=/ICE/"')
  || !/<style>\s*:root\{color-scheme:light/.test(iceTrackerHtml)
  || !iceTrackerHtml.includes('aria-label="Reporting groups"')
  || !iceTrackerHtml.includes('aria-label="Filter by reported encounter"')
  || !iceTrackerHtml.includes('id="flagged-only"')
  || !iceTrackerHtml.includes('Potential interest')
  || !existsSync(join(output, 'assets', 'ice-desk-crew-ossicones.webp'))
  || !iceTrackerHtml.includes("connect-src 'none'")
  || !iceTrackerHtml.includes('/scripts/ice-docket-data-v2.js')
  || !existsSync(join(output, 'scripts', 'ice-docket-grid-v2.js'))
  || !existsSync(join(output, 'scripts', 'ice-docket-data-v2.js'))
  || existsSync(join(output, 'cbs8', 'CBS8-case-index.json'))) {
  failures.push('ICE: public tracker, legacy redirect, or local-only controls missing');
}
const osintHtml = readFileSync(join(output, 'cbs8', 'osint', 'index.html'), 'utf8');
const osintWorkbook = join('cbs8', 'OSINT4ALL_expanded_reliability_audit.xlsx');
for (const [label, html] of [['CBS8', cbs8Html], ['OSINT audit', osintHtml]]) {
  if (!html.includes('/cbs8/OSINT4ALL_expanded_reliability_audit.xlsx')
    || !html.includes('noindex,nofollow,noarchive,noimageindex')) {
    failures.push(`${label}: workbook link or noindex protection missing`);
  }
}
if (!cbs8Html.includes('href="/cbs8/osint/"') || !osintHtml.includes('href="/cbs8/"')
  || !osintHtml.includes('<noscript>') || !osintHtml.includes('Content-Security-Policy')) {
  failures.push('CBS8 audit: navigation, no-JavaScript fallback, or content policy missing');
}
if (!readFileSync(join(output, osintWorkbook)).equals(readFileSync(join('public', osintWorkbook)))) {
  failures.push('CBS8 audit: workbook changed during build');
}
const osintData = JSON.parse(osintHtml.match(/<script id="dataset" type="application\/json">([\s\S]*?)<\/script>/)?.[1] ?? '[]');
if (osintData.length !== 1172 || new Set(osintData.map(row => row.category)).size !== 55
  || osintData.filter(row => row.basis === 'Documented').length !== 102) {
  failures.push('CBS8 audit: supplied inventory or assessment coverage changed');
}
const originalOsint = JSON.parse(readFileSync(join('src', 'data', 'cbs8', 'osint.html'), 'utf8').match(/<script id="dataset" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const purposeNotes = Object.assign({}, ...[1,2,3].map(part => JSON.parse(readFileSync(join('src', 'data', 'cbs8', `purposes-${part}.json`), 'utf8'))));
for (const [index, row] of osintData.entries()) {
  if (!Number.isInteger(row.id) || Object.keys(originalOsint[index]).some(key => JSON.stringify(row[key]) !== JSON.stringify(originalOsint[index][key]))) {
    failures.push(`CBS8 resource ${row.id}: original audit fields changed`);
  }
  if (!purposeNotes[row.id] || row.purpose !== purposeNotes[row.id].purpose || row.purpose.length < 20
    || !['Saved bookmark', 'External documentation'].includes(row.purposeBasis)) {
    failures.push(`CBS8 resource ${row.id}: purpose description or its basis is missing`);
  }
  if (row.references.some(source => !/^https?:\/\//.test(source.url) || !source.title || !source.note)
    || (row.references.length && !row.ratingNote)) {
    failures.push(`CBS8 resource ${row.id}: incomplete external evidence`);
  }
}
for (const column of ['id','name','category','grade','purpose']) {
  if (!osintHtml.includes(`data-sort="${column}"`)) failures.push(`CBS8 audit: ${column} sort control missing`);
}
if (!osintHtml.includes('src="/scripts/cbs8-osint.js"') || !existsSync(join(output, 'scripts', 'cbs8-osint.js'))) {
  failures.push('CBS8 audit: sort and filter script missing');
}

const aristotterPath = join(output, 'aristotter', 'index.html');
if (!existsSync(aristotterPath)) {
  failures.push('aristotter/index.html: unlisted page is missing');
} else {
  const aristotterHtml = readFileSync(aristotterPath, 'utf8');
  if (!aristotterHtml.includes('<meta name="robots" content="noindex,nofollow,noarchive,noimageindex">')
    || !aristotterHtml.includes('<meta name="referrer" content="no-referrer">')) {
    failures.push('aristotter/index.html: private-link metadata is incomplete');
  }
}
const swcPath = join(output, 'swc', 'index.html');
if (!existsSync(swcPath)) {
  failures.push('swc/index.html: unlisted handoff page is missing');
} else {
  const swcHtml = readFileSync(swcPath, 'utf8');
  if (!/<title>SWC Restorative Justice<\/title>/.test(swcHtml)
    || !/<h1\b[^>]*>\s*SWC Restorative Justice\s*<\/h1>/.test(swcHtml)) {
    failures.push('swc/index.html: page title and heading must be SWC Restorative Justice');
  }
  const swcHero = swcHtml.match(/<section\b[^>]*\bclass="hero"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? '';
  if (!swcHero.includes('class="course-search-link" href="https://collselfserv.swccd.edu/Student/Courses" target="_blank" rel="noopener noreferrer"')
    || !swcHero.includes('Course &amp; Course Section Search')
    || !swcHero.includes('opens in a new tab')) {
    failures.push('swc/index.html: prominent safe Course & Course Section Search link must appear in the opening header');
  }
  const swcText = swcHtml.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  for (const retiredCopy of [
    'student worker hub',
    'student worker handoff',
    'A handoff for the next student worker.',
    'Preview or download the documents below, then find workflows and contacts.',
    'Ctrl + F searches everything',
    'Your first five minutes',
    'A simple loop for most work',
    'Leave the work ready to continue',
  ]) {
    if (swcText.toLowerCase().includes(retiredCopy.toLowerCase())) {
      failures.push(`swc/index.html: retired introductory or search copy remains: ${retiredCopy}`);
    }
  }
  if (!swcHtml.includes('<meta name="robots" content="noindex,nofollow,noarchive,noimageindex">')
    || !swcHtml.includes('<meta name="referrer" content="no-referrer">')) {
    failures.push('swc/index.html: private-link metadata is incomplete');
  }
  for (const anchor of ['#getting-started', '#downloads', '#contacts', '#official-links']) {
    if (!swcHtml.includes(`href="${anchor}"`)) failures.push(`swc/index.html: missing section tab ${anchor}`);
  }
  for (const section of ['start', 'workflows', 'handoff']) {
    if (swcHtml.includes(`id="${section}"`) || swcHtml.includes(`href="#${section}"`)) {
      failures.push(`swc/index.html: removed ${section} section or navigation tab remains`);
    }
  }
  if (!(swcHtml.indexOf('id="getting-started"') < swcHtml.indexOf('id="downloads"'))
    || !(swcHtml.indexOf('href="#getting-started"') < swcHtml.indexOf('href="#downloads"'))
    || !(swcHtml.indexOf('id="downloads"') < swcHtml.indexOf('id="contacts"'))
    || !(swcHtml.indexOf('href="#downloads"') < swcHtml.indexOf('href="#contacts"'))) {
    failures.push('swc/index.html: Getting started must precede documents, then contacts, in content and navigation');
  }
  const gettingStarted = swcHtml.match(/<section\b[^>]*\bid="getting-started"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? '';
  const startSteps = [...gettingStarted.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(([, step]) => step);
  const startHeadings = ['CCCApply', 'FAFSA', 'MySWC Login', 'Mobile Setup', 'CalGrant / WebGrants4Students', 'New Student Orientation', 'Assessments / Placements', 'Evaluations'];
  if (!gettingStarted.includes('<ol ') || startSteps.length !== startHeadings.length
    || startSteps.some((step, index) => !step.includes(`<h3>${startHeadings[index]}</h3>`))) {
    failures.push('swc/index.html: eight numbered Getting started steps must retain the requested order');
  }
  const startLinks = [
    [0, 'https://launch.cccmypath.org/mypath/091?authSource=OpenCCC'],
    [0, 'https://www.swccd.edu/admissions-and-financial-aid/apply-and-register-for-credit-courses/index.aspx'],
    [1, 'https://studentaid.gov/h/apply-for-aid/fafsa'],
    [2, 'https://my.swccd.edu/'],
    [4, 'https://mygrantinfo.csac.ca.gov/'],
    [5, 'https://orientation.swccd.edu/'],
    [5, 'https://www.swccd.edu/admissions-and-financial-aid/resources/online-orientation.aspx'],
    [6, 'https://www.swccd.edu/student-support/placement-and-prerequisites/'],
    [7, 'https://www.swccd.edu/degrees-and-certificates/graduation-support/evaluations-and-petitions/index.aspx'],
    [7, 'https://www.parchment.com/students/order-status/'],
  ];
  for (const [index, href] of startLinks) {
    if (!startSteps[index]?.includes(`href="${href}" target="_blank" rel="noopener noreferrer"`)) {
      failures.push(`swc/index.html: missing safe Getting started link ${href}`);
    }
  }
  if (!startSteps[5]?.includes('start-button--prominent') || !startSteps[6]?.includes('start-button--prominent')
    || !startSteps[6]?.includes('guided-placement questions') || !startSteps[6]?.includes('higher-level classes')) {
    failures.push('swc/index.html: orientation and placements need prominent links, with placement-question and prerequisite guidance');
  }
  const mobileDownloads = [
    ['canvas-ios', 'https://apps.apple.com/us/app/canvas-by-instructure/id480883488'],
    ['canvas-android', 'https://play.google.com/store/apps/details?id=com.instructure.candroid'],
    ['outlook-ios', 'https://apps.apple.com/us/app/microsoft-outlook/id951937596'],
    ['outlook-android', 'https://play.google.com/store/apps/details?id=com.microsoft.office.outlook'],
  ];
  for (const [id, href] of mobileDownloads) {
    const qrPath = `/images/swc/qr/${id}.svg`;
    const qrFile = join(output, qrPath);
    if (!startSteps[3]?.includes(`href="${href}" target="_blank" rel="noopener noreferrer"`)
      || !startSteps[3]?.includes(`src="${qrPath}"`) || !existsSync(qrFile)) {
      failures.push(`swc/index.html: missing mobile store link or QR code ${id}`);
    } else {
      const svg = readFileSync(qrFile, 'utf8');
      const size = Number(svg.match(/viewBox="0 0 (\d+) \d+"/)?.[1]);
      const modules = [...svg.matchAll(/M(\d+),(\d+)h1v1h-1z/g)];
      if (!svg.includes(`<metadata>${href.replaceAll('&', '&amp;')}</metadata>`)
        || !svg.includes('fill="#fff"') || !svg.includes('fill="#000"') || !size || modules.length < 100
        || modules.some(([, x, y]) => Number(x) < 4 || Number(y) < 4 || Number(x) >= size - 4 || Number(y) >= size - 4)
        || /<script\b|<image\b|\bon\w+=/.test(svg)) {
        failures.push(`swc/index.html: invalid QR source, contrast, or quiet zone ${id}`);
      }
    }
  }
  const officialSection = swcHtml.match(/<section\b[^>]*\bid="official-links"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? '';
  const requiredOfficialLinks = [
    'https://www.swccd.edu/admissions-and-financial-aid/apply-and-register-for-credit-courses/index.aspx',
    'https://collselfserv.swccd.edu/Student/Courses',
    'https://www.swccd.edu/classes-and-registration/catalog/',
    'https://www.swccd.edu/admissions-and-financial-aid/financial-aid/index.aspx',
    'https://studentaid.gov/h/apply-for-aid/fafsa',
    'https://csac.ca.gov/cal-grant',
    'https://mygrantinfo.csac.ca.gov/',
    'https://www.swccd.edu/programs-and-academics/specialty-programs/restorative-justice/index.aspx',
    'https://www.swccd.edu/student-support/swc-cares/index.aspx',
    'https://www.swccd.edu/student-support/index.aspx',
  ];
  for (const href of requiredOfficialLinks) {
    if (!officialSection.includes(`href="${href}" target="_blank" rel="noopener noreferrer"`)) {
      failures.push(`swc/index.html: missing safe official resource link ${href}`);
    }
  }
  const swcDocuments = [
    ['swc-rising-scholar-combo', 4],
    ['swc-rising-scholar-launch-check', 2],
    ['swc-rising-scholar-resources', 2],
    ['swc-generic-rj-sign-in-sheet', 1],
    ['swc-loaner-laptop-student-agreement', 2],
    ['swc-california-aods-options', 1],
    ['swc-new-hire-packet', 21],
    ['swc-restorative-justice-application', 2],
    ['swc-transcript-envelope-labels', 1],
  ];
  const actualDownloads = [...swcHtml.matchAll(/href="([^"]+)" download/g)].map(([, href]) => href);
  const actualPreviews = [...swcHtml.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*data-pdf-preview(?:\s|>)/g)].map(([, href]) => href);
  if (actualDownloads.join('|') !== swcDocuments.map(([name]) => `/documents/swc/pdf/${name}.pdf`).join('|')
    || actualPreviews.join('|') !== swcDocuments.map(([name]) => `/documents/swc/pdf/${name}.pdf#view=FitH`).join('|')) {
    failures.push('swc/index.html: PDF previews and downloads must retain the requested resource order');
  }
  if ((swcHtml.match(/data-pdf-preview(?:\s|>)/g) || []).length !== swcDocuments.length
    || !swcHtml.includes('data-pdf-dialog') || !swcHtml.includes('data-pdf-close')
    || !swcHtml.includes('Open the PDF in a new tab')) {
    failures.push('swc/index.html: nine PDF previews and accessible reader fallback are required');
  }
  if ([...swcHtml.matchAll(/data-pdf-title="([^"]+)"/g)].at(-1)?.[1] !== 'Transcript Envelope Labels'
    || [...swcHtml.matchAll(/href="([^"]+)" download/g)].at(-1)?.[1] !== '/documents/swc/pdf/swc-transcript-envelope-labels.pdf') {
    failures.push('swc/index.html: Transcript Envelope Labels must be the last preview and download');
  }
  if (!swcHtml.includes('src="/scripts/swc-pdf-preview.js"')
    || /<script\b(?![^>]*\bsrc=)[^>]*>/i.test(swcHtml)) {
    failures.push('swc/index.html: PDF viewer must use an external script compatible with the page CSP');
  }
  const canvaHref = 'https://canva.link/7zeu5d8ronzqd2x';
  const canvaLinks = [...swcHtml.matchAll(/<a\b[^>]*>.*?<\/a>/gs)]
    .map(([anchor]) => anchor)
    .filter((anchor) => anchor.includes(`href="${canvaHref}"`));
  if (canvaLinks.length !== 1
    || !canvaLinks[0].includes('Restorative Justice Student Technology Packet')
    || !canvaLinks[0].includes('open in Canva')
    || !canvaLinks[0].includes('target="_blank"')
    || !canvaLinks[0].includes('rel="noopener noreferrer"')
    || /\bdownload(?:[=\s>])|data-pdf-preview/.test(canvaLinks[0])) {
    failures.push('swc/index.html: expected one safe external Canva link for the technology packet');
  }
  const documentCards = [...swcHtml.matchAll(/<article\b[^>]*class="(?:document-card|canva-card)"[^>]*>([\s\S]*?)<\/article>/g)].map(([, card]) => card);
  if (documentCards.length !== 10
    || !documentCards[2]?.includes('data-pdf-title="Rising Scholar Resources"')
    || !documentCards[3]?.includes(`href="${canvaHref}"`)
    || !documentCards[3]?.includes('Canva Technology Packet')
    || !documentCards[4]?.includes('data-pdf-title="Generic SWC RJ Sign-In Sheet"')) {
    failures.push('swc/index.html: Canva Technology Packet card must immediately follow Resources');
  }
  const swcResources = new Set();
  const campusMapsOpening = swcHtml.match(/<details\b([^>]*\bid="campus-maps"[^>]*)>/);
  if (!campusMapsOpening || /\bopen(?:\s|=|$)/.test(campusMapsOpening[1])
    || swcHtml.indexOf('id="campus-maps"') < swcHtml.indexOf('id="official-links"')) {
    failures.push('swc/index.html: campus maps must be collapsed by default at the bottom');
  }
  for (const [id, directory, pdf, pages] of [
    ['chula-vista', 'chula-vista-campus', 'chula-vista-campus-map.pdf', 1],
    ['national-city', 'hec-national-city', 'hecnc_map_bothbuildings.pdf', 4],
    ['otay-mesa', 'hec-otay-mesa', 'hec-at-otay-mesa-map.pdf', 1],
    ['san-ysidro', 'hec-san-ysidro', 'hec-at-san-ysidro-map.pdf', 2],
    ['crown-cove', 'crown-cove-aquatic-center', 'crown-cove-aquatic-center-map.pdf', 1],
  ]) {
    const map = swcHtml.match(new RegExp(`<details\\b[^>]*\\bid="map-${id}"[^>]*>([\\s\\S]*?)<\\/details>`))?.[1] ?? '';
    const source = `https://www.swccd.edu/about-swc/campus-maps-and-directions/${directory}/`;
    swcResources.add(`${source}_files/${pdf}`);
    for (const href of [`${source}_files/${pdf}`, `${source}index.aspx`]) {
      if (!map.includes(`href="${href}" target="_blank" rel="noopener noreferrer"`)) {
        failures.push(`swc/index.html: missing official campus map or directions for ${id}`);
      }
    }
    for (let page = 1; page <= pages; page += 1) {
      const preview = `/documents/swc/maps/${id}-${page}.jpg`;
      swcResources.add(preview);
      if (!map.includes(`src="${preview}"`) || !map.includes(`href="${preview}"`)
        || !existsSync(join(output, preview))) {
        failures.push(`swc/index.html: missing campus map preview ${preview}`);
      }
    }
  }
  const chairReferences = swcHtml.match(/<details\b([^>]*\bid="chair-references"[^>]*)>([\s\S]*?)<\/details>/);
  if (!chairReferences || /\bopen(?:\s|=|$)/.test(chairReferences[1])
    || !chairReferences[2].includes('<summary>Department chairs and Council of Chairs · 2026–2027</summary>')
    || swcHtml.indexOf('id="chair-references"') > swcHtml.indexOf('id="official-links"')) {
    failures.push('swc/index.html: chair reference sheets must be collapsed by default, before official links');
  }
  const chairTables = chairReferences?.[2] ?? '';
  const councilTable = chairTables.match(/<table\b[^>]*id="council-chair-table"[^>]*>([\s\S]*?)<\/table>/)?.[1] ?? '';
  const departmentTable = chairTables.match(/<table\b[^>]*id="department-chair-table"[^>]*>([\s\S]*?)<\/table>/)?.[1] ?? '';
  if (/<img\b/.test(chairTables) || chairTables.includes('/documents/swc/reference/')
    || (councilTable.match(/href="mailto:/g) ?? []).length !== 26
    || (departmentTable.match(/data-department-chair(?:\s|>)/g) ?? []).length !== 27
    || (departmentTable.match(/scope="rowgroup"/g) ?? []).length !== 12
    || (departmentTable.match(/href="tel:\+16194216700;ext=\d{4}"/g) ?? []).length !== 27) {
    failures.push('swc/index.html: chair sheets must be text tables with 26 council rows, 27 department rows and 12 school groups, not scans');
  }
  for (const requiredText of ['pbolland@swccd.edu', 'dpalmer@swccd.edu', 'Leslynn Gallo (retired)', 'Andrea Schnitz', 'Handwritten note: “Posey”.', 'Crystal Robinson']) {
    if (!chairTables.includes(requiredText)) failures.push(`swc/index.html: chair transcription missing ${requiredText}`);
  }
  if ((swcHtml.match(/<a\b[^>]*\bdownload(?:[=\s>])/g) || []).length !== swcDocuments.length) {
    failures.push('swc/index.html: expected exactly nine direct PDF downloads');
  }
  for (const [basename, pages] of swcDocuments) {
    const download = `/documents/swc/pdf/${basename}.pdf`;
    swcResources.add(download);
    if (!swcHtml.includes(`href="${download}" download`) || !existsSync(join(output, download))
      || swcHtml.split(`href="${download}"`).length - 1 !== 1) {
      failures.push(`swc/index.html: expected one direct download for ${basename}`);
    }
    if (!swcHtml.includes(`href="${download}#view=FitH"`)) {
      failures.push(`swc/index.html: PDF preview link missing for ${basename}`);
    }
    for (let page = 1; page <= pages; page += 1) {
      const preview = `/documents/swc/previews/${basename}${page === 1 ? '' : `-page-${page}`}.jpg`;
      swcResources.add(preview);
      if (!swcHtml.includes(`src="${preview}"`) || !existsSync(join(output, preview))) {
        failures.push(`swc/index.html: page ${page} preview missing for ${basename}`);
      }
    }
  }
  for (const [, resource] of swcHtml.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const path = resource.split(/[?#]/)[0];
    if (swcResources.has(path)) continue;
    if (path.startsWith('/documents/swc/')
      || /\.(?:pdf|zip|xlsx?|docx?|csv)$/i.test(path)
      || /^https?:\/\/(?:docs|drive)\.google\.com\//i.test(path)) {
      failures.push(`swc/index.html: removed document or Drive resource remains linked ${resource}`);
    }
  }
  if (swcHtml.includes('id="templates-heading"') || swcHtml.includes('id="live-lists-heading"')) {
    failures.push('swc/index.html: retired template or Drive-list section remains');
  }
  for (const contactName of [
    'Jeanne Kaufman',
    'Trina Eros',
    'Paola Duarte Vargas',
    'Manuel Burciaga Tarin',
    'Sandra Salazar',
    'Sarah Valdivia',
    'Elizabeth Sisco Parada',
    'Karen Sanchez Jimenez',
    'Enrique Velez',
    'Raquel Funches',
    'Carla Gomez',
    'Carmen Torres',
  ]) {
    if (!swcHtml.includes(contactName)) failures.push(`swc/index.html: missing contact ${contactName}`);
  }
  if (/Yessica|yroman@swccd\.edu/i.test(swcHtml)) {
    failures.push('swc/index.html: removed Dr. Roman contact or stale reference remains');
  }
  const swcContactCards = [...swcHtml.matchAll(/<article\b[^>]*class="contact-card"[^>]*>([\s\S]*?)<\/article>/g)]
    .map(([, card]) => card);
  if (!swcContactCards[0]?.includes('Raquel Funches')
    || !swcContactCards[1]?.includes('Carla Gomez')
    || !/Carla Gomez[\s\S]*?<\/article>\s*<hr\b[^>]*class="contact-divider"[^>]*>\s*<article\b[^>]*class="contact-card"/.test(swcHtml)) {
    failures.push('swc/index.html: priority contacts must come first, separated from the remaining cards');
  }
  for (const [name, role, phone, email, office] of [
    ['Raquel Funches', 'Director · Restorative Justice and Other Off-Campus Programs', '+16192166658', 'rfunches@swccd.edu', 'Office 7118B'],
    ['Carla Gomez', 'Assistant Director, Youth Justice Program', '+16192166657', 'csevilla@swccd.edu', 'Office 7119B'],
  ]) {
    const card = swcContactCards.find((card) => card.includes(name)) ?? '';
    if (![role, `href="tel:${phone}"`, `href="mailto:${email}"`, 'HEC National City', office].every((detail) => card.includes(detail))) {
      failures.push(`swc/index.html: incomplete verified contact card for ${name}`);
    }
  }
  const caresGroup = swcHtml.match(/<div\b[^>]*class="contact-section"[^>]*aria-labelledby="swc-cares-heading"[^>]*>([\s\S]*?)(?=<div\b[^>]*class="contact-section"|<details\b)/)?.[1] ?? '';
  const caresNames = [...caresGroup.matchAll(/<article\b[^>]*class="contact-card"[^>]*>[\s\S]*?<h3>([^<]+)<\/h3>/g)].map(([, name]) => name);
  if (caresNames.join('|') !== ['Trina Eros', 'Paola Duarte Vargas', 'Manuel Burciaga Tarin'].join('|')
    || !caresGroup.includes('SWC Cares · Student Services Specialist')
    || swcContactCards.filter((card) => card.includes('Manuel Burciaga Tarin')).length !== 1
    || swcHtml.includes('and Manuel under Student Services')) {
    failures.push('swc/index.html: Manuel must appear once in the dedicated SWC Cares group with Trina and Paola');
  }
  const carmenCard = swcContactCards.find((card) => card.includes('Carmen Torres')) ?? '';
  if (swcContactCards.filter((card) => card.includes('Carmen Torres')).length !== 1
    || !['EMT &amp; Fire Science waitlist connection', 'Program Technician', 'HEC at Otay Mesa', 'Office 4105A', '(619) 216-6760',
      'href="tel:+16192166760"', 'href="https://go.swccd.edu/contact/person/29430c97db8bf3005e33f8fdae9619b7" target="_blank" rel="noopener noreferrer"'].every((detail) => carmenCard.includes(detail))) {
    failures.push('swc/index.html: Carmen Torres needs the complete EMT/Fire Science waitlist contact card');
  }
  for (const contactDetail of [
    'Basic Needs Project Technician',
    'HECNC Student Services',
    'Student Employment Services',
    'Instructional Lab Technician—Microcomputer',
    'SWC Cares office',
    'IT Help Desk',
    'WorkAbility III · Jenny Nominni',
    'CADTP registrant resources',
    'Registered SUD Counselor',
    'tel:+16194216700;ext=5334',
  ]) {
    if (!swcHtml.includes(contactDetail)) failures.push(`swc/index.html: missing verified contact detail ${contactDetail}`);
  }
  if (!swcHtml.includes('Unofficial resource.')
    || !/never upload completed copies here\./i.test(swcHtml)) {
    failures.push('swc/index.html: privacy guidance is missing');
  }
}
const decklePath = join(output, 'deckle', 'index.html');
if (!existsSync(decklePath)) {
  failures.push('deckle/index.html: unlisted page is missing');
} else {
  const deckleHtml = readFileSync(decklePath, 'utf8');
  const deckleUrl = 'https://deckle.boomerrawlings.chatgpt.site/';
  if (!deckleHtml.includes('<meta name="robots" content="noindex,nofollow,noarchive,noimageindex">')
    || !deckleHtml.includes('<meta name="referrer" content="no-referrer">')) {
    failures.push('deckle/index.html: private-link metadata is incomplete');
  }
  if (!deckleHtml.includes(`src="${deckleUrl}"`)
    || !deckleHtml.includes('title="Deckle reading-diary prototype"')
    || !deckleHtml.includes('sandbox="allow-downloads allow-forms allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts allow-top-navigation-by-user-activation"')) {
    failures.push('deckle/index.html: Sites embed is incomplete');
  }
  if (deckleHtml.includes('Open Deckle directly')) failures.push('deckle/index.html: confusing direct-link overlay must remain absent');
}
// Deckle owns its button inside the proxied app; Blackbook is a standalone notebook companion.
for (const file of [...contentHtmlFiles, ...unlistedHtmlFiles].filter(file => !brainTeachingPaths.has(relative(output, file)) && file !== hubHtmlPath && file !== blackbookPath && file !== cassiPath && file !== roomiePath && file !== decklePath && file !== karmaPath && file !== join(output, 'BoomerKarma', 'Kemberton', 'index.html') && file !== join(output, 'ICE', 'index.html') && file !== join(output, 'ICE2', 'index.html') && file !== join(output, 'ICE2', 'background', 'index.html') && file !== join(output, 'ICE', 'background', 'index.html') && file !== join(output, 'cbs8', 'archive', 'index.html') && file !== join(output, 'cbs8', 'osint', 'index.html') && file !== join(output, 'ead', 'index.html') && file !== join(output, 'subs', 'index.html') && file !== join(output, 'psyc', 'index.html') && file !== join(output, 'brain', 'index.html') && file !== join(output, 'chem', 'index.html'))) {
  const html = readFileSync(file, 'utf8');
  const count = (html.match(/class="support-coffee"/g) ?? []).length;
  if (html.includes('class="analysis-research"')) {
    if (count !== 0) failures.push('Research publications must omit donation overlays');
    continue;
  }
  if (count !== 1
    || !html.includes('aria-label="Buy Boomer a coffee (opens in a new tab)"')
    || !html.includes('href="https://www.buymeacoffee.com/BoomerRawlings"')
    || html.includes('widget.prod.min.js')) {
    failures.push(`${relative(output, file)}: shared coffee link is missing, duplicated, or depends on an external script`);
  }
}
for (const file of [...contentHtmlFiles, ...standaloneHtmlFiles]) {
  const html = readFileSync(file, 'utf8');
  const label = relative(output, file);
  if (/href=["'](?:https:\/\/boomerrawlings\.com)?\/cassiopeia(?:[\/"'?#])/i.test(html)) {
    failures.push(`${label}: public page links to the unlisted Cassiopeia room`);
  }
  if (/href=["'](?:https:\/\/boomerrawlings\.com)?\/hub(?:\/|[?#]|["'])/i.test(html)) {
    failures.push(`${label}: public page links to the unlisted research hub`);
  }
  if (/href=["'][^"']*\/0311(?:\/[^"']*)?(?:[?#][^"']*)?["']/i.test(html)) {
    failures.push(`${label}: public page links to the unlisted 0311 route`);
  }
  if (/href=["'][^"']*\/aristotter\/?(?:[?#][^"']*)?["']/i.test(html)) {
    failures.push(`${label}: public page links to the unlisted Aristotter route`);
  }
  if (/href=["'][^"']*\/swc\/?(?:[?#][^"']*)?["']/i.test(html)) {
    failures.push(`${relative(output, file)}: public page links to the unlisted SWC route`);
  }
  if (/href=["'][^"']*\/deckle\/?(?:[?#][^"']*)?["']/i.test(html)) {
    failures.push(`${relative(output, file)}: public page links to the unlisted Deckle route`);
  }
  if (/href=["'](?:https:\/\/boomerrawlings\.com)?\/(?:ice|ice2|cbs8)\/?(?:[?#][^"']*)?["']/i.test(html)) {
    failures.push(`${label}: portfolio links to the unlisted docket tracker`);
  }
  if (/href=["'][^"']*\/BoomerKarma(?:\/[^"']*)?["']/i.test(html)) {
    failures.push(`${label}: public page links to the unlisted BoomerKarma route`);
  }
  if (/href=["'][^"']*\/ead(?:\/[^"']*)?(?:[?#][^"']*)?["']/i.test(html)) {
    failures.push(`${label}: public page links to the unlisted EAD route`);
  }
  if (/href=["'][^"']*\/subs(?:\/[^"']*)?(?:[?#][^"']*)?["']/i.test(html)) {
    failures.push(`${label}: public page links to the unlisted Subs route`);
  }
}

for (const [path, target] of redirectTargets) {
  const file = join(output, path);
  if (!existsSync(file)) {
    failures.push(`${path}: missing legacy redirect`);
    continue;
  }
  const html = readFileSync(file, 'utf8');
  if (!html.includes(`http-equiv="refresh" content="0;url=${target}"`)
    || !html.includes(`href="${target}"`)
    || !html.includes(`href="${new URL(target, 'https://boomerrawlings.com').href}"`)) {
    failures.push(`${path}: does not redirect and canonicalize to ${target}`);
  }
}

const diagrams = [
  {
    source: join('src', 'diagrams', 'workline.mmd'),
    svg: join('public', 'media', 'projects', 'workline', 'handwriting-feedback-pipeline.svg'),
  },
  {
    source: join('src', 'diagrams', 'media-archive.mmd'),
    svg: join('public', 'media', 'projects', 'organizing-icloud-media', 'archive-catalog-pipeline.svg'),
  },
];
for (const diagram of diagrams) {
  if (!existsSync(diagram.source)) {
    failures.push(`${diagram.source}: missing Mermaid source`);
    continue;
  }
  if (!existsSync(diagram.svg)) {
    failures.push(`${diagram.svg}: missing rendered SVG`);
    continue;
  }
  const svg = readFileSync(diagram.svg, 'utf8');
  if (/<(?:script|foreignObject)\b/i.test(svg)) {
    failures.push(`${diagram.svg}: generated diagram contains executable or HTML content`);
  }
}

const mediaDiagramSource = readFileSync(join('src', 'diagrams', 'media-archive.mmd'), 'utf8');
if (!mediaDiagramSource.includes('source["01 / SOURCE"]')
  || !mediaDiagramSource.includes('identity["02 / IDENTIFY"]')
  || !mediaDiagramSource.includes('prepare["03 / PREPARE"]')
  || !mediaDiagramSource.includes('source --> identity --> prepare --> gate')
  || !mediaDiagramSource.includes('gate --> analyze --> commit --> catalog --> viewer')
  || !mediaDiagramSource.includes('gate{"04"}')
  || !mediaDiagramSource.includes('Uncertain state stops before a model call')
  || !mediaDiagramSource.includes('font-family:Arial Narrow')
  || !mediaDiagramSource.includes('viewer["08 / VIEW"]')) {
  failures.push('media archive diagram: source scale, fail-closed gate, evidence path, or protected viewer is missing');
}
if (/every (?:extracted )?video frame|videos\s*-->\s*frames/i.test(mediaDiagramSource)) {
  failures.push('media archive diagram: unsupported video-frame analysis claim remains');
}

const metadataValues = {
  title: new Map(),
  description: new Map(),
  canonical: new Map(),
};
const schemaByPage = new Map();
const expectedSitemapUrls = new Set();
expectedSitemapUrls.add('https://boomerrawlings.com/ACF/');
expectedSitemapUrls.add('https://boomerrawlings.com/stars/');
expectedSitemapUrls.add('https://boomerrawlings.com/stars/jumpin/');
expectedSitemapUrls.add('https://boomerrawlings.com/work/tss-better-booking/');

function readImageMetadata(path) {
  const source = readFileSync(path);
  if (source.subarray(0, 3).toString('hex') === 'ffd8ff') {
    let offset = 2;
    const startOfFrame = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
    while (offset + 8 < source.length) {
      if (source[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      while (source[offset] === 0xff) offset += 1;
      const marker = source[offset];
      offset += 1;
      if (marker === 0xd8 || marker === 0xd9) continue;
      if (marker === 0xda) break;
      const length = source.readUInt16BE(offset);
      if (startOfFrame.has(marker)) {
        return {
          width: source.readUInt16BE(offset + 5),
          height: source.readUInt16BE(offset + 3),
          type: 'image/jpeg',
        };
      }
      offset += length;
    }
  }
  if (source.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') {
    return {
      width: source.readUInt32BE(16),
      height: source.readUInt32BE(20),
      type: 'image/png',
    };
  }
  if (source.subarray(0, 4).toString('ascii') === 'RIFF'
    && source.subarray(8, 12).toString('ascii') === 'WEBP') {
    const format = source.subarray(12, 16).toString('ascii');
    if (format === 'VP8X') {
      return {
        width: source.readUIntLE(24, 3) + 1,
        height: source.readUIntLE(27, 3) + 1,
        type: 'image/webp',
      };
    }
    if (format === 'VP8 ') {
      return {
        width: source.readUInt16LE(26) & 0x3fff,
        height: source.readUInt16LE(28) & 0x3fff,
        type: 'image/webp',
      };
    }
    if (format === 'VP8L') {
      const dimensions = source.readUInt32LE(21);
      return {
        width: (dimensions & 0x3fff) + 1,
        height: ((dimensions >>> 14) & 0x3fff) + 1,
        type: 'image/webp',
      };
    }
  }
  return undefined;
}

for (const file of contentHtmlFiles) {
  const html = readFileSync(file, 'utf8');
  const label = relative(output, file);
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = html.match(/<meta name="description" content="([^"]+)">/)?.[1];
  const canonical = html.match(/<link rel="canonical" href="([^"]+)">/)?.[1];
  if (!title) failures.push(label + ': missing title');
  if (!description) failures.push(label + ': missing description');
  if (!canonical?.startsWith('https://boomerrawlings.com/')) failures.push(label + ': missing canonical');
  for (const [field, value] of Object.entries({ title, description, canonical })) {
    if (!value) continue;
    if (metadataValues[field].has(value)) {
      failures.push(`${label}: duplicate ${field} also used by ${metadataValues[field].get(value)}`);
    } else {
      metadataValues[field].set(value, label);
    }
  }
  if (!html.includes('http-equiv="Content-Security-Policy"')
    || !html.includes('name="referrer" content="strict-origin-when-cross-origin"')) {
    failures.push(label + ': missing portable security metadata');
  }
  if (!html.includes('<meta name="author" content="Boomer Rawlings">')
    || !html.includes('<link rel="author" href="/about/">')
    || !html.includes('<link rel="icon" type="image/svg+xml" href="/favicon.svg">')) {
    failures.push(label + ': missing author or favicon identity metadata');
  }
  const expectedRobots = label === join('photography', 'index.html')
    ? 'noindex,follow'
    : 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1';
  if (!html.includes(`<meta name="robots" content="${expectedRobots}">`)) {
    failures.push(`${label}: incorrect robots directive`);
  }
  if (canonical && !expectedRobots.startsWith('noindex')) expectedSitemapUrls.add(canonical);
  for (const required of [
    '<meta property="og:site_name" content="Boomer Rawlings">',
    '<meta property="og:locale" content="en_US">',
    '<meta property="og:image" content="https://boomerrawlings.com/',
    '<meta property="og:image:secure_url" content="https://boomerrawlings.com/',
    '<meta property="og:image:type" content="image/',
    '<meta property="og:image:width" content="',
    '<meta property="og:image:height" content="',
    '<meta property="og:image:alt" content="',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="',
    '<meta name="twitter:description" content="',
    '<meta name="twitter:image" content="https://boomerrawlings.com/',
    '<meta name="twitter:image:alt" content="',
  ]) {
    if (!html.includes(required)) failures.push(`${label}: missing social metadata ${required}`);
  }
  const socialImage = html.match(/<meta property="og:image" content="([^"]+)">/)?.[1];
  if (socialImage) {
    const imagePath = new URL(socialImage).pathname.slice(1);
    const builtImagePath = join(output, imagePath);
    if (!existsSync(builtImagePath)) {
      failures.push(`${label}: social preview asset is missing: ${imagePath}`);
    } else {
      const actualImage = readImageMetadata(builtImagePath);
      const declaredImage = {
        type: html.match(/<meta property="og:image:type" content="([^"]+)">/)?.[1],
        width: Number(html.match(/<meta property="og:image:width" content="([^"]+)">/)?.[1]),
        height: Number(html.match(/<meta property="og:image:height" content="([^"]+)">/)?.[1]),
      };
      if (!actualImage
        || actualImage.type !== declaredImage.type
        || actualImage.width !== declaredImage.width
        || actualImage.height !== declaredImage.height) {
        failures.push(`${label}: declared social image metadata does not match ${imagePath}`);
      }
    }
  }
  const jsonLdMatches = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)];
  if (jsonLdMatches.length !== 1) {
    failures.push(`${label}: expected one JSON-LD graph, found ${jsonLdMatches.length}`);
  } else {
    try {
      const schema = JSON.parse(jsonLdMatches[0][1]);
      schemaByPage.set(label, schema);
      if (schema['@context'] !== 'https://schema.org' || !Array.isArray(schema['@graph'])) {
        failures.push(`${label}: JSON-LD is not a Schema.org graph`);
      }
    } catch {
      failures.push(`${label}: JSON-LD is not valid JSON`);
    }
  }

  for (const [, href] of html.matchAll(/href="(\/[^"#?]*)"/g)) {
    if (href.startsWith('/_astro/') || href === '/favicon.svg') continue;
    if (label === 'index.html' && href === observatoryPath) continue;
    const target = href.endsWith('/') ? join(output, href, 'index.html') : join(output, href);
    if (!existsSync(target)) failures.push(label + ': broken local link ' + href);
  }

  for (const [, action] of html.matchAll(/action="(\/[^"#?]*)"/g)) {
    const target = action.endsWith('/') ? join(output, action, 'index.html') : join(output, action);
    if (!existsSync(target)) failures.push(label + ': broken local form action ' + action);
  }

  const pipSteps = html.match(/data-pip-steps="([^"]*)"/)?.[1];
  if (pipSteps && /[–—]/.test(pipSteps)) {
    failures.push(label + ': Pip dialogue contains an en or em dash');
  }
  if (pipSteps && /\bI like\b/i.test(pipSteps)) {
    failures.push(label + ': Pip dialogue contains self-referential “I like” commentary');
  }

  for (const [, assetPath] of html.matchAll(/(?:src|poster)="(\/media\/[^"?#]+)"/g)) {
    if (!existsSync(join(output, assetPath))) {
      failures.push(`${label}: missing visual evidence asset ${assetPath}`);
    }
  }

  for (const video of html.match(/<video\b[^>]*>/g) ?? []) {
    if (!video.includes('controls') || !video.includes('playsinline')) {
      failures.push(label + ': evidence video must expose native controls and play inline');
    }
    if (/\s(?:autoplay|loop)(?=\s|=|>)/i.test(video)) {
      failures.push(label + ': evidence video must not autoplay or loop');
    }
  }
}

const workflowDemoPath = join(output, 'workflow-display', 'index.html');
const workflowDemoHtml = readFileSync(workflowDemoPath, 'utf8');
if (!/<title>[^<]+<\/title>/.test(workflowDemoHtml)
  || !/<meta name="description" content="[^"]+">/.test(workflowDemoHtml)
  || !workflowDemoHtml.includes('<link rel="canonical" href="https://boomerrawlings.com/workflow-display/">')) {
  failures.push('workflow-display/index.html: hosted demo title, description, or canonical is missing');
}
if (!/<style>[\s\S]+<\/style>/.test(workflowDemoHtml)
  || (workflowDemoHtml.match(/<script\b/g) ?? []).length !== 2
  || /<script\b[^>]*\bsrc=|<link\b[^>]*\brel=["']stylesheet["']/i.test(workflowDemoHtml)
  || /\{\{(?:STYLES|DATA|SCRIPT)\}\}/.test(workflowDemoHtml)
  || !workflowDemoHtml.includes('id="connection-lines"')
  || !workflowDemoHtml.includes('id="step-rows"')
  || !workflowDemoHtml.includes('<noscript>')) {
  failures.push('workflow-display/index.html: portable renderer, embedded assets, or no-script explanation is incomplete');
}
try {
  const data = JSON.parse(workflowDemoHtml.match(/<script type="application\/json" id="workflow-data">([\s\S]*?)<\/script>/)?.[1] ?? 'null');
  if (!data?.title || !Array.isArray(data.plans) || data.plans.length < 2) throw new Error('Expected multiple example plans');
  let dependencies = 0;
  for (const plan of data.plans) {
    if (!plan.title || !Array.isArray(plan.steps) || !plan.steps.length) throw new Error('Empty example plan');
    const ids = new Set(plan.steps.map(step => step.id));
    if (ids.size !== plan.steps.length) throw new Error('Duplicate step IDs');
    for (const step of plan.steps) {
      if (!step.id || !step.title || !step.description || !step.artifact?.title || !step.artifact?.code) throw new Error('Incomplete explanation/artifact pair');
      for (const id of step.related ?? []) {
        if (!ids.has(id) || id === step.id) throw new Error('Invalid dependency');
        dependencies++;
      }
    }
  }
  if (!dependencies) throw new Error('Examples need meaningful dependencies');
} catch (error) {
  failures.push(`workflow-display/index.html: invalid example data: ${error.message}`);
}
if (!readFileSync(workflowDemoPath).equals(readFileSync(join('public', 'workflow-display', 'index.html')))) {
  failures.push('workflow-display/index.html: generated standalone demo changed during the website build');
}
const workflowZipPath = join(output, 'downloads', 'workflow-display.zip');
if (!existsSync(workflowZipPath)) {
  failures.push('Workflow Display: downloadable kit is missing');
} else {
  const zip = readFileSync(workflowZipPath);
  if (zip.readUInt32LE(0) !== 0x04034b50
    || !zip.includes(Buffer.from([0x50, 0x4b, 0x05, 0x06]))
    || !zip.equals(readFileSync(join('public', 'downloads', 'workflow-display.zip')))) {
    failures.push('Workflow Display: kit is not a ZIP archive or changed during the website build');
  }
  // Package smoke check: required paths must appear as ZIP central-directory entries.
  const entries = new Set();
  const signature = Buffer.from([0x50, 0x4b, 0x01, 0x02]);
  for (let offset = zip.indexOf(signature); offset >= 0 && offset + 46 <= zip.length;) {
    const nameLength = zip.readUInt16LE(offset + 28);
    const extraLength = zip.readUInt16LE(offset + 30);
    const commentLength = zip.readUInt16LE(offset + 32);
    entries.add(zip.toString('utf8', offset + 46, offset + 46 + nameLength));
    offset = zip.indexOf(signature, offset + 46 + nameLength + extraLength + commentLength);
  }
  for (const path of ['SKILL.md', 'README.md', 'LICENSE', 'demo.html', 'scripts/build.mjs', 'scripts/validate.mjs', 'assets/template.html', 'assets/workflow.css', 'assets/workflow.js', 'examples/content-pipeline.json', 'examples/research-review.json', 'references/schema.md', 'references/design.md', 'tests/workflow.test.mjs']) {
    if (!entries.has(`workflow-display/${path}`)) failures.push(`Workflow Display kit: missing ${path}`);
  }
}

const socialCardPath = join(output, 'images', 'boomer-rawlings-social.jpg');
const socialCardMetadata = existsSync(socialCardPath) ? readImageMetadata(socialCardPath) : undefined;
if (!socialCardMetadata
  || socialCardMetadata.width !== 1200
  || socialCardMetadata.height !== 630
  || socialCardMetadata.type !== 'image/jpeg'
  || statSync(socialCardPath).size > 200_000) {
  failures.push('social preview: 1200x630 JPEG is missing, invalid, or too large');
}

const sitemapPath = join(output, 'sitemap-0.xml');
if (!existsSync(sitemapPath)) {
  failures.push('sitemap: sitemap-0.xml is missing');
} else {
  const sitemapXml = readFileSync(sitemapPath, 'utf8');
  const sitemapUrls = new Set([...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]));
  if ([...sitemapUrls].some((url) => new URL(url).pathname.toLowerCase().startsWith(observatoryPath))) {
    failures.push('Observatory: the private doorway must not appear in the public sitemap');
  }
  const missingUrls = [...expectedSitemapUrls].filter((url) => !sitemapUrls.has(url));
  const extraUrls = [...sitemapUrls].filter((url) => !expectedSitemapUrls.has(url));
  if (missingUrls.length || extraUrls.length) {
    failures.push(`sitemap: canonical set mismatch; missing [${missingUrls.join(', ')}], extra [${extraUrls.join(', ')}]`);
  }
}

const writingHtml = readFileSync(join(output, 'writing', 'index.html'), 'utf8');
const publishedDateCount = (writingHtml.match(/<time datetime="[^"]+">Published /g) ?? []).length;
if (publishedDateCount !== 5) {
  failures.push('writing/index.html: expected 5 labeled publication dates, found ' + publishedDateCount);
}
if (!writingHtml.includes('aria-labelledby="writing-academic"')) {
  failures.push('writing/index.html: missing academic writing grouping');
}
if (!writingHtml.includes('aria-labelledby="writing-personal"')
  || !writingHtml.includes('>Personal essay</h2>')) {
  failures.push('writing/index.html: selected personal essay grouping is missing');
}
if (writingHtml.includes('>Category<')) {
  failures.push('writing/index.html: obsolete category label remains');
}
if (!writingHtml.includes('Academic writing')) {
  failures.push('writing/index.html: academic writing heading is missing');
}
if (!writingHtml.includes('Selected academic work, a short personal essay, and data analysis, with publication and original production dates kept distinct')) {
  failures.push('writing/index.html: selected writing scope is not explicit');
}
for (const route of [
  '/writing/the-age-of-curation/',
  '/writing/social-justice-through-financial-literacy/',
  '/writing/rhetorical-analysis-death-penalty/',
  '/writing/attention-bias-modification-aggression/',
  '/writing/self-inflicted-pain-error-correction/',
]) {
  if (!writingHtml.includes(`href="${route}"`)) {
    failures.push(`writing/index.html: missing onsite writing link ${route}`);
  }
}
if ((writingHtml.match(/href="https:\/\/boomerrawlings\.substack\.com\/"/g) ?? []).length !== 1
  || (writingHtml.match(/Substack/g) ?? []).length !== 1) {
  failures.push('writing/index.html: single quiet Substack reference is missing');
}
if (!writingHtml.includes('datetime="2026-05">Produced May 2026')) {
  failures.push('writing/index.html: partial production date is not preserved');
}
if (writingHtml.includes('All writing on Substack')) {
  failures.push('writing/index.html: incorrectly claims all writing is on Substack');
}

const financialLiteracyHtml = readFileSync(
  join(output, 'writing', 'social-justice-through-financial-literacy', 'index.html'),
  'utf8',
);
const deathPenaltyHtml = readFileSync(
  join(output, 'writing', 'rhetorical-analysis-death-penalty', 'index.html'),
  'utf8',
);
const academicHtml = readFileSync(
  join(output, 'writing', 'attention-bias-modification-aggression', 'index.html'),
  'utf8',
);
const selfInflictedPainHtml = readFileSync(
  join(output, 'writing', 'self-inflicted-pain-error-correction', 'index.html'),
  'utf8',
);
const ageOfCurationHtml = readFileSync(
  join(output, 'writing', 'the-age-of-curation', 'index.html'),
  'utf8',
);

for (const phrase of [
  'Information used to be scarce.',
  'The challenge is no longer simply finding information. It is deciding what deserves attention.',
  'subtraction becomes more important than addition',
  'What can I add?',
  'What is worth keeping?',
]) {
  if (!ageOfCurationHtml.includes(phrase)) {
    failures.push(`The Age of Curation: missing essay language: ${phrase}`);
  }
}
if (!writingHtml.includes('action="/writing/the-age-of-curation/"')
  || !ageOfCurationHtml.includes('action="/writing/social-justice-through-financial-literacy/"')
  || !ageOfCurationHtml.includes('Published August 27, 2026')
  || !ageOfCurationHtml.includes('Produced August 27, 2026')) {
  failures.push('The Age of Curation: index placement, guide trail, or dates are missing');
}

const academicDocuments = [
  {
    html: financialLiteracyHtml,
    label: 'financial literacy page',
    src: '/documents/social-justice-through-financial-literacy.pdf',
    pages: 11,
    provenance: 'Research essay produced for ENGL 115 at Southwestern College on May 26, 2025.',
    title: 'Social Justice through Financial Literacy',
    subject: 'A May 2025 research essay arguing that financial education should include real accounts, practical experience, and an honest discussion of unequal access.',
    keywords: 'financial literacy, education, social justice',
  },
  {
    html: deathPenaltyHtml,
    label: 'death penalty page',
    src: '/documents/rhetorical-analysis-death-penalty.pdf',
    pages: 6,
    provenance: 'Rhetorical analysis produced for ENGL C1001 at Southwestern College on December 8, 2025.',
    title: 'Rhetorical Analysis: Comparing Opposing Texts',
    subject: 'A December 2025 analysis comparing how the Federalist Society and Amnesty International argue opposing positions on the death penalty.',
    keywords: 'rhetoric, death penalty, critical writing',
  },
  {
    html: academicHtml,
    label: 'attention-bias proposal page',
    src: '/documents/attention-bias-modification-aggression.pdf',
    pages: 10,
    provenance: 'Original student research proposal produced at Southwestern College in May 2026.',
    title: 'The Effects of Attention Bias Modification on Aggression in Justice-Impacted Young Adults',
    subject: 'A May 2026 student proposal for testing whether attention-bias modification could reduce hostile attention bias and aggression among justice-impacted young adults.',
    keywords: 'psychology, justice-impacted populations, research methods',
  },
  {
    html: selfInflictedPainHtml,
    label: 'self-inflicted pain proposal page',
    src: '/documents/self-inflicted-pain-error-correction-research-proposal.pdf',
    pages: 53,
    provenance: 'Independent research proposal prepared August 27, 2026.',
    title: 'Self-Inflicted Pain as Error Correction in Childhood and Adolescence',
    subject: 'Independent research proposal',
    keywords: 'self-punishment, head banging, self-injury, adolescence, error correction, intervention research',
    language: 'en',
    viewerLabel: 'Independent research proposal',
  },
];

for (const {
  html,
  label,
  src,
  pages,
  provenance,
  title,
  subject,
  keywords,
  language = 'en-US',
  viewerLabel = 'Original paper',
} of academicDocuments) {
  const publicPdf = join(output, src);
  if (!existsSync(publicPdf)) {
    failures.push(`${label}: missing public PDF asset ${src}`);
  } else if (readFileSync(publicPdf).subarray(0, 5).toString() !== '%PDF-') {
    failures.push(`${label}: ${src} is not a valid PDF asset`);
  } else {
    const pdfSource = readFileSync(publicPdf).toString('latin1');
    for (const metadata of [
      `/Title(${title})`,
      '/Author(Boomer Rawlings)',
      `/Subject(${subject})`,
      `/Keywords(${keywords})`,
      `/Lang(${language})`,
    ]) {
      if (!pdfSource.includes(metadata)) {
        failures.push(`${label}: PDF discovery metadata is incomplete: ${metadata}`);
      }
    }
  }
  if (!html.includes(provenance) || !html.includes(`${viewerLabel} · ${pages} pages`)) {
    failures.push(`${label}: paper provenance or page count is missing`);
  }
  if (!html.includes(`<iframe src="${src}#view=FitH"`)
    || !html.includes(`href="${src}" target="_blank" rel="noopener"`)
    || !html.includes(`href="${src}" download`)
    || !html.includes('>PDF</h2>')
    || !html.includes('>Open PDF ')
    || !html.includes('>Download PDF ')) {
    failures.push(`${label}: embedded reader, open control, or download control is missing`);
  }
  if (html.includes('Read the paper')
    || html.includes('The complete PDF is embedded here and available as a direct download.')) {
    failures.push(`${label}: redundant PDF introduction remains`);
  }
}

for (const officialSource of [
  'https://www.irs.gov/newsroom/working-families-tax-cuts-tax-deductions-for-working-americans-and-seniors',
  'https://www.irs.gov/newsroom/treasury-irs-issue-guidance-on-trump-accounts-established-under-the-working-families-tax-cuts-notice-announces-upcoming-regulations',
  'https://home.treasury.gov/news/press-releases/sb0554',
]) {
  if (!financialLiteracyHtml.includes(`href="${officialSource}"`)) {
    failures.push(`financial literacy page: missing official timeline source ${officialSource}`);
  }
}
if (!financialLiteracyHtml.includes('The classroom paper did not predict the statute')
  || !financialLiteracyHtml.includes('not a forecast or source for the law')
  || /policy prophet|predicted Trump Accounts/i.test(financialLiteracyHtml)) {
  failures.push('financial literacy page: timeline comparison overstates prediction or influence');
}
if (!academicHtml.includes('The study was designed but not conducted')
  || !academicHtml.includes('The evidence base is narrow, and the paper says so')) {
  failures.push('attention-bias proposal page: provenance and study-status disclosure are missing');
}
for (const obsoleteSection of [
  'Editorial limitations note',
  'Research question and rationale',
  'Proposed method',
  'Planned analysis and limitations',
]) {
  if (academicHtml.includes(obsoleteSection)) {
    failures.push(`attention-bias proposal page: obsolete full web edition remains: ${obsoleteSection}`);
  }
}
if (!academicHtml.includes('action="/writing/self-inflicted-pain-error-correction/"')
  || academicHtml.includes('data-pip-terminal="true"')) {
  failures.push('attention-bias proposal page: next research proposal is not connected');
}
if (!selfInflictedPainHtml.includes('data-pip-terminal="true"')
  || !selfInflictedPainHtml.includes('The document presents a research plan, not completed findings.')
  || selfInflictedPainHtml.includes('data-pip-destination=')) {
  failures.push('self-inflicted pain proposal page: terminal research-plan context is missing');
}

const homeHtml = readFileSync(join(output, 'index.html'), 'utf8');
const aboutHtml = readFileSync(join(output, 'about', 'index.html'), 'utf8');
const cvHtml = readFileSync(join(output, 'cv', 'index.html'), 'utf8');
const allWorkHtml = readFileSync(join(output, 'all', 'index.html'), 'utf8');
const workHtml = readFileSync(join(output, 'work', 'index.html'), 'utf8');
const mediaLibraryHtml = readFileSync(
  join(output, 'work', 'organizing-icloud-media', 'index.html'),
  'utf8',
);
const horizonHtml = readFileSync(join(output, 'work', 'horizon', 'index.html'), 'utf8');
const paperfieldHtml = readFileSync(join(output, 'work', 'paperfield', 'index.html'), 'utf8');
const tritonTidepoolHtml = readFileSync(join(output, 'work', 'triton-tidepool', 'index.html'), 'utf8');
const pocketllmHtml = readFileSync(join(output, 'work', 'pocketllm', 'index.html'), 'utf8');
const aiSkillsStart = workHtml.indexOf('<section class="ai-skills"');
const aiSkillsHtml = aiSkillsStart >= 0
  ? workHtml.slice(aiSkillsStart, workHtml.indexOf('</section>', aiSkillsStart))
  : '';
let previousAiSkillOffset = -1;
for (const [name, href] of [
  ['Workflow Display', 'https://github.com/BoomerRawlings/Skills/tree/main/skills/workflow-display'],
  ['Research Briefing Assistant', 'https://github.com/BoomerRawlings/research-briefing-assistant'],
  ['Printable', 'https://github.com/BoomerRawlings/Skills/tree/main/skills/printable'],
  ['BW Printable', 'https://github.com/BoomerRawlings/Skills/tree/main/skills/bw-printable'],
  ['Lecture Study Guide', 'https://github.com/BoomerRawlings/Skills/tree/main/skills/lecture-study-guide'],
]) {
  const skillOffset = aiSkillsHtml.indexOf(`href="${href}"`);
  if (skillOffset <= previousAiSkillOffset
    || !aiSkillsHtml.includes(`aria-label="View ${name} on GitHub"`)) {
    failures.push(`work/index.html: AI skill ${name} is missing, misordered, or not directly linked`);
  }
  previousAiSkillOffset = skillOffset;
}
const workflowFeature = workHtml.match(/<section\b[^>]*\bid="workflow-display"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? '';
if (!workHtml.includes('src="/scripts/workflow-display-feature.js"')
  || !existsSync(join(output, 'scripts', 'workflow-display-feature.js'))
  || [...workHtml.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].some(([,attributes,body]) => !/\bsrc=/.test(attributes) && !/application\/ld\+json/.test(attributes) && body.trim())) {
  failures.push('Workflow Display: feature script must load externally under the portfolio content policy');
}
if (!workflowFeature
  || workHtml.indexOf('id="workflow-display"') > workHtml.indexOf('<section class="listing"')
  || !workflowFeature.includes('href="/workflow-display/"')
  || !/<a\b[^>]*\bhref="\/downloads\/workflow-display\.zip"[^>]*\bdownload(?:\s|=|>)/.test(workflowFeature)
  || !workflowFeature.includes('href="https://github.com/BoomerRawlings/Skills/tree/main/skills/workflow-display"')
  || !/<textarea\b[^>]*\bid="workflow-agent-prompt"[^>]*\breadonly(?:\s|=|>)/.test(workflowFeature)
  || !workflowFeature.includes('https://raw.githubusercontent.com/BoomerRawlings/Skills/main/skills/workflow-display/SKILL.md')
  || !workflowFeature.includes('id="copy-workflow-prompt"')
  || !workflowFeature.includes('id="workflow-copy-status" role="status"')
  || !homeHtml.includes('href="/work/#workflow-display"')) {
  failures.push('Workflow Display: prominent feature, demo/download/source links, agent handoff, or homepage discovery is incomplete');
}
if (!aiSkillsHtml.includes('id="ai-skills-heading">AI Skills</h2>')
  || !aiSkillsHtml.includes('Reusable Codex workflows.')
  || !aiSkillsHtml.includes('claim-level reconciliation and auditable quality gates')
  || !aiSkillsHtml.includes('verified table of contents')
  || !aiSkillsHtml.includes('understandable in grayscale')
  || allWorkHtml.includes('github.com/BoomerRawlings/Skills/tree/main/skills/')) {
  failures.push('work/index.html: compact AI Skills section is incomplete or leaking into All Work');
}
if (!workHtml.includes('id="personal-search-router-heading">Personal Search Router</h2>')
  || !workHtml.includes('I made this small Firefox add-on for myself to streamline daily browsing.')
  || !workHtml.includes('href="https://addons.mozilla.org/en-US/firefox/addon/personal-search-router/"')
  || !workHtml.includes('href="https://github.com/BoomerRawlings/personal-search-router"')) {
  failures.push('work/index.html: Personal Search Router blurb or public links are missing');
}
const worklinePath = join(output, 'work', 'workline', 'index.html');
if (existsSync(worklinePath)) {
  failures.push('Workline page: hidden project still has a generated detail route');
}
const smallProjectsHtml = readFileSync(
  join(output, 'work', 'interactive-systems', 'index.html'),
  'utf8',
);
const schemaTypesFor = (path) => new Set(
  (schemaByPage.get(path)?.['@graph'] ?? []).flatMap((node) => node['@type'] ?? []),
);
const schemaNodeFor = (path, type) => (
  schemaByPage.get(path)?.['@graph'] ?? []
).find((node) => (Array.isArray(node['@type']) ? node['@type'] : [node['@type']]).includes(type));
const homeSchema = schemaByPage.get('index.html');
const homeSchemaText = JSON.stringify(homeSchema);
const websiteNode = schemaNodeFor('index.html', 'WebSite');
const personNode = schemaNodeFor('index.html', 'Person');
if (websiteNode?.name !== 'Boomer Rawlings'
  || websiteNode?.url !== 'https://boomerrawlings.com/'
  || websiteNode?.alternateName !== 'boomerrawlings.com'
  || personNode?.name !== 'Boomer Rawlings'
  || personNode?.['@id'] !== 'https://boomerrawlings.com/#person'
  || !homeSchemaText.includes('https://boomerrawlings.com/#person')
  || !homeSchemaText.includes('https://www.linkedin.com/in/boomerrawlings/')
  || !homeSchemaText.includes('https://github.com/BoomerRawlings')
  || !homeSchemaText.includes('https://orcid.org/0009-0000-5843-5750')
  || !homeSchemaText.includes('https://boomerrawlings.substack.com/')) {
  failures.push('index.html: canonical WebSite and Person identity graph is incomplete');
}
const aboutLabel = join('about', 'index.html');
const profileNode = schemaNodeFor(aboutLabel, 'ProfilePage');
const aboutPersonNode = schemaNodeFor(aboutLabel, 'Person');
if (profileNode?.mainEntity?.['@id'] !== 'https://boomerrawlings.com/#person'
  || aboutPersonNode?.name !== 'Boomer Rawlings') {
  failures.push('about/index.html: ProfilePage structured data is missing');
}
for (const [slug, academic] of [
  ['the-age-of-curation', false],
  ['social-justice-through-financial-literacy', true],
  ['rhetorical-analysis-death-penalty', true],
  ['attention-bias-modification-aggression', true],
  ['self-inflicted-pain-error-correction', true],
]) {
  const label = join('writing', slug, 'index.html');
  const types = schemaTypesFor(label);
  const articleNode = schemaNodeFor(label, 'Article');
  const html = readFileSync(join(output, label), 'utf8');
  if (!types.has('Article')
    || (academic && !types.has('ScholarlyArticle'))
    || (!academic && types.has('ScholarlyArticle'))
    || !types.has('BreadcrumbList')
    || !articleNode?.headline
    || articleNode?.author?.['@id'] !== 'https://boomerrawlings.com/#person'
    || !/^\d{4}-\d{2}-\d{2}$/.test(articleNode?.datePublished ?? '')
    || articleNode?.image
    || !html.includes('<span>By <a href="/about/" rel="author">Boomer Rawlings</a></span>')
    || !html.includes('<meta property="og:type" content="article">')) {
    failures.push(`${label}: article identity, breadcrumb, byline, or Open Graph type is missing`);
  }
}
for (const slug of [
  'horizon',
  'paperfield',
  'triton-tidepool',
  'pocketllm',
  'continuity-desk',
  'research-briefing-assistant',
  'research-publishing-systems',
  'organizing-icloud-media',
  'interactive-systems',
]) {
  const label = join('work', slug, 'index.html');
  const types = schemaTypesFor(label);
  if (!types.has('CreativeWork') || !types.has('BreadcrumbList')) {
    failures.push(`${label}: CreativeWork or breadcrumb structured data is missing`);
  }
}
if (!homeHtml.includes('iCloud Media Migration and Catalog')) {
  failures.push('index.html: missing media-pipeline project title');
}
if (!mediaLibraryHtml.includes('612.9 GiB')
  || !mediaLibraryHtml.includes('31,550 files')
  || !mediaLibraryHtml.includes('27,906 images')
  || !mediaLibraryHtml.includes('3,644 videos')) {
  failures.push('media library page: verified collection scale is missing');
}
if (!mediaLibraryHtml.includes('iCloud.com download interface allows up to 1,000')
  || !mediaLibraryHtml.includes('at least 32 separate selections')
  || !mediaLibraryHtml.includes('Each stage was added in response to the problem exposed by the stage before it')
  || !mediaLibraryHtml.includes('24,653 assets into 31,528 ordered inputs')
  || !mediaLibraryHtml.includes('Multi-frame MPO files are expanded')
  || !mediaLibraryHtml.includes('Videos remain cataloged as originals')) {
  failures.push('media library page: export constraint, development sequence, or static-image preparation is missing');
}
if (!mediaLibraryHtml.includes('supervised system built to export, verify, prepare, and search 31,550 iCloud media files')
  || !mediaLibraryHtml.includes('/media/projects/organizing-icloud-media/archive-catalog-pipeline.svg')
  || !mediaLibraryHtml.includes('width="1621" height="77"')
  || !mediaLibraryHtml.includes('evidence-figure--diagram')
  || !mediaLibraryHtml.includes('Swipe to follow')
  || mediaLibraryHtml.includes('Open full-size diagram')) {
  failures.push('media library page: high-level pipeline framing or process diagram is missing');
}
const mediaProcessOffset = mediaLibraryHtml.indexOf('id="organizing-icloud-media-process-evidence"');
const mediaArticleOffset = mediaLibraryHtml.indexOf('<article');
if (mediaProcessOffset === -1
  || mediaArticleOffset === -1
  || mediaProcessOffset > mediaArticleOffset
  || !mediaLibraryHtml.includes('>How it works</h2>')
  || !mediaLibraryHtml.includes('SHA-256 identity / 31,528 prepared inputs / 225 tests')
  || !mediaLibraryHtml.includes('It binds only to <code>127.0.0.1</code>')) {
  failures.push('media library page: detailed process evidence is missing or too distant from Pip’s introduction');
}
if (!mediaLibraryHtml.includes("iCloud's web download allows 1,000 items in one selection")
  || !mediaLibraryHtml.includes('Each file receives a SHA-256 identity')
  || !mediaLibraryHtml.includes('caught four pilot results that were not reliable enough')
  || !mediaLibraryHtml.includes('stopped before making new model calls')) {
  failures.push('media library page: Pip does not clearly connect the visitor to the deeper workflow');
}
if (/every frame of every video|video-frame record|tag every photo and every video frame/i.test(mediaLibraryHtml)) {
  failures.push('media library page: unsupported full video-frame analysis claim remains');
}
if (!mediaLibraryHtml.includes('strict JSON schema')
  || !mediaLibraryHtml.includes('database transaction')
  || !mediaLibraryHtml.includes('caught four low-fidelity pilot observations')
  || !mediaLibraryHtml.includes('127.0.0.1')
  || !mediaLibraryHtml.includes('225 named tests across 16 test modules')) {
  failures.push('media library page: fail-closed analysis, local viewer, or test evidence is incomplete');
}
for (const heading of [
  'Why the iCloud export needed its own system',
  '1. Track each download',
  '2. Identify and verify every file',
  '3. Prepare separate working copies',
  '4. Check the files before analysis',
  '5. Analyze one image at a time',
  '6. Record every attempt',
  '7. Build the search index',
  '8. Keep the viewer local',
  'Testing followed the pipeline',
]) {
  if (!mediaLibraryHtml.includes(heading)) {
    failures.push(`media library page: missing chronological heading ${heading}`);
  }
}
if (/Identity before interpretation|Deterministic preparation|Analysis that can refuse to continue|Search without exposing the collection/.test(mediaLibraryHtml)) {
  failures.push('media library page: abstract placeholder headings remain');
}
if (!horizonHtml.includes('/media/projects/horizon/startup-sequence-v2.mp4')
  || !horizonHtml.includes('/media/projects/horizon/startup-poster.webp')
  || !horizonHtml.includes('/media/projects/horizon/interface-tour.mp4')
  || !horizonHtml.includes('/media/projects/horizon/interface-tour-poster.webp')
  || !horizonHtml.includes('A moment of quiet before the work begins.')
  || !horizonHtml.includes('Capture, projects, and focus share one local workspace.')) {
  failures.push('Horizon page: clean startup sequence or guided interface tour is missing');
}
if (!horizonHtml.includes('width="1920" height="1080"')) {
  failures.push('Horizon page: startup sequence is not published at 1920×1080');
}
const publishingSystemsHtml = readFileSync(
  join(output, 'work', 'research-publishing-systems', 'index.html'),
  'utf8',
);
const continuityDeskHtml = readFileSync(
  join(output, 'work', 'continuity-desk', 'index.html'),
  'utf8',
);
const briefingAssistantHtml = readFileSync(
  join(output, 'work', 'research-briefing-assistant', 'index.html'),
  'utf8',
);
if (!publishingSystemsHtml.includes('href="/work/continuity-desk/"')
  || !publishingSystemsHtml.includes('95-page packet')
  || !publishingSystemsHtml.includes('Getting Connected at Southwestern College')
  || !publishingSystemsHtml.includes('Use Canvas, Word, Files, and Teacher Messages')
  || !publishingSystemsHtml.includes('from someone opening Canvas for the first time to a researcher managing dense source material')) {
  failures.push('Research and Publishing Systems page: Continuity Desk link or the SWC technology packet is incomplete');
}
const continuityPdf = join(output, 'documents', 'continuity-desk-sample-research-project-continuity.pdf');
if (!existsSync(continuityPdf)
  || readFileSync(continuityPdf).subarray(0, 5).toString() !== '%PDF-'
  || statSync(continuityPdf).size < 20_000) {
  failures.push('Continuity Desk page: public sample PDF is missing or invalid');
}
if (continuityDeskHtml.includes('href="https://continuitydesk.io/')
  || !continuityDeskHtml.includes('href="/documents/continuity-desk-sample-research-project-continuity.pdf"')
  || !continuityDeskHtml.includes('fictional and composite')
  || !continuityDeskHtml.includes('built by Boomer Rawlings through Rawlings Consulting LLC')
  || !continuityDeskHtml.includes('Public sample dossier · 8 pages')
  || !continuityDeskHtml.includes('<iframe src="/documents/continuity-desk-sample-research-project-continuity.pdf#view=FitH"')
  || !continuityDeskHtml.includes('contentUrl":"https://boomerrawlings.com/documents/continuity-desk-sample-research-project-continuity.pdf"')) {
  failures.push('Continuity Desk page: verified framing or public PDF is missing, or a retired link remains');
}
if (!briefingAssistantHtml.includes('Work in progress')
  || !briefingAssistantHtml.includes('keeps ChatGPT and Gemini research passes separate until both are saved and hashed')
  || !briefingAssistantHtml.includes('standard-library Python validator')
  || !briefingAssistantHtml.includes('cannot decide whether a paper was interpreted correctly')
  || !briefingAssistantHtml.includes('href="https://github.com/BoomerRawlings/research-briefing-assistant"')
  || !briefingAssistantHtml.includes('creativeWorkStatus":"Work in progress"')) {
  failures.push('Research Briefing Assistant page: WIP scope, verified implementation, limits, source, or schema is missing');
}
if (!paperfieldHtml.includes('/media/projects/paperfield/research-workflow-v2.mp4')
  || !paperfieldHtml.includes('/media/projects/paperfield/research-workflow-poster.webp')
  || !paperfieldHtml.includes('A research library becomes a desk for arranging ideas and following connections.')) {
  failures.push('Paperfield page: DOI, library, search, connection, or PDF workflow is missing');
}
if (!tritonTidepoolHtml.includes('89 registered sources')
  || !tritonTidepoolHtml.includes('71 completed research records')
  || !tritonTidepoolHtml.includes('611 verified active-run artifacts')
  || !tritonTidepoolHtml.includes('A summary is not evidence')
  || !tritonTidepoolHtml.includes('page, paragraph, line, or timestamp')
  || !tritonTidepoolHtml.includes('These checks cannot prove that an interpretation is complete or correct')) {
  failures.push('Triton Tidepool page: dated scale, evidence verification, or limits are missing');
}
const tidepoolNoticeOffset = tritonTidepoolHtml.indexOf('class="entry-affiliation-notice"');
const tidepoolArticleOffset = tritonTidepoolHtml.indexOf('<article');
if (tidepoolNoticeOffset < tritonTidepoolHtml.indexOf('data-pip-guide')
  || tidepoolNoticeOffset > tidepoolArticleOffset
  || !tritonTidepoolHtml.includes('aria-label="Independence notice"')
  || !tritonTidepoolHtml.includes('Triton Tidepool is an independent project by Boomer Rawlings')
  || !tritonTidepoolHtml.includes('not affiliated with, endorsed by, sponsored by, or supported by UC San Diego, UC San Diego Athletics, or The Regents of the University of California')) {
  failures.push('Triton Tidepool page: the independence notice is missing or misplaced');
}
if (!pocketllmHtml.includes('/media/projects/pocketllm/interface-tour.mp4')
  || !pocketllmHtml.includes('/media/projects/pocketllm/interface-tour-poster.webp')
  || !pocketllmHtml.includes('width="1080" height="1440"')
  || !pocketllmHtml.includes('TXT, MD, CSV, TSV, and JSONL')
  || !pocketllmHtml.includes('.pocketkey')
  || !pocketllmHtml.includes('The originals stay put; working copies can be pseudonymized and restored locally.')
  || !pocketllmHtml.includes('not a compliance certification')) {
  failures.push('pocketLLM page: demo evidence, supported files, restoration key, or limits are missing');
}
if (!paperfieldHtml.includes('action="/work/triton-tidepool/"')
  || !tritonTidepoolHtml.includes('action="/work/pocketllm/"')
  || !pocketllmHtml.includes('action="/work/research-publishing-systems/"')
  || !publishingSystemsHtml.includes('action="/work/continuity-desk/"')
  || !continuityDeskHtml.includes('action="/work/research-briefing-assistant/"')
  || !briefingAssistantHtml.includes('action="/work/organizing-icloud-media/"')) {
  failures.push('project trail: Paperfield, Triton Tidepool, pocketLLM, publishing systems, Continuity Desk, Briefing Assistant, and media pipeline are not connected');
}
if (!smallProjectsHtml.includes('/media/projects/small-projects/the-unrendered-world.webp')) {
  failures.push('Small Projects page: The Unrendered World visual is missing');
}
if (smallProjectsHtml.includes('Axiom Maze')) {
  failures.push('Small Projects page: retired Axiom Maze name remains');
}
if (!smallProjectsHtml.includes('Cicada 3301-inspired sealed puzzle generated by AI and built to be AI-proof')
  || !smallProjectsHtml.includes('future stages remain encrypted until current proofs are solved and authenticated')) {
  failures.push('Small Projects page: The Silent Index is not explicitly described');
}
if (!horizonHtml.includes('first video shows its startup sequence')
  || !paperfieldHtml.includes('The video shows papers being grouped')
  || !pocketllmHtml.includes('This starts from a fresh launch')
  || !pocketllmHtml.includes("Oh! I'm not a touch screen!")
  || !pocketllmHtml.includes('finds their matching keys and creates restored copies')
  || !mediaLibraryHtml.includes('The originals remain read-only while supported images are prepared and analyzed')
  || !smallProjectsHtml.includes('The image comes from The Unrendered World')) {
  failures.push('project pages: Pip is not interpreting the new visual evidence');
}
if (!smallProjectsHtml.includes('action="/writing/social-justice-through-financial-literacy/"')
  || !financialLiteracyHtml.includes('action="/writing/rhetorical-analysis-death-penalty/"')
  || !deathPenaltyHtml.includes('action="/writing/attention-bias-modification-aggression/"')
  || !academicHtml.includes('action="/writing/self-inflicted-pain-error-correction/"')) {
  failures.push('guided trail: Small Projects and the academic papers are not connected in order');
}
if (homeHtml.includes('Personal Archive') || mediaLibraryHtml.includes('Personal Archive')) {
  failures.push('media library project: obsolete project name remains');
}
if (!existsSync(join(output, 'images', 'portfolio-curator.webp'))) {
  failures.push('index.html: missing portfolio curator image asset');
}
if (!homeHtml.includes('class="portfolio-curator"')) {
  failures.push('index.html: missing portfolio curator interface');
}
if (!homeHtml.includes('Start here with Pip')
  || !homeHtml.includes("Hi! I'm Pip!")
  || !homeHtml.includes('ABOUT will be our first stop')
  || !homeHtml.includes('action="/about/"')) {
  failures.push('index.html: Pip is not providing named orientation');
}
if (homeHtml.includes('6 projects and 9 pieces of writing')) {
  failures.push('index.html: Pip is still reciting inventory counts');
}
const guidedSections = ['about', 'all', 'cv', 'research', 'work', 'writing'];
for (const section of guidedSections) {
  const html = readFileSync(join(output, section, 'index.html'), 'utf8');
  if (!html.includes('curator-guide--compact') || !html.includes('Pip says') || !html.includes('data-pip-steps=')) {
    failures.push(`${section}/index.html: missing Pip’s multi-step guidance`);
  }
}
const researchHtml = readFileSync(join(output, 'research', 'index.html'), 'utf8');
const photographyHtml = readFileSync(join(output, 'photography', 'index.html'), 'utf8');
if (!researchHtml.includes('href="/work/research-briefing-assistant/"')
  || !researchHtml.includes('href="/work/triton-tidepool/"')
  || !researchHtml.includes('href="/work/research-publishing-systems/"')
  || !researchHtml.includes('<span class="project-stage">Work in progress</span>')
  || !researchHtml.includes('href="/writing/attention-bias-modification-aggression/"')
  || !researchHtml.includes('href="/writing/self-inflicted-pain-error-correction/"')) {
  failures.push('research/index.html: curated research exhibits are missing');
}
if (photographyHtml.includes('data-pip-guide') || /photography/i.test(homeHtml.match(/data-pip-steps="([^"]*)"/)?.[1] ?? '')) {
  failures.push('photography: dormant gallery is still promoted by Pip');
}
if (homeHtml.includes('ledger-index') || homeHtml.includes('<span>No.</span>')) {
  failures.push('index.html: arbitrary project numbering remains');
}
if (homeHtml.includes('href="/photography/"')) {
  failures.push('index.html: empty photography section is still advertised');
}
if (homeHtml.includes('aria-current="page"')) {
  failures.push('index.html: homepage must not mark Projects as the current page');
}
if (allWorkHtml.includes('Undated') || allWorkHtml.includes('Work without a known date')) {
  failures.push('all/index.html: missing-date language is foregrounded');
}
const allWorkRow = (href) => {
  const start = allWorkHtml.indexOf(`href="${href}"`);
  const end = start === -1 ? -1 : allWorkHtml.indexOf('</a>', start);
  return start === -1 || end === -1 ? '' : allWorkHtml.slice(start, end);
};
const datedEntries = [
  ['/work/horizon/', '2026-03', 'March 2026'],
  ['/work/paperfield/', '2026-05', 'May 2026'],
  ['/work/triton-tidepool/', '2026-08', 'August 2026'],
  ['/work/pocketllm/', '2026-08', 'August 2026'],
  ['/work/research-briefing-assistant/', '2026-08', 'August 2026'],
  ['/work/research-publishing-systems/', '2026-05', 'May 2026'],
  ['/work/organizing-icloud-media/', '2026-08', 'August 2026'],
  ['/writing/social-justice-through-financial-literacy/', '2025-05', 'May 2025'],
  ['/writing/rhetorical-analysis-death-penalty/', '2025-12', 'December 2025'],
  ['/writing/attention-bias-modification-aggression/', '2026-05', 'May 2026'],
  ['/writing/self-inflicted-pain-error-correction/', '2026-08', 'August 2026'],
  ['/writing/the-age-of-curation/', '2026-08', 'August 2026'],
];
for (const [href, datetime, label] of datedEntries) {
  if (!allWorkRow(href).includes(`datetime="${datetime}">${label}</time>`)) {
    failures.push(`all/index.html: ${href} is missing its verified month and year`);
  }
}
const personalWritingCount = (allWorkHtml.match(/>Personal writing</g) ?? []).length;
const academicWritingCount = (allWorkHtml.match(/>Academic writing</g) ?? []).length;
if (personalWritingCount !== 1 || academicWritingCount !== 4) {
  failures.push(`all/index.html: expected 1 personal and 4 academic writing labels, found ${personalWritingCount} and ${academicWritingCount}`);
}
if (!workHtml.includes('Small Projects')
  || !allWorkHtml.includes('Small Projects')
  || !mediaLibraryHtml.includes('Small Projects')) {
  failures.push('project pages: Interactive Systems was not consistently renamed Small Projects');
}
if (!workHtml.includes('href="/work/continuity-desk/"')
  || !allWorkHtml.includes('href="/work/continuity-desk/"')) {
  failures.push('Continuity Desk: dedicated project is missing from Projects or All Work');
}

const publicHtml = contentHtmlFiles.map((file) => readFileSync(file, 'utf8')).join('\n');
if (/>\s*boomerrawlings\.com\s*</i.test(publicHtml)) {
  failures.push('public pages: redundant visible domain label remains');
}
for (const oldCaption of [
  'Launching Horizon moves through its startup sequence before the local desktop workspace appears.',
  "The in-app guide moves through Horizon's core workflow",
  'One session searches across a 24-paper Library organized into six categories',
  'A fresh-launch demonstration: drag in two synthetic files',
]) {
  if (publicHtml.includes(oldCaption)) {
    failures.push(`project videos: literal old caption remains: ${oldCaption}`);
  }
}
for (const slug of [
  'a-quiet-place',
  'dear-moon',
  'false-loneliness',
  'in-focus',
  'may-4th-2026',
  'the-benefit-of-the-doubt',
  'the-sky-is-blue-and-the-trees-are-green',
  'tidal',
]) {
  if (existsSync(join(output, 'writing', slug, 'index.html'))
    || publicHtml.includes(`/writing/${slug}/`)) {
    failures.push(`personal writing: ${slug} is still published or linked onsite`);
  }
}
if (publicHtml.includes('/work/workline/') || publicHtml.includes('>Workline<')) {
  failures.push('public pages: hidden Workline project is still linked or named');
}
if (publicHtml.includes('<span class="sr-only">Pip says: </span>')) {
  failures.push('public pages: Pip’s accessible label is duplicated inside each live message');
}
const obsoletePortfolioFraming = [
  'Public Archive',
  'private archive',
  'this public archive',
  'Substack archive',
  'Selected public records',
  '<h1>Archive</h1>',
];
for (const phrase of obsoletePortfolioFraming) {
  if (publicHtml.includes(phrase)) {
    failures.push(`public pages: obsolete portfolio framing remains: ${phrase}`);
  }
}
if (publicHtml.includes('Interactive Systems')) {
  failures.push('public pages: obsolete Interactive Systems title remains');
}

const featuredWork = [
  ['/work/tss-better-booking/', 'WIP project'],
  ['/work/stars/', 'Project'],
  ['/work/scads-2026/', 'Project'],
  ['/brain/', 'Project'],
  ['/writing/data-analysis/crime-and-heat/', 'Data analysis'],
  ['/writing/data-analysis/campus-safety/', 'Data analysis'],
  ['/work/horizon/', 'Project'],
  ['/work/paperfield/', 'Project'],
  ['/work/pocketllm/', 'Project'],
  ['/work/organizing-icloud-media/', 'Project'],
];
const homeLedger = homeHtml.match(/<ul\b[^>]*class="ledger-list"[^>]*>([\s\S]*?)<\/ul>/)?.[1] ?? '';
const featuredRows = [...homeLedger.matchAll(/<li\b[^>]*>\s*<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>\s*<\/li>/g)];
if (featuredRows.length !== featuredWork.length || !homeHtml.includes('>Selected work</h2>')) {
  failures.push(`index.html: selected work must contain exactly ${featuredWork.length} highlights`);
}
featuredWork.forEach(([href, type], index) => {
  const row = featuredRows[index];
  if (row?.[1] !== href || !row?.[2].includes(`<span class="ledger-type">${type}</span>`)) {
    failures.push(`index.html: selected highlight ${href} has the wrong order, destination, or type`);
  }
});
for (const slug of ['research-briefing-assistant', 'research-publishing-systems', 'triton-tidepool']) {
  const href = `/work/${slug}/`;
  if (homeLedger.includes(`href="${href}"`)
    || !workHtml.includes(`href="${href}"`)
    || !allWorkHtml.includes(`href="${href}"`)
    || !existsSync(join(output, 'work', slug, 'index.html'))) {
    failures.push(`${slug}: removed homepage highlight must remain published in Projects and All Work`);
  }
}
if (homeHtml.includes('href="/work/interactive-systems/"')) {
  failures.push('index.html: interactive experiments should remain off the homepage');
}
if (!workHtml.includes('href="/work/interactive-systems/"')) {
  failures.push('work/index.html: consolidated interactive project is missing');
}
if (homeHtml.includes('ledger-status') || homeHtml.includes('(public)')) {
  failures.push('index.html: redundant project-status language remains');
}
if (!workHtml.includes('href="/work/research-briefing-assistant/"')
  || !workHtml.includes('<span class="project-stage">Work in progress</span>')
  || !allWorkHtml.includes('href="/work/research-briefing-assistant/"')
  || !allWorkRow('/work/research-briefing-assistant/').includes('>WIP project</span>')) {
  failures.push('Research Briefing Assistant: WIP project is not prominent across project indexes');
}
if (!aboutHtml.includes('2026 Student of Distinction Award')
  || !aboutHtml.includes('President’s List four times')) {
  failures.push('about/index.html: missing 2026 Student of Distinction recognition');
}
if (!aboutHtml.includes('href="/cv/"') || !aboutHtml.includes('View academics')) {
  failures.push('about/index.html: Academics page is not linked');
}
if (!aboutHtml.includes('Coffee &amp; conversation')
  || !aboutHtml.includes('href="https://www.buymeacoffee.com/BoomerRawlings"')
  || !aboutHtml.includes('href="mailto:boomerrawlings@gmail.com"')) {
  failures.push('about/index.html: warm support and contact invitation is missing');
}
if (!aboutHtml.includes('src="/images/boomer-rawlings-headshot.webp"')
  || !aboutHtml.includes('alt="Boomer Rawlings smiling outdoors."')
  || aboutHtml.includes('src="/images/boomer-rawlings-about.webp"')) {
  failures.push('about/index.html: approved headshot is missing, mislabeled, or replaced by the full-body portrait');
}
const photographyMain = photographyHtml.slice(
  photographyHtml.indexOf('<main'),
  photographyHtml.indexOf('</main>'),
);
if (photographyMain.includes('boomer-rawlings-headshot')
  || photographyMain.includes('boomer-rawlings-about')) {
  failures.push('photography/index.html: biographical portraits were incorrectly treated as photography work');
}
if (!aboutHtml.includes('completed Southwestern College’s Psychology for Transfer (AA-T) degree with honors in Spring 2026')) {
  failures.push('about/index.html: completed degree and honors status are unclear');
}
if (!cvHtml.includes('Four-time honoree for 4.0 semester academic performance')) {
  failures.push('cv/index.html: missing four-time President’s List recognition');
}
const cvDownload = join(output, 'documents', 'boomer-rawlings-cv.pdf');
if (!cvHtml.includes('Ronald E. McNair Scholar')
  || !cvHtml.includes('Psychology Honors Program')
  || !cvHtml.includes('href="/documents/boomer-rawlings-cv.pdf"')
  || !existsSync(cvDownload) || readFileSync(cvDownload).toString('ascii', 0, 5) !== '%PDF-') {
  failures.push('cv/index.html: UC San Diego recognition or the downloadable CV is missing');
}
if (!cvHtml.includes('Psychology for Transfer (AA-T)')
  || !cvHtml.includes('Degree completed with honors in one year')
  || !cvHtml.includes('Spring 2026')
  || !cvHtml.includes('four separate semesters, making the President\'s List each time')
  || !cvHtml.includes('Fall 2026-2028 · Experimental Psychology B.S.')
  || !cvHtml.includes('University of California, San Diego')
  || !cvHtml.includes('Current psychology transfer student focused on cognition and behavioral research')
  || !cvHtml.includes('He is pursuing an Experimental Psychology B.S. at UC San Diego')
  || cvHtml.includes('He will pursue')
  || cvHtml.includes('Incoming psychology transfer')
  || !cvHtml.includes('href="mailto:llrawlings@ucsd.edu"')
  || !cvHtml.includes('src="/images/boomer-rawlings-headshot.webp"')
  || !cvHtml.includes('Introduction to Psychological Research')
  || !cvHtml.includes('Data Analysis in Psychology and Sociology')
  || !cvHtml.includes('Introduction to Programming Logic and Design Using Python')
  || !cvHtml.includes('href="/writing/self-inflicted-pain-error-correction/"')
  || !cvHtml.includes('August 2026 · Independent research proposal')) {
  failures.push('cv/index.html: selected academic experience is incomplete');
}
if (!cvHtml.includes('Selected completed coursework · SPRING 2025 - SPRING 2026')
  || !cvHtml.includes('institution-southwestern-college')) {
  failures.push('cv/index.html: coursework is not clearly grouped under Southwestern College');
}
if (cvHtml.includes('2025–present') || cvHtml.includes('Academic CV')) {
  failures.push('cv/index.html: obsolete enrollment status or CV label remains');
}
if (!cvHtml.includes('The study was not conducted')
  || !cvHtml.includes('Research and Publishing Systems')) {
  failures.push('cv/index.html: selected academic work is incomplete or overstates the research proposal');
}
if (cvHtml.includes('TOTAL 16.00')) {
  failures.push('cv/index.html: transcript detail was published instead of a selected academic profile');
}
if (!publicHtml.includes('href="mailto:boomerrawlings@gmail.com"')
  || !publicHtml.includes('aria-label="Email Boomer Rawlings"')
  || !publicHtml.includes('class="footer-email"')
  || !publicHtml.includes('>Email</span>')
  || publicHtml.includes('>boomerrawlings@gmail.com</a>')
  || publicHtml.includes('boomer@boomerrawlings.com')) {
  failures.push('public pages: contact details are stale or incomplete');
}
if (!publicHtml.includes('aria-label="Professional profiles"')
  || !publicHtml.includes('href="https://www.linkedin.com/in/boomerrawlings/"')
  || !publicHtml.includes('href="https://github.com/BoomerRawlings"')
  || !publicHtml.includes('href="https://orcid.org/0009-0000-5843-5750"')
  || !publicHtml.includes('>LinkedIn</span>')
  || !publicHtml.includes('>GitHub</span>')
  || !publicHtml.includes('>ORCID</span>')) {
  failures.push('public pages: LinkedIn, GitHub, or ORCID footer links and icons are missing');
}

const primaryNav = homeHtml.slice(
  homeHtml.indexOf('<nav aria-label="Primary navigation">'),
  homeHtml.indexOf('</nav>', homeHtml.indexOf('<nav aria-label="Primary navigation">')),
);
let previousNavOffset = -1;
for (const [label, href] of [
  ['Academics', '/cv/'],
  ['Writing', '/writing/'],
  ['Projects', '/work/'],
  ['About', '/about/'],
  ['All Work', '/all/'],
]) {
  const navOffset = primaryNav.indexOf(`href="${href}"`);
  if (navOffset <= previousNavOffset || !primaryNav.slice(navOffset, navOffset + 180).includes(label)) {
    failures.push(`primary navigation: ${label} is missing or out of order`);
  }
  previousNavOffset = navOffset;
}
if ((primaryNav.match(/class="nav-label" data-nav-label=/g) ?? []).length !== 5) {
  failures.push('primary navigation: signal-ready labels are incomplete');
}

const homeContents = homeHtml.slice(
  homeHtml.indexOf('<section class="contents"'),
  homeHtml.indexOf('</section>', homeHtml.indexOf('<section class="contents"')),
);
let previousContentsOffset = -1;
for (const [label, href] of [
  ['Academics', '/cv/'],
  ['Writing', '/writing/'],
  ['Projects', '/work/'],
  ['All Work', '/all/'],
]) {
  const contentsOffset = homeContents.indexOf(`href="${href}"`);
  if (contentsOffset <= previousContentsOffset
    || !homeContents.slice(contentsOffset, contentsOffset + 220).includes(label)) {
    failures.push(`home contents: ${label} is missing or out of order`);
  }
  previousContentsOffset = contentsOffset;
}
if (homeContents.includes('href="/research/"')
  || homeContents.includes('href="/about/"')
  || !homeContents.includes('>Overview</span>')
  || !homeContents.includes('aria-label="13 published projects"')) {
  failures.push('home contents: section overview is stale or project count is missing');
}
const homeGuideOffset = homeHtml.indexOf('data-pip-guide');
const homeContentsOffset = homeHtml.indexOf('<section class="contents"');
if (homeGuideOffset === -1 || homeContentsOffset === -1 || homeGuideOffset > homeContentsOffset) {
  failures.push('home contents: Pip is not positioned above the Contents overview line');
}
const portfolioMapStart = homeHtml.indexOf('<div class="portfolio-map" data-portfolio-map aria-hidden="true">');
const portfolioMapEnd = homeHtml.indexOf('</div>', portfolioMapStart);
const portfolioMapHtml = portfolioMapStart === -1 || portfolioMapEnd === -1
  ? ''
  : homeHtml.slice(portfolioMapStart, portfolioMapEnd);
const homeIdentity = homeHtml.match(/<header\b[^>]*class="home-identity"[^>]*>([\s\S]*?)<\/header>/)?.[1] ?? '';
if (!/<h1\b[^>]*>Boomer Rawlings<\/h1>/.test(homeIdentity)
  || homeIdentity.includes('sr-only')
  || !homeIdentity.includes('psychology, research, software, and academic writing')
  || !homeIdentity.includes('href="/about/"')
  || !homeIdentity.includes('href="/cv/"')) {
  failures.push('home identity: visible name, biography, or profile links are missing');
}
if (!portfolioMapHtml.includes('class="portfolio-map__graphic"')
  || !portfolioMapHtml.includes('aria-hidden="true" focusable="false"')
  || !portfolioMapHtml.includes('class="portfolio-map__pip"')
  || !portfolioMapHtml.includes('class="portfolio-curator"')
  || (homeHtml.match(/class="portfolio-curator"/g) ?? []).length !== 1) {
  failures.push('home map: Pip is not the single hidden visual center of the portfolio map');
}
for (const mapKey of ['academics', 'writing', 'projects', 'all-work']) {
  if ((homeContents.match(new RegExp(`data-map-target="${mapKey}"`, 'g')) ?? []).length !== 1
    || (portfolioMapHtml.match(new RegExp(`data-map-node="${mapKey}"`, 'g')) ?? []).length !== 1
    || (portfolioMapHtml.match(new RegExp(`data-map-branch="${mapKey}"`, 'g')) ?? []).length !== 2) {
    failures.push(`home map: ${mapKey} target, node, or branch is missing`);
  }
}

const workPagePaths = [
  'horizon',
  'paperfield',
  'triton-tidepool',
  'pocketllm',
  'continuity-desk',
  'research-briefing-assistant',
  'research-publishing-systems',
  'organizing-icloud-media',
  'interactive-systems',
];
const workPages = workPagePaths.map((slug) =>
  readFileSync(join(output, 'work', slug, 'index.html'), 'utf8')
);
const discouragedProgressCopy = /Further documentation|intentionally provisional|incomplete|in progress|pending approval/i;
for (const [index, html] of workPages.entries()) {
  if (!html.includes('<span>By <a href="/about/" rel="author">Boomer Rawlings</a></span>')) {
    failures.push(`work/${workPagePaths[index]}/: visible creator byline is missing`);
  }
  if (workPagePaths[index] !== 'research-briefing-assistant' && discouragedProgressCopy.test(html)) {
    failures.push(`work/${workPagePaths[index]}/: progress-report language remains`);
  }
}
if (workPages.some((html) => html.includes('HorizonOS'))) {
  failures.push('work pages: obsolete HorizonOS name remains');
}
if (workPages.some((html) => !html.includes('curator-guide--compact') || !html.includes('Pip says'))) {
  failures.push('work pages: one or more entries are missing Pip’s authored context');
}

let terminalGuideCount = 0;
for (const file of contentHtmlFiles) {
  const html = readFileSync(file, 'utf8');
  const label = relative(output, file);
  // Research publications intentionally omit the portfolio character and dialogue.
  if (label.startsWith(`writing${process.platform === 'win32' ? '\\' : '/'}data-analysis${process.platform === 'win32' ? '\\' : '/'}`)) {
    if (html.includes('data-pip-guide')) failures.push(`${label}: research pages must omit character dialogue`);
    continue;
  }
  const isTerminalGuide = html.includes('data-pip-terminal="true"');
  const pipCount = (
    html.match(/class="[^"]*\bportfolio-curator\b[^"]*"/g) ?? []
  ).length;
  if (!html.includes('data-pip-guide')) failures.push(`${label}: missing Pip guide`);
  if (!/<div\b[^>]*\bclass="curator-copy"[^>]*\bdata-nosnippet(?:\s|=|>)/.test(html)) {
    failures.push(`${label}: Pip tour copy is not excluded from search snippets`);
  }
  if (pipCount !== 1) failures.push(`${label}: expected exactly one Pip, found ${pipCount}`);
  if (label === 'index.html' && !html.includes('curator-guide--home')) {
    failures.push('index.html: missing home Pip');
  }
  if (label !== 'index.html' && !html.includes('curator-guide--compact')) {
    failures.push(`${label}: missing compact Pip`);
  }
  if (!html.includes('data-pip-progress')
    || !html.includes('data-pip-sound')
    || !html.includes('data-pip-back')) {
    failures.push(`${label}: missing Pip progress, sound, or Back control`);
  }
  if (html.indexOf('data-pip-back') < html.indexOf('data-pip-progress')) {
    failures.push(`${label}: Pip Back control is not presented beneath progress`);
  }
  if (isTerminalGuide) {
    terminalGuideCount += 1;
    if (html.includes('data-pip-destination=')) {
      failures.push(`${label}: terminal Pip guide still exposes a next destination`);
    }
  } else if (!html.includes('data-pip-destination=')) {
    failures.push(`${label}: nonterminal Pip guide is missing its destination`);
  }
  if (!html.includes('<script type="module" src="/scripts/pip.js"></script>')) {
    failures.push(`${label}: Pip interaction script is not same-origin and external`);
  }
}
if (terminalGuideCount !== 1) {
  failures.push(`Pip guide: expected one terminal page, found ${terminalGuideCount}`);
}

const pipScriptPath = join(output, 'scripts', 'pip.js');
if (!existsSync(pipScriptPath)) {
  failures.push('Pip interaction script is missing from the build');
} else {
  const pipScript = readFileSync(pipScriptPath, 'utf8');
  for (const behavior of ['AudioContext', 'sessionStorage', 'localStorage', 'pageshow', 'is-speaking']) {
    if (!pipScript.includes(behavior)) failures.push(`Pip interaction script: missing ${behavior}`);
  }
  if (!pipScript.includes('step = 0') || pipScript.includes('writeStorage(window.sessionStorage, stepKey')) {
    failures.push('Pip interaction script: completed dialogue state can remain stuck across visits');
  }
  if (!pipScript.includes('pointerenter') || !pipScript.includes('is-smiling') || !pipScript.includes('is-smile-leaving')) {
    failures.push('Pip interaction script: hover expression does not animate in and out');
  }
  if (!pipScript.includes("backButton.addEventListener('click'")
    || !pipScript.includes('step -= 1')
    || !pipScript.includes('step -= 1;\n    updateStep();\n    animatePip(guide)')
    || !pipScript.includes('backButton.hidden = step === 0')) {
    failures.push('Pip interaction script: Back does not restore the preceding note and speech state');
  }
  if (!pipScript.includes("form.addEventListener('submit'")
    || !pipScript.includes('step += 1;\n      updateStep();\n      animatePip(guide)')) {
    failures.push('Pip interaction script: Next does not advance the note with a speaking response');
  }
  if (!pipScript.includes("window.addEventListener('pageshow', () =>")
    || pipScript.includes('pipNavigating') || pipScript.includes('window.location.assign')
    || pipScript.includes("querySelectorAll('a[href]')")) {
    failures.push('Pip interaction script: ordinary links and final tour submissions must keep immediate native navigation');
  }
  if (!pipScript.includes('submitButton.disabled = isTerminal && atLastStep')
    || !pipScript.includes("nextLabel.textContent = 'Tour complete'")
    || !pipScript.includes('nextSignal.hidden = isTerminal && atLastStep')
    || !pipScript.includes('if (isTerminal) {')) {
    failures.push('Pip interaction script: terminal tour state is not visibly complete and disabled');
  }
}

const builtCss = files
  .filter((file) => extname(file) === '.css')
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n');
if (!builtCss.includes('view-transition-name:pip-curator')) {
  failures.push('Pip does not persist visually between guided pages');
}
if (!builtCss.includes('pip-transfer-settle')
  || !builtCss.includes('view-transition-group(pip-curator)')
  || !builtCss.includes('view-transition-image-pair(pip-curator)')
  || !builtCss.includes('view-transition-old(pip-curator)')
  || !builtCss.includes('view-transition-new(pip-curator)')) {
  failures.push('Pip is missing its short native cross-page handoff');
}
if (!builtCss.includes('portfolio-content-out')
  || !builtCss.includes('portfolio-content-in')
  || !builtCss.includes('view-transition-name:portfolio-content')
  || !/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{\s*@view-transition\s*\{\s*navigation:\s*none/.test(homeHtml)) {
  failures.push('Portfolio pages are missing content continuity or reduced-motion native opt-out');
}
if (!builtCss.includes('pip-feature-idle')
  || !builtCss.includes('pip-feature-talk')
  || !builtCss.includes('pip-ambient-slice')
  || !builtCss.includes('pip-cheer-response-slice')
  || !builtCss.includes('.curator-guide .portfolio-curator:before')) {
  failures.push('Pip is missing the shared cheerful cyan/yellow feature response');
}
if (!builtCss.includes('pip-hover-smile-in')
  || !builtCss.includes('pip-hover-smile-out')
  || !builtCss.includes('pip-hover-feature-glitch')) {
  failures.push('Pip is missing the fine-pointer hover smile');
}
if (!builtCss.includes('.evidence-figure--diagram .evidence-media')
  || !builtCss.includes('overscroll-behavior-inline:contain')
  || !builtCss.includes('width:80rem')
  || !builtCss.includes('.evidence-figure--diagram .evidence-pan-hint')
  || !builtCss.includes('.evidence-figure--diagram .evidence-caption>span:last-child')) {
  failures.push('Full-size diagrams are not readable through a contained mobile pan surface');
}
if (!builtCss.includes('@media (prefers-reduced-motion:reduce)') && !builtCss.includes('@media(prefers-reduced-motion:reduce)')) {
  failures.push('Pip motion does not respect reduced-motion preferences');
}
if (!builtCss.includes('.curator-guide .portfolio-curator:before,.curator-guide .portfolio-curator:after{opacity:0!important;transform:none!important}')) {
  failures.push('Pip feature layers remain visible when reduced motion is requested');
}
if (builtCss.includes('.signal-rail') || publicHtml.includes('data-signal-rail')) {
  failures.push('Signal rail: obsolete full-width signal treatment remains');
}
if (!builtCss.includes('pip-signal-breathe')
  || !builtCss.includes('pip-signal-speak')
  || !builtCss.includes('.pip-signal--next')) {
  failures.push('Pip signal: localized ambient and speaking treatments are missing');
}
if (!builtCss.includes('grid-template-columns:1.875rem auto 1.875rem')
  || !builtCss.includes('.curator-next [data-pip-next-label]')) {
  failures.push('Pip Next: label is not centered independently of its decorative signal');
}
if (!builtCss.includes('portfolio-map-flow')
  || !builtCss.includes('portfolio-map-pip-ring')
  || !builtCss.includes('.portfolio-map__pip')
  || !builtCss.includes('.portfolio-map__node[data-map-node=academics]')) {
  failures.push('Home map: Pip-centered ambient or Contents highlight behavior is missing');
}
if (!builtCss.includes('pip-map-signal-split')) {
  failures.push('Home map: Pip signal split is missing');
}
for (const reaction of ['academics', 'writing', 'projects', 'all-work']) {
  if (!builtCss.includes(`pip-map-react-${reaction}`)) {
    failures.push(`Home map: Pip's ${reaction} facial reaction is missing`);
  }
}
for (const file of contentHtmlFiles) {
  const html = readFileSync(file, 'utf8');
  const label = relative(output, file);
  const pipSignalCount = (html.match(/data-pip-signal=/g) ?? []).length;
  if (!label.startsWith(`writing${process.platform === 'win32' ? '\\' : '/'}data-analysis${process.platform === 'win32' ? '\\' : '/'}`) && (pipSignalCount !== 1
    || !html.includes('data-pip-signal="next" aria-hidden="true"')
    || html.includes('data-pip-arrow'))) {
    failures.push(`${label}: expected one hidden Pip signal inside Next, found ${pipSignalCount}`);
  }
  if (!html.includes('data-wordmark="Boomer Rawlings" aria-hidden="true"')) {
    failures.push(`${label}: shared glitch wordmark is missing or exposed to assistive technology`);
  }
  for (const [navLabel, href] of [
    ['Academics', '/cv/'],
    ['Writing', '/writing/'],
    ['Projects', '/work/'],
    ['About', '/about/'],
    ['All Work', '/all/'],
  ]) {
    if (!html.includes(`href="${href}" aria-label="${navLabel}"`)
      || !html.includes(`data-nav-label="${navLabel}" aria-hidden="true"`)) {
      failures.push(`${label}: ${navLabel} glitch label is missing or not accessibly named`);
    }
  }
}
if (!homeHtml.includes('data-wordmark="Boomer Rawlings"')
  || !builtCss.includes('wordmark-glitch-body')
  || !builtCss.includes('wordmark-glitch-upper')
  || !builtCss.includes('wordmark-glitch-lower')
  || !builtCss.includes('portfolio-wordmark')
  || !builtCss.includes('nav-glitch-body')
  || !builtCss.includes('nav-glitch-upper')
  || !builtCss.includes('nav-glitch-lower')
  || !builtCss.includes('content:attr(data-wordmark)')) {
  failures.push('Header signal: wordmark continuity or left-to-right navigation glitch is missing');
}
if (!builtCss.includes('pip-curator-breathe') || !builtCss.includes('pip-panel-breathe')) {
  failures.push('Pip and the guide panel are missing their shared low-motion breathing treatment');
}

const cnamePath = join(output, 'CNAME');
if (!existsSync(cnamePath) || readFileSync(cnamePath, 'utf8').trim() !== 'boomerrawlings.com') {
  failures.push('GitHub Pages custom-domain marker is missing or incorrect');
}

const pagesWorkflow = readFileSync(join('.github', 'workflows', 'deploy-pages.yml'), 'utf8');
for (const required of ['actions/upload-pages-artifact@7b1f4a764d45c48632c6b24a0339c27f5614fb0b', '          npm ci\n          npm test', 'actions/deploy-pages@cd2ce8fcbc39b97be8ca5fce6e763baed58fa128', 'pages: write', 'id-token: write']) {
  if (!pagesWorkflow.includes(required)) failures.push(`GitHub Pages workflow: missing ${required}`);
}

if (failures.length) throw new Error(failures.join('\n'));
console.log(`Verified ${contentHtmlFiles.length} portfolio pages, ${standaloneHtmlFiles.length} standalone public demo, ${unlistedHtmlFiles.length} unlisted pages, and ${redirectTargets.size} redirects: metadata, local links, and workflow kit pass.`);
