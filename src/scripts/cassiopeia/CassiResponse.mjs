/**
 * Tiny reversible smile movement for Cassiopeia's isolated vocal stems.
 * Apply after motion.update(), render, then restore before any pose edits.
 * The optional mouth-to-camera measurement uses the existing Mouth bone.
 */
const clamp=x=>Math.max(0,Math.min(1,x));
const quiet=name=>name==='idle'||name==='float'||name==='run'||name==='walk';
export class CassiResponse {
  constructor(scene,bank){
    const mesh=scene.getObjectByName('Smile');
    this.weights=mesh?.morphTargetInfluences;
    this.index=mesh?.morphTargetDictionary?.Delight;
    this.mouth=scene.getObjectByName('Mouth');
    if(this.mouth) {
      this.front=this.mouth.position.clone();
      this.toward=this.front.clone();
      this.origin=this.front.clone();
    }
    this.bank=bank;
    this.level=0;
    this.applied=false;
  }

  // Isolated vocal amplitude, independent of incidental footfalls and stars.
  sample(name,seconds){
    const curve=this.bank?.curves?.[name];
    if(!curve||quiet(name)||!Number.isFinite(seconds)||seconds<0)return 0;
    const t=seconds*this.bank.hz,i=Math.floor(t);
    if(i>=curve.length-1)return 0;
    return clamp((curve[i]+(curve[i+1]-curve[i])*(t-i))/255);
  }

  apply(name,seconds,dt=1/60){
    this.restore();
    if(this.index===undefined||!this.weights)return 0;
    const target=this.sample(name,seconds);
    const tau=target>this.level?.015:.034;
    this.level+=(target-this.level)*(1-Math.exp(-Math.max(0,dt)/tau));
    if(this.level<.002||quiet(name))this.level=0;
    const room=clamp(1-this.weights.reduce((sum,w)=>sum+Math.max(0,w),0));
    const amount=.24*room*this.level;
    if(amount>0){
      this.before=this.weights[this.index];
      this.weights[this.index]=this.before+amount;
      this.applied=true;
    }
    return amount;
  }

  restore(){
    if(this.applied)this.weights[this.index]=this.before;
    this.applied=false;
  }

  // Front is -Y on the rig, +Z in the neutral glTF scene.
  facing(camera){
    if(!this.mouth||!camera)return 1;
    this.mouth.updateWorldMatrix(true,false);
    this.front.set(0,-1,0).transformDirection(this.mouth.matrixWorld);
    if(camera.isOrthographicCamera)camera.getWorldDirection(this.toward).negate();
    else camera.getWorldPosition(this.toward).sub(this.origin.setFromMatrixPosition(this.mouth.matrixWorld)).normalize();
    return Math.max(-1,Math.min(1,this.front.dot(this.toward)));
  }
}
