(() => {
"use strict";
const $=id=>document.getElementById(id),keys=['outcome','locationGroup','category'];
const counts={"3:25-cv-02081":10,"3:25-cv-02568":29,"3:25-cv-03006":9,"3:25-cv-03024":8,"3:25-cv-03172":10,"3:25-cv-03239":15,"3:25-cv-03431":6,"3:25-cv-03450":12,"3:25-cv-03511":7,"3:25-cv-03524":12,"3:25-cv-03535":6,"3:25-cv-03537":9,"3:25-cv-03583":11,"3:25-cv-03584":6,"3:25-cv-03588":7,"3:25-cv-03620":15,"3:25-cv-03627":9,"3:25-cv-03628":8,"3:25-cv-03656":10,"3:25-cv-03684":10,"3:25-cv-03689":11,"3:25-cv-03690":6,"3:25-cv-03707":15,"3:25-cv-03796":9,"3:26-cv-00006":8,"3:26-cv-00121":8,"3:26-cv-00122":8,"3:26-cv-00139":8,"3:26-cv-00167":7,"3:26-cv-00258":7,"3:26-cv-00271":8,"3:26-cv-00313":12,"3:26-cv-00337":8,"3:26-cv-00350":7,"3:26-cv-00421":7,"3:26-cv-00423":8,"3:26-cv-00424":6,"3:26-cv-00458":11,"3:26-cv-00462":19,"3:26-cv-00502":19,"3:26-cv-00549":11,"3:26-cv-00592":10,"3:26-cv-00596":11,"3:26-cv-00725":11,"3:26-cv-00746":9,"3:26-cv-00771":6,"3:26-cv-00781":15,"3:26-cv-00873":6,"3:26-cv-01119":7,"3:26-cv-01130":12,"3:26-cv-01164":9,"3:26-cv-01209":9,"3:26-cv-01361":8,"3:26-cv-01390":10,"3:26-cv-01431":8,"3:26-cv-01439":7,"3:26-cv-01549":6,"3:26-cv-01553":10,"3:26-cv-01576":14,"3:26-cv-01614":7,"3:26-cv-01616":7,"3:26-cv-01617":6,"3:26-cv-01667":8,"3:26-cv-01697":3,"3:26-cv-01728":7,"3:26-cv-01779":8,"3:26-cv-01796":6,"3:26-cv-01806":8,"3:26-cv-01889":11,"3:26-cv-01892":7,"3:26-cv-01977":8,"3:26-cv-02050":12,"3:26-cv-02054":7,"3:26-cv-02112":6,"3:26-cv-02126":6,"3:26-cv-02147":12,"3:26-cv-02155":9,"3:26-cv-02166":8,"3:26-cv-02299":8,"3:26-cv-02320":6,"3:26-cv-02323":7,"3:26-cv-02346":15,"3:26-cv-02396":14,"3:26-cv-02470":7,"3:26-cv-02504":6,"3:26-cv-02522":8,"3:26-cv-02551":11,"3:26-cv-02648":6,"3:26-cv-02687":12,"3:26-cv-02696":9,"3:26-cv-02730":19,"3:26-cv-02857":6,"3:26-cv-02913":8,"3:26-cv-02933":6,"3:26-cv-02961":13,"3:26-cv-02967":18,"3:26-cv-03062":7,"3:26-cv-03073":8,"3:26-cv-03088":7,"3:26-cv-03101":15,"3:26-cv-03108":7,"3:26-cv-03181":7,"3:26-cv-03212":12,"3:26-cv-03302":8,"3:26-cv-03328":5,"3:26-cv-03438":7,"3:26-cv-03468":9,"3:26-cv-03470":9,"3:26-cv-03487":8,"3:26-cv-03504":7,"3:26-cv-03532":7,"3:26-cv-03582":9,"3:26-cv-03588":7,"3:26-cv-03686":6,"3:26-cv-03742":6,"3:26-cv-03746":7,"3:26-cv-03769":6,"3:26-cv-03782":7,"3:26-cv-03822":7,"3:26-cv-03830":9,"3:26-cv-03836":10,"3:26-cv-03870":9,"3:26-cv-04049":7,"3:26-cv-04083":7,"3:26-cv-04206":7,"3:26-cv-04239":10,"3:26-cv-04296":10,"3:26-cv-04338":11,"3:26-cv-04345":20,"3:26-cv-04432":14,"3:26-cv-04541":8,"3:26-cv-04592":9,"3:26-cv-04593":9,"3:26-cv-04668":9,"3:26-cv-04669":9,"3:26-cv-04721":7,"3:26-cv-04768":5,"3:26-cv-05048":9,"3:26-cv-05064":9,"3:26-cv-05400":7,"3:26-cv-06122":7};
const bands=[['all','All cases'],['top','Top leads'],['high','High'],['medium','Medium'],['low','Low'],['follow','Follow-up']];
const dt=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const types=[['all','All encounters'],['uber','Uber'],['lyft','Lyft'],['door','DoorDash'],['delivery','Delivery · no platform'],['rideshare','Rideshare · no platform'],['wrong','Wrong turn'],['eats','Uber Eats'],['instacart','Instacart'],['spark','Spark'],['other','Other / unclear']];
const typeName=new Map(types),openIds=new Set(),nodes=new Map(),typeButtons=new Map();
let rows=[],band='all',type='all',buttons=new Map(),flagOnly=false;
const flagKey='cbs8-case-flags-v1';let savedFlags=new Set();
try{const data=JSON.parse(localStorage.getItem(flagKey)||'[]');if(Array.isArray(data))savedFlags=new Set(data.filter(id=>typeof id==='string'&&Object.hasOwn(counts,id)));}catch{}
const headlines={"3:26-cv-05064":"Uber driver’s second custody challenge","3:26-cv-04239":"Traffic diversion on the way to work","3:26-cv-02730":"Family outing ends at Las Pulgas gate","3:26-cv-01361":"Uber pickup request at the gate","3:26-cv-00549":"Freeway exit while looking for a restroom","3:26-cv-00337":"Uber driver stopped; arrest date disputed","3:26-cv-00122":"Wrong turn while looking for food","3:25-cv-03524":"Lyft drop-off and transfer to ICE","3:26-cv-03870":"Airport ride to a military base","3:26-cv-04592":"DoorDash handoff attempted outside gate","3:26-cv-04083":"GPS diverted driver on the way home","3:26-cv-03782":"DoorDash order from a base restaurant","3:26-cv-03769":"Wrong I-5 exit led to the base gate","3:26-cv-03746":"Wrong turn after an appointment","3:26-cv-03742":"Uber Eats driver unable to turn around","3:26-cv-03532":"Work delivery stopped at entrance kiosk","3:26-cv-02933":"Lyft passenger drop-off","3:26-cv-02470":"Uber pickup inside the base","3:26-cv-06122":"Lyft driver detained after drop-off","3:26-cv-05400":"Furniture delivery stopped by ICE","3:26-cv-05048":"Work-related visit and second custody case","3:26-cv-04768":"Accidental turn into Naval Base San Diego","3:26-cv-04721":"DoorDash delivery; relief denied"};
function title(r){
 if(headlines[r.id])return headlines[r.id];
 const t={uber:'Reported Uber trip',lyft:'Reported Lyft trip',door:'Reported DoorDash delivery',delivery:'Reported delivery',rideshare:'Reported rideshare trip',wrong:'Reported wrong turn',eats:'Reported Uber Eats delivery',instacart:'Reported Instacart delivery',spark:'Reported Spark delivery'}[r.type];
 if(t)return t;
 return /not established|none reported|unknown/i.test(r.base||'')?'Encounter details unverified':'Other reported encounter';
}
function flagState(btn,r){const on=savedFlags.has(r.id);btn.setAttribute('aria-pressed',String(on));btn.setAttribute('aria-label',(on?'Unflag ':'Flag ')+r.id+' · '+r.title);btn.title=on?'Remove flag':'Flag case';}
let reduceMotion=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function encounterType(r){
 const p=(r.platform||'').trim().toLowerCase();
 const map={uber:'uber',lyft:'lyft',doordash:'door','uber eats':'eats',instacart:'instacart',spark:'spark'};
 return map[p]||({Delivery:'delivery',Rideshare:'rideshare','Wrong turn':'wrong'}[r.category])||'other';
}
function icon(parent,type){
 const el=add(parent,'span','','symbol');el.dataset.icon=type;el.setAttribute('aria-hidden','true');
 const initials={uber:'U',lyft:'Ly',door:'DD',eats:'UE',instacart:'I',spark:'S'};
 if(initials[type]){el.textContent=initials[type];return el;}
 const paths={all:'M4 7h16M4 12h16M4 17h16',delivery:'M3 7 12 3l9 4v10l-9 4-9-4z M3 7l9 5 9-5M12 12v9',rideshare:'M4 15v3m16-3v3M3 15h18v-3l-3-1-2-5H8l-2 5-3 1z M7 12h10',wrong:'M18 20v-7a5 5 0 0 0-5-5H5m5-5L5 8l5 5',other:'M5 5h14v14H5z M9 9h6m-6 4h6'};
 const n='http://www.w3.org/2000/svg',svg=document.createElementNS(n,'svg'),path=document.createElementNS(n,'path');
 for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.9','stroke-linejoin':'round','stroke-linecap':'round'}))svg.setAttribute(k,v);
 path.setAttribute('d',paths[type]||paths.other);svg.append(path);el.append(svg);return el;
}
function glyph(parent,cls,d,filled=false){const p=add(parent,'span','',cls),n='http://www.w3.org/2000/svg',s=document.createElementNS(n,'svg'),path=document.createElementNS(n,'path'); s.setAttribute('aria-hidden','true');s.setAttribute('viewBox','0 0 24 24');path.setAttribute('d',d);path.setAttribute('fill',filled?'currentColor':'none');if(filled)path.setAttribute('fill-opacity','.12');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.65');path.setAttribute('stroke-linejoin','round');path.setAttribute('stroke-linecap','round');s.append(path);p.append(s);return p;}
const easing='cubic-bezier(.2,.75,.3,1)';
function snap(){
 const m=new Map();
 if(reduceMotion())return m;
 for(const el of $('grid').children){if(!el.dataset.case)continue;
  const b=el.getBoundingClientRect();
  if(b.bottom>=-100&&b.top<innerHeight+100)m.set(el.dataset.case,{x:b.left,y:b.top,w:b.width,h:b.height,el});
 }
 return m;
}
function animate(el,keyframes,options){return !reduceMotion()&&typeof el.animate==='function'?el.animate(keyframes,options):null;}
function shift(before, animateNew=true){
 if(reduceMotion())return;
 for(const el of $('grid').children){
  if(!el.dataset.case)continue;
  el.getAnimations?.().forEach(a=>a.cancel()); const old=before.get(el.dataset.case),b=el.getBoundingClientRect(),visible=b.bottom>=-100&&b.top<innerHeight+100;
  if(!visible)continue;
  if(old){const x=old.x-b.left,y=old.y-b.top;if(Math.abs(x)>1||Math.abs(y)>1)animate(el,[{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate(0,0)'}],{duration:290,easing});}
  else if(animateNew)animate(el,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'translateY(0)'}],{duration:235,easing});
 }
}
function fadeRemoved(before,newIds){
 for(const [id,old] of before) if(!newIds.has(id)&&old.h>0){
  // Clone only viewport cards during the transition; they are never interactive or accessible.
  const clone=old.el.cloneNode(true);clone.classList.add('ghost-card');
  clone.setAttribute('aria-hidden','true');clone.inert=true;
  for(const x of clone.querySelectorAll('[id]'))x.removeAttribute('id');
  Object.assign(clone.style,{left:old.x+'px',top:old.y+'px',width:old.w+'px',height:old.h+'px'});
  document.body.append(clone);
  const anim=animate(clone,[{opacity:1},{opacity:0,transform:'translateY(-8px) scale(.98)'}],{duration:165,easing});
  if(anim){anim.onfinish=()=>clone.remove();anim.oncancel=()=>clone.remove();}else clone.remove();
 }
}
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
function fillCase(content,r){
 section(content,'Reporting flag',flags(r));section(content,'Reported encounter',r.encounter);section(content,'Court action',r.order);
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
}
function card(root,r){
 const item=add(root,'article','','card');item.dataset.case=r.id;item.dataset.band=r.interest.band;
 const b=add(item,'button','','card-toggle');b.type='button';b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls','peek-'+r.id);
 const top=add(b,'span','','cardtop'),id=add(top,'span','','identity');glyph(id,'folder','M2.5 6.5A2.5 2.5 0 0 1 5 4h4.5l2 2h7.5a2.5 2.5 0 0 1 2.5 2.5V18a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2Z M2.5 9.5h19',true);
 const label=add(id,'span');add(label,'span',r.title,'workplace');add(label,'span',r.base||'Base unverified','location');
 const docket=add(label,'span','','caseid');icon(docket,r.type);add(docket,'span',r.id);const entries=add(top,'span','','entries');entries.setAttribute('aria-label',counts[r.id]+' docket entries');glyph(entries,'document-icon','M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6m-6 4h6');add(entries,'span',String(counts[r.id]));
 const facts=add(b,'span','','casefacts');const filed=glyph(facts,'filed','M6 3v4m12-4v4M3 10h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z');add(filed,'span',date(r.filed));
 const status=add(facts,'span',r.outcome,'case-status');
 status.dataset.kind=r.outcome==='Outcome unverified'?'check':r.outcome==='Denied'?'denied':'action';
 const text=flags(r);if(text){const dot=add(b,'span','','lead');dot.title=text;add(dot,'span',text,'sr');}
 add(b,'span',r.encounter||r.order||'No encounter details in the supplied docket.','case-glance');
 const meterwrap=add(b,'span','','meterwrap');const lab=add(meterwrap,'span','','meterlabel');add(lab,'span','Potential interest');add(lab,'span',r.interest.value+'/100');
 const meter=add(meterwrap,'meter','','meter');meter.min=0;meter.max=100;meter.value=r.interest.value;meter.setAttribute('aria-label','Potential reporting interest');
 const flag=add(item,'button','','flag-toggle');flag.type='button';glyph(flag,'flag-mark','M5 22V3h14l-3 5 3 5H5');flagState(flag,r);flag.addEventListener('click',()=>{if(savedFlags.has(r.id))savedFlags.delete(r.id);else savedFlags.add(r.id);try{localStorage.setItem(flagKey,JSON.stringify([...savedFlags]));}catch{const note=$('flag-note');note.hidden=false;note.textContent='Browser storage is unavailable. Flags only last while this page is open.';}flagState(flag,r);if(flagOnly||$('sort').value==='flagged')draw();else $('flags-count').textContent=String(savedFlags.size);});
 const panel=add(item,'div','','peek');panel.id='peek-'+r.id;panel.hidden=true;
 let filled=false;
 b.addEventListener('click',()=>{
  const before=snap(),willOpen=!openIds.has(r.id);
  if(willOpen){if(!filled){fillCase(panel,r);filled=true;}openIds.add(r.id);}else openIds.delete(r.id);
  b.setAttribute('aria-expanded',String(willOpen));item.classList.toggle('is-open',willOpen);panel.hidden=!willOpen;
  shift(before,false);if(willOpen)animate(panel,[{opacity:0,transform:'translateY(-5px)'},{opacity:1,transform:'translateY(0)'}],{duration:230,easing});
 });return item;
}
function reset(){band=type='all';flagOnly=false;$('search').value='';for(const n of keys)$(n).value='';draw();}
function draw(){
 if(!rows.length)return;
 const q=$('search').value.trim().toLowerCase(), sorter=$('sort').value;
 const found=rows.filter(r=>(!flagOnly||savedFlags.has(r.id))&&(type==='all'||r.type===type)&&(band==='all'||(band==='follow'?r.followUp:r.interest.band===band))&&keys.every(k=>!$(k).value||r[k]===$(k).value)&&(!q||[r.id,r.title,r.base,r.category,r.platform,r.outcome,r.encounter,r.order].join(' ').toLowerCase().includes(q)));
 const recent=(a,b)=>b.filed.localeCompare(a.filed)||a.id.localeCompare(b.id);
 const compare={interest:(a,b)=>b.interest.value-a.interest.value||recent(a,b),latest:recent,oldest:(a,b)=>recent(b,a),entries:(a,b)=>counts[b.id]-counts[a.id]||recent(a,b),type:(a,b)=>typeName.get(a.type).localeCompare(typeName.get(b.type))||recent(a,b)}[sorter]||recent;
 found.sort(sorter==='flagged'?(a,b)=>Number(savedFlags.has(b.id))-Number(savedFlags.has(a.id))||b.interest.value-a.interest.value||recent(a,b):compare);
 $('flagged-only').setAttribute('aria-pressed',String(flagOnly));$('flags-count').textContent=String(savedFlags.size);
 for(const [key,b] of buttons)b.setAttribute('aria-pressed',String(band===key));
 for(const [key,b] of typeButtons)b.setAttribute('aria-pressed',String(type===key));
 $('count').textContent=found.length+' of '+rows.length+' cases'+(type!=='all'?' · '+typeName.get(type):'')+(band==='follow'?' · Follow-up':'')+(flagOnly?' · Flagged':'');
 const before=snap(),frag=document.createDocumentFragment();
 if(!found.length)add(frag,'p','No matches. Clear a filter or try a different search.','zero');
 const kept=new Set(found.map(r=>r.id));
 fadeRemoved(before,kept);
 for(const r of found){if(!nodes.has(r.id))nodes.set(r.id,card(frag,r));else frag.append(nodes.get(r.id));}
 $('grid').replaceChildren(frag);shift(before);
}
try{
 const d=globalThis.CBS8_COMPLETE;
 if(d?.format!=='cbs8-docket-review-v2'||d.cases.length!==141||new Set(d.cases.map(r=>r.id)).size!==141||d.cases.some(r=>!counts[r.id]||!safeUrl(r.source))) throw Error();
 rows=d.cases.map(r=>({...r,interest:interest(r),type:encounterType(r)})).map(r=>({...r,title:title(r)}));
 $('flagged-only').addEventListener('click',()=>{const next=!flagOnly;if(next){type=band='all';$('search').value='';for(const k of keys)$(k).value='';}flagOnly=next;draw();});
 for(const [key,name] of types){
  const b=add($('types'),'button','','type-button');b.type='button';icon(b,key);add(b,'span',name);
  add(b,'span',String(key==='all'?rows.length:rows.filter(r=>r.type===key).length),'type-count');
  b.addEventListener('click',()=>{type=key;flagOnly=false;band='all';$('search').value='';for(const k of keys)$(k).value='';draw();});typeButtons.set(key,b);
 }
 const total=Object.values(counts).reduce((a,b)=>a+b,0);if(total!==1285)throw Error();
 $('total').textContent=rows.length+' cases · '+total.toLocaleString('en-US')+' docket entries';
 for(const [key,name] of bands){
  const b=add($('chips'),'button','','chip');b.type='button';b.dataset.band=key;
  const count=key==='all'?rows.length:rows.filter(r=>key==='follow'?r.followUp:r.interest.band===key).length;
  glyph(b,'chip-icon',({all:'M3 6h7l2 2h9v12H3Z',top:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z M12 7v6m0 3v.5',high:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',medium:'m2 9 10-6 10 6-10 6z M2 13l10 6 10-6 M2 17l10 6 10-6',low:'M4 20q2-12 16-16 0 14-13 14m-4 3 10-10',follow:'M20 8a8.5 8.5 0 0 0-15-2L3 9m0-5v5h5m-4 7a8.5 8.5 0 0 0 15 2l2-3m0 5v-5h-5'})[key],true);add(b,'span',name);add(b,'span',String(count),'num');
  b.addEventListener('click',()=>{band=key;draw();});buttons.set(key,b);
 }
 for(const [key,caption] of [['locationGroup','Any base'],['category','Any encounter'],['outcome','Any case status']]){
  const el=$(key);el.append(new Option(caption,''));
  for(const v of [...new Set(rows.map(r=>r[key]).filter(Boolean))].sort())el.append(new Option(v,v));el.addEventListener('change',draw);
 }
 $('sort').addEventListener('change',draw);$('search').addEventListener('input',draw);
 $('reset').addEventListener('click',()=>{reset();$('filter').open=false;});
 document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('search').focus();}});
 $('review').hidden=$('tools').hidden=false;$('status').hidden=true;draw();
}catch{ $('status').textContent='The case index couldn’t load. Reload the page to try again.'; }
})();