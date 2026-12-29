import * as THREE from './vendor/three.module.js';

const chapters = [
  {name:'Overview', kicker:'MARINE AQUARIUM SPECIALISTS', title:'Bring the ocean<br><em>closer to you.</em>', text:'Explore a custom marine aquarium from the outside in. Scroll to discover the components that bring a living ocean together.', details:[], labels:[], camera:[4.8,2.6,9.6], target:[0,-.55,0], explode:0, doors:0},
  {name:'Glass & structure', kicker:'01 / THE STRUCTURE', title:'Every layer,<br><em>revealed.</em>', text:'The aquarium separates into its structural layers so you can see how the display is assembled.', details:[['Glass panels','Clear viewing surfaces'],['Support frame','Carries the display and its water load'],['Cabinet','Houses equipment below']], labels:[['Glass panels',[2.7,.2,2.3]],['Light fixture',[1.5,3.0,0]],['Cabinet',[2,-3.0,0]]], camera:[5,2.8,10.2], target:[0,-.3,0], explode:1, doors:0},
  {name:'Lighting', kicker:'02 / LIGHTING & FLOW', title:'Light across<br><em>the water.</em>', text:'The overhead fixture illuminates the display. Circulation keeps water moving around the aquascape.', details:[['LED lighting','Color and intensity suited to the inhabitants'],['Wave maker','Creates circulation within the tank'],['Return outlet','Feeds water back into the display']], labels:[['LED fixture',[1.25,2.2,.3]],['Wave maker',[2.65,.8,-.8]],['Return outlet',[-2.5,1.35,-.8]]], camera:[1.8,2.6,5.5], target:[.2,1.45,-.1], explode:0, doors:0},
  {name:'Aquascape', kicker:'03 / ROCKWORK & SUBSTRATE', title:'A living<br><em>landscape.</em>', text:'Rockwork, substrate and coral forms create depth and shelter within the aquarium.', details:[['Artificial rockwork','Builds arches and hiding spaces'],['Substrate','Forms the base of the display'],['Coral forms','Add color and texture to the layout']], labels:[['Rockwork',[-1.2,-.3,-.3]],['Substrate',[-.8,-1.35,.65]],['Coral forms',[.7,.15,-.5]]], camera:[-1.3,.75,1.10], target:[-.9,-.5,-.3], explode:0, doors:0},
  {name:'Marine life', kicker:'04 / MARINE LIVESTOCK', title:'Meet the<br><em>inhabitants.</em>', text:'Marine fish move through the open water and around the rockwork. Livestock selection depends on compatibility and tank conditions.', details:[['Clownfish','A colorful marine display species'],['Blue tang','An example of a larger swimming species'],['Habitat','Open water and sheltered spaces']], labels:[['Clownfish',[.4,.55,.4]],['Blue tang',[1.6,.2,.5]]], camera:[1.2,.8,1.15], target:[.4,.55,-.1], explode:0, doors:0},
  {name:'Filtration', kicker:'05 / THE SYSTEM BELOW', title:'Behind the<br><em>display.</em>', text:'The cabinet opens to reveal the sump and the equipment that supports water circulation and filtration.', details:[['Sump','Holds water and filtration compartments'],['Protein skimmer','Removes dissolved organic waste'],['Return pump','Moves water back to the display']], labels:[['Sump',[-.7,-2.95,.8]],['Skimmer',[.2,-2.35,0]],['Return pump',[1.65,-2.9,.25]]], camera:[3,-1.8,5.2], target:[.3,-2.6,0], explode:0, doors:1},
  {name:'Care', kicker:'06 / INSTALLATION & CARE', title:'A complete<br><em>marine system.</em>', text:'From initial design through installation and ongoing care, each system is planned around the space and its inhabitants.', details:[['Design','Plan dimensions and equipment'],['Installation','Coordinate placement and system setup'],['Maintenance','Check water, equipment and livestock']], labels:[], camera:[4.8,2.6,9.6], target:[0,-.55,0], explode:0, doors:0}
];

