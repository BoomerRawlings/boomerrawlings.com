// A small, synchronous model of a visible room. One tick = one attended second.
// No wall clock in the policy, hidden-tab work, user text or network inputs.
export const atlas = {
  kite: {name:'Kite', stars:6, gaps:0, detail:'a diamond with a curling tail',
    title:'Points of light', fact:'Stars seem to twinkle because moving layers of air bend their light.'},
  crown: {name:'Crown', stars:7, gaps:1, detail:'three peaks above a flat base',
    title:'A matter of distance', fact:'Two stars can look equally bright even if one gives off more light and lies much farther away.'},
  sail: {name:'Sail', stars:6, gaps:2, detail:'two sails sharing a mast',
    title:'Finding north', fact:'In the northern sky, Polaris stays close to the same spot as Earth turns.'},
  dipper: {name:'Dipper', stars:7, gaps:1, detail:'a bowl and a curved handle',
    title:'A shape inside a shape', fact:'The Big Dipper is an asterism, a familiar pattern within the larger constellation Ursa Major.'},
  flower: {name:'Flower', stars:6, gaps:2, detail:'five petals around a bright center',
    title:'A family of stars', fact:'The Pleiades are a cluster of young stars that formed from the same cloud of gas and dust.'},
  arc: {name:'Arc', stars:5, gaps:1, detail:'a shallow curve that rises in the middle',
    title:'Paths around the pole', fact:'A long exposure can turn stars into arcs of light as Earth rotates.'}
};
export const figures = Object.keys(atlas);
export const verbs = {explore:'Observe', read:'Read', arrange:'Trace', reflect:'Compare', rest:'Rest'};
const goals = Object.keys(verbs);
const duration = {explore:11, read:14, arrange:13, reflect:12, rest:19};
const effort = {explore:10, read:12, arrange:17, reflect:5, rest:0};
const baseline = {curiosity:64, energy:62, uncertainty:28, satisfaction:44, frustration:0};
const initial = {...baseline, energy:86, curiosity:79};
const map = (keys,fn) => Object.fromEntries(keys.map(k=>[k,fn(k)]));
const bound = (n,max=100) => Math.min(max,Math.max(0,n));
const number = (n,fallback=0,max=100) => Number.isFinite(n) ? bound(n,max) : fallback;
const integer = (n,max=1e9) => Math.floor(number(n,0,max));
const validId = id => figures.includes(id) ? id : null;
const smallText = value => typeof value==='string' ? value.slice(0,230) : '';
const vector = (obj,defaults) => map(Object.keys(defaults), k=>number(obj?.[k],defaults[k]));
const record = m => ({
  observations:integer(m?.observations), learned:m?.learned===true, marks:integer(m?.marks,7),
  studied:integer(m?.studied), compared:integer(m?.compared),
  misses:integer(m?.misses), solved:integer(m?.solved), insight:m?.insight===true,
  question:m?.question===true, last:integer(m?.last), interest:number(m?.interest,50)
});
export function create(random) {
  // A different passing sky per local room, reproducible on reload. The
  // first clear patch always contains a complete, beginner-friendly figure.
  const sky=figures.slice();
  if(random) for(let i=sky.length-1;i>1;i--) {
    const j=1+Math.floor(random()*i);
    [sky[i],sky[j]]=[sky[j],sky[i]];
  }
  return {version:1, time:0, paused:false, affect:{...initial}, memory:map(figures,()=>record()),
    preference:map(goals,()=>50), sky, focus:null, pattern:null, history:[], plan:null, suggestion:null, gap:0};
}
const legal = v => goals.includes(v?.goal) && validId(v?.id);
const fixedOption = o => ({id:o.id,goal:o.goal,score:integer(o.score,250),why:smallText(o.why)});
export function restore(raw) {
  const s=create();
  if(raw?.version!==1) return s;
  if(Array.isArray(raw.sky) && raw.sky.length===figures.length && figures.every(id=>raw.sky.includes(id)))
    s.sky=raw.sky.slice();
  s.time=integer(raw.time);
  s.paused=raw.paused===true;
  s.affect=vector(raw.affect,initial);
  s.preference=vector(raw.preference,s.preference);
  s.memory=map(figures,id=>{
    const m=record(raw.memory?.[id]);
    m.last=Math.min(m.last,s.time);
    m.marks=m.observations ? Math.min(atlas[id].stars,m.marks) : 0;
    return m;
  });
  s.pattern=validId(raw.pattern);
  s.focus=validId(raw.focus);
  s.gap=integer(raw.gap,5);
  s.history=Array.isArray(raw.history) ? raw.history.filter(legal).slice(0,40).map(h=>({
    ...fixedOption(h),at:integer(h.at,8e15),time:integer(h.time),outcome:smallText(h.outcome),
    success:h.success===true,delta:smallText(h.delta)
  })) : [];
  const p=raw.plan;
  if(legal(p) && Array.isArray(p.others) && Array.isArray(p.path) && p.path.every(k=>goals.includes(k))) {
    s.plan={...fixedOption(p),elapsed:integer(p.elapsed,duration[p.goal]-1),
      others:p.others.filter(legal).slice(0,3).map(fixedOption),path:p.path.slice(0,4),change:smallText(p.change)};
  }
  if(legal(raw.suggestion) && raw.suggestion.until>s.time)
    s.suggestion={id:raw.suggestion.id,goal:raw.suggestion.goal,until:integer(raw.suggestion.until,s.time+28)};
  return s;
}
function shift(s,deltas) {
  for(const [k,n] of Object.entries(deltas)) s.affect[k]=bound(s.affect[k]+n);
}
// The moving patch of clear sky influences attention, never offline time.
export const bright = s => s.sky[Math.floor(s.time/39)%s.sky.length];
export function phase(p) {
  if(!p) return null;
  if(p.elapsed<3) return 0;
  return p.elapsed<duration[p.goal]-3 ? 1 : 2;
}
export const progress = p => p ? p.elapsed/duration[p.goal] : 0;
export const total = s => figures.reduce((count,id)=>count+s.memory[id].solved,0);
export function label(o) {
  if(o.goal==='rest') return 'Rest by the lamp';
  if(o.goal==='read') return 'Read the '+atlas[o.id].name+' page';
  if(o.goal==='reflect') return 'Compare '+atlas[o.id].name+' notes';
  return verbs[o.goal]+' the '+atlas[o.id].name;
}
// Plans use observed evidence only. A first observation can miss faint points.
// Reading the plate or another pass at the window can resolve a mismatch.
function route(m,goal) {
  if(goal==='rest'||goal==='arrange') return [goal];
  if(goal==='reflect') return m.question ? [goal,'arrange'] : [goal];
  if(goal==='read'&&!m.observations) return [goal,'explore','arrange'];
  return [goal,'arrange'];
}
function reason(s,id,goal) {
  const m=s.memory[id], a=s.affect, n=atlas[id].name;
  if(goal==='rest') return a.frustration>48 ? 'Several difficult traces have built up frustration. Rest eases it.' :
    a.energy<40 ? 'Energy is low. A break now leaves enough for the next trace.' : 'A quiet interval would restore energy.';
  if(goal==='read') return m.question ? 'The last outline came up short. The guide marks a faint point.' :
    m.observations && !m.learned && !m.solved && s.preference.arrange<50 ? 'Recent sketches missed faint stars. Checking the guide first may save another attempt.' :
    !m.learned ? 'The page on “'+atlas[id].title+'” is still unread.' : 'It’s been a while since Cassi reviewed “'+atlas[id].title+'”.';
  if(goal==='reflect') return m.question ? 'The count was off. Comparing the sketch with the guide can recover a missed point.' :
    'Both the sketch and the book are available. Cassi can connect the two.';
  if(goal==='arrange') return m.solved ? 'The '+n+' is familiar. Repeating a known trace takes less guesswork.' :
    m.learned ? 'There’s a sketch and a guide to check it against. The outline is still unfinished.' :
    'Cassi has a sketch to try. Testing it now could reveal a missing point.';
  if(m.question) return 'A fresh look can reveal a star the last sketch missed.';
  if(!m.observations) return bright(s)===id ? 'The '+n+' is in the clearest part of the sky. It has no sketch yet.' :
    'There’s no sketch of the '+n+' yet, so a first look has more to teach.';
  return bright(s)===id ? 'The '+n+' has drifted back into clear view. It’s a good time to check its outline.' :
    'It’s been a while since Cassi checked this part of the sky.';
}
// Compare the expected benefit of an action with its own and its plan's
// energy costs. Preferences are slowly reinforced by outcomes, not visits.
export function candidates(s) {
  const a=s.affect, results=[];
  function offer(goal,id,value) {
    const m=s.memory[id], path=route(m,goal);
    const budget=path.reduce((sum,k)=>sum+effort[k],0);
    const recent=s.history.slice(0,4).reduce((v,h,i)=>v+
      (h.goal===goal ? (h.id===id?27:10)/(i+1) : 0),0);
    let score=value+.27*(s.preference[goal]-50);
    if(goal!=='rest') {
      score+=.24*(m.interest-50)-Math.max(0,budget+12-a.energy)*1.35-recent;
      if(s.focus===id && !m.solved) score+=11;
      if(m.misses && m.question && goal==='arrange') return;
    }
    const suggested=s.suggestion?.goal===goal && s.suggestion.id===id;
    if(suggested) score+=36;
    const why=(suggested?'Your suggestion added weight. ':'')+reason(s,id,goal);
    results.push({goal,id,path,why,score:Math.round(bound(score,250))});
  }
  for(const id of figures) {
    const m=s.memory[id], fresh=!m.observations, drawn=!!m.solved;
    const opening=id===bright(s), wait=bound((s.time-m.last)/8,18);
    const revisit=drawn ? wait-12 : 0;
    const explore=17+.44*a.curiosity+(opening?24:0)+(fresh?24:0)+revisit;
    offer('explore',id,explore+(m.question?30:0)-(fresh||m.question||drawn?0:15));
    if(!m.learned || m.question || s.time-m.studied>260) {
      const caution=m.observations && !drawn && !m.learned ? bound((50-s.preference.arrange)*2.2,23) : 0;
      const review=m.learned ? bound((s.time-m.studied-260)/7,44) : 16+bound(s.time/14,37);
      offer('read',id,17+.4*a.uncertainty+.2*a.curiosity+review
        +(m.observations?10:0)+(m.question?27:0)+(opening?4:0)+caution);
    }
    if(m.observations && !m.question) {
      offer('arrange',id,30+(drawn?wait-5:39)+.29*a.satisfaction-.16*a.uncertainty
        -(a.frustration*.4)+(m.learned?8:0)+(opening?6:0));
    }
    if(m.observations && m.learned && (!m.insight || m.question || m.studied>m.compared)) {
      offer('reflect',id,54+.36*a.uncertainty+.64*a.frustration+(m.question?56:0)+(drawn?20:0));
    }
  }
  offer('rest',s.focus||bright(s),17+Math.max(0,61-a.energy)*2.45+.5*a.frustration);
  return results.sort((x,y)=>y.score-x.score);
}
function choose(s,change='') {
  const ranked=candidates(s);
  const pick=ranked[0];
  const used=new Set([pick.goal]);
  const others=[];
  for(const o of ranked) {
    if(!used.has(o.goal)) {others.push(fixedOption(o));used.add(o.goal);}
    if(others.length===3) break;
  }
  s.plan={...pick,elapsed:0,others,change};
  if(pick.goal!=='rest') s.focus=pick.id;
  if(s.suggestion?.goal===pick.goal && s.suggestion.id===pick.id) s.suggestion=null;
  s.gap=0;
}
export function begin(s) {
  if(!s.plan && !s.gap && !s.paused) choose(s);
}
// A lead changes the available evidence and priority, not an instruction
// queue. The highest-value compatible target is chosen by the same policy.
export function suggest(s,goal) {
  if(s.paused || !['explore','read','arrange'].includes(goal)) return '';
  s.suggestion=null;
  let pick=candidates(s).find(o=>o.goal===goal);
  if(!pick && goal==='arrange') {
    pick=candidates(s).find(o=>o.goal==='explore');
  }
  if(!pick && goal==='read') {
    pick=candidates(s).find(o=>o.goal==='reflect');
  }
  if(!pick) return 'All six pages are already in the atlas.';
  s.suggestion={id:pick.id,goal:pick.goal,until:s.time+28};
  shift(s,{curiosity:5});
  const old=s.plan;
  if(!old) { choose(s); }
  else if(old.goal!=='rest' && phase(old)<2) reconsider(s,'A suggestion changed the priorities.',5);
  if(s.plan?.goal===pick.goal && s.plan?.id===pick.id) {
    s.suggestion=null;
    return goal!==pick.goal ? (goal==='arrange'?'Cassi needs a sketch first.':'The pages are read. Cassi can compare notes.') :
      'That fits the plan. Cassi will '+label(pick).toLowerCase()+'.';
  }
  return s.plan?.goal==='rest' ? 'Cassi will weigh that idea after resting.' : 'Cassi will weigh that idea at the next decision.';
}
function reconsider(s,why,margin) {
  const p=s.plan;
  const ranked=candidates(s);
  const now=ranked.find(o=>o.goal===p.goal && o.id===p.id);
  if(!now || ranked[0].score>now.score+margin) choose(s,why+' Set aside “'+label(p)+'”.');
}
export function interact(s,name) {
  if(s.paused) return;
  if(name==='pet'||name==='wave') {
    shift(s,{satisfaction:4,frustration:-4});
    if(s.plan && s.plan.goal!=='rest') {
      const m=s.memory[s.plan.id];
      m.interest+=.12*(90-m.interest);
    }
  }
  if(name==='play') shift(s,{curiosity:6,energy:-3});
  if(name==='look'||name==='curious') shift(s,{curiosity:4});
  if(name==='light') shift(s,{curiosity:6,uncertainty:4});
}
function complete(s,at) {
  const p=s.plan, m=s.memory[p.id], item=atlas[p.id], n=item.name;
  const before={...s.affect};
  let outcome,success=true;
  shift(s,{energy:-effort[p.goal]});
  switch(p.goal) {
    case 'explore': {
      m.observations++;
      const found=m.marks;
      m.marks=Math.min(item.stars,found ? found+1 : item.stars-item.gaps+(m.learned?1:0));
      m.question=false;
      outcome='Spotted '+m.marks+' stars in the '+n+'. '+(!found?'A first sketch of '+item.detail+'.':
        m.marks>found?'One more point came into view.':'The view matched the earlier sketch.');
      shift(s,{curiosity:found?-11:-14,uncertainty:found?-5:9,satisfaction:found?-2:6});
      break;
    }
    case 'read': {
      const first=!m.learned;
      m.learned=true;
      m.studied=s.time;
      const extra=m.observations && m.marks<item.stars;
      if(extra) m.marks++;
      m.question=false;
      outcome=(first?'Read':'Revisited')+' “'+item.title+'”. '+(extra?'The diagram filled in one faint star.':item.fact);
      shift(s,{curiosity:5,uncertainty:-17,satisfaction:first?8:2,frustration:-9});
      break;
    }
    case 'arrange':
      if(m.marks===item.stars) {
        m.solved++;
        s.pattern=p.id;
        outcome=(m.solved===1?'Traced':'Redrew')+' the '+n+' with '+m.marks+' stars. '+(m.solved===1?'It now hangs in the window.':'The points still line up.');
        shift(s,{satisfaction:m.solved===1?18:7,curiosity:8,uncertainty:-10,frustration:-16});
        s.focus=null;
      } else {
        success=false;
        m.question=true;
        m.misses++;
        outcome='The '+n+' sketch had '+m.marks+' of '+item.stars+' stars. Cassi left the outline open for another look.';
        shift(s,{uncertainty:26,frustration:27,satisfaction:-9,curiosity:12});
      }
      break;
    case 'reflect': {
      m.insight=true;
      m.compared=s.time;
      const extra=m.marks<item.stars;
      if(extra) m.marks++;
      m.question=false;
      outcome='Compared the '+n+' with “'+item.title+'”. '+(extra?'Found a faint star in the margin.':'The two outlines matched.');
      shift(s,{uncertainty:-19,satisfaction:7,frustration:-23,curiosity:7});
      break;
    }
    case 'rest':
      outcome='Rested by the lamp. Energy rose from '+Math.round(before.energy)+' to '+Math.round(bound(before.energy+63))+'.';
      shift(s,{energy:63,frustration:-30,curiosity:8,uncertainty:-6});
  }
  if(p.goal!=='rest') {
    m.last=s.time;
    m.interest=bound(.82*m.interest+.18*(success?80:25));
    const reward=success ? (s.affect.satisfaction>before.satisfaction+6?83:58) : 18;
    s.preference[p.goal]=.75*s.preference[p.goal]+.25*reward;
  }
  const delta=Object.entries(before).map(([k,v])=>[k,Math.round(s.affect[k]-v)])
    .filter(([,v])=>v).map(([k,v])=>k+' '+(v>0?'+':'')+v).join(' · ');
  s.history.unshift({...fixedOption(p),at,time:s.time,outcome,success,delta});
  s.history.length=Math.min(40,s.history.length);
  s.plan=null;
  s.gap=4;
}
export function tick(s,at=0) {
  if(s.paused) return;
  s.time++;
  for(const k of Object.keys(baseline)) {
    const rate=k==='frustration' ? .014 : k==='energy' ? .004 : .011;
    s.affect[k]+=(baseline[k]-s.affect[k])*rate;
  }
  if(s.suggestion && s.time>=s.suggestion.until) s.suggestion=null;
  const glint=s.time%39===0;
  if(glint) shift(s,{curiosity:9});
  if(!s.plan) {
    if(s.gap) s.gap--;
    begin(s);
    return;
  }
  const p=s.plan;
  if(++p.elapsed>=duration[p.goal]) {complete(s,at);return;}
  // Recheck during work, with a switching cost to avoid churn. Finish the
  // final check even if something else catches the agent's attention.
  if(phase(p)<2 && p.goal!=='rest' && (glint || p.elapsed===4)) {
    reconsider(s,glint?'Another patch of sky cleared.':'The balance of effort changed.',glint?14:24);
  }
}
