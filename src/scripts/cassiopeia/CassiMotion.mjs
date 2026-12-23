/**
 * Interruptible playback for Cassiopeia's 17-clip glTF.
 * Attach once to a freshly loaded GLTFLoader result. One owner per scene.
 * Uses Three.js KeyframeTrack interpolants and the loaded model's math types.
 * No extra imports, timers, pending commands or second animation mixer.
 */
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
const smooth=t=>(t=clamp(t), t*t*(3-2*t));
const gait=n=>n==='walk'||n==='run';
const rate=n=>n==='walk'?.38:n==='run'?.96:0;
const isArm=n=>n==='FlipperR';
const PI=Math.PI;

function bind(scene,track) {
  const i=track.name.lastIndexOf('.');
  const node=scene.getObjectByName(track.name.slice(0,i));
  const field=track.name.slice(i+1);
  if(!node || !['position','quaternion','scale','morphTargetInfluences'].includes(field))
    throw new Error('Unsupported Cassi track '+track.name);
  const object=node[field], morph=field==='morphTargetInfluences', rot=field==='quaternion';
  const rest=Float64Array.from(morph?object:object.toArray());
  const array=()=>rest.slice();
  const slot={name:node.name,field,object,rest,from:array(),v:array().fill(0),
    last:array(),now:array(),morph,rot,stars:node.name.startsWith('Spark')};
  if(morph && node.morphTargetDictionary?.Swing!==undefined) {
    slot.arm=['Swing','Gather','Chin','Scratch'].map(k=>node.morphTargetDictionary[k]);
  }
  if(rot){
    slot.q0=object.clone();slot.q1=object.clone();slot.q2=object.clone();
    slot.axis=node.position.clone();slot.speed=0;
  }
  return slot;
}
function store(slot) {
  if(slot.morph) for(let i=0;i<slot.now.length;i++)slot.object[i]=slot.now[i];
  else slot.object.fromArray(slot.now);
}
function velocity(b,dt){
  b.from.set(b.now);
  if(b.rot){
    const q=b.q0.fromArray(b.now).multiply(b.q1.fromArray(b.last).invert()).normalize();
    const w=q.w<0?-1:1;
    b.axis.set(q.x*w,q.y*w,q.z*w);
    const norm=b.axis.length();
    b.speed=dt>0 && norm>1e-8 ? Math.min(11,2*Math.atan2(norm,Math.abs(q.w))/dt) : 0;
    b.axis.normalize();
  }else{
    for(let j=0;j<b.v.length;j++)b.v[j]=dt>0?clamp((b.now[j]-b.last[j])/dt,-1.35,1.35):0;
  }
}
// Fix the rotation direction at the time of interruption. A shortest-arc
// decision made every frame could reverse a twirl at the halfway point.
function rotationPath(b,dest,body){
  const a=b.q0.fromArray(b.from).normalize(),q=b.q1.fromArray(dest).normalize();
  b.sign=a.dot(q)>=0?1:-1;
  const angle=2*Math.acos(clamp(Math.abs(a.dot(q))));
  if(body && angle>1.92 && b.speed>2.75){
    const delta=b.q2.copy(a).invert().multiply(q);
    const along=(delta.x*b.axis.x+delta.y*b.axis.y+delta.z*b.axis.z)*b.sign;
    if(along<-.38 && Math.abs(b.axis.z)>.8){
      b.sign*=-1;
      return 2*PI-angle;
    }
  }
  return angle;
}
function orient(b,dest,w,coast){
  const a=b.q0.fromArray(b.from).normalize();
  if(b.speed>0)a.premultiply(b.q1.setFromAxisAngle(b.axis,b.speed*coast));
  const q=b.q1.fromArray(dest).normalize();
  const dot=clamp(a.dot(q)*b.sign,-1,1);
  const angle=Math.acos(dot),sn=Math.sin(angle);
  let left=1-w,right=w;
  if(sn>1e-6){left=Math.sin((1-w)*angle)/sn;right=Math.sin(w*angle)/sn;}
  right*=b.sign;
  b.q2.set(a.x*left+q.x*right,a.y*left+q.y*right,a.z*left+q.z*right,a.w*left+q.w*right).normalize().toArray(b.now);
}
// During a reach, reverse the actual sculpted arc through Gather and Swing.
// Jumping directly from Scratching to zero cuts across the chest.
function withdraw(b,t,seconds){
  const [s,g,c,r]=b.arm,a=b.from;
  const amount=a[s]+a[g]+a[c]+a[r];
  if(amount<1e-6)return;
  const top=a[c]+a[r], x0=a[s]+2*a[g]+3*top;
  const x=x0*(1-smooth(t/seconds)),lift=Math.max(0,x-2);
  b.now[s]=clamp(1-Math.abs(x-1));
  b.now[g]=clamp(1-Math.abs(x-2));
  b.now[c]=top?lift*a[c]/top:0;
  b.now[r]=top?lift*a[r]/top:0;
}
export class CassiMotion {
  constructor(gltf){
    this._bank=new Map();this._slots=[];this._sparks=[];
    const slots=new Map(),stars=new Map();
    for(const clip of gltf.animations){
      const curves=new Map();
      for(const tr of clip.tracks){
        if(!slots.has(tr.name)){
          const b=bind(gltf.scene,tr);slots.set(tr.name,b);this._slots.push(b);
          if(b.arm)this._reach=b;
          if(b.stars){
            if(!stars.has(b.name))stars.set(b.name,{});
            stars.get(b.name)[b.field]=b;
          }
        }
        curves.set(slots.get(tr.name),tr.createInterpolant());
      }
      this._bank.set(clip.name,{clip,curves});
    }
    this._sparks=[...stars.values()];
    if(!this._bank.has('idle'))throw new Error('The Cassi idle action is missing');
    this._current=this._bank.get('idle');this._time=0;this._dt=0;
    this._fade=0;this._age=0;this._speed=0;this._once=false;
    this.seek(0);
  }
  get name(){return this._current.clip.name;}
  get time(){return this._time;}
  get duration(){return this._current.clip.duration;}
  get transitioning(){return this._age<this._fade;}
  get transitionSeconds(){return this._fade;}
  get forwardSpeedMps(){return this._speed;}
  get names(){return [...this._bank.keys()];}

