import {atlas, figures, create, restore, begin, tick, phase, progress, total, interact, suggest} from './agency.mjs';
import {paintWorld, skyFigure} from './world.js';

const $=id=>document.getElementById(id);
const key='cassiopeia.sky.v1';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const leads=[...document.querySelectorAll('[data-lead]')];
let durable=true;
let state=load(), manual=null, lastPose='', cover='', writer=false;
let release, pending=false, interval, feedbackTimer;

function load() {
  try {
    const raw=JSON.parse(localStorage.getItem(key));
    return raw?.version===1 ? restore(raw) : create(Math.random);
  } catch { return create(Math.random); }
}
function save() {
  if(!writer) return;
  try { localStorage.setItem(key,JSON.stringify(state)); }
  catch { durable=false; }
}

// Only the visible lock holder advances the clock. No subtraction of real
// timestamps on wake-up, no animation queue, no progress in a hidden tab.
function takeTurn() {
  if(document.hidden || writer || pending) return;
  if(!navigator.locks || !durable) { activate(); return; }
  pending=true;
  navigator.locks.request(key,{ifAvailable:true},async lock=>{
    pending=false;
    if(document.hidden) return;
    if(!lock) { paint();return; }
    await new Promise(done=>{
      release=done;
      activate();
    });
  }).catch(()=>{pending=false;durable=false;activate();});
}
function activate() {
  if(document.hidden) return;
  writer=true;
  if(durable) state=load();
  begin(state);
  save();
  paint();
}
function sleep() {
  clearInterval(interval);
  save();
  writer=false;
  release?.();
  release=null;
  manual=null;
  lastPose='';
}
function wake() {
  if(document.hidden) return;
  clearInterval(interval);
  takeTurn();
  interval=setInterval(()=>{
    if(document.hidden) return;
    if(!writer) {takeTurn();return;}
    if(manual) {
      if(manual.until && performance.now()>=manual.until) handBack();
      return;
    }
    if(state.paused || settings.open || book.open) return;
    tick(state,Date.now());
    save();
    paint();
  },1000);
}
document.addEventListener('visibilitychange',()=>document.hidden ? sleep() : wake());
window.addEventListener('pagehide',sleep);
window.addEventListener('pageshow',e=>{if(e.persisted) wake();});
window.addEventListener('storage',event=>{
  if(event.key!==key || !durable || writer && navigator.locks) return;
  state=load();
  if(!document.hidden) paint();
});

const activities={explore:'Stargazing', read:'Reading', reflect:'Sketching', arrange:'Drawing stars', rest:'Resting'};
function expression(p,step) {
  const a=state.affect;
  if(!p) {
    const h=state.history[0];
    if(!h || h.goal==='rest') return 'idle';
    if(!h.success) return a.frustration>30 ? 'thinking' : 'curious';
    if(h.goal==='arrange' && a.satisfaction>60) return a.energy>52 ? 'excited' : 'giggle';
    return a.energy<25 ? 'sleepy_yawn' : 'idle';
  }
  if(!step) return 'idle';
  if(step===2) {
    if(p.goal==='rest') return 'rest';
    if(p.goal==='arrange') return 'review';
    return a.uncertainty>45 ? 'thinking' : 'idle';
  }
  if(p.goal==='rest') return 'sleepy_yawn';
  if(p.goal==='explore') return a.curiosity>60 ? 'look' : 'curious';
  if(p.goal==='arrange') return a.uncertainty>40 ? 'ponder' : 'thinking';
  return p.goal==='reflect' || a.frustration>15 ? 'ponder' : 'review';
}
function express(name) {
  document.dispatchEvent(new CustomEvent('cassi:express',{detail:name}));
}
function paint() {
  const paused=state.paused, p=manual ? null : state.plan, step=phase(p);
  const still=paused || !writer;
  const mode=manual ? 'manual' : still ? 'paused' : 'active';
  document.body.dataset.life=mode;
  $('pause-life').disabled=!writer;
  const action=paused ? 'Resume' : 'Pause';
  $('pause-label').textContent=action;
  $('pause-life').title=writer ? action+' Cassi’s activities' : 'Active in another tab';
  $('pause-life').setAttribute('aria-label',$('pause-life').title);
  $('pause-life').querySelector('path').setAttribute('d',paused ? 'M6 4v16l14-8z' : 'M6 4h4v16H6zm8 0h4v16h-4z');
  for(const el of leads) el.disabled=still;
  $('hand-back').hidden=!manual || !manual.held;
  $('hint').hidden=!$('hand-back').hidden;
  if(!feedbackTimer) defaultHint();
  const caption=manual ? '' : !writer ? 'Another tab is open' : paused ? 'Paused' : p ? activities[p.goal] : '';
  $('life-note').hidden=!caption;
  $('state').hidden=!!caption;
  if($('life-note').textContent!==caption) $('life-note').textContent=caption;
  paintWorld({goal:p?.goal,step,pattern:state.pattern,paused:still,target:p?.id,
    marks:p ? state.memory[p.id].marks : 0,progress:progress(p),count:total(state)});
  const figure=state.pattern||'cassiopeia';
  if(figure!==cover) {
    cover=figure;
    document.querySelector('.cover-art').replaceChildren(skyFigure(cover));
  }
  if(manual || document.hidden) return;
  const pose=still || reduced.matches ? 'idle' : expression(p,step);
  const id=[mode,p?.goal,p?.id,step,state.history[0]?.time,reduced.matches].join('/');
  if(lastPose!==id) {
    lastPose=id;
    express(pose);
  }
}
function defaultHint() {
  $('hint').textContent=!writer ? 'Continue in the other tab.' : state.paused ?
    'You can still play together.' : 'Tap Cassi, the books or the stars.';
}
function signal(text) {
  clearTimeout(feedbackTimer);
  $('hint').textContent=text;
  feedbackTimer=setTimeout(()=>{feedbackTimer=null; defaultHint();},3500);
}
function handBack() {
  if(manual?.held) express('idle');
  manual=null;
  lastPose='';
  paint();
}
$('hand-back').onclick=handBack;
document.addEventListener('cassi:action',({detail})=>{
  if(!detail?.user) return;
  const held=['walk','run','rest'].includes(detail.action);
  manual={held,until:held ? 0 : performance.now()+8000};
  if(writer) {interact(state,detail.action);save();}
  paint();
});
$('day').addEventListener('click',()=>{
  if(writer){interact(state,'light');save();}
});
$('pause-life').onclick=()=>{
  if(!writer) return;
  state.paused=!state.paused;
  if(!state.paused) begin(state);
  if(manual?.held) express('idle');
  manual=null;
  clearTimeout(feedbackTimer);
  feedbackTimer=null;
  lastPose='';
  save();
  paint();
};
for(const el of leads) el.onclick=()=>{
  if(!writer || state.paused) return;
  if(manual) express('idle');
  manual=null;
  lastPose='';
  const goal=el.dataset.lead;
  suggest(state,goal);
  save();
  paint();
  signal({explore:'You pointed out the window.',read:'You offered a book.',arrange:'You pointed to the stars.'}[goal]);
};
reduced.addEventListener('change',()=>{manual=null;paint();});

