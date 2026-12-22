(() => {
'use strict';
const $=id=>document.getElementById(id), nf=new Intl.NumberFormat('en-US');
const monthFmt=new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
const dayFmt=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const shortFmt=new Intl.DateTimeFormat('en-US',{month:'short',year:'2-digit',timeZone:'UTC'});
const groups=[
 {id:'release',name:'Release documented',color:'#397555'},
 {id:'removal',name:'Removal documented',color:'#7a4b92'},
 {id:'multiple',name:'Other documented outcome',color:'#9e672e'},
 {id:'unknown',name:'Outcome not documented',color:'#b5acc3'}
];
const ids=/^\d:\d{2}-cv-\d{5}$/, months=/^\d{4}-(?:0[1-9]|1[0-2])$/;
const safeText=x=>typeof x==='string'?x.trim():'';
const state={cases:[],monthMap:new Map(),monthOrder:[],allMonths:[],milestones:[],ready:false,draw:null};
let resizeObserver=null;
function el(p,t,txt,cls){const n=document.createElement(t);if(txt)n.textContent=txt;if(cls)n.className=cls;p.append(n);return n;}
function filingDay(v){
 if(!/^\d{4}-\d\d-\d\d$/.test(v||''))return '';
 const d=new Date(v+'T12:00:00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===v?v:'';
}
function monthName(v){return months.test(v)?monthFmt.format(new Date(v+'-01T12:00:00Z')):'Filing month not documented';}
function dayName(v){return filingDay(v)?dayFmt.format(new Date(v+'T12:00:00Z')):months.test(v)?monthName(v):'';}
function urlFor(v){
 try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port?u.href:'';}catch{return '';}
}
function link(p,txt,url,external=true,cls){
 if(!url)return;const a=el(p,'a',txt,cls);a.href=url;
 if(external){a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',txt.replace(' ↗','')+' (opens in a new tab)');}return a;
}
function bucket(v){
 const labels=Array.isArray(v)?v.map(safeText):safeText(v).split('/').map(safeText);
 const documented=labels.filter(x=>x&&!/^(?:not established|unknown|none|no (?:recorded )?outcome(?: documented| recorded)?|not documented)$/i.test(x));
 const release=documented.some(x=>/^release documented$/i.test(x)), removal=documented.some(x=>/^removal documented$/i.test(x));
 if((release&&removal)||documented.some(x=>/^(?:multiple|other (?:physical )?outcome|transfer documented|death documented|physical .+ documented)/i.test(x)))return 'multiple';
 if(release)return 'release';if(removal)return 'removal';return 'unknown';
}
function setup(rows){
 state.cases=rows.map(r=>({id:r.id,title:safeText(r.title)||'Federal detention challenge',filed:filingDay(r.filedOn),description:safeText(r.description)||safeText(r.summary),status:bucket(r.outcome)}));
 for(const row of state.cases){const m=row.filed.slice(0,7)||'undated';if(!state.monthMap.has(m))state.monthMap.set(m,[]);state.monthMap.get(m).push(row);}
 state.monthOrder=[...state.monthMap.keys()].filter(v=>v!=='undated').sort().reverse();
 for(const values of state.monthMap.values())values.sort((a,b)=>b.filed.localeCompare(a.filed)||b.id.localeCompare(a.id));
 if(state.monthOrder.length){
  const ends=[state.monthOrder.at(-1),state.monthOrder[0]].map(v=>v.split('-').map(Number));
  let [y,m]=ends[0];const [Y,M]=ends[1];
  while(y<Y||(y===Y&&m<=M)){state.allMonths.push(y+'-'+String(m).padStart(2,'0'));if(++m===13){m=1;y++;}}
 }
 for(const m of state.monthOrder)el($('month-filter'),'option',monthName(m)).value=m;
 if(state.monthMap.has('undated'))el($('month-filter'),'option','Filing month not documented').value='undated';
 const select=$('outcome-filter');el(select,'option','All outcomes').value='';
 for(const g of groups)el(select,'option',g.name).value=g.id;
 for(const key of ['month-filter','outcome-filter'])$(key).addEventListener('change',refresh);
 $('clear').addEventListener('click',()=>{$('month-filter').value='';$('outcome-filter').value='';refresh();$('month-filter').focus?.();});
 $('load-status').textContent=nf.format(state.cases.length)+' federal dockets in this index';
 $('body-data').hidden=false;state.ready=true;refresh();
}
function appendCase(parent,r){
 const a=el(parent,'article','','record');
 a.dataset.docket=r.id;
 const title=link(a,r.title+' ↗','/ICE2/?case='+encodeURIComponent(r.id),false,'case-label');title.setAttribute('aria-label',r.title+' (docket '+r.id+')');
 el(a,'div',[r.id,dayName(r.filed)].filter(Boolean).join(' · '),'meta');
 if(r.description)el(a,'p',r.description);
}
function appendMilestone(p,m){
 const a=el(p,'article','','mark');a.dataset.kind=m.kind||'Source milestone';
 el(a,'div',[dayName(m.date),m.kind||'Source milestone'].filter(Boolean).join(' · '),'meta');
 if(urlFor(m.url))link(a,m.title+' ↗',urlFor(m.url));else el(a,'h3',m.title);
 if(m.body)el(a,'p',m.body);
}
function timeline(selected,group){
 const host=$('month-list');host.replaceChildren();
 const visible=state.monthOrder.filter(m=>!selected||selected===m);
 if((!selected||selected==='undated')&&state.monthMap.has('undated'))visible.push('undated');
 const marked=new Map();
 for(const m of state.milestones){const key=m.date.slice(0,7);if(!selected||selected===key){if(!marked.has(key))marked.set(key,[]);marked.get(key).push(m);if(!visible.includes(key))visible.push(key);}}
 visible.sort((a,b)=>a==='undated'?1:b==='undated'?-1:b.localeCompare(a));
 let n=0,first=true;
 for(const key of visible){
  const records=(state.monthMap.get(key)||[]).filter(r=>!group||r.status===group);
  const marks=marked.get(key)||[];if(!records.length&&!marks.length)continue;
  n+=records.length;
  const li=el(host,'li','','period');el(li,'h3',monthName(key));
  const slots=el(li,'div','','slots');
  if(marks.length){const mm=el(slots,'div','','marks');for(const m of marks)appendMilestone(mm,m);}
  if(!records.length)continue;
  const block=el(slots,'details','','month-panel');const summary=el(block,'summary');
  const total=nf.format(records.length)+(records.length===1?' docket':' dockets');el(summary,'span',total);summary.setAttribute('aria-label',monthName(key)+': '+total);
  const grid=el(block,'div','','cases');let added=0,more=null;
  function load(){
   for(const r of records.slice(added,added+24))appendCase(grid,r);
   added=Math.min(records.length,added+24);
   if(more){more.hidden=added===records.length;more.textContent='Show '+nf.format(Math.min(24,records.length-added))+' more';}
  }
  if(records.length>24){more=el(block,'button','Show more dockets','timeline-action');more.type='button';more.addEventListener('click',load);}
  block.addEventListener('toggle',()=>{if(block.open&&!added)load();});
  if(first){block.open=true;load();first=false;}
 }
 $('match-count').textContent=nf.format(n)+(n===1?' docket':' dockets')+' in this view'+(selected?' · '+monthName(selected):'');
 if(!n&&!marked.size)el(el(host,'li'),'p','No dockets match this combination. Clear a filter to see more.','section-copy');
}
function silhouette(canvas,segments,selected){
 const width=Math.floor(canvas.getBoundingClientRect().width);
 if(width<1)return;
 const total=segments.reduce((sum,g)=>sum+g.count,0);
 const maxHeight=width<620?148:152, ratio=Math.min(3,globalThis.devicePixelRatio||1);
 let pitch=10;
 // Fit all marks inside the height cap without dropping or combining any.
 while(pitch>1&&Math.floor(width/pitch)*Math.floor(maxHeight/pitch)<total)pitch-=.1;
 const cols=Math.max(1,Math.floor(width/pitch)), height=Math.min(maxHeight,Math.max(12,Math.ceil(total/cols)*pitch));
 canvas.style.height=height+'px';canvas.width=Math.round(width*ratio);canvas.height=Math.ceil(height*ratio);
 const ctx=canvas.getContext?.('2d');if(!ctx)return;
 ctx.scale(ratio,ratio);
 let i=0;
 for(const g of segments){
  ctx.globalAlpha=selected&&selected!==g.id?0.26:1;
  ctx.fillStyle=g.color;
  for(let j=0;j<g.count;j++,i++){
   const x=(i%cols)*pitch+pitch*.5, y=Math.floor(i/cols)*pitch;
   ctx.beginPath();ctx.arc(x,y+pitch*.26,pitch*.16,0,2*Math.PI);
   ctx.moveTo(x-pitch*.29,y+pitch*.84);ctx.quadraticCurveTo(x-pitch*.26,y+pitch*.51,x,y+pitch*.51);
   ctx.quadraticCurveTo(x+pitch*.26,y+pitch*.51,x+pitch*.29,y+pitch*.84);ctx.closePath();ctx.fill();
  }
 }
}
function outcomes(rows,group){
 const host=$('outcome-grid'),canvas=$('outcome-canvas');
 const restore=document.activeElement?.matches?.('.outcome-card')?document.activeElement.dataset.outcome:'';
 host.replaceChildren();
 const counts=new Map(groups.map(g=>[g.id,0]));for(const r of rows)counts.set(r.status,counts.get(r.status)+1);
 const segments=groups.map(g=>({...g,count:counts.get(g.id)}));
 for(const g of segments){
  const card=el(host,'button','','outcome-card');card.type='button';card.dataset.outcome=g.id;
  card.setAttribute('aria-pressed',String(group===g.id));
  card.setAttribute('aria-controls','month-list');
  card.style.setProperty('--outcome-color',g.color);
  const h=el(card,'span','','outcome-heading');el(h,'span',nf.format(g.count),'outcome-count');el(h,'span',g.name,'outcome-label');
  card.addEventListener('click',()=>{$('outcome-filter').value=group===g.id?'':g.id;refresh();});
  if(restore===g.id)card.focus({preventScroll:true});
 }
 canvas.setAttribute('aria-label',nf.format(rows.length)+' docket silhouettes. '+segments.map(g=>g.name+': '+nf.format(g.count)).join('; ')+'.');
 canvas.dataset.dockets=String(rows.length);
 state.draw=()=>silhouette(canvas,segments,group);state.draw();
}
const ns='http://www.w3.org/2000/svg';
function svg(p,node,attrs,txt){const e=document.createElementNS(ns,node);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(txt)e.textContent=txt;p.append(e);return e;}
function chart(selected,group){
 const box=$('chart-scroller');box.replaceChildren();const tableBox=$('counts-table');tableBox.replaceChildren();
 if(!state.allMonths.length){el(box,'p','No dated dockets in the available record.');return;}
 const values=state.allMonths.map(m=>[m,(state.monthMap.get(m)||[]).filter(r=>!group||r.status===group).length]);
 const max=Math.max(...values.map(v=>v[1]),1), ceiling=Math.ceil(max/4)*4;
 const left=42, top=13, bottom=154, w=Math.max(610,values.length*14+left+15), step=(w-left-14)/values.length;
 const char=svg(box,'svg',{viewBox:'0 0 '+w+' 190',role:'img','aria-labelledby':'filing-chart-title',class:'chart-svg'});char.style.minWidth=w+'px';
 svg(char,'title',{id:'filing-chart-title'},'Federal dockets filed by month. Table below lists every monthly count.');
 for(let j=0;j<=4;j++){const y=bottom-(bottom-top)*j/4;svg(char,'line',{x1:left,y1:y,x2:w-10,y2:y,class:'chart-grid'});svg(char,'text',{x:left-5,y:y+4,'text-anchor':'end',class:'axis'},nf.format(ceiling*j/4));}
 values.forEach(([m,n],i)=>{
  const x=left+i*step, barHeight=n/ceiling*(bottom-top);
  const bar=svg(char,'rect',{x:x+1,y:bottom-barHeight,width:Math.max(1,step-2),height:barHeight,rx:1,class:'chart-bar'+(selected===m?' chart-bar--active':'')});
  svg(bar,'title',{},monthName(m)+': '+nf.format(n));
  if(i%Math.max(1,Math.ceil(values.length/12))===0||selected===m)svg(char,'text',{x:x+2,y:bottom+17,class:'axis'},shortFmt.format(new Date(m+'-01T12:00:00Z')));
 });
 const undated=(state.monthMap.get('undated')||[]).filter(r=>!group||r.status===group).length;
 $('chart-description').textContent='Counts by filing month across the district index. The outcome filter changes the bars; the filing-month filter highlights one month.'+(undated?' '+nf.format(undated)+' undated '+(undated===1?'docket is':'dockets are')+' excluded.':'');
 const tab=el(tableBox,'table');el(tab,'caption','Monthly federal docket counts');
 const hd=el(el(tab,'thead'),'tr');el(hd,'th','Filing month').setAttribute('scope','col');el(hd,'th','Dockets').setAttribute('scope','col');
 const body=el(tab,'tbody');for(const [m,n] of values.slice().reverse()){const tr=el(body,'tr');el(tr,'th',monthName(m)).setAttribute('scope','row');el(tr,'td',nf.format(n));}
}
function refresh(){
 const selected=$('month-filter').value, group=$('outcome-filter').value;
 $('clear').hidden=!selected&&!group;
 const ref=(selected?state.monthMap.get(selected)||[]:state.cases);
 timeline(selected,group);outcomes(ref,group);chart(selected,group);
}
async function loadSources(){
 try{
  const response=await fetch('/ICE2/background/background-sources.json',{credentials:'same-origin',cache:'no-cache'});if(!response.ok)return;
  const d=await response.json();
  for(const raw of Array.isArray(d.sources)?d.sources.slice(0,30):[]){
   const title=safeText(raw.title)||safeText(raw.label), href=urlFor(raw.url||raw.href), body=safeText(raw.description)||safeText(raw.text);
   if(!title)continue;const a=el($('source-cards'),'article','','source');if(href)link(a,title+' ↗',href);else el(a,'h3',title);if(body)el(a,'p',body);
  }
  state.milestones=(Array.isArray(d.milestones)?d.milestones:[]).slice(0,80).map(raw=>({
   date:safeText(raw.date),title:safeText(raw.title)||safeText(raw.label),url:urlFor(raw.url||raw.href),body:safeText(raw.description)||safeText(raw.text),kind:safeText(raw.kind)
  })).filter(m=>m.title&&(filingDay(m.date)||months.test(m.date))).sort((a,b)=>b.date.localeCompare(a.date));
  if(state.ready)timeline($('month-filter').value,$('outcome-filter').value);
 }catch{} // Optional milestones never block the primary docket data.
}
async function start(){
 if(typeof ResizeObserver==='function'){
  let lastWidth=0;
  resizeObserver=new ResizeObserver(([entry])=>{const width=Math.floor(entry.contentRect.width);if(width!==lastWidth){lastWidth=width;state.draw?.();}});
  resizeObserver.observe($('outcome-plot'));
 } else globalThis.addEventListener?.('resize',()=>state.draw?.());
 void loadSources();
 try{
  const r=await fetch('/ICE2/cases.json.gz?v=case-outcomes1',{credentials:'same-origin',cache:'no-cache'});if(!r.ok)throw Error('HTTP '+r.status);
  const bytes=new Uint8Array(await r.arrayBuffer());
  const d=bytes[0]===31&&bytes[1]===139?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json():JSON.parse(new TextDecoder().decode(bytes));
  if(!Array.isArray(d.cases)||!d.cases.length||d.cases.some(r=>!r||!ids.test(r.id))||new Set(d.cases.map(r=>r.id)).size!==d.cases.length)throw Error('Invalid district docket dataset');
  setup(d.cases);
 }catch(e){console.error(e);$('load-status').textContent='The docket data didn’t load. Reload the page or return to the index.';$('load-status').className='broken-note';}
}
void start();
})();