  /** Latest request wins. Same clip keeps its phase unless restart is true. */
  play(name,{once=false,restart=false}={}){
    const next=this._bank.get(name);
    if(!next)throw new RangeError('Unknown Cassi motion '+name);
    if(name===this.name && !restart)return this;
    const before=this.name;
    const phase=gait(before)&&gait(name)&&!restart?this._time/this.duration:0;
    const when=phase*next.clip.duration;
    this._age=0;this._fromSpeed=this._speed;this._once=once && name!=='idle';
    let arc=0;
    for(const b of this._slots){
      if(b.stars)continue;
      velocity(b,this._dt);
      if(b.rot){
        const dest=next.curves.get(b)?.evaluate(when)??b.rest;
        const angle=rotationPath(b,dest,b.name==='Body');
        if(b.name==='Body')arc=angle;
      }
    }
    // Keep fading stars on their original local trajectory. Repeated requests
    // do not restart the fade or tug a visible star into the face.
    for(const star of this._sparks){
      if(star.left>0)continue;
      const p=star.position;
      if(Math.hypot(p.now[0],p.now[1],p.now[2]-.47)>.22 && star.scale.now[0]>.001){
        velocity(p,this._dt);star.scale.from.set(star.scale.now);
        star.left=.175;
      }
    }
    const a=this._reach;
    this._retract=0;
    if(a){
      const [s,g,c,r]=a.arm,dist=a.from[s]+2*a.from[g]+3*(a.from[c]+a.from[r]);
      if(dist>1e-5)this._retract=.095+.084*dist;
    }
    this._fade=Math.min(.70,Math.max(gait(before)&&gait(name)?.20:.255,
      this._retract+.068, .155+.117*arc,
      before==='jump'||before==='excited'?.315:0));
    this._gaitBlend=gait(name)||gait(before);
    this._current=next;this._time=when;
    return this;
  }
  /** Explicit timeline scrubbing intentionally bypasses transitions. */
  seek(seconds){
    if(!Number.isFinite(seconds))throw new TypeError('Finite time required');
    this._age=this._fade=0;this._dt=0;this._retract=0;
    this._time=clamp(seconds,0,this.duration);
    this._speed=rate(this.name);
    for(const star of this._sparks)star.left=0;
    for(const b of this._slots){
      b.now.set(this._current.curves.get(b)?.evaluate(this._time)??b.rest);
      if(b.rot)b.q0.fromArray(b.now).normalize().toArray(b.now);
      store(b);b.last.set(b.now);
    }
    return this;
  }
  /** Advance in seconds. Keep calling this once per rendered frame. */
  update(dt){
    if(!Number.isFinite(dt)||dt<0)throw new TypeError('Nonnegative finite dt required');
    if(!dt)return this;
    if(this._once && this._time+dt>=this.duration){
      const left=this.duration-this._time;
      this._once=false;
      if(left>0)this.seek(this.duration);
      this.play('idle');
      return this.update(Math.max(0,dt-left));
    }
    this._dt=dt;this._age+=dt;this._time=(this._time+dt)%this.duration;
    const t=this._age,blend=this.transitioning;
    const ease=blend?smooth(t/this._fade):1;
    const coast=t*Math.exp(-t/.081);
    this._speed=blend?this._fromSpeed+(rate(this.name)-this._fromSpeed)*ease:rate(this.name);
    for(const b of this._slots){
      if(b.stars)continue;
      const dest=this._current.curves.get(b)?.evaluate(this._time)??b.rest;
      b.last.set(b.now);
      if(!blend){
        b.now.set(dest);
        if(b.rot)b.q0.fromArray(b.now).normalize().toArray(b.now);
      }else{
        let w=ease;
        if(isArm(b.name)&&this._retract>0){
          const delay=.76*this._retract;
          w=smooth((t-delay)/(this._fade-delay));
        }
        if(b.arm && this._retract>0 && t<=this._retract){
          withdraw(b,t,this._retract);
        }else if(b.rot)orient(b,dest,w,coast);
        else{
          // Convex morph blends preserve eyelid and mouth weight budgets.
          if(b.arm && this._retract>0)w=smooth((t-this._retract)/(this._fade-this._retract));
          for(let i=0;i<b.now.length;i++){
            // Never coast downward through the floor on landing. Root is
            // Y-up in glTF and the foot controls are local to a Z-up bone.
            const up=(b.name==='Root'&&i===1)||(b.name.startsWith('Step')&&i===2);
            const carry=up?Math.max(0,b.v[i]):b.v[i];
            const extra=b.field==='position'&&!b.name.startsWith('Eye')?carry*coast:0;
            const from=b.arm && this._retract>0?0:b.from[i]+extra;
            b.now[i]=(1-w)*from+w*dest[i];
            // A tiny clearance arc absorbed by the floating body during
            // a gait handoff. It vanishes at both ends of the blend.
            if(this._gaitBlend && b.name==='Root' && i===1)b.now[i]+=.0026*4*w*(1-w);
          }
        }
      }
      store(b);
    }
    for(const star of this._sparks){
      const p=star.position,k=star.scale,q=star.quaternion;
      p.last.set(p.now);
      star.left=Math.max(0,star.left-dt);
      if(star.left>0){
        const fade=star.left/.175;
        for(let i=0;i<3;i++){
          p.now[i]=p.from[i]+p.v[i]*.065*(1-Math.exp(-(.175-star.left)/.065));
          k.now[i]=Math.max(.0001,k.from[i]*smooth(fade));
        }
      }else{
        for(const b of [p,k,q])b.now.set(this._current.curves.get(b)?.evaluate(this._time)??b.rest);
        q.q0.fromArray(q.now).normalize().toArray(q.now);
      }
      store(p);store(q);store(k);
    }
    return this;
  }
}
