const byId = id => document.getElementById(id);
const make = (name, text, cls) => {
  const el = document.createElement(name);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  return el;
};
const ui = Object.fromEntries(['launch','launch-status','quiz','questions','short-prompt','short-note','short-response','short-review','submit','next','end','quiz-status'].map(n=>[n,byId(n)]));
let bank, round, prev = [], prevShort, done = false;
const shuffle = a => {
  const copy = [...a];
  for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}
  return copy;
};
const choose = (xs,n,previous=[]) => shuffle(xs.filter(x=>!previous.includes(x.id))).slice(0,n);
async function openBank() {
  const res=await fetch('/brain/105/bank.json?v=lecture-evidence-1');
  if(!res.ok) throw new Error('The study bank could not load. Please try again.');
  const data=await res.json();
  if(data.mc.filter(x=>x.key.length).length<10||data.short.length<2)throw new Error('The study bank is incomplete.');
  return data;
}
function startRound() {
  const mc=choose(bank.mc.filter(x=>x.key.length),5,prev), short=choose(bank.short,1,[prevShort])[0];
  prev=mc.map(q=>q.id);prevShort=short.id;
  round={mc,short};done=false;
  ui.questions.replaceChildren();
  ui['short-prompt'].textContent=short.q;ui['short-note'].textContent=short.note??'';ui['short-note'].hidden=!short.note;ui['short-response'].value='';ui['short-response'].readOnly=false;
  ui['short-review'].replaceChildren();ui['short-review'].hidden=true;
  ui['quiz-status'].textContent='';ui.submit.hidden=false;ui.next.hidden=true;byId('browse').hidden=true;byId('bank-review').hidden=true;byId('bank-review-list').replaceChildren();
  mc.forEach((q,i)=>{
    const group=make('fieldset'), legend=make('legend',(i+1)+'. '+q.q);
    group.append(legend);
    shuffle(q.o.map((text,index)=>({text,index}))).forEach(({text,index},display)=>{
      const label=make('label',undefined,'choice'),input=make('input');
      input.type=q.key.length>1?'checkbox':'radio';input.name='q'+q.id;input.value=String(index);
      label.append(input,make('span',String.fromCharCode(65+display)+'. '+text));group.append(label);
    });
    ui.questions.append(group);
  });
  ui.quiz.hidden=false;ui.launch.hidden=true;ui.questions.querySelector('input')?.focus();
}
const stop = new Set('about above after again also and are because been before being both can could does during each even from have helps into just like more most much only other over same some such than that their them then there these they this those through too under used using vary were what when where which while will with without would your'.split(' '));
function terms(s){
  const t=String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim().split(/ +/);
  return new Set(t.filter(w=>w.length>3&&!stop.has(w)).map(w=>w.replace(/(ing|ed|s)$/,'')));
}
function keywordHint(point,response) {
  const words=[...terms(point)];
  return words.length>=2 && words.filter(w=>response.has(w)).length>=Math.max(2,Math.ceil(words.length*.45));
}
function reviewShort() {
  const area=ui['short-review']; area.hidden=false;
  const model=make('ul'); for(const point of round.short.points)model.append(make('li',point));
  area.append(make('h3','Model answer'),model);
  const evidence=make('section',undefined,'lecture-evidence');
  const source=make('a','Open Module '+round.short.module+' in the transcript');source.href=round.short.source;source.target='_blank';source.rel='noopener noreferrer';
  evidence.append(make('h4','Exact lecture excerpts'),make('p','Quoted from the saved transcript. Times mark the start of the transcript paragraph.','muted'));
  for(const {t,ts} of round.short.quotes){
    const row=make('figure');const excerpt=make('blockquote',t);
    row.append(excerpt,make('figcaption',`Module ${round.short.module} · ${round.short.title}${ts?' · '+ts:' · transcript is untimestamped'}`,'muted'));evidence.append(row);
  }
  evidence.append(source);area.append(evidence,make('h4','Practice self-check'),make('p','Tick the points your answer accurately covered. Give yourself credit for correct ideas in your own words.','muted'));
  const list=make('div',undefined,'rubric'), score=make('p','Self-check: 0/10');
  score.setAttribute('role','status');
  const response=terms(ui['short-response'].value);
  const likely=round.short.points.filter(p=>keywordHint(p,response)).length;
  area.append(make('p','Keyword check: '+likely+' of '+round.short.points.length+' model points share key terms with your response. This can miss paraphrases and cannot tell if a claim is accurate.','muted'));
  for(const p of round.short.points){const l=make('label'),c=make('input');c.type='checkbox';l.append(c,make('span',p));list.append(l);}
  list.addEventListener('change',()=>{const n=list.querySelectorAll(':checked').length;score.textContent='Self-check: '+(10*n/round.short.points.length).toFixed(1)+'/10';});
  area.append(list,score);
}
ui.launch.addEventListener('submit', async e=>{
  e.preventDefault();
  const button=ui.launch.querySelector('button');
  button.disabled=true;ui['launch-status'].textContent='Loading questions…';
  try{bank=await openBank();ui['launch-status'].textContent='';startRound();}
  catch(error){ui['launch-status'].textContent=error instanceof Error?error.message:'Could not open the study bank.';}
  finally{button.disabled=false;}
});
ui.quiz.addEventListener('submit',e=>{
  e.preventDefault();if(!round||done)return;
  const groups=[...ui.questions.children], answers=groups.map(g=>[...g.querySelectorAll('input:checked')].map(c=>Number(c.value)));
  const missing=answers.findIndex(a=>!a.length);
  if(missing!==-1||!ui['short-response'].value.trim()){
    ui['quiz-status'].textContent=missing!==-1?'Choose an answer for question '+(missing+1)+'.':'Write your short answer before submitting.';
    (missing!==-1?groups[missing].querySelector('input'):ui['short-response']).focus();return;
  }
  let score=0;
  groups.forEach((g,i)=>{
    const q=round.mc[i],picked=answers[i], correct=picked.length===q.key.length&&q.key.every(k=>picked.includes(k));
    if(correct)score++;
    g.querySelectorAll('input').forEach(c=>{c.disabled=true;});
    const f=make('div',undefined,'feedback');
    f.append(make('strong',correct?'Correct':'Not quite',correct?'good':'miss'));
    if(!correct) f.append(make('p','Your answer: '+picked.map(j=>q.o[j]).join(' / ')));
    f.append(make('p',(q.key.length>1?'Correct choices: ':'Correct choice: ')+q.key.map(j=>q.o[j]).join(' / ')));
    f.append(make('p','Lecture feedback: '+q.why,'muted'));g.append(f);
  });
  done=true;ui['short-response'].readOnly=true;reviewShort();
  ui['quiz-status'].textContent=score+'/5 multiple choice. Use the rubric above to check your short answer.';
  ui.submit.hidden=true;ui.next.hidden=false;byId('browse').hidden=false;ui['quiz-status'].focus();
});
ui.next.addEventListener('click',()=>{if(done)startRound();});
byId('browse').addEventListener('click',()=>{
  if(!bank||!done)return;
  const panel=byId('bank-review'),list=byId('bank-review-list');
  if(!list.children.length)for(const q of bank.mc){
    const entry=make('details'), heading=make('summary',q.id+'. '+q.q+(q.key.length?'':' (review only)'));
    entry.append(heading);
    entry.addEventListener('toggle',()=>{
      if(!entry.open||entry.children.length>1)return;
      const opts=make('ol');opts.type='A';
      q.o.forEach((opt,i)=>opts.append(make('li',opt+(q.key.includes(i)?' *':''))));
      entry.append(opts,make('p',q.why,'muted'));
    });
    list.append(entry);
  }
  panel.hidden=!panel.hidden;
  if(!panel.hidden)panel.querySelector('h2').focus();
});
ui.end.addEventListener('click',()=>{bank=null;round=null;byId('bank-review').hidden=true;byId('bank-review-list').replaceChildren();prev=[];prevShort=undefined;ui.questions.replaceChildren();ui['short-prompt'].textContent='';ui['short-note'].textContent='';ui['short-note'].hidden=true;ui['short-response'].value='';ui['short-review'].replaceChildren();ui['quiz-status'].textContent='';ui.quiz.hidden=true;ui.launch.hidden=false;ui.launch.querySelector('button').focus();});
