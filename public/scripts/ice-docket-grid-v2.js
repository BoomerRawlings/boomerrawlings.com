(() => {
"use strict";
const flagKey='ice-case-flags-v1', legacyFlagKey='cbs8-case-flags-v1';
function readSharedFlags(){
 try{
  const values=JSON.parse(localStorage.getItem(flagKey)??localStorage.getItem(legacyFlagKey)??'[]');
  return new Set(Array.isArray(values)?values.filter(id=>typeof id==='string'&&/^\d:\d{2}-cv-\d{5}$/.test(id)):[]);
 }catch{return null;}
}
function observeSharedFlags(refresh){
 globalThis.addEventListener?.('storage',e=>{if(e.key===flagKey||e.key===legacyFlagKey||e.key===null)refresh();});
 globalThis.addEventListener?.('pageshow',refresh);
}
const timelineRoot=document.getElementById('ice-timeline-flags');
if(timelineRoot){
 let selected=readSharedFlags()??new Set();
 const controls=[...timelineRoot.querySelectorAll('button[data-flag-docket]')];
 const entries=[...timelineRoot.querySelectorAll('[data-flag-group]')].map(el=>[el,el.dataset.flagGroup.split(' ')]);
 const status=document.getElementById('timeline-flag-note');
 function paint(){
  for(const btn of controls){
   const id=btn.dataset.flagDocket, on=selected.has(id);
   btn.setAttribute('aria-pressed',String(on));btn.setAttribute('aria-label',(on?'Unflag ':'Flag ')+id);
   btn.title=on?'Remove flag':'Flag case';
  }
  for(const [el,ids] of entries)el.dataset.hasFlag=String(ids.some(id=>selected.has(id)));
 }
 for(const btn of controls){
  btn.hidden=false;
  btn.addEventListener('click',()=>{
   selected=readSharedFlags()??selected;
   const id=btn.dataset.flagDocket;
   if(selected.has(id))selected.delete(id);else selected.add(id);
   try{localStorage.setItem(flagKey,JSON.stringify([...selected]));if(status)status.hidden=true;}
   catch{if(status){status.hidden=false;status.textContent='Browser storage is unavailable. Flags only last while this page is open.';}}
   paint();
  });
 }
 observeSharedFlags(()=>{const next=readSharedFlags();if(next){selected=next;paint();}});
 paint();
 return;
}
const $=id=>document.getElementById(id),keys=['category'];
const counts={"3:25-cv-02081":10,"3:25-cv-02568":29,"3:25-cv-03006":9,"3:25-cv-03024":8,"3:25-cv-03172":10,"3:25-cv-03239":15,"3:25-cv-03431":6,"3:25-cv-03450":12,"3:25-cv-03511":7,"3:25-cv-03524":12,"3:25-cv-03535":6,"3:25-cv-03537":9,"3:25-cv-03583":11,"3:25-cv-03584":6,"3:25-cv-03588":7,"3:25-cv-03620":15,"3:25-cv-03627":9,"3:25-cv-03628":8,"3:25-cv-03656":10,"3:25-cv-03684":10,"3:25-cv-03689":11,"3:25-cv-03690":6,"3:25-cv-03707":15,"3:25-cv-03796":9,"3:26-cv-00006":8,"3:26-cv-00121":8,"3:26-cv-00122":8,"3:26-cv-00139":8,"3:26-cv-00167":7,"3:26-cv-00258":7,"3:26-cv-00271":8,"3:26-cv-00313":12,"3:26-cv-00337":8,"3:26-cv-00350":7,"3:26-cv-00421":7,"3:26-cv-00423":8,"3:26-cv-00424":6,"3:26-cv-00458":11,"3:26-cv-00462":19,"3:26-cv-00502":19,"3:26-cv-00549":11,"3:26-cv-00592":10,"3:26-cv-00596":11,"3:26-cv-00725":11,"3:26-cv-00746":9,"3:26-cv-00771":6,"3:26-cv-00781":15,"3:26-cv-00873":6,"3:26-cv-01119":7,"3:26-cv-01130":12,"3:26-cv-01164":9,"3:26-cv-01209":9,"3:26-cv-01361":8,"3:26-cv-01390":10,"3:26-cv-01431":8,"3:26-cv-01439":7,"3:26-cv-01549":6,"3:26-cv-01553":10,"3:26-cv-01576":14,"3:26-cv-01614":7,"3:26-cv-01616":7,"3:26-cv-01617":6,"3:26-cv-01667":8,"3:26-cv-01697":3,"3:26-cv-01728":7,"3:26-cv-01779":8,"3:26-cv-01796":6,"3:26-cv-01806":8,"3:26-cv-01889":11,"3:26-cv-01892":7,"3:26-cv-01977":8,"3:26-cv-02050":12,"3:26-cv-02054":7,"3:26-cv-02112":6,"3:26-cv-02126":6,"3:26-cv-02147":12,"3:26-cv-02155":9,"3:26-cv-02166":8,"3:26-cv-02299":8,"3:26-cv-02320":6,"3:26-cv-02323":7,"3:26-cv-02346":15,"3:26-cv-02396":14,"3:26-cv-02470":7,"3:26-cv-02504":6,"3:26-cv-02522":8,"3:26-cv-02551":11,"3:26-cv-02648":6,"3:26-cv-02687":12,"3:26-cv-02696":9,"3:26-cv-02730":19,"3:26-cv-02857":6,"3:26-cv-02913":8,"3:26-cv-02933":6,"3:26-cv-02961":13,"3:26-cv-02967":18,"3:26-cv-03062":7,"3:26-cv-03073":8,"3:26-cv-03088":7,"3:26-cv-03101":15,"3:26-cv-03108":7,"3:26-cv-03181":7,"3:26-cv-03212":12,"3:26-cv-03302":8,"3:26-cv-03328":5,"3:26-cv-03438":7,"3:26-cv-03468":9,"3:26-cv-03470":9,"3:26-cv-03487":8,"3:26-cv-03504":7,"3:26-cv-03532":7,"3:26-cv-03582":9,"3:26-cv-03588":7,"3:26-cv-03686":6,"3:26-cv-03742":6,"3:26-cv-03746":7,"3:26-cv-03769":6,"3:26-cv-03782":7,"3:26-cv-03822":7,"3:26-cv-03830":9,"3:26-cv-03836":10,"3:26-cv-03870":9,"3:26-cv-04049":7,"3:26-cv-04083":7,"3:26-cv-04206":7,"3:26-cv-04239":10,"3:26-cv-04296":10,"3:26-cv-04338":11,"3:26-cv-04345":20,"3:26-cv-04432":14,"3:26-cv-04541":8,"3:26-cv-04592":9,"3:26-cv-04593":9,"3:26-cv-04668":9,"3:26-cv-04669":9,"3:26-cv-04721":7,"3:26-cv-04768":5,"3:26-cv-05048":9,"3:26-cv-05064":9,"3:26-cv-05400":7,"3:26-cv-06122":7,"3:26-cv-06636":6,"3:26-cv-06635":6,"3:26-cv-06817":6,"3:26-cv-03561":5,"3:26-cv-05648":9,"3:26-cv-06177":9,"3:25-cv-02421":22,"3:26-cv-01299":8,"1:26-cv-05774":null};
const bands=[['all','All cases'],['top','Critical'],['high','High'],['medium','Medium'],['low','Low'],['follow','Follow-up']];
const dt=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const types=[['all','All encounters'],['uber','Uber'],['lyft','Lyft'],['door','DoorDash'],['delivery','Delivery · no platform'],['rideshare','Rideshare · no platform'],['wrong','Wrong turn'],['eats','Uber Eats'],['instacart','Instacart'],['spark','Spark'],['amazon','Amazon'],['other','Other / unclear']];
const typeName=new Map(types),openIds=new Set(),nodes=new Map(),typeButtons=new Map();
let rows=[],band='all',type='all',outcome='',location='',buttons=new Map(),flagOnly=false; const statusButtons=new Map(),locationButtons=new Map();
const flagControls=new Map();
const filterFlags=s=>new Set([...s].filter(id=>Object.hasOwn(counts,id)));
let savedFlags=filterFlags(readSharedFlags()??new Set());
const headlines={"3:26-cv-04338":"Wrong turn and later confirmed release","3:26-cv-01549":"Navigation toward a gate while looking for gas","3:26-cv-00502":"Uber pickup challenge consolidated with earlier case","3:26-cv-01576":"Lyft drop-off with military passengers","3:26-cv-01806":"Ride from LAX to a base gate","3:26-cv-01779":"Lyft request at Los Cristianitos gate","3:26-cv-01617":"Package delivery to an Uber customer","3:26-cv-01119":"Pickup request and questioning at the gate","3:26-cv-00781":"Wrong turn on the way home","3:26-cv-00746":"Delivery driver asked to exit truck","3:26-cv-00592":"Passenger drop-off and document check","3:26-cv-05064":"Uber driver’s second custody challenge","3:26-cv-04239":"Traffic diversion on the way to work","3:26-cv-02730":"Family outing ends at Las Pulgas gate","3:26-cv-01361":"Uber pickup request at the gate","3:26-cv-00549":"Freeway exit while looking for a restroom","3:26-cv-00337":"Uber driver stopped; arrest date disputed","3:26-cv-00122":"Wrong turn while looking for food","3:25-cv-03524":"Lyft drop-off and transfer to ICE","3:26-cv-03870":"Airport ride to a military base","3:26-cv-04592":"DoorDash handoff attempted outside gate","3:26-cv-04083":"GPS diverted driver on the way home","3:26-cv-03782":"DoorDash order from a base restaurant","3:26-cv-03769":"Wrong I-5 exit led to the base gate","3:26-cv-03746":"Wrong turn after an appointment","3:26-cv-03742":"Uber Eats driver unable to turn around","3:26-cv-03532":"Work delivery stopped at entrance kiosk","3:26-cv-02933":"Lyft passenger drop-off","3:26-cv-02470":"Uber pickup inside the base","3:26-cv-06122":"Lyft driver detained after drop-off","3:26-cv-05400":"Furniture delivery stopped by ICE","3:26-cv-05048":"Work-related visit and second custody case","3:26-cv-04768":"Accidental turn into Naval Base San Diego","3:26-cv-04721":"DoorDash delivery; relief denied"};
function place(r){
 const b=r.base||'',g=r.locationGroup;
 if(g==='Conflicting sources')return 'Disputed installation';
 if(g==='Camp Pendleton'||g==='Near Camp Pendleton'||g==='Naval Base San Diego'||g==='MCAS Miramar'||g==='Possible Miramar')return g;
 if(/miramar/i.test(b))return 'Possible Miramar';
 if(/(?:military base.*oceanside|oceanside.*(?:military )?base)/i.test(b))return 'Oceanside area, unnamed base';
 if(/san clemente/i.test(b))return 'San Clemente area (reported)';
 if(/naval base in san diego/i.test(b))return 'San Diego, unnamed naval base';
 if(/offshore/i.test(b))return 'Offshore';
 if(/check.?point/i.test(b))return 'Checkpoint';
 if(/port of entry/i.test(b))return 'Port of entry';
 if(/not a base|ice check.in/i.test(b))return 'ICE check-in';
 if(/base|military|marine corps/i.test(b))return 'Unnamed installation';
 return 'Location not established';
}
function title(r){
 if(r.title)return r.title;
 if(headlines[r.id])return headlines[r.id];
 const t={uber:'Reported Uber trip',lyft:'Reported Lyft trip',door:'Reported DoorDash delivery',delivery:'Reported delivery',rideshare:'Reported rideshare trip',wrong:'Reported wrong turn',eats:'Reported Uber Eats delivery',instacart:'Reported Instacart delivery',spark:'Reported Spark delivery'}[r.type];
 if(t)return t;
 return /not established|none reported|unknown/i.test(r.base||'')?'Encounter details unverified':'Other reported encounter';
}
function paintTrackerFlags(){for(const [btn,r] of flagControls)flagState(btn,r);if(flagOnly||$('sort').value==='flagged')draw();else $('flags-count').textContent=String(savedFlags.size);}
function flagState(btn,r){const on=savedFlags.has(r.id);btn.setAttribute('aria-pressed',String(on));btn.setAttribute('aria-label',(on?'Unflag ':'Flag ')+r.id+' · '+r.title);btn.title=on?'Remove flag':'Flag case';}
let reduceMotion=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function encounterType(r){
 const p=(r.platform||'').trim().toLowerCase();
 const map={uber:'uber',lyft:'lyft',doordash:'door','uber eats':'eats',instacart:'instacart',spark:'spark',amazon:'amazon'};
 return map[p]||({Delivery:'delivery',Rideshare:'rideshare','Wrong turn':'wrong'}[r.category])||'other';
}
const brandMarks={"spark":{"viewBox":"0 0 28.17 31.85","color":"#216cff","path":"M12.66,9.83l-.73-8.33c0-.82.96-1.5,2.16-1.5s2.16.68,2.16,1.5l-.73,8.33c-.08.5-.69.89-1.43.89s-1.35-.39-1.43-.89ZM8.13,14.13L.61,10.6c-.71-.41-.81-1.58-.21-2.63.6-1.05,1.66-1.55,2.37-1.13l6.8,4.8c.39.32.42,1.05.05,1.69-.37.65-1.01.98-1.48.8ZM18.61,11.63l6.8-4.8c.71-.41,1.77.08,2.37,1.13.6,1.05.5,2.22-.21,2.63l-7.53,3.53c-.47.18-1.11-.16-1.48-.8-.37-.65-.34-1.37.05-1.69ZM14.08,21.13c.74,0,1.35.39,1.43.89l.73,8.33c0,.82-.96,1.5-2.16,1.5s-2.16-.67-2.16-1.5l.73-8.33c.08-.5.69-.89,1.43-.89ZM18.56,18.53c.37-.65,1.01-.98,1.48-.8l7.53,3.53c.71.41.81,1.59.21,2.64-.6,1.05-1.67,1.54-2.37,1.13l-6.8-4.8c-.39-.33-.42-1.05-.05-1.69ZM9.61,18.53c.37.65.34,1.37-.05,1.7l-6.8,4.8c-.71.41-1.77-.09-2.37-1.13-.6-1.05-.5-2.22.21-2.64l7.53-3.53c.47-.18,1.11.15,1.48.8Z"},"uber":{"viewBox":"-0.8 7.2 7.9 9.6","color":"#000000","path":"M0 7.97v4.958c0 1.867 1.302 3.101 3 3.101.826 0 1.562-.316 2.094-.87v.736H6.27V7.97H5.082v4.888c0 1.257-.85 2.106-1.947 2.106-1.11 0-1.946-.827-1.946-2.106V7.971H0z"},"lyft":{"viewBox":"0 0 24 24","color":"#FF00BF","path":"M4.38 15.883c.036.042.125.135.125.135s-.094.059-.152.086a3.046 3.046 0 0 1-1.28.286C1.593 16.39 0 15.29 0 12.878v-8.78h3.512v9.365c0 .95.306 1.781.867 2.42zM24 11.122V7.61h-1.253c-.524-2.76-3.425-4.574-6.341-3.484-1.624.607-2.943 2.548-2.943 4.282v7.979a1608.8 1608.8 0 0 0 .153 0 3.495 3.495 0 0 0 2.38-1.077c.632-.658.98-1.522.98-2.432h1.463V9.366h-1.463V8.4c0-.375.198-.726.526-.909.9-.5 1.815.143 1.815.996v3.22c0 1.273.48 2.456 1.354 3.329a4.666 4.666 0 0 0 3.178 1.351H24v-3.51a1.17 1.17 0 0 1-1.17-1.17v-.586H24zm-14.927 1.17a.585.585 0 0 1-1.17 0V7.61H4.39v5.853a2.928 2.928 0 0 0 4.83 2.224c-.055.433-.294.792-.69 1.04-.373.234-.857.357-1.402.357a3.83 3.83 0 0 1-1.65-.382s-.093-.044-.21-.11v3.119a6.65 6.65 0 0 0 2.468.484c1.312 0 2.51-.41 3.371-1.155.967-.836 1.478-2.056 1.478-3.528V7.61H9.073v4.683z"},"door":{"viewBox":"0 0 24 24","color":"#FF3008","path":"M23.071 8.409a6.09 6.09 0 00-5.396-3.228H.584A.589.589 0 00.17 6.184L3.894 9.93a1.752 1.752 0 001.242.516h12.049a1.554 1.554 0 11.031 3.108H8.91a.589.589 0 00-.415 1.003l3.725 3.747a1.75 1.75 0 001.242.516h3.757c4.887 0 8.584-5.225 5.852-10.413"},"eats":{"viewBox":"0 0 24 24","color":"#06C167","path":"M0 2.8645v4.9972c0 1.8834 1.3315 3.1297 3.0835 3.1297a2.9652 2.9652 0 0 0 2.1502-.876v.7425H6.445V2.8645H5.223v4.9339c0 1.2642-.8696 2.1198-1.9954 2.122-1.1386-.0023-1.997-.834-1.997-2.122V2.8645zm7.3625 0v7.9934h1.163v-.7318a2.9915 2.9915 0 0 0 2.1177.876c1.714.048 3.1295-1.3283 3.1295-3.0429s-1.4155-3.091-3.1295-3.0429a2.9674 2.9674 0 0 0-2.107.876V2.8645zm9.8857 2.0561c-1.6752-.0074-3.0369 1.3492-3.0356 3.0245 0 1.7366 1.3732 3.0373 3.1537 3.0373a3.123 3.123 0 0 0 2.5578-1.2438l-.8495-.6177a2.0498 2.0498 0 0 1-1.7083.8585c-.9763.0126-1.8147-.6915-1.971-1.6553h4.818v-.379c0-1.734-1.254-3.0238-2.9638-3.0245zm6.1632.0667a1.5943 1.5943 0 0 0-1.376.7657v-.7186h-1.163v5.8235h1.1741V7.5465c0-.9023.5581-1.4847 1.3268-1.4847h.4949V4.9886c-.1576.0013-.3186-.0009-.4568-.0013zm-6.2034.944a1.844 1.844 0 0 1 1.8337 1.486H15.424a1.844 1.844 0 0 1 1.784-1.486zm-6.6589.0056c1.1223-.0084 2.0365.8992 2.0364 2.0215-.0026 1.1203-.914 2.0258-2.0343 2.021a2.0151 2.0151 0 0 1-1.4159-.5987A2.0152 2.0152 0 0 1 8.55 7.9592a2.0152 2.0152 0 0 1 .5838-1.422 2.0152 2.0152 0 0 1 1.4153-.6003zM0 12.9864v7.9716h5.7222v-1.3666H1.5458v-1.971h4.0647v-1.314H1.5458v-1.9556h4.1764v-1.3644zm14.5608.4097v1.6861h-1.1519v1.338h1.1545v3.143c0 .7927.5712 1.4209 1.6005 1.4209h1.6425L17.8 19.646h-1.1412c-.3482 0-.5714-.1509-.5714-.464v-2.7683H17.8v-1.3316h-1.7062v-1.686zm-5.2974 1.5275c-1.7348-.0103-3.141 1.4035-3.1214 3.1382.0196 1.7346 1.4575 3.1163 3.1915 3.0668a2.9915 2.9915 0 0 0 1.912-.6655v.532h1.5175v-5.9129h-1.509v.5257a3.0047 3.0047 0 0 0-1.9205-.6835c-.0244-.0007-.0492-.0006-.0701-.0008zm11.771.0077c-1.5855 0-2.7002.6437-2.7002 1.8854 0 .8607.6132 1.4213 1.936 1.695l1.4478.3286c.5694.1095.7224.2585.7224.4906 0 .3701-.438.6022-1.1279.6022-.876 0-1.3774-.1907-1.5723-.8477h-1.533c.219 1.2307 1.1563 2.05 3.0484 2.05h.0022c1.752 0 2.7422-.819 2.7422-1.9534 0-.8059-.5847-1.4084-1.8089-1.6668l-1.2943-.2605c-.7511-.1358-.988-.2738-.988-.5454 0-.357.3616-.5757 1.0295-.5757.7227 0 1.2527.1925 1.406.8473h1.5175c-.0854-1.2286-.9899-2.0497-2.8273-2.0497zM9.467 16.1815c1.0092.0096 1.8188.8369 1.8067 1.8461.0014 1.0046-.8198 1.816-1.8243 1.8025-1.0075-.0048-1.8203-.8256-1.8155-1.833.0048-1.0076.8255-1.8204 1.833-1.8156z"},"instacart":{"viewBox":"0 0 24 24","color":"#43B02A","path":"M15.629 9.619c1.421 1.429 2.58 3.766 1.917 5.152-1.778 3.715-15.04 10.226-16.169 9.1C.252 22.746 6.768 9.476 10.481 7.697c1.388-.66 3.724.51 5.152 1.92l-.005.014v-.012zm7.028-1.566c-.231-.855-.821-1.717-1.7-1.82-1.61-.186-4.151 2.663-3.971 3.339.181.69 3.766 1.875 5.1.915.691-.494.781-1.56.556-2.414l.015-.02zM17.666.158c1.198.324 2.407 1.148 2.551 2.382.261 2.259-3.732 5.819-4.68 5.564-.948-.251-2.618-5.284-1.269-7.162.695-.972 2.201-1.106 3.399-.788v.004h-.001z"}};
function icon(parent,type){
 const el=add(parent,'span','','symbol');el.dataset.icon=type;el.setAttribute('aria-hidden','true');
 const mark=brandMarks[type];
 if(mark){const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');s.setAttribute('viewBox',mark.viewBox);s.setAttribute('class','brand-mark');p.setAttribute('d',mark.path);p.setAttribute('fill',mark.color);s.append(p);el.append(s);return el;}
 const paths={amazon:'M3 7 12 3l9 4v10l-9 4-9-4z M3 7l9 5 9-5M12 12v9',spark:'M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3',all:'M4 7h16M4 12h16M4 17h16',delivery:'M3 7 12 3l9 4v10l-9 4-9-4z M3 7l9 5 9-5M12 12v9',rideshare:'M4 15v3m16-3v3M3 15h18v-3l-3-1-2-5H8l-2 5-3 1z M7 12h10',wrong:'M18 20v-7a5 5 0 0 0-5-5H5m5-5L5 8l5 5',other:'M5 5h14v14H5z M9 9h6m-6 4h6'};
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
  if(old){const x=old.x-b.left,y=old.y-b.top;if(Math.abs(x)>1||Math.abs(y)>1)animate(el,[{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate(0,0)'}],{duration:330,easing});}
  else if(animateNew)animate(el,[{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:275,easing});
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
  const anim=animate(clone,[{opacity:1},{opacity:0,transform:'translateY(-5px) scale(.99)'}],{duration:205,easing});
  if(anim){anim.onfinish=()=>clone.remove();anim.oncancel=()=>clone.remove();}else clone.remove();
 }
}
function date(v){if(!/^\d{4}-\d\d-\d\d$/.test(v||''))return v||'';return dt.format(new Date(v+'T12:00:00Z'));}
function safeUrl(v){try{const u=new URL(v);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)return null;
 if(u.hostname==='habeasdockets.org'&&/^\/dockets\/docket\/\d+\/$/.test(u.pathname))return u.href;
 if(u.hostname==='dockets.justia.com'&&/^\/docket\/california\/(?:casdce|caedce)\/\d(?::|%3A)20\d\dcv\d+\/\d+$/.test(u.pathname))return u.href;
 if(u.hostname==='www.govinfo.gov'&&/^\/app\/details\/USCOURTS-(?:casd|caed)-\d_\d\d-cv-\d+\/context$/.test(u.pathname))return u.href;
 return null;}catch{return null;}}
function evidenceUrl(v){try{
 const u=new URL(v);
 if(u.protocol!=='https:'||u.username||u.password)return null;
 const host=u.hostname;
 const allowed={ 'storage.courtlistener.com':/^\/recap\/gov\.uscourts\.casd\.[\d.]+(?:\/gov\.uscourts\.casd\.[\d.]+)?\.pdf$/, 'habeasdockets.org':/^\/(?:dockets\/docket\/\d+\/document\/\d+\/|media\/documents\/\d+\/[\w.-]+\.pdf)$/, 'law.justia.com':/^\/cases\/federal\/district-courts\/california\/(?:casdce|caedce)\//, 'cases.justia.com':/^\/federal\/district-courts\/california\/(?:casdce|caedce)\//, 'www.govinfo.gov':/^\/content\/pkg\/USCOURTS-(?:casd|caed)-[^/]+\/pdf\/USCOURTS-(?:casd|caed)-[^/]+\.pdf$/, 'dockets.justia.com':/^\/docket\/(?:california\/(?:casdce|caedce)\/|circuit-courts\/ca9\/)/, 'casemagic.ai':/^\/case\/casd\/\d-\d\d-cv-\d+$/, 'www.miramar.marines.mil':/^\/Media-Room\/Videos\//, 'app.midpage.ai':/^\/document\// };
 return allowed[host]?.test(u.pathname)?u.href:null;
 }catch{return null;}}
function add(parent,tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;parent.append(e);return e;}
function section(p,label,text){if(!text)return;add(p,'h3',label);add(p,'p',text);}
function flags(r){
 if(r.sourceConflict||r.base==='Conflicting sources'||/date (?:conflict|not reconciled)|accounts disagree/i.test(r.encounter||''))return 'Conflicting accounts';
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
 if(url){const a=add(content,'a',r.id.startsWith('1:')?'Open published court records ↗':'Open source docket ↗','source');a.href=url;a.target='_blank';a.rel='noopener noreferrer';}
 const ex=add(content,'details');add(ex,'summary','Evidence and follow-up');
 if(r.checkedOn)section(ex,'Independent court-record search','Sources checked '+date(r.checkedOn)+'.');
 if(r.entryBasis)section(ex,'Entry-count basis',r.entryBasis);
 if(r.evidence?.length){const sources=add(ex,'ul');for(const [label,href] of r.evidence){const url=evidenceUrl(href);if(url){const a=add(add(sources,'li'),'a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';}}}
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
 const top=add(b,'span','','cardtop'),id=add(top,'span','','identity');icon(id,r.type);
 const label=add(id,'span');add(label,'span',r.title,'workplace');add(label,'span',r.base||'Base unverified','location');
 add(label,'span',r.id,'caseid');const badges=add(top,'span','','card-badges');const interest=add(badges,'span','','interest-badge');const k=r.interest.band;glyph(interest,'interest-mark',k==='top'?'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z M12 7v6m0 3v.5':k==='high'?'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z':k==='medium'?'m2 9 10-6 10 6-10 6z M2 13l10 6 10-6 M2 17l10 6 10-6':'M4 20q2-12 16-16 0 14-13 14m-4 3 10-10');add(interest,'span',bands.find(([key])=>key===k)?.[1]||'Low');const entries=add(badges,'span','','entries');entries.setAttribute('aria-label',counts[r.id]===null?'Docket entry count unavailable':counts[r.id]+' docket entries');entries.title=counts[r.id]===null?'Docket entry count unavailable':'Numbered docket entries';glyph(entries,'document-icon','M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6m-6 4h6');add(entries,'span',counts[r.id]===null?'—':counts[r.id]+(counts[r.id]===1?' entry':' entries'));
 const facts=add(b,'span','','casefacts');const filed=glyph(facts,'filed','M6 3v4m12-4v4M3 10h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z');add(filed,'span',date(r.filed));
 const status=add(facts,'span',r.outcome,'case-status');
 status.dataset.kind=r.outcome==='Outcome unverified'?'check':r.outcome==='Denied'?'denied':'action';
 const text=flags(r);if(text){const dot=add(b,'span','','lead');dot.title=text;add(dot,'span',text,'sr');}
 add(b,'span',r.encounter||r.order||'No encounter details in the supplied docket.','case-glance');
 const meterwrap=add(b,'span','','meterwrap');const lab=add(meterwrap,'span','','meterlabel');add(lab,'span','Potential interest');add(lab,'span',r.interest.value+'/100');
 const meter=add(meterwrap,'meter','','meter');meter.min=0;meter.max=100;meter.value=r.interest.value;meter.setAttribute('aria-label','Potential reporting interest');
 const flag=add(item,'button','','flag-toggle');flag.type='button';glyph(flag,'flag-mark','M5 22V3h14l-3 5 3 5H5');flagState(flag,r);flagControls.set(flag,r);flag.addEventListener('click',()=>{const latest=readSharedFlags();if(latest)savedFlags=filterFlags(latest);if(savedFlags.has(r.id))savedFlags.delete(r.id);else savedFlags.add(r.id);try{localStorage.setItem(flagKey,JSON.stringify([...savedFlags]));}catch{const note=$('flag-note');note.hidden=false;note.textContent='Browser storage is unavailable. Flags only last while this page is open.';}paintTrackerFlags();});
 const panel=add(item,'div','','peek');panel.id='peek-'+r.id;panel.hidden=true;
 let filled=false;
 b.addEventListener('click',()=>{
  const before=snap(),willOpen=!openIds.has(r.id);
  if(willOpen){if(!filled){fillCase(panel,r);filled=true;}openIds.add(r.id);}else openIds.delete(r.id);
  b.setAttribute('aria-expanded',String(willOpen));item.classList.toggle('is-open',willOpen);panel.hidden=!willOpen;
  shift(before,false);if(willOpen)animate(panel,[{opacity:0,transform:'translateY(-5px)'},{opacity:1,transform:'translateY(0)'}],{duration:230,easing});
 });return item;
}
function reset(){band=type='all';outcome=location='';flagOnly=false;$('search').value='';for(const n of keys)$(n).value='';draw();}
function draw(){
 if(!rows.length)return;
 const q=$('search').value.trim().toLowerCase(), sorter=$('sort').value;
 const found=rows.filter(r=>(!flagOnly||savedFlags.has(r.id))&&(type==='all'||r.type===type)&&(!outcome||r.outcome===outcome)&&(!location||r.place===location)&&(band==='all'||(band==='follow'?r.followUp:r.interest.band===band))&&keys.every(k=>!$(k).value||r[k]===$(k).value)&&(!q||[r.id,r.title,r.base,r.category,r.platform,r.outcome,r.encounter,r.order].join(' ').toLowerCase().includes(q)));
 const recent=(a,b)=>b.filed.localeCompare(a.filed)||a.id.localeCompare(b.id);
 const compare={interest:(a,b)=>b.interest.value-a.interest.value||recent(a,b),latest:recent,oldest:(a,b)=>recent(b,a),entries:(a,b)=>(counts[b.id]??-1)-(counts[a.id]??-1)||recent(a,b),added:(a,b)=>Number(b.sourceSet==='independent')-Number(a.sourceSet==='independent')||recent(a,b),type:(a,b)=>typeName.get(a.type).localeCompare(typeName.get(b.type))||recent(a,b),location:(a,b)=>a.place.localeCompare(b.place)||recent(a,b)}[sorter]||recent;
 found.sort(sorter==='flagged'?(a,b)=>Number(savedFlags.has(b.id))-Number(savedFlags.has(a.id))||b.interest.value-a.interest.value||recent(a,b):compare);
 $('flagged-only').setAttribute('aria-pressed',String(flagOnly));$('flags-count').textContent=String(savedFlags.size);
 for(const [key,b] of buttons)b.setAttribute('aria-pressed',String(band===key));
 for(const [key,b] of typeButtons)b.setAttribute('aria-pressed',String(type===key));
 for(const [key,b] of statusButtons){b.setAttribute('aria-pressed',String(outcome===key));b.lastElementChild.textContent=String(rows.filter(r=>(type==='all'||r.type===type)&&(!location||r.place===location)&&(!key||r.outcome===key)).length);}
 for(const [key,b] of locationButtons){b.setAttribute('aria-pressed',String(location===key));b.lastElementChild.textContent=String(rows.filter(r=>(type==='all'||r.type===type)&&(!outcome||r.outcome===outcome)&&(!key||r.place===key)).length);}
 $('count').textContent=found.length+' of '+rows.length+' cases'+(type!=='all'?' · '+typeName.get(type):'')+(band==='follow'?' · Follow-up':'')+(outcome?' · '+outcome:'')+(location?' · '+location:'')+(flagOnly?' · Flagged':'');
 const before=snap(),frag=document.createDocumentFragment();
 if(!found.length)add(frag,'p','No matches. Clear a filter or try a different search.','zero');
 const kept=new Set(found.map(r=>r.id));
 fadeRemoved(before,kept);
 for(const r of found){if(!nodes.has(r.id))nodes.set(r.id,card(frag,r));else frag.append(nodes.get(r.id));}
 $('grid').replaceChildren(frag);shift(before);
}
try{
 const d=globalThis.ICE_DOCKET_REVIEW;
 if(d?.format!=='ice-docket-review-v1'||d.cases.length!==150||new Set(d.cases.map(r=>r.id)).size!==150||d.cases.some(r=>!Object.hasOwn(counts,r.id)||!safeUrl(r.source))) throw Error();
 rows=d.cases.map(r=>({...r,interest:interest(r),type:encounterType(r)})).map(r=>({...r,title:title(r),place:place(r)}));
 $('flagged-only').addEventListener('click',()=>{const next=!flagOnly;if(next){type=band='all';outcome=location='';$('search').value='';for(const k of keys)$(k).value='';}flagOnly=next;draw();});
 for(const [key,name] of types){
  const b=add($('types'),'button','','type-button');b.type='button';icon(b,key);add(b,'span',name);
  add(b,'span',String(key==='all'?rows.length:rows.filter(r=>r.type===key).length),'type-count');
  b.addEventListener('click',()=>{type=key;flagOnly=false;band='all';$('search').value='';for(const k of keys)$(k).value='';draw();});typeButtons.set(key,b);
 }

 const statuses=[['','All statuses','≡','all'],['Release ordered','Release ordered','✓','granted'],['Bond hearing ordered','Bond hearing ordered','◷','granted'],['Habeas granted','Habeas granted','✓','granted'],['Return to U.S. ordered','Return to U.S. ordered','↵','granted'],['Dismissed','Dismissed','—','ends'],['Denied','Denied','×','ends'],['Mixed disposition','Mixed disposition','±','ends'],['Outcome unverified','Outcome unverified','?','unknown']];
 for(const [key,name,symbol,tone] of statuses){
  const b=add($('statuses'),'button','','type-button');b.type='button';
  const i=add(b,'span',symbol,'status-icon');i.setAttribute('aria-hidden','true');i.dataset.tone=tone;
  add(b,'span',name);add(b,'span','0','type-count');
  b.addEventListener('click',()=>{outcome=key;draw();});statusButtons.set(key,b);
 }
 const locations=[['','All locations'],...[...new Set(rows.map(r=>r.place))].sort((a,b)=>rows.filter(r=>r.place===b).length-rows.filter(r=>r.place===a).length||a.localeCompare(b)).map(x=>[x,x])];
 for(const [key,label] of locations){
  const b=add($('locations'),'button','','type-button');b.type='button';
  glyph(b,'status-icon',key?'M12 22s7-5.5 7-12a7 7 0 0 0-14 0c0 6.5 7 12 7 12z M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z':'M4 7h16M4 12h16M4 17h16');
  add(b,'span',label);add(b,'span','0','type-count');b.addEventListener('click',()=>{location=key;draw();});locationButtons.set(key,b);
 }
 const total=Object.values(counts).reduce((a,b)=>a+b,0);if(total!==1356||rows.filter(r=>counts[r.id]===null).length!==1)throw Error();
 $('total').textContent=rows.length+' cases · '+total.toLocaleString('en-US')+' numbered entries on record';
 for(const [key,name] of bands){
  const b=add($('chips'),'button','','chip');b.type='button';b.dataset.band=key;
  const count=key==='all'?rows.length:rows.filter(r=>key==='follow'?r.followUp:r.interest.band===key).length;
  glyph(b,'chip-icon',({all:'M3 6h7l2 2h9v12H3Z',top:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z M12 7v6m0 3v.5',high:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',medium:'m2 9 10-6 10 6-10 6z M2 13l10 6 10-6 M2 17l10 6 10-6',low:'M4 20q2-12 16-16 0 14-13 14m-4 3 10-10',follow:'M20 8a8.5 8.5 0 0 0-15-2L3 9m0-5v5h5m-4 7a8.5 8.5 0 0 0 15 2l2-3m0 5v-5h-5'})[key],true);add(b,'span',name);add(b,'span',String(count),'num');
  b.addEventListener('click',()=>{band=key;draw();});buttons.set(key,b);
 }
 for(const [key,caption] of [['category','Any encounter']]){
  const el=$(key);el.append(new Option(caption,''));
  for(const v of [...new Set(rows.map(r=>r[key]).filter(Boolean))].sort())el.append(new Option(v,v));el.addEventListener('change',draw);
 }
 $('sort').addEventListener('change',draw);$('search').addEventListener('input',draw);
 $('reset').addEventListener('click',()=>{reset();$('filter').open=false;});
 document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('search').focus();}});
 $('review').hidden=$('tools').hidden=false;$('status').hidden=true;draw();
 observeSharedFlags(()=>{const next=readSharedFlags();if(!next)return;const filtered=filterFlags(next);if(filtered.size!==savedFlags.size||[...filtered].some(id=>!savedFlags.has(id))){savedFlags=filtered;paintTrackerFlags();}});
}catch{ $('status').textContent='The case index couldn’t load. Reload the page to try again.'; }
})();