// The atlas is a book of drawings and facts earned through completed work.
// It has no access to the visitor’s note, contact, or manual activity list.
const lines={
  cassiopeia:'Five bright stars make a W in the northern sky.',
  kite:'A loose thread of light trails behind the wind.',
  crown:'Three gold peaks, balanced on the edge of night.',
  sail:'Two little sails catch a breeze above the hills.',
  dipper:'A long handle, a shallow bowl, a scoop of sky.',
  flower:'Five petals unfold around a single spark.',
  arc:'A bridge just wide enough for the moon.'
};
const book=$('atlas'), settings=$('settings');
let pages=[], page=0;
function openPage(index) {
  page=(index+pages.length)%pages.length;
  const id=pages[page], m=state.memory[id], item=atlas[id];
  const pictured=id==='cassiopeia'||!!m?.solved;
  $('illustration').replaceChildren(skyFigure(id,{dots:!pictured}));
  $('plate-name').textContent=pictured ? item ? 'The '+item.name : 'Cassiopeia' : item.title;
  $('plate-line').textContent=pictured ? lines[id] : '';
  $('plate-fact').textContent=!item ? 'Cassi adds her own imaginary shapes to these pages as she draws them.' :
    m.learned ? item.fact : '';
  book.querySelector('.turn-page').hidden=pages.length<2;
}
$('open-atlas').onclick=()=>{
  pages=['cassiopeia',...figures.filter(id=>state.memory[id].solved||state.memory[id].learned)];
  openPage(Math.max(0,pages.indexOf(state.pattern)));
  book.showModal();
};
$('previous').onclick=()=>openPage(page-1);
$('next').onclick=()=>openPage(page+1);
book.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft') {
    e.preventDefault();openPage(page+(e.key==='ArrowRight'?1:-1));
  }
});
for(const button of document.querySelectorAll('[data-close]')) {
  button.onclick=()=>button.closest('dialog').close();
}
for(const dlg of [book,settings]) dlg.addEventListener('click',e=>{
  if(e.target!==dlg) return;
  const b=dlg.getBoundingClientRect();
  if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom) dlg.close();
});
function confirmReset(show) {
  $('reset-life').hidden=show;
  $('confirm-reset').hidden=!show;
}
$('preferences').onclick=()=>{
  confirmReset(false);
  $('reset-life').disabled=!writer;
  $('reset-status').textContent=writer ? '' : 'The room is open in another tab.';
  $('storage').textContent=durable ? 'Her atlas and memories stay in this browser.' : 'Storage is unavailable. This visit won’t be saved.';
  settings.showModal();
};
$('reset-life').onclick=()=>{confirmReset(true);$('keep-life').focus();};
$('keep-life').onclick=()=>{confirmReset(false);$('reset-life').focus();};
$('clear-life').onclick=()=>{
  if(!writer) return;
  state=create(Math.random);
  state.paused=true;
  clearTimeout(feedbackTimer);
  feedbackTimer=null;
  handBack();
  save();
  confirmReset(false);
  $('reset-status').textContent='The atlas is clear. Press play in the room to start again.';
  settings.querySelector('[data-close]').focus();
};
wake();