const host=document.querySelector('#tour-canvas');
const tour=document.querySelector('.tour');
const stage=document.querySelector('.tour-stage');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const gsap=window.gsap, ST=window.ScrollTrigger;
let paused=reduced.matches, chapter=0, progress=0, trigger, renderer, scene, camera;
let tank, lightGroup, glassGroup, cabinet, doors=[], fish=[], bubbles, surface, causticTex, labels=[];
let time=0, last=performance.now(), visible=true, width=0, height=0;
const pointer={x:0,y:0}, state={p:0}, motion=document.querySelector('#motion');
const nav=document.querySelector('.chapter-nav');
const copy=document.querySelector('.tour-copy');
const labelHost=document.querySelector('.tour-labels');
const V=(a)=>new THREE.Vector3(...a);
const clamp=(n)=>Math.max(0,Math.min(1,n));
const smooth=(n)=>{n=clamp(n);return n*n*(3-2*n);};
let seed=3121;
function rnd(){seed=(seed*16807)%2147483647;return (seed-1)/2147483646;}

function mesh(geometry,material,parent,x=0,y=0,z=0){
  const obj=new THREE.Mesh(geometry,material);obj.position.set(x,y,z);
  (parent||scene).add(obj);return obj;
}
const standard=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.55,...extra});
const box=(w,h,d,mat,parent,x,y,z)=>mesh(new THREE.BoxGeometry(w,h,d),mat,parent,x,y,z);
function tube(points,r,mat,parent){
  return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(V)),32,r,8,false),mat,parent);
}
function group(parent){const g=new THREE.Group();(parent||scene).add(g);return g;}
function texture(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function woodTexture(){
  return texture(256,512,(ctx,w,h)=>{
    ctx.fillStyle='#543c32';ctx.fillRect(0,0,w,h);
    for(let i=0;i<1400;i++){
      const x=rnd()*w;ctx.strokeStyle=rnd()>.5?'rgba(174,123,83,.14)':'rgba(26,19,18,.19)';
      ctx.lineWidth=.3+rnd()*1.5;ctx.beginPath();ctx.moveTo(x,0);
      ctx.bezierCurveTo(x+8*rnd(),h*.3,x-8*rnd(),h*.7,x+rnd()*4,h);ctx.stroke();
    }
  });
}
function sandTexture(){
  return texture(256,256,(ctx,w,h)=>{
    ctx.fillStyle='#aa9872';ctx.fillRect(0,0,w,h);
    for(let i=0;i<24000;i++){
      ctx.fillStyle=['#c7b58d','#92825f','#d7c5a0','#a39371'][Math.floor(rnd()*4)];
      ctx.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2);
    }
  });
}
function waterLightTexture(){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
  const ctx=canvas.getContext('2d'), image=ctx.createImageData(256,256);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const u=x/256*Math.PI*2,v=y/256*Math.PI*2;
    const wave=Math.sin(u*3+Math.sin(v*2)*1.5)+Math.cos(v*4+Math.sin(u*2))+Math.sin(u*2-v*3);
    const ridge=Math.pow(Math.max(0,1-Math.abs(wave)*2.1),3);
    const i=(y*256+x)*4;image.data[i]=112;image.data[i+1]=239;image.data[i+2]=241;image.data[i+3]=Math.round(ridge*105);
  }
  ctx.putImageData(image,0,0);
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(2,1);return tex;
}
function makeFish(kind){
  const g=group(tank), blue=kind==='tang';
  const bodyMat=standard(blue?0x237bea:0xf27a20,{roughness:.35});
  const dark=standard(0x192735,{roughness:.38,side:THREE.DoubleSide});
  const fin=standard(blue?0xf2d33e:0xf69236,{side:THREE.DoubleSide});
  const body=mesh(new THREE.SphereGeometry(1,32,20),bodyMat,g);
  body.scale.set(.34,blue?.19:.15,.13);
  if(!blue){
    for(const center of [-.18,.035,.225]){
      for(const [half,mat,expand] of [[.045,dark,1.012],[.029,standard(0xfff1d7),1.025]]){
        const pos=[],idx=[];
        for(let i=0;i<=2;i++)for(let j=0;j<=32;j++){
          const a=j/32*Math.PI*2;
          const x=center+(i-1)*half+.009*Math.sin(a*2);
          const r=Math.sqrt(Math.max(.01,1-(x/.34)**2))*expand;
          pos.push(x,.15*r*Math.cos(a),.13*r*Math.sin(a));
          if(i<2&&j<32){const k=i*33+j;idx.push(k,k+1,k+33,k+1,k+34,k+33);}
        }
        const geo=new THREE.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.computeVertexNormals();
        mesh(geo,mat,g);
      }
    }
  }
  function finShape(points,mat,parent){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));geo.computeVertexNormals();
    return mesh(geo,mat,parent);
  }
  finShape([[-.19,.11,0],[-.12,.26,0],[.18,.12,0]],fin,g);
  finShape([[-.17,-.1,0],[-.14,-.23,0],[.12,-.12,0]],fin,g);
  const tail=group(g);tail.position.x=-.29;
  finShape([[0,0,0],[-.19,.15,0],[-.15,0,0],[0,0,0],[-.15,0,0],[-.19,-.15,0]],fin,tail);
  const eye=mesh(new THREE.SphereGeometry(.034,16,12),dark,g,.245,.032,.09);
  mesh(new THREE.SphereGeometry(.011,10,8),standard(0xe8ffff),g,.257,.045,.114);
  mesh(new THREE.SphereGeometry(.034,16,12),dark,g,.245,.032,-.09);
  return {g,tail,phase:rnd()*Math.PI*2,kind};
}
function coralTree(parent,x,y,z,color,scale){
  const branches=[],tips=[];
  function grow(start,dir,len,r,depth){
    const end=start.clone().addScaledVector(dir,len);
    branches.push({start:start.clone(),end:end.clone(),r});
    if(depth===0){tips.push(end);return;}
    const count=depth===2?3:2;
    for(let i=0;i<count;i++){
      const a=(i/count)*Math.PI*2+rnd()*.7;
      const next=dir.clone().multiplyScalar(.55).add(new THREE.Vector3(Math.cos(a)*.65,.35+rnd()*.4,Math.sin(a)*.55)).normalize();
      grow(end,next,len*(.65+rnd()*.12),r*.62,depth-1);
    }
  }
  grow(new THREE.Vector3(0,0,0),new THREE.Vector3(0,1,0),.48,.085,3);
  const g=group(parent);g.position.set(x,y,z);g.scale.setScalar(scale);
  const inst=new THREE.InstancedMesh(new THREE.CylinderGeometry(.65,1,1,7),standard(color),branches.length);
  const dummy=new THREE.Object3D(), up=new THREE.Vector3(0,1,0);
  branches.forEach((b,i)=>{
    const delta=b.end.clone().sub(b.start);dummy.position.copy(b.start).addScaledVector(delta,.5);
    dummy.quaternion.setFromUnitVectors(up,delta.clone().normalize());dummy.scale.set(b.r,delta.length(),b.r);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);
  });g.add(inst);
  const buds=new THREE.InstancedMesh(new THREE.SphereGeometry(.065,8,6),standard(color,{emissive:color,emissiveIntensity:.12}),tips.length);
  tips.forEach((p,i)=>{dummy.position.copy(p);dummy.quaternion.identity();dummy.scale.set(1,1.35,1);dummy.updateMatrix();buds.setMatrixAt(i,dummy.matrix);});g.add(buds);
}
function createSystem(){
  const metal=standard(0x17303b,{metalness:.7,roughness:.28});
  const trim=standard(0x28424a,{metalness:.68,roughness:.25});
  const glass=new THREE.MeshPhysicalMaterial({color:0x83d9df,transparent:true,opacity:.14,roughness:.12,metalness:.05,side:THREE.DoubleSide,depthWrite:false});
  const water=new THREE.MeshPhysicalMaterial({color:0x168fa5,transparent:true,opacity:.12,roughness:.2,side:THREE.DoubleSide,depthWrite:false});
  const glow=standard(0xb5fff1,{emissive:0x54e9dc,emissiveIntensity:2.7});
  tank=group(scene);
  // Cabinet framework and hinged doors.
  cabinet=group(tank);
  const wood=standard(0xffffff,{map:woodTexture(),roughness:.65});
  box(6.25,.14,2.65,metal,cabinet,0,-3.48,0);
  box(6.25,.16,2.65,trim,cabinet,0,-1.65,0);
  box(6.05,1.72,.10,wood,cabinet,0,-2.55,-1.25);
  for(const x of [-3.03,3.03])box(.14,1.75,2.55,wood,cabinet,x,-2.55,0);
  for(const x of [-3,0,3])box(.10,1.75,.11,metal,cabinet,x,-2.55,1.24);
  doors=[];
  for(const side of [-1,1]){
    const hinge=group(cabinet);hinge.position.set(side*3,-2.55,1.29);
    const center=-side*1.49;
    box(2.94,1.63,.09,wood,hinge,center,0,0);
    box(.055,.42,.09,trim,hinge,-side*2.78,.08,.09);
    doors.push({hinge,side});
  }
  const base=group(tank);
  box(6.26,.12,2.64,metal,base,0,-1.52,0);
  const sand=standard(0xffffff,{map:sandTexture(),roughness:1});
  box(6.02,.13,2.40,sand,base,0,-1.39,0);
  // Back panel, glass sides and rim.
  box(6.13,3.18,.055,standard(0x075166,{metalness:.15,roughness:.42}),base,0,.12,-1.28);
  causticTex=waterLightTexture();
  const causticMat=new THREE.MeshBasicMaterial({map:causticTex,transparent:true,opacity:.58,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  mesh(new THREE.PlaneGeometry(6.05,3.1),causticMat,base,0,.12,-1.245);
  glassGroup=group(tank);
  box(6.16,3.22,.025,glass,glassGroup,0,.13,1.29).renderOrder=4;
  for(const x of [-3.1,3.1])box(.025,3.22,2.58,glass,base,x,.13,0).renderOrder=3;
  for(const y of [-1.47,1.75]){
    for(const z of [-1.29,1.29])box(6.26,.055,.065,trim,base,0,y,z);
    for(const x of [-3.1,3.1])box(.065,.055,2.6,trim,base,x,y,0);
  }
  for(const x of [-3.1,3.1])for(const z of [-1.29,1.29])box(.045,3.2,.045,trim,base,x,.13,z);
  surface=mesh(new THREE.PlaneGeometry(6.12,2.55,32,16),water,base,0,1.55,0);
  surface.rotation.x=-Math.PI/2;surface.renderOrder=2;
  const reflectionTex=texture(128,256,(ctx,w,h)=>{
    const gradient=ctx.createLinearGradient(0,0,w,h);
    gradient.addColorStop(0,'rgba(200,255,255,0)');
    gradient.addColorStop(.25,'rgba(200,255,255,0)');
    gradient.addColorStop(.32,'rgba(200,255,255,.13)');
    gradient.addColorStop(.39,'rgba(200,255,255,0)');
    gradient.addColorStop(.70,'rgba(200,255,255,0)');
    gradient.addColorStop(.75,'rgba(200,255,255,.08)');
    gradient.addColorStop(.81,'rgba(200,255,255,0)');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  });
  const reflection=mesh(new THREE.PlaneGeometry(6.14,3.2),new THREE.MeshBasicMaterial({map:reflectionTex,transparent:true,depthWrite:false,opacity:.65,side:THREE.DoubleSide}),glassGroup,0,.13,1.307);
  reflection.renderOrder=5;
  // Light fixture with individual LED strips.
  lightGroup=group(tank);
  box(5.15,.15,1.24,metal,lightGroup,0,2.13,0);
  for(let z=-.45;z<=.46;z+=.22)box(4.85,.025,.055,glow,lightGroup,0,2.045,z);
  for(const x of [-2.22,2.22]){
    box(.055,.31,.055,trim,lightGroup,x,1.89,-.43);
    box(.12,.06,.62,trim,lightGroup,x,1.76,-.20);
  }
  const lamp=new THREE.PointLight(0x6feaff,28,9,2);lamp.position.set(0,1.95,0);lightGroup.add(lamp);
  const warm=new THREE.PointLight(0xffb675,9,5,2);warm.position.set(-1.7,1.6,.3);lightGroup.add(warm);
  // Rock islands and coral.
  const rockGeo=new THREE.DodecahedronGeometry(1,1);
  const rocks=[standard(0x706c66),standard(0x807a72),standard(0x625d62),standard(0x8b8176)];
  const islands=[[-1.65,-.25],[.65,-.55],[1.9,-.25]];
  islands.forEach(([cx,cz],k)=>{
    for(let i=0;i<15;i++){
      const a=rnd()*Math.PI*2,r=rnd()*.63;
      const h=.16+rnd()*.28;
      const o=mesh(rockGeo,rocks[Math.floor(rnd()*4)],tank,cx+Math.cos(a)*r,-1.23+h+(1-r)*rnd()*.42,cz+Math.sin(a)*r*.65);
      o.scale.set(.27+rnd()*.31,h,.25+rnd()*.27);o.rotation.set(rnd(),rnd()*4,rnd());
    }
  });
  coralTree(tank,-1.8,-.64,-.30,0xb45fa6,1.02);
  coralTree(tank,-.9,-.75,-.4,0x43b6a1,.77);
  coralTree(tank,.65,-.67,-.5,0xe69158,.94);
  coralTree(tank,1.9,-.76,-.27,0xa16fd0,.70);
  coralTree(tank,-2.35,-1.12,.55,0x63bda9,.48);
  // Wave maker and return nozzles.
  const pump=group(tank);pump.position.set(2.78,.82,-.86);
  const housing=mesh(new THREE.CylinderGeometry(.22,.22,.31,24),metal,pump);
  housing.rotation.z=Math.PI/2;
  for(let i=0;i<5;i++){
    const ring=mesh(new THREE.TorusGeometry(.19,.015,6,24),trim,pump,-.14+i*.07,0,0);
    ring.rotation.y=Math.PI/2;
  }
  tube([[-2.85,-1.2,-1.12],[-2.85,1.22,-1.12],[-2.55,1.36,-.8]],.057,metal,tank);
  // Plumbing and open cabinet equipment.
  const sump=group(cabinet);sump.position.set(0,-3.34,0);
  box(4.95,.08,1.55,trim,sump,0,0,0);
  box(4.9,.65,.025,glass,sump,0,.34,.76).renderOrder=3;
  box(4.9,.65,.025,glass,sump,0,.34,-.76);
  for(const x of [-2.45,-1.25,.85,2.45])box(.025,.65,1.52,glass,sump,x,.34,0);
  box(4.8,.015,1.45,water,sump,0,.42,0);
  for(let i=0;i<24;i++){
    const bead=mesh(new THREE.SphereGeometry(.095,8,6),rocks[i%4],sump,-2.25+rnd()*.85,.15+rnd()*.22,(rnd()-.5)*1.2);
  }
  const skimmer=group(sump);skimmer.position.set(.05,.07,0);
  mesh(new THREE.CylinderGeometry(.26,.29,.73,24),glass,skimmer,0,.38,0);
  mesh(new THREE.CylinderGeometry(.14,.26,.18,24),trim,skimmer,0,.77,0);
  mesh(new THREE.CylinderGeometry(.23,.23,.14,24),metal,skimmer,0,.89,0);
  const returnPump=box(.66,.37,.58,metal,sump,1.68,.24,0);
  tube([[1.68,.45,0],[1.68,.8,-.25],[2.35,.85,-.8],[2.65,1.1,-1.12]],.07,trim,sump);
  tube([[2.65,-2.6,-1.12],[2.65,-1.5,-1.12],[2.65,1.5,-1.12]],.07,trim,tank);
  for(let i=0;i<7;i++)fish.push(makeFish(i===5?'tang':'clown'));
  const bubbleGeo=new THREE.SphereGeometry(1,8,6);
  bubbles=new THREE.InstancedMesh(bubbleGeo,glass,55);
  tank.add(bubbles);
  // Ground and a low circular presentation platform.
  const ground=mesh(new THREE.PlaneGeometry(200,200),standard(0x092b35,{roughness:.83}),scene,0,-3.62,0);
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;
  const platform=mesh(new THREE.CylinderGeometry(4.0,4.12,.12,80),metal,scene,0,-3.59,0);
  platform.receiveShadow=true;
  const ring=mesh(new THREE.TorusGeometry(4.04,.018,8,100),glow,scene,0,-3.53,0);ring.rotation.x=Math.PI/2;
}

function initScene(){
  try{
    renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  }catch(e){stage.classList.add('is-fallback');return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.45;
  renderer.setClearColor(0x000000,0);
  host.appendChild(renderer.domElement);
  scene=new THREE.Scene();
  camera=new THREE.PerspectiveCamera(39,1,.05,150);
  scene.add(new THREE.HemisphereLight(0xc1f6ff,0x3a5263,2.1));
  const key=new THREE.DirectionalLight(0xc5f7ff,3.0);key.position.set(1,8,5);scene.add(key);
  const rim=new THREE.DirectionalLight(0x31d6ec,2.3);rim.position.set(-5,3,-4);scene.add(rim);
  const fill=new THREE.DirectionalLight(0xffbf8c,1.1);fill.position.set(5,1,2);scene.add(fill);
  createSystem();
  const resize=()=>{
    width=host.clientWidth;height=host.clientHeight;
    if(!width||!height)return;
    renderer.setSize(width,height);
    camera.aspect=width/height;camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8]=width>600?-.34:0;
    camera.projectionMatrix.elements[9]=width<=600?.42:0;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  };
  new ResizeObserver(resize).observe(host);resize();
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;}).observe(stage);
}
function setChapter(index){
  if(index===chapter)return;
  if(gsap&&!paused){
    stage.querySelectorAll('.tour-copy-out').forEach(el=>{gsap.killTweensOf(el);el.remove();});
    const outgoing=copy.cloneNode(true);
    outgoing.classList.add('tour-copy-out');
    outgoing.removeAttribute('aria-live');outgoing.setAttribute('aria-hidden','true');outgoing.inert=true;
    outgoing.querySelectorAll('[hidden]').forEach(el=>el.remove());
    outgoing.removeAttribute('id');
    outgoing.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
    stage.appendChild(outgoing);
    gsap.to(outgoing,{opacity:0,duration:.42,ease:'power1.out',onComplete:()=>outgoing.remove()});
  }
  chapter=index;
  const c=chapters[index];
  document.querySelector('#chapter-kicker').textContent='TOUR '+String(index+1).padStart(2,'0')+' / 07 · '+c.kicker.replace(/^\d+ \/ /,'');
  document.querySelector('#chapter-title').innerHTML=c.title;
  document.querySelector('#chapter-description').textContent=c.text;
  const details=document.querySelector('#chapter-details');details.replaceChildren();
  c.details.forEach(([name,description])=>{
    const row=document.createElement('span'),strong=document.createElement('strong');
    strong.textContent=name;row.append(strong,document.createTextNode(' · '+description));details.appendChild(row);
  });
  document.querySelector('#intro-actions').style.display=index===0?'flex':'none';
  document.querySelector('#tour-end-link').hidden=index!==chapters.length-1;
  document.querySelector('#next-chapter').style.display=index===chapters.length-1?'none':'flex';
  document.querySelector('#chapter-count').textContent=String(index+1).padStart(2,'0')+' / 07';
  nav.querySelectorAll('button').forEach((b,i)=>{b.classList.toggle('active',i===index);b.setAttribute('aria-current',i===index?'step':'false');});
  labelHost.replaceChildren();
  labels=c.labels.map(([name,position])=>{
    const el=document.createElement('div');el.className='part-label';
    const text=document.createElement('span');text.textContent=name;el.appendChild(text);labelHost.appendChild(el);
    return {el,position:V(position)};
  });
  if(gsap&&!paused){
    const children=[...copy.children].filter(el=>el.style.display!=='none');
    gsap.killTweensOf(children);
    gsap.fromTo(children,{opacity:0,y:10},{opacity:1,y:0,duration:.55,stagger:.035,ease:'power2.out',clearProps:'opacity,transform'});
  }
}
function goTo(index){
  index=Math.max(0,Math.min(chapters.length-1,index));
  if(reduced.matches||!trigger){
    state.p=index/(chapters.length-1);setChapter(index);return;
  }
  const y=trigger.start+(trigger.end-trigger.start)*index/(chapters.length-1);
  window.scrollTo({top:y,behavior:'smooth'});
}
chapters.forEach((c,i)=>{
  const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',c.name);
  b.innerHTML='<span>'+c.name+'</span><i></i>';
  b.classList.toggle('active',i===0);b.setAttribute('aria-current',i===0?'step':'false');
  b.addEventListener('click',()=>goTo(i));nav.appendChild(b);
});
document.querySelector('#begin-tour').addEventListener('click',()=>goTo(1));
document.querySelector('#next-chapter').addEventListener('click',()=>goTo(chapter+1));
function syncMotion(){
  motion.textContent=paused?'▷  Resume motion':'Ⅱ  Pause motion';
  motion.setAttribute('aria-pressed',String(paused));
  stage.classList.toggle('is-paused',paused);
}
motion.addEventListener('click',()=>{paused=!paused;syncMotion();});
reduced.addEventListener('change',e=>{paused=e.matches;syncMotion();});
syncMotion();
stage.addEventListener('pointermove',e=>{
  if(paused||!gsap||e.pointerType==='touch')return;
  const r=stage.getBoundingClientRect();
  gsap.to(pointer,{x:(e.clientX-r.left)/r.width*2-1,y:(e.clientY-r.top)/r.height*2-1,duration:.8,ease:'power2.out',overwrite:true});
});
stage.addEventListener('pointerleave',()=>{if(gsap)gsap.to(pointer,{x:0,y:0,duration:.8,overwrite:true});});
if(gsap&&ST&&!reduced.matches){
  gsap.registerPlugin(ST);
  const tween=gsap.to(state,{p:1,ease:'none',scrollTrigger:{trigger:tour,start:'top top',end:'bottom bottom',scrub:1.15,invalidateOnRefresh:true}});
  trigger=tween.scrollTrigger;
  gsap.from('.tour-copy > *',{opacity:0,y:18,duration:.85,stagger:.09,ease:'power2.out',clearProps:'opacity,transform'});
} else if(!reduced.matches){
  window.addEventListener('scroll',()=>{
    const r=tour.getBoundingClientRect();state.p=clamp(-r.top/(r.height-innerHeight));
  },{passive:true});
}
initScene();
const dummy=new THREE.Object3D(), projected=new THREE.Vector3();
const boundsPoint=new THREE.Vector3();
const tankCorners=[];
for(const x of [-3.25,3.25])for(const y of [-3.7,3.15])for(const z of [-1.5,2.4])tankCorners.push(new THREE.Vector3(x,y,z));
function publishBounds(){
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(const corner of tankCorners){
    boundsPoint.copy(corner).applyMatrix4(camera.matrixWorldInverse);
    if(boundsPoint.z>=-camera.near){
      window.aquariumScreenBounds={left:0,top:0,right:width,bottom:height};
      return;
    }
    boundsPoint.copy(corner).project(camera);
    const x=(boundsPoint.x*.5+.5)*width,y=(-boundsPoint.y*.5+.5)*height;
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  window.aquariumScreenBounds={left,top,right,bottom};
}
const bubbleSeeds=Array.from({length:55},()=>[rnd(),rnd(),rnd(),rnd()]);
function render(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(!paused&&visible)time+=dt;
  const p=clamp(state.p), n=p*(chapters.length-1);
  const index=Math.min(chapters.length-1,Math.round(n));
  setChapter(index);
  document.querySelector('#tour-progress').style.width=(p*100)+'%';
  if(renderer&&visible&&width&&height){
    const a=Math.min(chapters.length-2,Math.floor(n)), f=smooth((n-a-.12)/.76);
    const c0=chapters[a],c1=chapters[a+1];
    const target=V(c0.target).lerp(V(c1.target),f);
    const pos=V(c0.camera).lerp(V(c1.camera),f);
    if(width<=600){pos.sub(target).multiplyScalar(Math.max(1,.88/camera.aspect)).add(target);}
    if(!paused){pos.x+=pointer.x*.22;pos.y-=pointer.y*.13;}
    camera.position.copy(pos);camera.lookAt(target);camera.updateMatrixWorld();
    publishBounds();
    const explode=THREE.MathUtils.lerp(c0.explode,c1.explode,f);
    const open=THREE.MathUtils.lerp(c0.doors,c1.doors,f);
    lightGroup.position.y=explode*.83;
    glassGroup.position.z=explode*.92;
    doors.forEach(({hinge,side})=>{hinge.rotation.y=side*open*1.48;});
    fish.forEach(({g,tail,phase,kind},i)=>{
      const t=time*.35+phase;
      const x=Math.sin(t*.85)*(kind==='tang'?1.85:2.15);
      const z=.42+Math.cos(t*.9)*.38;
      g.position.set(x,.25+(i%3)*.35+Math.sin(t*1.5)*.12,z);
      const dx=Math.cos(t*.85)*.85, dz=-Math.sin(t*.9)*.35;
      g.rotation.y=Math.atan2(-dz,dx);
      g.rotation.z=.055*Math.sin(t*2);
      tail.rotation.y=.42*Math.sin(time*5+phase);
      g.scale.setScalar(kind==='tang'?1.08:.72+(i%3)*.12);
    });
    bubbleSeeds.forEach(([x,y,z,s],i)=>{
      const u=(y+time*(.06+s*.06))%1;
      dummy.position.set(-2.8+x*.3+Math.sin(u*10+z*6)*.045,-1.22+u*2.7,-.85+z*.17);
      const r=.012+s*.022;dummy.scale.setScalar(r);dummy.updateMatrix();bubbles.setMatrixAt(i,dummy.matrix);
    });bubbles.instanceMatrix.needsUpdate=true;
    const attr=surface.geometry.attributes.position;
    for(let i=0;i<attr.count;i++){
      const x=attr.getX(i),y=attr.getY(i);
      attr.setZ(i,.018*Math.sin(x*3+time*1.5)*Math.cos(y*4+time));
    }
    attr.needsUpdate=true;
    causticTex.offset.set(Math.sin(time*.25)*.08,time*.025%1);
    scene.updateMatrixWorld();
    labels.forEach(({el,position},i)=>{
      if(chapter===4&&fish[i===0?0:5]) projected.copy(fish[i===0?0:5].g.position).y+=.2;
      else projected.copy(position);
      projected.project(camera);
      const x=(projected.x*.5+.5)*width,y=(-projected.y*.5+.5)*height;
      const show=projected.z<1&&x>width*.43&&x<width*.89&&y>height*.14&&y<height*.87;
      el.style.display=show?'flex':'none';el.style.left=x+'px';el.style.top=y+'px';
    });
    renderer.render(scene,camera);
  }
  requestAnimationFrame(render);
}
requestAnimationFrame(render);

const toggle=document.querySelector('.menu-toggle'), mainNav=document.querySelector('#navigation');
toggle.addEventListener('click',()=>{const open=mainNav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));});
mainNav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{mainNav.classList.remove('open');toggle.setAttribute('aria-expanded','false');}));
document.querySelectorAll('[data-interest]').forEach(a=>a.addEventListener('click',()=>{document.querySelector('[name=interest]').value=a.dataset.interest;}));
document.querySelector('#enquiry-form').addEventListener('submit',e=>{
  e.preventDefault();const data=new FormData(e.currentTarget);
  const content='MD Aquatic International — Project enquiry\n\nName: '+data.get('name')+'\nEmail: '+data.get('email')+'\nInterest: '+data.get('interest')+'\n\n'+data.get('details');
  const url=URL.createObjectURL(new Blob([content],{type:'text/plain'}));
  const link=document.createElement('a');link.href=url;link.download='aquarium-enquiry.txt';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  document.querySelector('#form-status').textContent='Your enquiry has been downloaded. Share it with MD Aquatic International using your preferred contact channel.';
});
if(gsap&&ST&&!reduced.matches){
  gsap.utils.toArray('.section-heading,.card,.steps article,.about-image,.about > div:last-child,.contact > div,.contact form').forEach(el=>{
    gsap.from(el,{y:25,opacity:0,duration:.8,ease:'power2.out',scrollTrigger:{trigger:el,start:'top 92%',once:true},clearProps:'all'});
  });
}
