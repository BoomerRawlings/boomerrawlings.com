(() => {
'use strict';
const $=id=>document.getElementById(id), flagKey='ice-case-flags-v1', legacyKey='cbs8-case-flags-v1';
const batch=48, nf=new Intl.NumberFormat('en-US');
const df=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const caseId=/^\d:\d{2}-cv-\d{5}$/;
const labels={individual:'Reviewed case',screened:'Filing screened',docket:'Docket entries',index:'Index only'};
const reviewRank={individual:3,screened:2,docket:1,index:0};
const heading={note:'Case synopsis',topic:'Issues discussed in the filings',background:'What brought the case to court',argument:'Positions and claims',reasoning:'Why the court ruled',procedure:'How the case progressed',decision:'What the court did',outcome:'What happened afterward',coverage:'What the record does not establish'};
const ordering=['note','background','argument','topic','procedure','reasoning','decision','outcome','coverage'];
const brandMarks={"spark":{"viewBox":"0 0 28.17 31.85","color":"#216cff","path":"M12.66,9.83l-.73-8.33c0-.82.96-1.5,2.16-1.5s2.16.68,2.16,1.5l-.73,8.33c-.08.5-.69.89-1.43.89s-1.35-.39-1.43-.89ZM8.13,14.13L.61,10.6c-.71-.41-.81-1.58-.21-2.63.6-1.05,1.66-1.55,2.37-1.13l6.8,4.8c.39.32.42,1.05.05,1.69-.37.65-1.01.98-1.48.8ZM18.61,11.63l6.8-4.8c.71-.41,1.77.08,2.37,1.13.6,1.05.5,2.22-.21,2.63l-7.53,3.53c-.47.18-1.11-.16-1.48-.8-.37-.65-.34-1.37.05-1.69ZM14.08,21.13c.74,0,1.35.39,1.43.89l.73,8.33c0,.82-.96,1.5-2.16,1.5s-2.16-.67-2.16-1.5l.73-8.33c.08-.5.69-.89,1.43-.89ZM18.56,18.53c.37-.65,1.01-.98,1.48-.8l7.53,3.53c.71.41.81,1.59.21,2.64-.6,1.05-1.67,1.54-2.37,1.13l-6.8-4.8c-.39-.33-.42-1.05-.05-1.69ZM9.61,18.53c.37.65.34,1.37-.05,1.7l-6.8,4.8c-.71.41-1.77-.09-2.37-1.13-.6-1.05-.5-2.22.21-2.64l7.53-3.53c.47-.18,1.11.15,1.48.8Z"},"uber":{"viewBox":"-0.8 7.2 7.9 9.6","color":"#000000","path":"M0 7.97v4.958c0 1.867 1.302 3.101 3 3.101.826 0 1.562-.316 2.094-.87v.736H6.27V7.97H5.082v4.888c0 1.257-.85 2.106-1.947 2.106-1.11 0-1.946-.827-1.946-2.106V7.971H0z"},"lyft":{"viewBox":"0 0 24 24","color":"#FF00BF","path":"M4.38 15.883c.036.042.125.135.125.135s-.094.059-.152.086a3.046 3.046 0 0 1-1.28.286C1.593 16.39 0 15.29 0 12.878v-8.78h3.512v9.365c0 .95.306 1.781.867 2.42zM24 11.122V7.61h-1.253c-.524-2.76-3.425-4.574-6.341-3.484-1.624.607-2.943 2.548-2.943 4.282v7.979a1608.8 1608.8 0 0 0 .153 0 3.495 3.495 0 0 0 2.38-1.077c.632-.658.98-1.522.98-2.432h1.463V9.366h-1.463V8.4c0-.375.198-.726.526-.909.9-.5 1.815.143 1.815.996v3.22c0 1.273.48 2.456 1.354 3.329a4.666 4.666 0 0 0 3.178 1.351H24v-3.51a1.17 1.17 0 0 1-1.17-1.17v-.586H24zm-14.927 1.17a.585.585 0 0 1-1.17 0V7.61H4.39v5.853a2.928 2.928 0 0 0 4.83 2.224c-.055.433-.294.792-.69 1.04-.373.234-.857.357-1.402.357a3.83 3.83 0 0 1-1.65-.382s-.093-.044-.21-.11v3.119a6.65 6.65 0 0 0 2.468.484c1.312 0 2.51-.41 3.371-1.155.967-.836 1.478-2.056 1.478-3.528V7.61H9.073v4.683z"},"door":{"viewBox":"0 0 24 24","color":"#FF3008","path":"M23.071 8.409a6.09 6.09 0 00-5.396-3.228H.584A.589.589 0 00.17 6.184L3.894 9.93a1.752 1.752 0 001.242.516h12.049a1.554 1.554 0 11.031 3.108H8.91a.589.589 0 00-.415 1.003l3.725 3.747a1.75 1.75 0 001.242.516h3.757c4.887 0 8.584-5.225 5.852-10.413"},"eats":{"viewBox":"0 0 24 24","color":"#06C167","path":"M0 2.8645v4.9972c0 1.8834 1.3315 3.1297 3.0835 3.1297a2.9652 2.9652 0 0 0 2.1502-.876v.7425H6.445V2.8645H5.223v4.9339c0 1.2642-.8696 2.1198-1.9954 2.122-1.1386-.0023-1.997-.834-1.997-2.122V2.8645zm7.3625 0v7.9934h1.163v-.7318a2.9915 2.9915 0 0 0 2.1177.876c1.714.048 3.1295-1.3283 3.1295-3.0429s-1.4155-3.091-3.1295-3.0429a2.9674 2.9674 0 0 0-2.107.876V2.8645zm9.8857 2.0561c-1.6752-.0074-3.0369 1.3492-3.0356 3.0245 0 1.7366 1.3732 3.0373 3.1537 3.0373a3.123 3.123 0 0 0 2.5578-1.2438l-.8495-.6177a2.0498 2.0498 0 0 1-1.7083.8585c-.9763.0126-1.8147-.6915-1.971-1.6553h4.818v-.379c0-1.734-1.254-3.0238-2.9638-3.0245zm6.1632.0667a1.5943 1.5943 0 0 0-1.376.7657v-.7186h-1.163v5.8235h1.1741V7.5465c0-.9023.5581-1.4847 1.3268-1.4847h.4949V4.9886c-.1576.0013-.3186-.0009-.4568-.0013zm-6.2034.944a1.844 1.844 0 0 1 1.8337 1.486H15.424a1.844 1.844 0 0 1 1.784-1.486zm-6.6589.0056c1.1223-.0084 2.0365.8992 2.0364 2.0215-.0026 1.1203-.914 2.0258-2.0343 2.021a2.0151 2.0151 0 0 1-1.4159-.5987A2.0152 2.0152 0 0 1 8.55 7.9592a2.0152 2.0152 0 0 1 .5838-1.422 2.0152 2.0152 0 0 1 1.4153-.6003zM0 12.9864v7.9716h5.7222v-1.3666H1.5458v-1.971h4.0647v-1.314H1.5458v-1.9556h4.1764v-1.3644zm14.5608.4097v1.6861h-1.1519v1.338h1.1545v3.143c0 .7927.5712 1.4209 1.6005 1.4209h1.6425L17.8 19.646h-1.1412c-.3482 0-.5714-.1509-.5714-.464v-2.7683H17.8v-1.3316h-1.7062v-1.686zm-5.2974 1.5275c-1.7348-.0103-3.141 1.4035-3.1214 3.1382.0196 1.7346 1.4575 3.1163 3.1915 3.0668a2.9915 2.9915 0 0 0 1.912-.6655v.532h1.5175v-5.9129h-1.509v.5257a3.0047 3.0047 0 0 0-1.9205-.6835c-.0244-.0007-.0492-.0006-.0701-.0008zm11.771.0077c-1.5855 0-2.7002.6437-2.7002 1.8854 0 .8607.6132 1.4213 1.936 1.695l1.4478.3286c.5694.1095.7224.2585.7224.4906 0 .3701-.438.6022-1.1279.6022-.876 0-1.3774-.1907-1.5723-.8477h-1.533c.219 1.2307 1.1563 2.05 3.0484 2.05h.0022c1.752 0 2.7422-.819 2.7422-1.9534 0-.8059-.5847-1.4084-1.8089-1.6668l-1.2943-.2605c-.7511-.1358-.988-.2738-.988-.5454 0-.357.3616-.5757 1.0295-.5757.7227 0 1.2527.1925 1.406.8473h1.5175c-.0854-1.2286-.9899-2.0497-2.8273-2.0497zM9.467 16.1815c1.0092.0096 1.8188.8369 1.8067 1.8461.0014 1.0046-.8198 1.816-1.8243 1.8025-1.0075-.0048-1.8203-.8256-1.8155-1.833.0048-1.0076.8255-1.8204 1.833-1.8156z"},"instacart":{"viewBox":"0 0 24 24","color":"#43B02A","path":"M15.629 9.619c1.421 1.429 2.58 3.766 1.917 5.152-1.778 3.715-15.04 10.226-16.169 9.1C.252 22.746 6.768 9.476 10.481 7.697c1.388-.66 3.724.51 5.152 1.92l-.005.014v-.012zm7.028-1.566c-.231-.855-.821-1.717-1.7-1.82-1.61-.186-4.151 2.663-3.971 3.339.181.69 3.766 1.875 5.1.915.691-.494.781-1.56.556-2.414l.015-.02zM17.666.158c1.198.324 2.407 1.148 2.551 2.382.261 2.259-3.732 5.819-4.68 5.564-.948-.251-2.618-5.284-1.269-7.162.695-.972 2.201-1.106 3.399-.788v.004h-.001z"}};
const platforms={Uber:"uber","Uber Eats":"eats",Lyft:"lyft",DoorDash:"door",Instacart:"instacart",Spark:"spark",Amazon:"amazon"};
const paths={
 all:'M3 6h7l2 2h9v12H3Z', filing:'M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6m-6 4h6',
 docket:'M4 7h16M4 12h16M4 17h16', index:'M5 5h14v14H5z M9 9h6m-6 4h6',
 court:'m12 3 8 5H4z M5 20h14 M7 10v7m5-7v7m5-7v7',
 location:'M12 22s7-5.5 7-12a7 7 0 0 0-14 0c0 6.5 7 12 7 12z M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
 issue:'M5 5h14v14H5z M8 9h8m-8 3h8m-8 3h4', context:'M3 5h6l3 2 3-2h6v14h-6l-3 2-3-2H3z M12 7v14 M6 9h3m-3 4h3m6-4h3m-3 4h3', reason:'M5 5h14v14H5z M8 9h8m-8 3h8m-8 3h4',
 year:'M6 3v4m12-4v4M3 10h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z',
 flag:'M5 22V3h14l-3 5 3 5H5', physical:'M4 20h16M6 5v15m6-15v15m6-15v15M8 12l4-4 4 4',
 amazon:'M3 7 12 3l9 4v10l-9 4-9-4z M3 7l9 5 9-5M12 12v9',
 limited:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z M12 7v6m0 3v.5'
};
const has=(r,...slots)=>r.facets.some(f=>slots.includes(f?.slot)&&plain(f?.text));
const localCue=/(?:san diego|otay mesa|camp pendleton|san ysidro|miramar|oceanside|chula vista|el cajon|escondido|boulevard|vista\b|fallbrook|la mesa|national city|santee|ramona)/i;
const quicks=[
 ['', 'All dockets', 'all', ()=>true],
 ['context','Context + ruling','context',r=>has(r,'background')&&(has(r,'decision','reasoning')||r.court.some(v=>/ordered|granted|denied|dismissed/i.test(v)))],
 ['reason','Court reasoning','reason',r=>has(r,'reasoning')],
 ['physical','Documented outcome','physical',r=>r.outcome.includes('Release documented')||r.outcome.includes('Removal documented')],
 ['local','San Diego-area mentions','location',r=>r.places.some(v=>localCue.test(v)&&!/not established|not reported|outside|disputed|conflicting/i.test(v))],
 ['limited','No readable filing','limited',r=>r.evidence!=='filing']
];
const groups=[
 {key:'review',label:'Evidence reviewed',icon:'filing',vals:r=>[r.review],show:v=>labels[v],order:['individual','screened','docket','index'],open:true},
 {key:'court',label:'Court action',icon:'court',vals:r=>r.court.length?r.court:['Action not identified'],open:true},
 {key:'issues',label:'Issues mentioned',icon:'issue',vals:r=>r.issues.length?r.issues:['Issue not identified']},
 {key:'outcome',label:'Physical outcome',icon:'physical',vals:r=>r.outcome.split('/').map(x=>x.trim()).filter(Boolean),show:v=>v==='Not established'?'No documented release or removal':v,order:['Release documented','Removal documented','Not established']},
 {key:'places',label:'Location mentioned',icon:'location',vals:r=>r.places.length?r.places:['Location not established']},
 {key:'year',label:'Filing year',icon:'year',vals:r=>[r.year||'Date not established'],reverse:true},
 {key:'platform',label:'Reported platform',icon:'filing',vals:r=>r.platform?[r.platform]:[],when:r=>Boolean(r.platform),useBrand:true}
];
let rows=[], found=[], shown=0, activeQuick='', flagOnly=false, saved=readFlags()??new Set(), observers=null;
const choices=new Map(), filters=new Map(), quickButtons=new Map(), openIds=new Set();
let drawn=new Map(), afterDraw=0;
function readFlags(){
 try{const v=JSON.parse(localStorage.getItem(flagKey)??localStorage.getItem(legacyKey)??'[]');return new Set(Array.isArray(v)?v.filter(x=>typeof x==='string'&&caseId.test(x)):[]);}
 catch{return null;}
}
function writeFlag(id){
 saved=readFlags()??saved;
 if(saved.has(id))saved.delete(id);else saved.add(id);
 try{localStorage.setItem(flagKey,JSON.stringify([...saved])); $('flag-note').hidden=true;}
 catch{$('flag-note').hidden=false;$('flag-note').textContent='Browser storage unavailable. Flags may not persist.';}
}
function date(v){if(!/^\d{4}-\d\d-\d\d$/.test(v||''))return '';const d=new Date(v+'T12:00:00Z');return Number.isNaN(d.getTime())?'':df.format(d);}
function add(p,t,s,c){const e=document.createElement(t);if(s)e.textContent=s;if(c)e.className=c;p.append(e);return e;}
function icon(p,c,n){const s=add(p,'span','',c);s.dataset.icon=n;s.setAttribute('aria-hidden','true');const ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg'), path=document.createElementNS(ns,'path');for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round'}))svg.setAttribute(k,v);path.setAttribute('d',paths[n]||paths.docket);svg.append(path);s.append(svg);return s;}
function brand(p,c,platform){const type=platforms[platform];if(!type)return icon(p,c,'filing');const mark=brandMarks[type];if(!mark)return icon(p,c,type);const box=add(p,'span','',c), ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');box.dataset.icon=type;box.setAttribute('aria-hidden','true');svg.setAttribute('viewBox',mark.viewBox);svg.setAttribute('class','brand-mark');path.setAttribute('fill',mark.color);path.setAttribute('d',mark.path);svg.append(path);box.append(svg);return box;}
function plain(x){return typeof x==='string'?x.trim():'';}
function values(x){return Array.isArray(x)?[...new Set(x.map(plain).filter(Boolean))]:[];}
function safeDocket(v,withAnchor=false){
 try{
 const u=new URL(v);if(u.protocol!=='https:'||u.username||u.password||u.search||u.port)return '';
 const host=u.hostname, p=u.pathname;let path='';
 if(host==='habeasdockets.org'&&/^\/dockets\/docket\/\d+\/$/.test(p)) path=p;
 else if((host==='www.courtlistener.com'||host==='courtlistener.com')&&/^\/docket\/\d+(?:\/|$)/.test(p))path=p.match(/^\/docket\/\d+/)[0]+'/';
 else if(host==='dockets.justia.com'&&/^\/docket\/california\/casdce\/\d(?::|%3A)20\d{2}cv\d+\/\d+\/?$/i.test(p))path=p;
 else if(host==='www.govinfo.gov'&&/^\/app\/details\/USCOURTS-casd-\d_\d{2}-cv-\d+(?:\/context)?\/?$/i.test(p))path=p;
 if(!path)return '';
 const hash=withAnchor&&/^#(?:entry[-_]?\d+|docket-entry-\d+)$/.test(u.hash)?u.hash:'';
 return u.origin+path+hash;
 }catch{return '';}
}
function link(p,label,url){if(!url)return;const a=add(p,'a',label,'source');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',label.replace(' ↗','')+' (opens in a new tab)');}
function normalizeBrief(raw){
 if(!Array.isArray(raw))return [];
 const out=[],seen=new Set();
 for(const item of raw){
  const label=plain(item?.label),text=plain(item?.text),key=text.replace(/\s+/g,' ').toLocaleLowerCase();
  if(!label||!text||seen.has(key))continue;
  seen.add(key);out.push({label,text,source:item.source||{}});
 }
 return out;
}
function normalize(r){
 const evidence=['filing','docket','index'].includes(r.evidence)?r.evidence:'index';
 const review=Object.hasOwn(labels,r.review)?r.review:evidence==='filing'?'screened':evidence;
 const row={id:r.id,title:plain(r.title)||'Immigration detention challenge',year:String(r.year||''),filedOn:plain(r.filedOn),description:plain(r.description),summary:plain(r.summary)||'Case-specific details have not been established from the available record.',evidence,review,court:values(r.court),issues:values(r.issues),places:values(r.places),outcome:plain(r.outcome)||'Not established',brief:normalizeBrief(r.brief),facets:Array.isArray(r.facets)?r.facets:[],docketUrl:safeDocket(r.docketUrl),platform:Object.hasOwn(platforms,plain(r.platform))?plain(r.platform):''};
 row.search=[row.id,row.filedOn,row.title,row.description,row.summary,row.outcome,row.platform,labels[review],...row.court,...row.issues,...row.places,...row.facets.map(x=>plain(x?.text)),...row.brief.map(x=>x.label+' '+x.text)].join(' ').toLocaleLowerCase();
 return row;
}
function opinionLink(value,id){
 try{
  const u=new URL(value), key='USCOURTS-casd-'+id.replace(':','_');
  if(u.origin!=='https://www.govinfo.gov'||u.username||u.password||u.search)return '';
  const prefix='/content/pkg/'+key+'/pdf/'+key+'-';
  return u.pathname.startsWith(prefix)&&/^\d{1,3}\.pdf$/.test(u.pathname.slice(prefix.length))&&/^#page=[1-9]\d{0,2}$/.test(u.hash)?u.href:'';
 }catch{return '';}
}
function citeBrief(p,source,mainDocket,id){
 const opinion=opinionLink(source.url,id),safe=opinion||safeDocket(source.url,true);
 const ecf=source.ecf&&/^\d+(?:-\d+)?$/.test(String(source.ecf))?'ECF '+source.ecf:'';
 const page=Number.isInteger(source.page)&&source.page>0?'p. '+source.page:'';
 const sourceType=({reviewed:'Filing reviewed',screened:'Filing screened',docket:'Docket entry',index:'Docket index'})[source.grade]||'';
 const meta=[plain(source.attribution)||sourceType,date(source.date),ecf,page].filter(Boolean).join(' · ');
 if(meta)add(p,'p',meta,'facet-meta');
 if(safe&&safe!==mainDocket)link(p,opinion?'Read the court opinion ↗':safe.includes('#')?'Cited docket entry ↗':'Source docket ↗',safe);
}
function caseBrief(p,brief,mainDocket,id){
 const grouped=new Map();
 for(const entry of brief){if(!grouped.has(entry.label))grouped.set(entry.label,[]);grouped.get(entry.label).push(entry);}
 for(const [label,entries] of grouped){
  add(p,'h3',label);
  for(const entry of entries){const d=add(p,'div','','case-facet');add(d,'p',entry.text);citeBrief(d,entry.source,mainDocket,id);}
 }
}
function fill(p,r){
 if(r.brief.length)caseBrief(p,r.brief,r.docketUrl,r.id);
 else {
 add(p,'p',r.summary,'case-summary');
 for(const k of ordering){
  const facts=r.facets.filter(f=>f&&f.slot===k&&plain(f.text));
  if(!facts.length)continue;
  add(p,'h3',heading[k]);for(const f of facts){const d=add(p,'div','','case-facet');add(d,'p',plain(f.text));
   const meta=[plain(f.attribution),date(f.date),f.ecf&&/^\d+(?:-\d+)?$/.test(String(f.ecf))?'ECF '+f.ecf:'',Number.isInteger(f.page)&&f.page>0?'p. '+f.page:''].filter(Boolean).join(' · ');
   if(meta)add(d,'p',meta,'facet-meta');
   const safe=safeDocket(f.url,true); if(safe)link(d,safe.includes('#')?'Cited docket entry ↗':'Source docket ↗',safe);
  }
 }
 }
 if(r.docketUrl){const name=({'habeasdockets.org':'Habeas Dockets','www.courtlistener.com':'CourtListener','courtlistener.com':'CourtListener','dockets.justia.com':'Justia','www.govinfo.gov':'GovInfo'})[new URL(r.docketUrl).hostname];link(p,(name?name+' docket':'Public docket')+' ↗',r.docketUrl);}
}
const prefersReduced=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function motion(el,k,o){if(!prefersReduced()&&typeof el.animate==='function')el.animate(k,{duration:o||250,easing:'cubic-bezier(.2,.75,.3,1)'});}
function snap(){const m=new Map();if(prefersReduced())return m;for(const [id,node] of drawn){const b=node.getBoundingClientRect();if(b.bottom>=0&&b.top<innerHeight+70)m.set(id,b);}return m;}
function transit(before){if(prefersReduced())return;for(const [id,node] of drawn){const b=node.getBoundingClientRect();if(b.bottom<0||b.top>innerHeight+70)continue;const old=before.get(id);if(old){const x=old.left-b.left,y=old.top-b.top;if(Math.abs(x)>1||Math.abs(y)>1)motion(node,[{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate(0)'}]);}else motion(node,[{transform:'translateY(5px)',opacity:0},{transform:'none',opacity:1}],220);}}
function flagPaint(btn,r){const on=saved.has(r.id);btn.setAttribute('aria-pressed',String(on));btn.setAttribute('aria-label',(on?'Unflag ':'Flag ')+r.id);btn.title=on?'Remove flag':'Flag case';}
function card(r){
 const a=document.createElement('article');a.className='card';a.dataset.case=r.id;a.dataset.band=r.review==='individual'?'top':r.review==='screened'?'high':r.review==='docket'?'medium':'low';
 const b=add(a,'button','','card-toggle');b.type='button';b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls','peek-'+r.id);
 const top=add(b,'span','','cardtop'), identity=add(top,'span','','identity');if(r.platform)brand(identity,'symbol escalated',r.platform);else icon(identity,'symbol escalated',r.evidence);
 const label=add(identity,'span');add(label,'span',r.title,'workplace');if(r.places.length)add(label,'span',r.places[0],'location');if(r.platform)add(label,'span','Reported platform: '+r.platform,'caseid');add(label,'span',r.id,'caseid');
 const badges=add(top,'span','','card-badges');add(badges,'span',labels[r.review],'interest-badge');
 const facts=add(b,'span','','casefacts');if(r.filedOn)add(icon(facts,'filed','year'),'span',date(r.filedOn));
 const actions=r.court.filter(v=>!/not established|not identified|not recorded/i.test(v));
 if(actions.length)add(facts,'span',actions[0],'case-status').dataset.kind='neutral';
 const outcomes=r.outcome.split('/').map(s=>s.trim()).filter(s=>s==='Release documented'||s==='Removal documented');
 for(const out of outcomes)add(facts,'span',out,'case-status').dataset.kind=out==='Release documented'?'documented':'removal';
 if(!actions.length&&!outcomes.length)add(facts,'span','No court action identified','case-status').dataset.kind='check';
 const glance=add(b,'span',r.description||r.summary,'case-glance');
 const cue=add(b,'span','Read case details ↓','case-expand-cue');cue.setAttribute('aria-hidden','true');
 const flag=add(a,'button','','flag-toggle');flag.type='button';icon(flag,'flag-mark','flag');flagPaint(flag,r);flag.addEventListener('click',()=>{writeFlag(r.id);if(flagOnly||$('sort').value==='flagged')draw();else{flagPaint(flag,r);paintCounts();}});
 const peek=add(a,'div','','peek');peek.id='peek-'+r.id;peek.hidden=true;let loaded=false;
 const paint=()=>{const on=openIds.has(r.id);if(on&&!loaded){fill(peek,r);loaded=true;}b.setAttribute('aria-expanded',String(on));a.classList.toggle('is-open',on);peek.hidden=!on;if(!r.description||r.description===r.summary||r.brief.some(x=>x.text===r.description)){glance.hidden=on;glance.setAttribute('style',on?'display:none':'');}cue.textContent=on?'Collapse case details ↑':'Read case details ↓';};
 b.addEventListener('click',()=>{const before=snap();if(openIds.has(r.id))openIds.delete(r.id);else openIds.add(r.id);paint();transit(before);});
 paint();return a;
}
function matchGroup(r,key,val){return !val||groups.find(g=>g.key===key).vals(r).includes(val);}
function enabled(r,skip){return [...filters.entries()].every(([k,v])=>k===skip||matchGroup(r,k,v));}
function query(){return $('search').value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);}
function selectButton(p,name,count,iconName,platform){
 const b=add(p,'button','','type-button');b.type='button';if(platform)brand(b,'status-icon',platform);else icon(b,'status-icon',iconName);add(b,'span',name);add(b,'span',nf.format(count),'type-count filter-count');return b;
}
function makeFilters(){
 for(const g of groups){
  if(g.when&&!rows.some(g.when))continue;
  const details=add($('facet-groups'),'details','','sidebar-group');if(g.open)details.open=true;add(details,'summary',g.label);
  const nav=add(details,'nav','','type-list');nav.setAttribute('aria-label',g.label);
  const keys=[...new Set(rows.flatMap(g.vals))];const ranking=new Map((g.order||[]).map((x,i)=>[x,i]));
  keys.sort((a,b)=>(ranking.get(a)??99)-(ranking.get(b)??99)||(g.reverse?b.localeCompare(a):a.localeCompare(b)));
  const map=new Map();for(const k of ['',...keys]){
   const name=k?(g.show?g.show(k)||k:k):'Any '+({review:'evidence',court:'court action',issues:'issue',outcome:'outcome',places:'location',year:'year',platform:'platform'}[g.key]||'');const b=selectButton(nav,name,0,k?g.icon:'all',g.useBrand&&k);
   b.addEventListener('click',()=>{if(!k||filters.get(g.key)===k)filters.delete(g.key);else filters.set(g.key,k);draw();});map.set(k,b);
  }choices.set(g.key,map);
 }
 for(const [k,name,symbol] of quicks){const b=add($('chips'),'button','','chip');b.type='button';b.dataset.band=k||'all';icon(b,'chip-icon',symbol);add(b,'span',name);add(b,'span','','num');b.addEventListener('click',()=>{if(!k)reset();else{activeQuick=activeQuick===k?'':k;draw();}});quickButtons.set(k,b);}
}
function paintCounts(){
 $('flags-count').textContent=nf.format(rows.reduce((n,r)=>n+Number(saved.has(r.id)),0));
 $('flagged-only').setAttribute('aria-pressed',String(flagOnly));
 const terms=query(), inQuery=r=>(!flagOnly||saved.has(r.id))&&terms.every(q=>r.search.includes(q));
 const quick=quicks.find(x=>x[0]===activeQuick)[3];
 const slice=rows.filter(inQuery);
 for(const [k,b] of quickButtons){
  b.setAttribute('aria-pressed',String(k===activeQuick&&Boolean(k||(!terms.length&&!filters.size&&!flagOnly))));
  const where=quicks.find(x=>x[0]===k)[3];
  b.lastElementChild.textContent=nf.format(k?slice.filter(r=>enabled(r)&&where(r)).length:rows.length);
 }
 for(const [k,map] of choices){
  const scope=slice.filter(r=>quick(r)&&enabled(r,k));
  for(const [v,b] of map){const on=v===(filters.get(k)||''),count=v?scope.filter(r=>matchGroup(r,k,v)).length:scope.length;b.setAttribute('aria-pressed',String(on));b.disabled=Boolean(v&&!on&&!count);b.lastElementChild.textContent=nf.format(count);}
 }
}
function foot(){const remaining=found.length-shown;$('more').hidden=remaining<=0;if(remaining>0)$('more').textContent='Show '+nf.format(Math.min(batch,remaining))+' more';$('count').textContent=nf.format(found.length)+' of '+nf.format(rows.length)+' dockets'+(remaining>0?' · '+nf.format(shown)+' shown':'')+(flagOnly?' · Flagged only':'');}
function next(){
 if(shown>=found.length)return;
 const frag=document.createDocumentFragment();for(const r of found.slice(shown,shown+batch)){const a=card(r);drawn.set(r.id,a);frag.append(a);}
 $('grid').append(frag);shown=Math.min(shown+batch,found.length);foot();
}
function detailDepth(r){
 const briefLabels=new Set(r.brief.filter(x=>x.source.grade==='reviewed').map(x=>x.label));
 const verified=['Background','Arguments','Court’s reasoning','Court ruling','Custody outcome'].filter(x=>briefLabels.has(x)).length;
 const facets=new Set(r.facets.filter(f=>['background','argument','reasoning','decision','outcome'].includes(f?.slot)&&plain(f.text)).map(f=>f.slot)).size;
 return Math.max(verified,facets)+Number(briefLabels.has('Court’s reasoning'))+Number(verified>=3);
}
function draw(){
 const terms=query(), quick=quicks.find(x=>x[0]===activeQuick)[3], sort=$('sort').value;
 found=rows.filter(r=>(!flagOnly||saved.has(r.id))&&quick(r)&&enabled(r)&&terms.every(q=>r.search.includes(q)));
 const newest=(a,b)=>b.filedOn.localeCompare(a.filedOn)||b.id.localeCompare(a.id);
 found.sort(sort==='oldest'?(a,b)=>newest(b,a):sort==='depth'?(a,b)=>detailDepth(b)-detailDepth(a)||reviewRank[b.review]-reviewRank[a.review]||newest(a,b):sort==='flagged'?(a,b)=>Number(saved.has(b.id))-Number(saved.has(a.id))||newest(a,b):newest);
 const old=snap(), oldNodes=drawn;drawn=new Map();const frag=document.createDocumentFragment();
 shown=0;
 if(!found.length)add(frag,'p',flagOnly&&!rows.some(r=>saved.has(r.id))?'No flagged dockets yet. Use the flag on any card to save it in this browser.':'No matches. Clear a filter or try a different keyword.','zero');
 else for(const r of found.slice(0,batch)){const a=oldNodes.get(r.id)||card(r);const flag=a.querySelector('.flag-toggle');if(flag)flagPaint(flag,r);drawn.set(r.id,a);frag.append(a);shown++;}
 $('grid').replaceChildren(frag);transit(old);foot();paintCounts();$('reset').hidden=!terms.length&&!filters.size&&!flagOnly&&!activeQuick;
}
function reset(){filters.clear();flagOnly=false;activeQuick='';$('search').value='';draw();}
function toggleMobile(){const open=$('facets').dataset.mobileExpanded!=='true';$('facets').dataset.mobileExpanded=String(open);$('filter').setAttribute('aria-expanded',String(open));if(open){const h=$('facet-title');h.setAttribute('tabindex','-1');h.focus?.();}}
async function start(){
 try{
  const resp=await fetch('/ICE2/cases.json.gz?v=case-outcomes1',{credentials:'same-origin',cache:'no-cache'});if(!resp.ok)throw Error('HTTP '+resp.status);
  const b=new Uint8Array(await resp.arrayBuffer());
  let d;
  if(b[0]===0x1f&&b[1]===0x8b){
   if(typeof DecompressionStream!=='function')throw Error('Browser cannot decompress this index');
   d=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  }else d=JSON.parse(new TextDecoder().decode(b));if(!Array.isArray(d.cases)||!d.cases.length||d.cases.some(r=>typeof r.id!=='string'||!caseId.test(r.id))||new Set(d.cases.map(r=>r.id)).size!==d.cases.length)throw Error('Unexpected case file');
  rows=d.cases.map(normalize);
  $('total').textContent=nf.format(rows.length)+' federal dockets · Southern District of California';
  makeFilters();
  if(typeof URLSearchParams==='function'&&globalThis.location?.search){
   const request=new URLSearchParams(globalThis.location.search), exact=request.get('case'), month=request.get('month');
   if(caseId.test(exact||'')&&rows.some(r=>r.id===exact)){
    $('search').value=exact;openIds.add(exact);
   }else if(/^20\d{2}-(?:0[1-9]|1[0-2])$/.test(month||'')){
    $('search').value=month;
   }
  }
  $('flagged-only').addEventListener('click',()=>{flagOnly=!flagOnly;draw();});
  $('sort').addEventListener('change',draw);$('search').addEventListener('input',()=>{clearTimeout(afterDraw);afterDraw=setTimeout(draw,65);});
  $('reset').addEventListener('click',()=>{reset();$('search').focus?.();});$('filter').addEventListener('click',toggleMobile);
  $('search').addEventListener('keydown',e=>{if(e.key==='Escape'&&$('search').value){e.preventDefault();$('search').value='';draw();}});
  $('more').addEventListener('click',next);
  if('IntersectionObserver'in globalThis){observers=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))next();},{rootMargin:'150px 0px'});observers.observe($('more'));}
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('search').focus();}});
  for(const ev of ['storage','pageshow'])globalThis.addEventListener(ev,e=>{if(ev==='storage'&&e.key!==flagKey&&e.key!==legacyKey&&e.key!==null)return;saved=readFlags()??saved;draw();});
  $('review').hidden=$('tools').hidden=false;$('status').hidden=true;draw();
 }catch(error){console.error(error);$('status').textContent='The case index couldn’t load. Reload the page to try again.';}
}
void start();
})();
