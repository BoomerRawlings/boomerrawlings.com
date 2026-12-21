(() => {
"use strict";
const $ = id => document.getElementById(id), fields = ['base','category','outcome'];
let file = null;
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
  $('count').textContent=result.length+(result.length===1?' case shown':' cases shown');
  $('list').replaceChildren();
  if(!result.length)add($('list'),'p','No cases match these filters.','muted');
  const fragment=document.createDocumentFragment(); result.forEach(r=>row(fragment,r)); $('list').append(fragment);
}
function showIndex(data){
    if(!canRead(data))throw Error();
    file=data; resetOptions();
    const reviewed=file.cases.filter(r=>r.ecf);
    $('coverage').textContent=reviewed.length+' reviewed · '+file.cases.length+' dockets in the supplied archive';
    $('reviewed').options[0].textContent=reviewed.length+' reviewed cases';
    $('reviewed').options[1].textContent='All '+file.cases.length+' dockets';
    $('reviewed').value='yes';
    const leadCopy=[
      ['3:26-cv-04668','Resolve conflicting base names'],
      ['3:26-cv-00122','Check two case files for the same encounter'],
      ['3:26-cv-01390','Reconcile the gate date and confirm any bond hearing']
    ];
    for(const [id,label] of leadCopy){const r=reviewed.find(x=>x.id===id);if(r)add($('leads'),'li',label+': '+r.id+' · '+r.next);}
    $('gate').hidden=true; $('review').hidden=$('methods').hidden=false; render();
}
const decode = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')), c=>c.charCodeAt(0));
async function openIndex(){
  try {
    const access=new URLSearchParams(location.hash.slice(1)).get('access');
    if(!access || !/^[A-Za-z0-9_-]{43}$/.test(access)) throw Error();
    const packet=globalThis.CBS8_PACKET;
    const key=await crypto.subtle.importKey('raw',decode(access),'AES-GCM',false,['decrypt']);
    const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(packet.iv)},key,decode(packet.body));
    showIndex(JSON.parse(new TextDecoder().decode(data)));
  } catch { $('status').textContent='Open the full private link you received to view the case index.'; }
}
openIndex();
$('search').addEventListener('input',render);
for(const k of ['reviewed',...fields])$(k).addEventListener('change',render);
})();