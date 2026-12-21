(() => {
"use strict";
const $ = id => document.getElementById(id), fields = ['base','category','outcome'];
let file = null, generation = 0;
const str = x => typeof x === 'string';
const safeUrl = value => {
  try {const u = new URL(value); return u.origin === 'https://habeasdockets.org' && /^\/dockets\/docket\/\d+\/$/.test(u.pathname) && !u.username && !u.password && !u.search && !u.hash ? u.href : null;} catch {return null;}
};
const canRead = d => d && d.format === 'cbs8-docket-review-v1' && Array.isArray(d.cases)
  && d.cases.length > 0 && d.cases.length <= 1000 && new Set(d.cases.map(r=>r?.id)).size === d.cases.length
  && d.cases.every(r => r && str(r.id) && /^\d:\d{2}-cv-\d{5}$/.test(r.id) && str(r.filed) && typeof r.petitionFolder === 'boolean' && safeUrl(r.source)
    && (r.ecf === undefined || (Number.isInteger(r.ecf) && r.ecf > 0 && ['encounterDate','base','category','platform','encounter','encounterRef','orderDate','outcome','order','release','government','next'].every(k=>str(r[k])))));
const add = (parent, tag, text, className) => {
  const el = document.createElement(tag); if (text) el.textContent=text;
  if (className) el.className=className; parent.append(el); return el;
};
function resetOptions() {
  const captions={base:'Any base',category:'Any category',outcome:'Any action'};
  for (const key of fields) {
    const sel=$(key); sel.replaceChildren(new Option(captions[key],''));
    for (const v of [...new Set((file?.cases ?? []).map(r => r[key]).filter(Boolean))].sort()) sel.add(new Option(v,v));
  }
}
function row(parent,r) {
  const body=add(parent,'details'), title=add(body,'summary'); add(title,'strong',r.id);
  for(const v of (r.ecf ? [r.base,r.category,r.outcome] : ['Not reviewed yet'])) add(title,'span',v,'tag');
  const dl=add(body,'dl');
  const pair=(label,value)=>{ add(dl,'dt',label); add(dl,'dd',value||'Not coded'); };
  pair('Filed',r.filed); pair('Archive subset',r.petitionFolder?'Listed in with-petitions folder':'Not listed in with-petitions folder');
  if(r.ecf) {
    pair('Reported encounter date',r.encounterDate);
    pair('Reported circumstances', (r.platform ? r.platform + ' · ' : '') + r.encounter);
    pair('Encounter source',r.encounterRef);
    pair('Government account / basis',r.government);
    pair('Court action',r.order);
    pair('Decision source',r.orderDate+' · ECF '+r.ecf+' · order');
    pair('Actual release',r.release);
    pair('Verify next',r.next);
  }
  const source=add(body,'a','Open source docket ↗'); source.href=safeUrl(r.source);
  source.target='_blank'; source.rel='noopener noreferrer';
}
function render(){
  if(!file)return;
  const q=$('search').value.trim().toLowerCase(), rv=$('reviewed').value;
  const result=file.cases.filter(r => (!rv || (rv==='yes')===Boolean(r.ecf)) && fields.every(k=>!$(k).value||r[k]===$(k).value)
    && (!q||Object.values(r).join(' ').toLowerCase().includes(q)));
  $('count').textContent=result.length+' of '+file.cases.length+' dockets match';
  $('list').replaceChildren();
  if(!result.length)add($('list'),'p','No cases match these filters.','muted');
  const fragment=document.createDocumentFragment(); result.forEach(r=>row(fragment,r)); $('list').append(fragment);
}
function unload(){
  file=null; $('file').value=''; $('search').value=''; $('reviewed').value='';
  $('review').hidden=$('methods').hidden=$('clear').hidden=true;
  for (const id of ['list','leads']) $(id).replaceChildren();
  for (const id of ['count','coverage']) $(id).textContent='';
  resetOptions();
}
$('file').addEventListener('change',async()=>{
  const ticket=++generation, item=$('file').files[0]; if(!item)return;
  try {
    if(item.size>2_000_000)throw Error();
    const data=JSON.parse(await item.text()); if(ticket!==generation)return;
    if(!canRead(data))throw Error();
    file=data; $('search').value=''; $('reviewed').value=''; resetOptions();
    const reviewed=file.cases.filter(r=>r.ecf), petition=file.cases.filter(r=>r.petitionFolder);
    $('coverage').textContent=file.cases.length+' distinct dockets · '+petition.length+' listed in petition subset · '+reviewed.length+' manually reviewed in this pilot';
    $('leads').replaceChildren();
    const leadCopy=[
      ['3:26-cv-04668','Resolve conflicting base names'],
      ['3:26-cv-00122','Check two case files for the same encounter'],
      ['3:26-cv-01390','Reconcile the gate date and confirm any bond hearing']
    ];
    for(const [id,label] of leadCopy){const r=reviewed.find(x=>x.id===id);if(r)add($('leads'),'li',label+': '+r.id+' · '+r.next);}
    $('review').hidden=$('methods').hidden=$('clear').hidden=false;
    $('status').textContent='Index loaded locally.'; render();
  }catch{if(ticket===generation){unload();$('status').textContent='Could not open this file. Choose the CBS8 case-index JSON from your handoff.';}}
});
$('clear').addEventListener('click',()=>{generation++;unload();$('status').textContent='Index unloaded.';});
$('search').addEventListener('input',render);
for(const k of ['reviewed',...fields])$(k).addEventListener('change',render);
})();