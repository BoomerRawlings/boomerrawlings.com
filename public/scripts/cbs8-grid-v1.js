(() => {
"use strict";
const $=id=>document.getElementById(id),keys=['outcome','locationGroup','category'];
const counts={"3:25-cv-02081":10,"3:25-cv-02568":29,"3:25-cv-03006":9,"3:25-cv-03024":8,"3:25-cv-03172":10,"3:25-cv-03239":15,"3:25-cv-03431":6,"3:25-cv-03450":12,"3:25-cv-03511":7,"3:25-cv-03524":12,"3:25-cv-03535":6,"3:25-cv-03537":9,"3:25-cv-03583":11,"3:25-cv-03584":6,"3:25-cv-03588":7,"3:25-cv-03620":15,"3:25-cv-03627":9,"3:25-cv-03628":8,"3:25-cv-03656":10,"3:25-cv-03684":10,"3:25-cv-03689":11,"3:25-cv-03690":6,"3:25-cv-03707":15,"3:25-cv-03796":9,"3:26-cv-00006":8,"3:26-cv-00121":8,"3:26-cv-00122":8,"3:26-cv-00139":8,"3:26-cv-00167":7,"3:26-cv-00258":7,"3:26-cv-00271":8,"3:26-cv-00313":12,"3:26-cv-00337":8,"3:26-cv-00350":7,"3:26-cv-00421":7,"3:26-cv-00423":8,"3:26-cv-00424":6,"3:26-cv-00458":11,"3:26-cv-00462":19,"3:26-cv-00502":19,"3:26-cv-00549":11,"3:26-cv-00592":10,"3:26-cv-00596":11,"3:26-cv-00725":11,"3:26-cv-00746":9,"3:26-cv-00771":6,"3:26-cv-00781":15,"3:26-cv-00873":6,"3:26-cv-01119":7,"3:26-cv-01130":12,"3:26-cv-01164":9,"3:26-cv-01209":9,"3:26-cv-01361":8,"3:26-cv-01390":10,"3:26-cv-01431":8,"3:26-cv-01439":7,"3:26-cv-01549":6,"3:26-cv-01553":10,"3:26-cv-01576":14,"3:26-cv-01614":7,"3:26-cv-01616":7,"3:26-cv-01617":6,"3:26-cv-01667":8,"3:26-cv-01697":3,"3:26-cv-01728":7,"3:26-cv-01779":8,"3:26-cv-01796":6,"3:26-cv-01806":8,"3:26-cv-01889":11,"3:26-cv-01892":7,"3:26-cv-01977":8,"3:26-cv-02050":12,"3:26-cv-02054":7,"3:26-cv-02112":6,"3:26-cv-02126":6,"3:26-cv-02147":12,"3:26-cv-02155":9,"3:26-cv-02166":8,"3:26-cv-02299":8,"3:26-cv-02320":6,"3:26-cv-02323":7,"3:26-cv-02346":15,"3:26-cv-02396":14,"3:26-cv-02470":7,"3:26-cv-02504":6,"3:26-cv-02522":8,"3:26-cv-02551":11,"3:26-cv-02648":6,"3:26-cv-02687":12,"3:26-cv-02696":9,"3:26-cv-02730":19,"3:26-cv-02857":6,"3:26-cv-02913":8,"3:26-cv-02933":6,"3:26-cv-02961":13,"3:26-cv-02967":18,"3:26-cv-03062":7,"3:26-cv-03073":8,"3:26-cv-03088":7,"3:26-cv-03101":15,"3:26-cv-03108":7,"3:26-cv-03181":7,"3:26-cv-03212":12,"3:26-cv-03302":8,"3:26-cv-03328":5,"3:26-cv-03438":7,"3:26-cv-03468":9,"3:26-cv-03470":9,"3:26-cv-03487":8,"3:26-cv-03504":7,"3:26-cv-03532":7,"3:26-cv-03582":9,"3:26-cv-03588":7,"3:26-cv-03686":6,"3:26-cv-03742":6,"3:26-cv-03746":7,"3:26-cv-03769":6,"3:26-cv-03782":7,"3:26-cv-03822":7,"3:26-cv-03830":9,"3:26-cv-03836":10,"3:26-cv-03870":9,"3:26-cv-04049":7,"3:26-cv-04083":7,"3:26-cv-04206":7,"3:26-cv-04239":10,"3:26-cv-04296":10,"3:26-cv-04338":11,"3:26-cv-04345":20,"3:26-cv-04432":14,"3:26-cv-04541":8,"3:26-cv-04592":9,"3:26-cv-04593":9,"3:26-cv-04668":9,"3:26-cv-04669":9,"3:26-cv-04721":7,"3:26-cv-04768":5,"3:26-cv-05048":9,"3:26-cv-05064":9,"3:26-cv-05400":7,"3:26-cv-06122":7};
const bands=[['all','All cases'],['top','Top leads'],['high','High'],['medium','Medium'],['low','Low'],['follow','Follow-up']];
const dt=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
let rows=[],band='all',buttons=new Map(),last=null;
function date(v){if(!/^\d{4}-\d\d-\d\d$/.test(v||''))return v||'';return dt.format(new Date(v+'T12:00:00Z'));}
function safeUrl(v){try{const u=new URL(v);return u.origin==='https://habeasdockets.org'&&/^\/dockets\/docket\/\d+\/$/.test(u.pathname)&&!u.username&&!u.password&&!u.search&&!u.hash?u.href:null;}catch{return null;}}
function add(parent,tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;parent.append(e);return e;}
function section(p,label,text){if(!text)return;add(p,'h3',label);add(p,'p',text);}
function flags(r){
 if(r.base==='Conflicting sources'||/date (?:conflict|not reconciled)|accounts disagree/i.test(r.encounter||''))return 'Conflicting accounts';
 if(r.related?.length)return 'Related filings';
 if(r.releaseConfirmed)return 'Release confirmed';
 if(r.outcome==='Outcome unverified')return 'Order not verified';
 if(r.findingRef)return 'Court finding';
 if(r.followUp)return 'Verify location';
 return '';
}
function interest(r){
 const reasons=[];
 const give=(pts,text)=>{reasons.push({pts,text});};
 const relevant=r.locationGroup==='Camp Pendleton'||r.locationGroup==='Naval Base San Diego';
 const offCase=/^(?:Not a base|Port of Entry|Offshore|None reported|Not established)/i.test(r.base);
 if(relevant)give(18,'Named base');else if(!offCase&&/base|miramar/i.test(r.base))give(9,'Reported base; location needs care');
 if(!offCase&&['Rideshare','Delivery','Wrong turn'].includes(r.category))give(22,'Matches a reporting topic');
 if(r.encounterRef&&/ECF|declaration|¶/i.test(r.encounterRef))give(14,'Encounter source identified');
 if(r.ecf&&r.outcome!=='Outcome unverified')give(16,'Court action identified');
 if(r.findingRef)give(16,'Express detention-related finding');
 if(r.releaseConfirmed||r.related?.length||flags(r)==='Conflicting accounts')give(14,'Additional reporting lead');
 const score=reasons.reduce((s,a)=>s+a.pts,0), value=offCase?Math.min(39,score):score;
 return {value,reasons,band:value>=80?'top':value>=60?'high':value>=40?'medium':'low'};
}
function openCase(r){
 const content=$('case-content');content.replaceChildren();
 $('case-title').textContent=r.base||'Base unverified';
 $('case-meta').textContent=[r.id,counts[r.id]+' entries',r.outcome].join(' · ');
 section(content,'Reported encounter',r.encounter);section(content,'Court action',r.order);
 if(r.releaseConfirmed)section(content,'Confirmed release',r.release);
 const url=safeUrl(r.source);
 if(url){const a=add(content,'a','Open source docket ↗','source');a.href=url;a.target='_blank';a.rel='noopener noreferrer';}
 const ex=add(content,'details');add(ex,'summary','Evidence and follow-up');
 section(ex,'Encounter source',r.encounterRef);
 if(r.ecf)section(ex,'Decision source','ECF '+r.ecf+(r.orderDate?' · '+date(r.orderDate):''));
 if(r.findingRef)section(ex,'Detention finding',r.findingRef);
 if(r.government&&!/^not coded|not separately coded|not established|not available/i.test(r.government))section(ex,'Government’s account',r.government);
 if(!r.releaseConfirmed)section(ex,'Actual release',r.release);
 if(r.next&&!/^none\.?$/i.test(r.next))section(ex,'Next check',r.next);
 for(const x of r.related||[])section(ex,'Related dockets',x.cases.join(', ')+' · '+x.note);
 section(ex,'Why it may be of interest',r.interest.reasons.map(a=>a.text).join(' · ')||'Little source detail for this reporting question.');
 $('dialog').showModal();
}
function card(root,r){
 const b=add(root,'button','','card');b.type='button';b.dataset.band=r.interest.band;
 const top=add(b,'span','','cardtop'),id=add(top,'span','','identity'),f=add(id,'span','','folder');f.setAttribute('aria-hidden','true');
 const label=add(id,'span');add(label,'span',r.base||'Base unverified','workplace');
 add(label,'span',r.id,'caseid');add(top,'span',counts[r.id]+' entries','entries');
 const facts=add(b,'span','','casefacts');add(facts,'span','Filed '+date(r.filed),'filed');
 const status=add(facts,'span',r.outcome,'case-status');
 status.dataset.kind=r.outcome==='Outcome unverified'?'check':r.outcome==='Denied'?'denied':'action';
 const text=flags(r);if(text)add(b,'span',text,'lead');
 const meterwrap=add(b,'span');const lab=add(meterwrap,'span','','meterlabel');add(lab,'span','Potential interest');add(lab,'span',r.interest.value+'/100');
 const meter=add(meterwrap,'meter','','meter');meter.min=0;meter.max=100;meter.value=r.interest.value;meter.setAttribute('aria-label','Potential reporting interest');
 b.addEventListener('click',()=>{last=b;openCase(r);});return b;
}
function reset(){band='all';$('search').value='';for(const n of keys)$(n).value='';draw();}
function draw(){
 if(!rows.length)return;
 const q=$('search').value.trim().toLowerCase(), sorter=$('sort').value;
 const found=rows.filter(r=>(band==='all'||(band==='follow'?r.followUp:r.interest.band===band))&&keys.every(k=>!$(k).value||r[k]===$(k).value)&&(!q||[r.id,r.base,r.category,r.platform,r.outcome,r.encounter,r.order].join(' ').toLowerCase().includes(q)));
 const recent=(a,b)=>b.filed.localeCompare(a.filed)||a.id.localeCompare(b.id);
 const compare={interest:(a,b)=>b.interest.value-a.interest.value||recent(a,b),latest:recent,oldest:(a,b)=>recent(b,a),entries:(a,b)=>counts[b.id]-counts[a.id]||recent(a,b)}[sorter]||recent;
 found.sort(compare);
 for(const [key,b] of buttons)b.setAttribute('aria-pressed',String(band===key));
 $('count').textContent=found.length+' of '+rows.length+' cases'+(band==='follow'?' · Follow-up':'');
 const frag=document.createDocumentFragment();
 if(!found.length)add(frag,'p','No matches. Clear a filter or try a different search.','zero');
 for(const r of found)card(frag,r);
 $('grid').replaceChildren(frag);
}
try{
 const d=globalThis.CBS8_COMPLETE;
 if(d?.format!=='cbs8-docket-review-v2'||d.cases.length!==141||new Set(d.cases.map(r=>r.id)).size!==141||d.cases.some(r=>!counts[r.id]||!safeUrl(r.source))) throw Error();
 rows=d.cases.map(r=>({...r,interest:interest(r)}));
 const total=Object.values(counts).reduce((a,b)=>a+b,0);if(total!==1285)throw Error();
 $('total').textContent=rows.length+' cases · '+total.toLocaleString('en-US')+' docket entries';
 for(const [key,name] of bands){
  const b=add($('chips'),'button','','chip');b.type='button';b.dataset.band=key;
  const count=key==='all'?rows.length:rows.filter(r=>key==='follow'?r.followUp:r.interest.band===key).length;
  add(b,'span',name);add(b,'span',String(count),'num');
  b.addEventListener('click',()=>{band=key;draw();});buttons.set(key,b);
 }
 for(const [key,caption] of [['locationGroup','Any base'],['category','Any encounter'],['outcome','Any case status']]){
  const el=$(key);el.append(new Option(caption,''));
  for(const v of [...new Set(rows.map(r=>r[key]).filter(Boolean))].sort())el.append(new Option(v,v));el.addEventListener('change',draw);
 }
 $('sort').addEventListener('change',draw);$('search').addEventListener('input',draw);
 $('reset').addEventListener('click',()=>{reset();$('filter').open=false;});
 $('close').addEventListener('click',()=>$('dialog').close());
 $('dialog').addEventListener('close',()=>{last?.focus();});
 document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!$('dialog').open){e.preventDefault();$('search').focus();}});
 $('review').hidden=$('tools').hidden=false;$('status').hidden=true;draw();
}catch{ $('status').textContent='The case index couldn’t load. Reload the page to try again.'; }
})();