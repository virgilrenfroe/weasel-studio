import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {buildWeaselData,bakeVAT,toThreeGeometry} from './weasel-mesh.js';

const $=id=>document.getElementById(id), TAU=Math.PI*2;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const names=['Pip','Sable','Juniper','Moth','Bramble','Fennel','Tansy','Nettle','Pebble','Cinder','Wisp','Clover'];
const clips=['scurry','sniff','wiggle','flinch','crushed'];
const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const MAX=20000,STEP=.1;
let seed=173,count=innerWidth<701?2000:5000,t=0,head=0,tick=0,playing=!reduced.matches;
let mode='select',selected=-1,records=[],events=[],destroyers=[],nextDestroyer=1,raf=0,last=0,acc=0,toastUntil=0;
let renderer,scene,camera,controls,colony,geometry,material,vatTexture,vat,data,attributes;
let ring,trail,particleMesh,particleData,worldSize=48,stageRadius=30;
const dummy=new THREE.Object3D(), matrix=new THREE.Matrix4();
const ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
const destroyerMeshes=new Map(), color=new THREE.Color();
let seedFromLink=false;
const notice=(s,seconds=4)=>{$('status').textContent=s;$('status').hidden=false;toastUntil=performance.now()+seconds*1000};
const random=(id,k=0)=>hash(seed*.013+id*1.37+k*13.7);
function makeRecord(i){
 const angle=random(i,1)*TAU,r=Math.sqrt(random(i,2))*worldSize*.49;
 return {id:i+1,born:0,x:Math.cos(angle)*r,z:Math.sin(angle)*r,heading:random(i,3)*TAU,
 phase:random(i,4),speed:.6+random(i,5)*.8,clip:i%5===0?1:0,health:1,regrowth:1,scar:0,generation:0,crushes:0,
 blink:1,emitter:0,flags:0,deadAt:-1,growAt:-1,duration:3+random(i,6)*7,cause:'',turn:0,spinAt:-1};
}
function log(e){events.push({...e,tick,time:tick*STEP});}
function apply(e){
 const r=records[e.id-1];
 if(e.type==='destroyer'){destroyers.push({...e});nextDestroyer=Math.max(nextDestroyer,e.key+1);return}
 if(!r)return;
 if(e.type==='crushed'){
  r.x=e.x;r.z=e.z;r.health=0;r.regrowth=0;r.growAt=-1;r.deadAt=e.time;r.crushes++;r.scar=Math.min(.4,r.scar+(e.cause==='mower'?.12:.065));r.cause=e.cause;r.spinAt=e.cause==='tornado'?e.time:-1;r.turn=e.turn||0;
 }
 if(e.type==='regrowth started'){r.growAt=e.time;r.regrowth=0;r.spinAt=-1}
 if(e.type==='regrown'){r.health=1;r.regrowth=1;r.deadAt=-1;r.growAt=-1;r.generation++;r.spinAt=-1}
 if(e.type==='moved'){r.x=e.x;r.z=e.z;if(e.actor==='tornado')r.spinAt=-1}
 if(e.type==='tinkered'){
  if(e.paint==='blink')r.blink=1-r.blink;
  else if(e.paint==='mist')r.emitter=1-r.emitter;
  else{r.clip=e.paint==='shiver'?3:clips.indexOf(e.paint);r.speed=e.paint==='shiver'?3:.6+random(r.id,5)*.8;r.flags=e.paint==='shiver'?1:0}
 }
}
function emit(e){log(e);apply(events[events.length-1])}
function initialize(n=count,s=seed){
 count=n;seed=s;worldSize=Math.max(18,Math.sqrt(count)*.65);stageRadius=worldSize*.59;
 t=0;head=0;tick=0;acc=0;selected=-1;nextDestroyer=1;destroyers=[];records=Array.from({length:count},(_,i)=>makeRecord(i));
 events=records.map(r=>({type:'born',id:r.id,time:0,tick:0,actor:'Colony'}));
 $('count').value=count;$('countLabel').textContent=count.toLocaleString();$('population').textContent=count.toLocaleString();
 $('bio').hidden=true;$('timeline').max=0;
 if(colony){colony.count=count;frameColony()}
}
function replay(time){
 t=clamp(time,0,head);tick=Math.round(t/STEP);records=Array.from({length:count},(_,i)=>makeRecord(i));destroyers=[];nextDestroyer=1;
 for(const e of events)if(e.time<=t+1e-6&&e.type!=='born')apply(e);
}
function branch(){
 if(t<head-STEP*.5){events=events.filter(e=>e.time<=t+1e-6);head=t;notice('A new branch begins at this moment.')}
 tick=Math.round(t/STEP);acc=0;
}
function position(r,time=t){
 const motion=r.health&&r.clip===0;
 const p=r.phase*TAU+time*r.speed*.17;
 const x=r.x+(motion?Math.sin(p)*.8:0),z=r.z+(motion?Math.cos(p)*.8:0);
 return {x,z,heading:r.heading+(motion?p:0)};
}
function destroyerPosition(d,time=t){
 const age=time-d.time;
 return {x:d.x+(d.kind==='ball'?age*1.6:d.kind==='mower'?age*1.1:d.kind==='tornado'?Math.sin(age)*1.3:0),
 z:d.z+(d.kind==='tornado'?Math.cos(age)*1.3:0)};
}
function isActive(d,time=t){const age=time-d.time;return age>=0&&age<(d.kind==='meteor'?1.8:7)}
function radius(d){return d.kind==='meteor'?3:d.kind==='tornado'?2.4:d.kind==='mower'?1.7:1.35}
function under(p,active){return active.some(d=>{const q=destroyerPosition(d);return Math.hypot(p.x-q.x,p.z-q.z)<radius(d)})}
function simulate(){
 tick++;t=tick*STEP;head=t;
 const active=destroyers.filter(d=>isActive(d));
 for(const r of records){
  if(!r.health&&r.spinAt>=0&&t-r.spinAt>=1.6)emit({type:'moved',id:r.id,x:r.x+Math.sin(r.turn)*2,z:r.z+Math.cos(r.turn)*2,actor:'tornado'});
  const p=position(r);
  if(r.health||r.growAt>=0){
   const hit=active.find(d=>{const q=destroyerPosition(d);return Math.hypot(p.x-q.x,p.z-q.z)<radius(d)});
   if(hit){emit({type:'crushed',id:r.id,x:p.x,z:p.z,cause:hit.kind,turn:random(r.id,tick)*TAU,actor:hit.kind});continue}
  }
  if(!r.health&&r.growAt<0&&t-r.deadAt>(r.cause==='tornado'?1.8:.7)&&!under(r,active)){
   emit({type:'regrowth started',id:r.id,actor:'Colony'});
  }
  if(r.growAt>=0&&t-r.growAt>=r.duration)emit({type:'regrown',id:r.id,actor:'Colony'});
 }
}
function compose(r,time=t){
 const p=position(r,time);
 let growth=r.health?1:r.growAt>=0?clamp((time-r.growAt)/r.duration,0,1):1;
 let squash=r.health||r.growAt>=0?1:0;
 let lift=0,spin=0,x=p.x,z=p.z;
 if(!r.health&&r.spinAt>=0){
  const u=clamp((time-r.spinAt)/1.6,0,1);
  if(u<1){lift=Math.sin(u*Math.PI)*3;spin=u*TAU*2;squash=1;growth=1;x+=Math.sin(r.turn)*u*2;z+=Math.cos(r.turn)*u*2}
  else{x+=Math.sin(r.turn)*2;z+=Math.cos(r.turn)*2}
 }
 // Every regrowth gets a fresh non-singular basis; no inverse of Q is attempted.
 const angle=spin+p.heading,c=Math.cos(angle),s=Math.sin(angle);
 const sx=growth*(squash?1:1.28),sy=(1-r.scar)*growth*squash,sz=growth*(squash?1:1.15);
 // Expanded product above, avoiding temporary matrices for every instance.
 matrix.set(c*sx,0,s*sz,x, 0,sy,0,.018+lift, -s*sx,0,c*sz,z, 0,0,0,1);
 return {matrix,growth,squash,spin,p:{x,z},lift};
}
function frameColony(){
 camera.position.set(worldSize*.50,worldSize*.58,worldSize*.66);controls.target.set(-worldSize*.10,0,0);controls.update();
 controls.maxDistance=worldSize*2.5;
}
function createStage(){
 const grid=new THREE.GridHelper(180,90,0x42534b,0x27332e);grid.position.y=-.025;scene.add(grid);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(600,600),new THREE.MeshStandardMaterial({color:0x1d2924,roughness:1}));
 floor.rotation.x=-Math.PI/2;floor.position.y=-.04;scene.add(floor);
 const stage=new THREE.Mesh(new THREE.RingGeometry(.985,1,120),new THREE.MeshBasicMaterial({color:0x82945d,side:THREE.DoubleSide}));
 stage.rotation.x=-Math.PI/2;stage.scale.setScalar(stageRadius);stage.name='boundary';scene.add(stage);
 const mark=new THREE.Mesh(new THREE.RingGeometry(.65,.72,40),new THREE.MeshBasicMaterial({color:0xd4ff46,side:THREE.DoubleSide,depthTest:false}));
 mark.rotation.x=-Math.PI/2;mark.position.y=.04;mark.visible=false;scene.add(mark);ring=mark;
 trail=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xd4ff46,transparent:true,opacity:.7}));scene.add(trail);
}
function makeColony(){
 data=buildWeaselData({radial:8});vat=bakeVAT(data);
 geometry=toThreeGeometry(THREE,data);
 geometry.setAttribute('vertexId',new THREE.Float32BufferAttribute(Array.from({length:data.vertexCount},(_,i)=>i),1));
 attributes={};
 for(const [name,size] of [['aMotion',4],['aLife',4],['aLooks',4]]){
  const attr=new THREE.InstancedBufferAttribute(new Float32Array(MAX*size),size);attr.setUsage(THREE.DynamicDrawUsage);geometry.setAttribute(name,attr);attributes[name]=attr;
 }
 vatTexture=new THREE.DataTexture(vat.posF32,vat.width,vat.height,THREE.RGBAFormat,THREE.FloatType);
 vatTexture.minFilter=vatTexture.magFilter=THREE.NearestFilter;vatTexture.needsUpdate=true;
 const starts=vat.layout.map(c=>c.startRow+'.0').join(','),frames=vat.layout.map(c=>c.frames+'.0').join(',');
 material=new THREE.ShaderMaterial({
  uniforms:{vat:{value:vatTexture},vatSize:{value:new THREE.Vector2(vat.width,vat.height)},uTime:{value:0}},
  vertexColors:true,side:THREE.DoubleSide,
  vertexShader:`
   uniform sampler2D vat;uniform vec2 vatSize;uniform float uTime;
   attribute float vertexId;attribute float partId;attribute vec4 aMotion;attribute vec4 aLife;attribute vec4 aLooks;
   varying vec3 vColor;varying float vGlint;varying float vBlink;
   void main(){
    float starts[5]=float[5](${starts});float frames[5]=float[5](${frames});
    int clip=int(aMotion.x+.5);
    float phase=fract(uTime*aMotion.z+aMotion.y);
    if(clip==3)phase=min(1.0,max(0.0,(uTime-aLooks.w)*1.5));
    if(clip==3&&aLooks.z>.5)phase=fract(uTime*aMotion.z+aMotion.y);
    if(clip==4)phase=.999;
    float f=phase*(frames[clip]-1.0);
    float y=starts[clip]+floor(f);
    vec3 p0=texture2D(vat,vec2((vertexId+.5)/vatSize.x,(y+.5)/vatSize.y)).xyz;
    vec3 p1=texture2D(vat,vec2((vertexId+.5)/vatSize.x,(min(y+1.0,starts[clip]+frames[clip]-1.0)+.5)/vatSize.y)).xyz;
    vec3 p=mix(p0,p1,fract(f));
    float blink=step(.965,fract(uTime*.29+aLooks.x))*aMotion.w;
    vGlint=step(2.9,partId)*(1.0-step(3.1,partId));vBlink=blink;
    vColor=color*(1.0-aLife.z*.8);
    float light=.65+.35*clamp(p.y*2.0,0.0,1.0);
    vColor*=light;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.0);
   }`,
  fragmentShader:`varying vec3 vColor;varying float vGlint;varying float vBlink;
   void main(){if(vGlint>.5&&vBlink>.5)discard;gl_FragColor=vec4(vColor,1.0);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`
 });
 colony=new THREE.InstancedMesh(geometry,material,MAX);colony.count=count;colony.frustumCulled=false;
 colony.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(colony);
 particleData=new Float32Array(900*3);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(particleData,3).setUsage(THREE.DynamicDrawUsage));
 g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(900*3),3));
 particleMesh=new THREE.Points(g,new THREE.PointsMaterial({size:.06,vertexColors:true,transparent:true,opacity:.4,depthWrite:false}));particleMesh.frustumCulled=false;scene.add(particleMesh);
}
function updateColony(){
 material.uniforms.uTime.value=t;
 const a=attributes.aMotion.array,b=attributes.aLife.array,c=attributes.aLooks.array;
 let particleCount=0;
 for(let i=0;i<count;i++){
  const r=records[i],v=compose(r);colony.setMatrixAt(i,v.matrix);
  const off=i*4;a[off]=!r.health&&r.growAt<0&&v.squash===0?4:r.clip;
  a[off+1]=r.phase;a[off+2]=r.speed;a[off+3]=r.blink;
  b[off]=r.health;b[off+1]=v.growth;b[off+2]=r.scar;b[off+3]=r.generation;
  c[off]=random(i,8);c[off+1]=r.emitter;c[off+2]=r.flags;c[off+3]=lastTinkerTime(r.id);
  // A rotating sample keeps particles bounded even in the largest colony.
  if(particleCount<900&&(i+Math.floor(t*6))%11===0){
   const mist=r.emitter&&r.health;
   const dust=(r.clip===0&&r.health)||(!r.health&&t-r.deadAt<.8);
   if(mist||dust){
    const u=(t*1.6+r.phase)%1,p=position(r),h=p.heading;
    const x=v.p.x+Math.sin(h)*(mist?.7:-.2),z=v.p.z+Math.cos(h)*(mist?.7:-.2);
    const j=particleCount*3;particleData[j]=x+Math.sin(i*1.7)*u*.2;particleData[j+1]=mist?.26+u*.35:.02+u*.12;particleData[j+2]=z+u*.2;
    const cols=particleMesh.geometry.attributes.color.array;cols[j]=mist?.76:.57;cols[j+1]=mist?.88:.51;cols[j+2]=mist?.85:.32;particleCount++;
   }
  }
 }
 colony.instanceMatrix.needsUpdate=true;for(const a of Object.values(attributes))a.needsUpdate=true;
 particleMesh.geometry.setDrawRange(0,particleCount);particleMesh.geometry.attributes.position.needsUpdate=true;particleMesh.geometry.attributes.color.needsUpdate=true;
 if(selected>=0){
  const r=records[selected],v=compose(r);ring.visible=true;ring.position.set(v.p.x,.045,v.p.z);updateBio(r,v);
 }else ring.visible=false;
 updateDestroyers();
 $('time').textContent=t.toFixed(1)+' s';$('timeline').max=head.toFixed(1);$('timeline').value=t;
 $('play').textContent=playing?'Ⅱ':'▶';$('play').setAttribute('aria-label',playing?'Pause simulation':'Play simulation');
}
const tinkerTimes=new Map();
function lastTinkerTime(id){return tinkerTimes.get(id)||0}
function rebuildTinkerTimes(){tinkerTimes.clear();for(const e of events)if(e.type==='tinkered'&&e.time<=t)tinkerTimes.set(e.id,e.time)}
function createDestroyer(d){
 const g=new THREE.Group(),orange=new THREE.MeshStandardMaterial({color:0xff6348,roughness:.4}),dark=new THREE.MeshStandardMaterial({color:0x101918});
 const mesh=(geo,mat=orange)=>{const m=new THREE.Mesh(geo,mat);g.add(m);return m};
 if(d.kind==='ball'){const m=mesh(new THREE.SphereGeometry(1.25,20,12));m.position.y=1.25;const band=mesh(new THREE.TorusGeometry(1.26,.04,6,32),dark);band.position.y=1.25}
 if(d.kind==='mower'){
  const m=mesh(new THREE.BoxGeometry(3,.45,2));m.position.y=.55;
  for(const x of [-1.4,1.4])for(const z of [-.7,.7]){const w=mesh(new THREE.CylinderGeometry(.35,.35,.22,12),dark);w.rotation.z=Math.PI/2;w.position.set(x,.35,z)}
  const h=mesh(new THREE.BoxGeometry(2,.08,.08));h.position.set(0,1.7,-1.1);
 }
 if(d.kind==='meteor'){
  const m=mesh(new THREE.IcosahedronGeometry(1.4,1));m.position.y=1.1;
  const crater=mesh(new THREE.RingGeometry(1.8,3,32),dark);crater.rotation.x=-Math.PI/2;crater.position.y=.008;
 }
 if(d.kind==='tornado'){
  for(let i=0;i<9;i++){const m=mesh(new THREE.TorusGeometry(.3+i*.16,.06,5,24),new THREE.MeshBasicMaterial({color:0xd4ff46,transparent:true,opacity:.6}));m.rotation.x=Math.PI/2;m.position.y=.3+i*.4}
 }
 scene.add(g);destroyerMeshes.set(d.key,g);return g;
}
function updateDestroyers(){
 for(const [key,g] of destroyerMeshes)g.visible=false;
 for(const d of destroyers){
  const age=t-d.time,visible=isActive(d)||(d.kind==='meteor'&&age>=0&&age<15);if(!visible)continue;
  const g=destroyerMeshes.get(d.key)||createDestroyer(d),p=destroyerPosition(d);
  g.visible=true;g.position.set(p.x,0,p.z);
  if(d.kind==='ball'){for(const child of g.children){child.rotation.z=-age*1.3;child.rotation.x=age*.4}}
  if(d.kind==='tornado')g.rotation.y=age*4;
  if(d.kind==='meteor'){g.children[0].position.y=age<.5?8*(1-age/.5)+1:1;g.children[0].visible=age<1.8}
 }
}
let lastBioStamp='';
function select(i){selected=i;$('bio').hidden=false;lastBioStamp='';updateTrail();if(innerWidth<701){$('tools').hidden=true;document.body.classList.remove('tools-open');$('panelToggle').setAttribute('aria-expanded','false')}}
function updateBio(r,v){
 const name=names[(r.id-1)%names.length]+' '+String(r.id).padStart(4,'0');
 $('identity').textContent='#'+r.id;$('name').textContent=name;
 $('vitals').textContent='Age '+Math.max(0,t-r.born).toFixed(1)+' s · Generation '+r.generation+' · '+r.crushes+' crush'+(r.crushes===1?'':'es');
 $('modifiers').textContent='Height ceiling '+Math.round((1-r.scar)*100)+'%. '+(r.flags?'Shiver':clips[r.clip])+'. '+(r.blink?'Blink enabled. ':'Blink disabled. ')+(r.emitter?'Muzzle mist enabled.':'No mist emitter.');
 const el=v.matrix.elements;
 $('matrix').textContent=Array.from({length:4},(_,row)=>Array.from({length:4},(_,col)=>{const n=el[col*4+row];return (Math.abs(n)<.00005?0:n).toFixed(3).padStart(8)}).join(' ')).join('\n');
 const det=v.matrix.determinant();$('det').textContent='det(M) = '+det.toFixed(6);
 $('inverse').textContent=Math.abs(det)<1e-10?'No inverse exists. Regrowth is a fresh start, not an undo.':'This matrix has an inverse. The recorded life is still kept.';
 const stamp=r.id+':'+events.length+':'+Math.floor(t*10);
 if(stamp!==lastBioStamp){
  const life=events.filter(e=>e.id===r.id&&e.time<=t+1e-6);
  $('story').replaceChildren(...life.slice(-45).reverse().map(e=>{const li=document.createElement('li');li.textContent=e.time.toFixed(1)+' s — '+(e.actor==='You'?'You ': '')+(e.type==='tinkered'?'tinkered: '+e.paint:e.type==='crushed'?'crushed by '+e.cause:e.type==='moved'?'moved to ('+e.x.toFixed(1)+', '+e.z.toFixed(1)+')':e.type)+'.';return li}));
  lastBioStamp=stamp;
 }
 if(stamp!==trailStamp){updateTrail();trailStamp=stamp}
}
let trailStamp='';
function updateTrail(){
 if(selected<0){trail.visible=false;return}
 const r=records[selected],initial=makeRecord(selected),points=[new THREE.Vector3(initial.x,.06,initial.z)];
 for(const e of events)if(e.id===r.id&&e.type==='moved'&&e.time<=t)points.push(new THREE.Vector3(e.x,.06,e.z));
 const p=compose(r).p;points.push(new THREE.Vector3(p.x,.06,p.z));
 trail.geometry.dispose();trail.geometry=new THREE.BufferGeometry().setFromPoints(points);trail.visible=points.length>2;
}
function groundPoint(e){
 const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
 ray.setFromCamera(pointer,camera);return ray.ray.intersectPlane(groundPlane,new THREE.Vector3());
}
function nearest(p){
 let best=-1,dist=1.2;
 for(let i=0;i<count;i++){const q=compose(records[i]).p,d=Math.hypot(p.x-q.x,p.z-q.z);if(d<dist){dist=d;best=i}}
 return best;
}
function paintAt(p){
 branch();const radius=Number($('radius').value),paint=$('paint').value;let n=0;
 for(const r of records){const q=position(r);if(Math.hypot(p.x-q.x,p.z-q.z)<radius){emit({type:'tinkered',id:r.id,paint,actor:'You'});tinkerTimes.set(r.id,t);n++}}
 notice('You tinkered with '+n+' '+(n===1?'weasel.':'weasels.'));
}
let down=null,painting=false,lastPaint=-1;
function wireInteraction(){
 const canvas=renderer.domElement;
 canvas.addEventListener('pointerdown',e=>{
  down={x:e.clientX,y:e.clientY};painting=mode==='paint';controls.enabled=!painting;
  if(painting){const p=groundPoint(e);if(p)paintAt(p)}
 });
 canvas.addEventListener('pointermove',e=>{
  if(painting&&e.buttons&&performance.now()-lastPaint>180){const p=groundPoint(e);if(p){paintAt(p);lastPaint=performance.now()}}
 });
 window.addEventListener('pointerup',e=>{
  controls.enabled=true;
  if(!down)return;const click=Math.hypot(e.clientX-down.x,e.clientY-down.y)<7;down=null;
  if(painting){painting=false;return}if(!click||e.target!==canvas)return;
  const p=groundPoint(e);if(!p)return;
  if(mode==='select'){const i=nearest(p);if(i>=0)select(i);else notice('Move closer and click a body, or choose “Read a biography”.');return}
  if(mode==='move'){
   if(selected<0){const i=nearest(p);if(i>=0){select(i);notice('Now click the ground to move this weasel.')}else notice('Select a body first.');return}
   branch();emit({type:'moved',id:records[selected].id,x:p.x,z:p.z,actor:'You'});updateTrail();notice('Moved. The same ID keeps its story.');return;
  }
  branch();emit({type:'destroyer',kind:mode,key:nextDestroyer++,x:p.x,z:p.z,actor:'You'});notice('Placed a '+mode+'. Press play to let it pass.');
 });
 canvas.addEventListener('pointercancel',()=>{painting=false;down=null;controls.enabled=true});
}
function setMode(m){
 mode=m;for(const b of document.querySelectorAll('[data-mode]'))b.classList.toggle('active',b.dataset.mode===m);
 $('modeHelp').textContent=m==='select'?'Click a weasel to read its biography.':m==='paint'?'Drag across bodies to paint. Every paint is logged as You.':m==='move'?'Choose a biography, then click the ground to move that body.':'Click the ground to place a '+m+'. It affects bodies by position.';
}
function clearDestroyerMeshes(){
 for(const g of destroyerMeshes.values()){scene.remove(g);g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()})}
 destroyerMeshes.clear();
}
function newColony(n=count,s=seed){clearDestroyerMeshes();tinkerTimes.clear();initialize(n,s);lastBioStamp='';trail.visible=false;const boundary=scene.getObjectByName('boundary');boundary.scale.setScalar(stageRadius);updateColony()}
function shareData(){return {v:1,seed,count,t,head,selected,events:events.filter(e=>e.type!=='born')}}
function encode(v){const bytes=new TextEncoder().encode(JSON.stringify(v));let s='';for(const b of bytes)s+=String.fromCharCode(b);return btoa(s).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')}
function decode(s){s=s.replaceAll('-','+').replaceAll('_','/');return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0))))}
function loadLink(){
 const d=new URL(location.href).searchParams.get('d');if(!d)return;
 try{
  if(d.length>2000000)throw Error('The link is too large.');
  const s=decode(d);if(s.v!==1||!Number.isInteger(s.count)||s.count<100||s.count>MAX||!Number.isFinite(s.seed)||!Array.isArray(s.events)||s.events.length>100000||!Number.isFinite(s.head)||s.head<0||s.head>86400||!Number.isFinite(s.t))throw Error('Unrecognized colony.');
  const allowed=['crushed','regrowth started','regrown','moved','tinkered','destroyer'];
  for(const e of s.events){
   if(!allowed.includes(e.type)||!Number.isFinite(e.time)||e.time<0||e.time>s.head||!Number.isInteger(e.tick)||Math.abs(e.time-e.tick*STEP)>.001)throw Error('Invalid event.');
   if(e.type==='destroyer'){if(!['ball','mower','meteor','tornado'].includes(e.kind)||!Number.isInteger(e.key))throw Error('Invalid destroyer.')}
   else if(!Number.isInteger(e.id)||e.id<1||e.id>s.count)throw Error('Invalid identity.');
   if(['destroyer','moved','crushed'].includes(e.type)&&(!Number.isFinite(e.x)||!Number.isFinite(e.z)||Math.abs(e.x)>10000||Math.abs(e.z)>10000))throw Error('Invalid position.');
   if(e.type==='tinkered'&&!['scurry','sniff','wiggle','shiver','flinch','blink','mist'].includes(e.paint))throw Error('Invalid paint.');
  }
  initialize(s.count,s.seed);events.push(...s.events.sort((a,b)=>a.time-b.time));head=s.head;replay(s.t);rebuildTinkerTimes();selected=Number.isInteger(s.selected)?clamp(s.selected,-1,count-1):-1;playing=false;seedFromLink=true;
 }catch(e){notice('This share link could not be restored. A fresh colony is ready.',8)}
}
function knownAnswer(){
 const failures=[],assert=(b,s)=>{if(!b)failures.push(s)};
 const singular=new THREE.Matrix4().makeScale(1,0,1);
 assert(singular.determinant()===0,'crush determinant');
 const product=new THREE.Matrix4().makeTranslation(2,0,3).multiply(new THREE.Matrix4().makeRotationY(Math.PI/2)).multiply(new THREE.Matrix4().makeScale(1,.8,1)).multiply(new THREE.Matrix4().makeScale(.5,.5,.5));
 const p=new THREE.Vector3(1,1,0).applyMatrix4(product);
 assert(Math.abs(product.determinant()-.1)<1e-9,'product determinant');assert(p.distanceTo(new THREE.Vector3(2,.4,2.5))<1e-9,'ordered product');
 // Exercise the production event reducer, then restore the live colony.
 const saved=records;records=[makeRecord(0)];const id=records[0].id;
 apply({type:'crushed',id,time:1,x:2,z:3,cause:'ball'});assert(records[0].health===0&&records[0].crushes===1&&compose(records[0],3).matrix.determinant()===0,'crush reducer');
 apply({type:'regrowth started',id,time:3});assert(Math.abs(compose(records[0],3).matrix.determinant())<1e-12,'fresh zero scale');
 apply({type:'regrown',id,time:11});assert(records[0].id===id&&records[0].generation===1&&records[0].scar>0,'stable identity and scar');
 apply({type:'moved',id,time:12,x:4,z:5});assert(records[0].x===4&&records[0].z===5,'move reducer');
 apply({type:'tinkered',id,time:13,paint:'mist'});assert(records[0].emitter===1,'tinker reducer');records=saved;
 const born=new Set();let previous=-1;
 for(const e of events){
  assert(e.time>=previous,'log order');previous=e.time;
  if(e.type==='born'){assert(!born.has(e.id),'duplicate birth');born.add(e.id)}
  else if(e.type!=='destroyer')assert(born.has(e.id),'event identity');
 }
 assert(born.size===count,'birth count');
 // Replay invariance is checked using the same reducer as clock scrubbing.
 const before=records.map(r=>JSON.stringify(r));const oldT=t,oldTick=tick;replay(t);rebuildTinkerTimes();
 assert(records.every((r,i)=>JSON.stringify(r)===before[i]),'replay matches live records');t=oldT;tick=oldTick;
 const result={passed:failures.length===0,failures:[...new Set(failures)],triangles:data.triangleCount,vertices:data.vertexCount,events:events.length};
 notice(result.passed?'Checks passed: matrix order, zero determinant, stable ID, scar, generation and log replay.':'Check failed: '+result.failures.join(', '),10);return result;
}
function wireUI(){
 $('panelToggle').onclick=()=>{const open=$('tools').hidden;$('tools').hidden=!open;document.body.classList.toggle('tools-open',open);$('panelToggle').setAttribute('aria-expanded',String(open))};
 $('closeTools').onclick=()=>{$('tools').hidden=true;document.body.classList.remove('tools-open');$('panelToggle').setAttribute('aria-expanded','false')};
 $('closeBio').onclick=()=>{selected=-1;$('bio').hidden=true;trail.visible=false};
 $('modes').onclick=e=>{const b=e.target.closest('[data-mode]');if(b)setMode(b.dataset.mode)};
 $('count').oninput=()=>{$('countLabel').textContent=Number($('count').value).toLocaleString()};
 $('count').onchange=()=>{newColony(Number($('count').value),seed);notice('A new colony has been born.')};
 $('shuffle').onclick=()=>{newColony(count,Math.floor(Math.random()*1000000));notice('A new arrangement. A new colony.')};
 $('reset').onclick=()=>{newColony(innerWidth<701?2000:5000,173);history.replaceState(null,'',location.pathname);notice('The original colony is ready.')};
 $('home').onclick=frameColony;
 $('readLife').onclick=()=>select(selected>=0?(selected+1)%count:0);
 $('play').onclick=()=>{playing=!playing;acc=0};
 $('timeline').oninput=()=>{playing=false;replay(Number($('timeline').value));rebuildTinkerTimes();lastBioStamp=''};
 $('check').onclick=knownAnswer;
 $('share').onclick=async()=>{
  try{const u=new URL(location.href);u.searchParams.set('d',encode(shareData()));
   if(u.href.length>1500000){notice('This history is too large for a practical share link. Reset for a smaller story.',8);return}
   await navigator.clipboard.writeText(u.href);notice('Share link copied. It includes the colony and its recorded history.');
  }catch{notice('Clipboard unavailable. Use the link in the prompt to copy it.',6);const u=new URL(location.href);u.searchParams.set('d',encode(shareData()));window.prompt('Copy this colony link.',u.href)}
 };
 $('export').onclick=()=>{
  renderer.render(scene,camera);renderer.domElement.toBlob(blob=>{if(!blob){notice('PNG export failed.');return}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='weasel-studio.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);notice('The scene was exported as a PNG. The biography stays in the studio.')},'image/png');
 };
 reduced.addEventListener('change',e=>{if(e.matches){playing=false;notice('Reduced motion is on. Use the clock or press play when ready.')}});
}
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
function animate(now){
 raf=requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.2);last=now;
 if(playing){
  acc+=dt;
  while(acc>=STEP){acc-=STEP;
   if(t<head-STEP*.5){const target=Math.min(head,t+STEP);replay(target);rebuildTinkerTimes()}
   else simulate();
  }
 }
 updateColony();controls.update();renderer.render(scene,camera);
 if(!$('status').hidden&&now>toastUntil)$('status').hidden=true;
}
async function start(){
 initialize();
 try{
  renderer=new THREE.WebGLRenderer({canvas:$('scene'),antialias:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
  scene=new THREE.Scene();scene.background=new THREE.Color(0x131c18);scene.fog=new THREE.FogExp2(0x131c18,.006);
  camera=new THREE.PerspectiveCamera(43,innerWidth/innerHeight,.05,700);
  controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=!reduced.matches;controls.dampingFactor=.08;controls.maxPolarAngle=Math.PI*.48;controls.minDistance=2;
  scene.add(new THREE.HemisphereLight(0xeaffdd,0x283d38,3));const sun=new THREE.DirectionalLight(0xffedce,3);sun.position.set(8,15,10);scene.add(sun);
  // Yield once so the baking caption is visible before the CPU bake.
  await new Promise(resolve=>requestAnimationFrame(resolve));
  makeColony();loadLink();createStage();frameColony();wireInteraction();wireUI();
  if(selected>=0)select(selected);updateColony();
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);last=0}else{last=performance.now();raf=requestAnimationFrame(animate)}});
  $('scene').addEventListener('webglcontextlost',e=>{e.preventDefault();playing=false;notice('The graphics context was lost. Reload to restore the studio.',3600)});
  window.weaselStudio={check:knownAnswer,getState:()=>structuredClone(shareData()),select,seek:time=>{playing=false;replay(time);rebuildTinkerTimes()},getModelInfo:()=>({triangles:data.triangleCount,vertices:data.vertexCount,vatRows:vat.height})};
  notice(seedFromLink?'The shared colony and its history are restored.':reduced.matches?'Reduced motion is on. Press play to start the colony.':'The colony is alive. Open tools to change a life.',6);
  last=performance.now();raf=requestAnimationFrame(animate);
 }catch(e){$('fallback').hidden=false;notice('The studio could not initialize: '+e.message,3600)}
}
start();
