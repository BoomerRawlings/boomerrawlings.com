(() => {
"use strict";
const $=id=>document.getElementById(id), keys=['locationGroup','category','outcome'];
let data,limit=24;
const safeUrl=v=>{try{const u=new URL(v);return u.origin==='https://habeasdockets.org'&&/^\/dockets\/docket\/\d+\/$/.test(u.pathname)&&!u.username&&!u.password&&!u.search&&!u.hash?u.href:null;}catch{return null;}};
const ok=d=>d?.format==='cbs8-docket-review-v2'&&Array.isArray(d.cases)&&d.cases.length===141&&new Set(d.cases.map(r=>r.id)).size===141&&d.cases.every(r=>r.reviewed&&/^\d:\d{2}-cv-\d{5}$/.test(r.id)&&safeUrl(r.source)&&typeof r.outcome==='string'&&typeof r.encounter==='string');
function add(parent,tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;parent.append(e);return e;}
function line(parent,label,text){if(!text)return;const p=add(parent,'p');add(p,'strong',label+' ');add(p,'span',text);}
function highlight(r){
 if(r.base==='Conflicting sources'||/date (?:conflict|not reconciled)|accounts disagree/i.test(r.encounter||''))return ['Conflicting accounts','conflict'];
 if(r.related?.length)return ['Related filings','related'];
 if(r.releaseConfirmed)return ['Release confirmed','release'];
 if(r.outcome==='Outcome unverified')return ['Order not verified','gap'];
 if(r.findingRef)return ['Court finding','finding'];
 if(r.followUp)return ['Verify location','gap'];
 return null;
}
function card(parent,r){
 const d=add(parent,'details','','case'),s=add(d,'summary'),l=add(s,'div');
 add(l,'div',r.base||'Base unverified','case-title');
 add(l,'div',[r.id,r.category==='Unclear'?'':r.category,r.platform].filter(Boolean).join(' · '),'case-meta');
 const side=add(s,'div','','right');add(side,'span',r.outcome,'pill');
 const flag=highlight(r);if(flag)add(l,'span',flag[0],'flag '+flag[1]);
 const b=add(d,'div','','case-body');
 line(b,'Reported encounter',r.encounter);
 line(b,'Court action',r.order);
 if(r.releaseConfirmed)line(b,'Release confirmed',r.release);
 const source=add(b,'a','Open source docket ↗','source');source.href=safeUrl(r.source);source.target='_blank';source.rel='noopener noreferrer';
 const ex=add(b,'details');add(ex,'summary','Evidence & follow-up');
 line(ex,'Encounter source',r.encounterRef);
 line(ex,'Decision source',r.ecf?'ECF '+r.ecf+(r.orderDate?' · '+r.orderDate:''):'No dispositive entry verified in the supplied record.');
 if(r.findingRef)line(ex,'Detention-related finding',r.findingRef);
 if(r.government&&!/^not coded|not separately coded|not established|not available/i.test(r.government))line(ex,'Government account',r.government);
 if(!r.releaseConfirmed)line(ex,'Actual release',r.release);
 if(r.next&&!/^none\.?$/i.test(r.next))line(ex,'Next check',r.next);
 for(const x of r.related??[])line(ex,'Related dockets',x.cases.join(', ')+' · '+x.note);
}
function draw(){
 const view=$('view').value,q=$('search').value.trim().toLowerCase(), rows=data.cases.filter(r=>{
  if(view==='follow'&&!r.followUp||view==='finding'&&!r.findingRef||view==='confirmed'&&!r.releaseConfirmed)return false;
  if(!keys.every(k=>!$(k).value||r[k]===$(k).value))return false;
  return !q||[r.id,r.base,r.locationGroup,r.category,r.platform,r.outcome,r.encounter,r.order].join(' ').toLowerCase().includes(q);
 });
 $('count').textContent=rows.length+' '+(rows.length===1?'case':'cases')+(rows.length>limit?' · showing '+limit:'');
 const list=$('list');list.replaceChildren();if(!rows.length)add(list,'p','No cases match. Clear a filter or try a different search.','zero');
 const frag=document.createDocumentFragment();rows.slice(0,limit).forEach(r=>card(frag,r));list.append(frag);$('more').hidden=rows.length<=limit;
}
function pick(view,outcome){
 $('view').value=view;$('search').value='';for(const k of keys)$(k).value='';
 if(outcome) $('outcome').value=outcome;
 limit=24;draw();$('cases-title').scrollIntoView({block:'nearest'});
}
function start(d){
 if(!ok(d))throw Error();data=d;
 const rows=d.cases, u=rows.filter(r=>r.outcome==='Outcome unverified').length;
 for(const k of keys){
  const select=$(k);select.append(new Option(k==='locationGroup'?'Any base':k==='category'?'Any encounter':'Any court action',''));
  for(const val of [...new Set(rows.map(r=>r[k]).filter(Boolean))].sort())select.append(new Option(val,val));
 }
 for(const [value,label,view,outcome] of [
  [rows.length,'Dockets reviewed','all',''],
  [rows.filter(r=>r.outcome==='Release ordered').length,'Release ordered','all','Release ordered'],
  [rows.filter(r=>r.outcome==='Bond hearing ordered').length,'Bond hearing ordered','all','Bond hearing ordered'],
  [rows.filter(r=>r.findingRef).length,'Verified detention-related findings','finding','']
 ]){
  const b=add($('stats'),'button','','stat');b.type='button';add(b,'strong',String(value));add(b,'span',label);b.addEventListener('click',()=>pick(view,outcome));
 }
 $('coverage').textContent=u+' outcomes unverified · '+rows.filter(r=>r.followUp).length+' follow-up flags. Counts are dockets, not people or encounters.';
 $('method').textContent='Reviewed the supplied archive docket by docket. Court findings on detention or custody process are not findings about the initial stop. A release order is separate from documented release.';
 $('documents').textContent='The archive marks '+d.archive.unavailable+' numbered filings unavailable across '+d.archive.missingAtLeastOne+' dockets. Some cases share an encounter or fall outside the base-stop scope.';
 $('gate').hidden=true;$('review').hidden=false;
 $('search').addEventListener('input',()=>{limit=24;draw();});
 for(const k of ['view',...keys])$(k).addEventListener('change',()=>{limit=24;draw();});
 $('more').addEventListener('click',()=>{limit+=24;draw();});
 $('lead').addEventListener('click',()=>pick('follow'));
 $('found').addEventListener('click',()=>pick('finding'));
 $('opened').addEventListener('click',()=>pick('all'));
 draw();
}
try { start(globalThis.CBS8_COMPLETE); }
catch { $('status').textContent='The case review couldn’t load. Reload this page to try again.'; }
})();