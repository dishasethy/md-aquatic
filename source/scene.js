import * as THREE from './vendor/three.module.js';

const host = document.querySelector('#ocean');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reduced.matches;
let renderer, scene, camera, jelly, particles, clockTime = 0;
let waterTimeline = null, revealTween = null, baseY = 0, baseScale = 1;
const reveal = {value:1};
const pointer = {x:0,y:0};
const motion = document.querySelector('#motion');
const gsap = window.gsap;
const renderGroup = new THREE.Group();

function random(seed) {
  let n = seed;
  return () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; };
}
const rand = random(79);
const bubbleRandom = random(412);
const bubbleHost = document.querySelector('#bubbles');
for(let i=0;i<34;i++){
  const bubble=document.createElement('i');
  bubble.className='bubble';
  bubble.style.left=(3+bubbleRandom()*94)+'%';
  bubble.style.setProperty('--size',(3+bubbleRandom()*12)+'px');
  bubble.style.setProperty('--duration',(10+bubbleRandom()*14)+'s');
  bubble.style.setProperty('--delay',(-bubbleRandom()*24)+'s');
  bubble.style.setProperty('--sway',(-45+bubbleRandom()*90)+'px');
  bubble.style.setProperty('--alpha',String(.2+bubbleRandom()*.4));
  bubbleHost.appendChild(bubble);
}

function buildJelly() {
  const group = new THREE.Group();
  // A curved, scalloped bell with a luminous grazing-angle surface.
  const vertices=[], indices=[];
  const rings=40, sides=120;
  for(let i=0;i<=rings;i++){
    const u=i/rings, a=u*Math.PI/2;
    for(let j=0;j<=sides;j++){
      const t=j/sides*Math.PI*2;
      const r=1.72*Math.sin(a)*(1+.035*Math.pow(u,6)*Math.cos(24*t));
      const y=1.32*Math.cos(a)-.06*Math.pow(u,8)*Math.cos(24*t);
      vertices.push(r*Math.cos(t),y,r*Math.sin(t));
      if(i<rings && j<sides){
        const k=i*(sides+1)+j;
        indices.push(k,k+sides+1,k+1,k+1,k+sides+1,k+sides+2);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.computeVertexNormals();
  const bellMaterial=new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, side:THREE.DoubleSide,
    uniforms:{time:{value:0}},
    vertexShader:`
      uniform float time;
      varying vec3 N; varying vec3 V; varying vec3 P;
      void main(){
        vec3 p=position;
        p.xz *= 1.0 + 0.025*sin(time*1.65);
        p.y += 0.035*sin(time*1.65);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        N=normalize(normalMatrix*normal); V=normalize(-mv.xyz); P=position;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec3 N; varying vec3 V; varying vec3 P;
      void main(){
        float facing=abs(dot(normalize(N),normalize(V)));
        float rim=pow(1.-facing,2.1);
        float angle=atan(P.z,P.x);
        float ribs=pow(abs(cos(angle*12.)),22.);
        float edge=1.-smoothstep(0.,.24,P.y);
        float sheen=pow(max(0.,dot(normalize(N),normalize(vec3(-.45,.8,.55)))),12.);
        vec3 col=mix(vec3(.09,.53,.65),vec3(.55,1.,.90),rim);
        col+=vec3(.31,.56,.57)*sheen+vec3(.13,.48,.43)*ribs*(.3+edge);
        float alpha=.13+rim*.66+sheen*.26+ribs*.12+edge*.14;
        gl_FragColor=vec4(col, min(alpha,.96));
      }`
  });
  const bell=new THREE.Mesh(geometry,bellMaterial);
  group.add(bell);
  group.userData.bellMaterial=bellMaterial;
  const lineMat = (color,opacity) => new THREE.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending});
  const rimMat=lineMat(0x8cffe0,.85);
  // Radial channels run across the bell and join a scalloped rim.
  for(let j=0;j<48;j++){
    const t=j/48*Math.PI*2, points=[];
    for(let i=0;i<=32;i++){
      const u=i/32,a=u*Math.PI/2,r=1.725*Math.sin(a)*(1+.035*Math.pow(u,6)*Math.cos(24*t));
      points.push(new THREE.Vector3(r*Math.cos(t),1.325*Math.cos(a)-.06*Math.pow(u,8)*Math.cos(24*t),r*Math.sin(t)));
    }
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),lineMat(0x7bf3d9,j%2===0?.43:.17)));
  }
  const rim=[];
  for(let j=0;j<=240;j++){
    const t=j/240*Math.PI*2,r=1.72*(1+.035*Math.cos(24*t));
    rim.push(new THREE.Vector3(r*Math.cos(t),-.06*Math.cos(24*t),r*Math.sin(t)));
  }
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(rim),rimMat));
  const tails=new THREE.Group();
  group.add(tails); group.userData.tails=tails;
  // Fine trailing tentacles and broader folded oral arms.
  for(let j=0;j<82;j++){
    const a=j/82*Math.PI*2, r=.45+rand()*1.08;
    const len=1.25+rand()*2.65, phase=rand()*6.28, points=[];
    for(let i=0;i<=48;i++){
      const u=i/48;
      points.push(new THREE.Vector3(
        r*Math.cos(a)*(1-.38*u)+Math.sin(u*7+phase)*.13*u+.30*u*u,
        -.04-len*u,
        r*Math.sin(a)*(1-.38*u)+Math.cos(u*6+phase)*.12*u
      ));
    }
    tails.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),lineMat(j%3===0?0x97ffcf:0x40c9cf,.19+rand()*.39)));
  }
  for(let j=0;j<9;j++){
    const angle=j/9*Math.PI*2, len=1.7+rand()*1.3;
    const pos=[], idx=[];
    for(let i=0;i<=60;i++){
      const u=i/60, x=.52*Math.cos(angle)*(1-u*.3)+.22*Math.sin(10*u+angle)*u+.22*u;
      const z=.52*Math.sin(angle)*(1-u*.3)+.19*Math.cos(9*u+angle)*u;
      const w=(.035+.08*Math.sin(Math.PI*u))*(1-u*.85);
      for(let k=0;k<3;k++){
        const q=(k-1)*w;
        pos.push(x+q*Math.cos(18*u+angle),-len*u+Math.abs(q)*.7,z+q*Math.sin(18*u+angle));
      }
      if(i<60) for(let k=0;k<2;k++){let n=i*3+k;idx.push(n,n+3,n+1,n+1,n+3,n+4);}
    }
    const g=new THREE.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    tails.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x7ce8d3,side:THREE.DoubleSide,transparent:true,opacity:.36,depthWrite:false,blending:THREE.AdditiveBlending})));
  }
  return group;
}

function buildFish() {
  const fish=new THREE.Group();
  const body=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshStandardMaterial({color:0x55b9b7,roughness:.38,metalness:.25}));
  body.scale.set(.36,.14,.12);fish.add(body);
  const finMat=new THREE.MeshStandardMaterial({color:0x74d9ca,side:THREE.DoubleSide,transparent:true,opacity:.83});
  const triangle=(coords)=>{
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));g.computeVertexNormals();
    return new THREE.Mesh(g,finMat);
  };
  fish.add(triangle([-.12,.1,0,-.20,.27,0,.10,.11,0]));
  const tail=new THREE.Group();tail.position.x=-.29;
  tail.add(triangle([0,0,0,-.23,.18,0,-.19,0,0,0,0,0,-.19,0,0,-.23,-.18,0]));
  fish.add(tail);fish.userData.tail=tail;
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.032,12,8),new THREE.MeshBasicMaterial({color:0x06252b}));
  eye.position.set(.25,.035,.095);fish.add(eye);
  return fish;
}

function init(){
  try {
    renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  } catch(e){ host.classList.add('fallback'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
  renderer.setClearColor(0x000000,0);
  host.appendChild(renderer.domElement);
  scene=new THREE.Scene();
  camera=new THREE.PerspectiveCamera(38,1,.1,60);
  camera.position.z=12;
  scene.add(new THREE.AmbientLight(0xa4efe7,2.1));
  const sun=new THREE.DirectionalLight(0xafffe0,2.2);sun.position.set(3,7,4);scene.add(sun);
  jelly=buildJelly();
  scene.add(jelly);
  jelly.rotation.set(.28,-.2,-.19);
  const p=[];
  for(let i=0;i<650;i++) p.push((rand()-.5)*26,(rand()-.5)*15,-rand()*12+2);
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;
  const ctx=canvas.getContext('2d'), gradient=ctx.createRadialGradient(16,16,0,16,16,16);
  gradient.addColorStop(0,'rgba(220,255,244,1)');gradient.addColorStop(.3,'rgba(130,240,222,.65)');gradient.addColorStop(1,'rgba(90,220,210,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,32,32);
  particles=new THREE.Points(pg,new THREE.PointsMaterial({color:0xa9f6e7,size:.055,map:new THREE.CanvasTexture(canvas),transparent:true,opacity:.72,depthWrite:false,blending:THREE.AdditiveBlending}));
  scene.add(particles);
  const school=new THREE.Group();
  for(let i=0;i<6;i++){
    const fish=buildFish();
    fish.position.set(4.4+(i%3)*.65,2.6-Math.floor(i/3)*.45+Math.sin(i*2)*.17,-3-rand()*2);
    fish.scale.setScalar(.55+rand()*.45);
    fish.rotation.y=.18;
    school.add(fish);
  }
  scene.add(school);
  const resize=()=>{
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);
    school.visible=w>850;
    if(w<=600){jelly.position.set(.15,-1.25,0);jelly.scale.setScalar(.68);}
    else {jelly.position.set(Math.min(3.05,camera.aspect*2.15),.35,0);jelly.scale.setScalar(w<850?.78:1.05);}
    baseY=jelly.position.y;
    baseScale=jelly.scale.x;
    renderer.render(scene,camera);
  };
  new ResizeObserver(resize).observe(host);resize();
  let visible=true;
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;}).observe(host);
  let last=performance.now();
  function frame(now){
    const dt=Math.min((now-last)/1000,.05);last=now;
    if(!visible){requestAnimationFrame(frame);return;}
    if(!paused) clockTime+=dt;
    const t=clockTime;
    jelly.position.y=baseY+.14*Math.sin(t*.85);
    jelly.scale.setScalar(baseScale*(.9+.1*reveal.value));
    jelly.userData.bellMaterial.uniforms.time.value=t;
    jelly.userData.tails.rotation.z=.045*Math.sin(t*1.3);
    jelly.rotation.z=-.19+.045*Math.sin(t*.7)+pointer.x*.045;
    jelly.rotation.y=-.2+.11*Math.sin(t*.55)+pointer.x*.10;
    jelly.rotation.x=.28+.04*Math.sin(t*.7)+pointer.y*.06;
    particles.rotation.z=.012*Math.sin(t*.24);
    particles.position.y=.16*Math.sin(t*.4);
    school.position.x=.28*Math.sin(t*.36);
    school.children.forEach((fish,i)=>{fish.userData.tail.rotation.y=.48*Math.sin(t*3+i);});
    renderer.render(scene,camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
init();
document.querySelector('.hero').addEventListener('pointermove',e=>{
  if(paused)return;
  const r=host.getBoundingClientRect();
  if(gsap) gsap.to(pointer,{x:(e.clientX-r.left)/r.width*2-1,y:(e.clientY-r.top)/r.height*2-1,duration:.7,overwrite:true});
});
document.querySelector('.hero').addEventListener('pointerleave',()=>{if(gsap)gsap.to(pointer,{x:0,y:0,duration:.8,overwrite:true});});
if(gsap){
  waterTimeline=gsap.timeline({repeat:-1,yoyo:true,paused,ease:'sine.inOut'});
  waterTimeline.to('.wave-back',{attr:{d:'M0 80 C180 125 280 20 480 80 S790 115 970 79 S1240 30 1440 60 L1440 140 L0 140 Z'},duration:5,ease:'sine.inOut'},0);
  waterTimeline.to('.wave-front',{attr:{d:'M0 103 C180 140 280 52 480 103 S790 133 970 99 S1240 49 1440 83 L1440 140 L0 140 Z'},duration:7,ease:'sine.inOut'},0);
  if(!reduced.matches){
    reveal.value=0;
    revealTween=gsap.to(reveal,{value:1,duration:1.8,delay:.1,ease:'power2.out'});
  }
}
function updateMotion(){
  document.querySelector('.hero').classList.toggle('is-paused',paused);
  if(waterTimeline) waterTimeline.paused(paused);
  if(revealTween) revealTween.paused(paused);
  motion.setAttribute('aria-pressed',String(paused));
  motion.textContent=paused?'▷  Resume motion':'Ⅱ  Pause motion';
}
updateMotion();
motion.addEventListener('click',()=>{paused=!paused;updateMotion();});
reduced.addEventListener('change',e=>{paused=e.matches;updateMotion();});

if(gsap){
  gsap.registerPlugin(window.ScrollTrigger);
  if(!reduced.matches){
    gsap.from('.hero-content > *',{y:24,opacity:0,duration:.85,stagger:.12,ease:'power2.out',clearProps:'all'});
    gsap.utils.toArray('.section-heading,.card,.steps article,.about-image,.about > div:last-child,.contact > div,.contact form').forEach(el=>{
      gsap.from(el,{y:30,opacity:0,duration:.8,ease:'power2.out',scrollTrigger:{trigger:el,start:'top 92%',once:true},clearProps:'all'});
    });
    gsap.to('.rays',{yPercent:12,scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
  }
}
const toggle=document.querySelector('.menu-toggle'), nav=document.querySelector('nav');
toggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));});
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');toggle.setAttribute('aria-expanded','false');}));
document.querySelectorAll('[data-interest]').forEach(a=>a.addEventListener('click',()=>{document.querySelector('[name=interest]').value=a.dataset.interest;}));
document.querySelector('#enquiry-form').addEventListener('submit',e=>{
  e.preventDefault();
  const data=new FormData(e.currentTarget);
  const content='MD Aquatic International — Project enquiry\n\nName: '+data.get('name')+'\nEmail: '+data.get('email')+'\nInterest: '+data.get('interest')+'\n\n'+data.get('details');
  const url=URL.createObjectURL(new Blob([content],{type:'text/plain'}));
  const link=document.createElement('a');link.href=url;link.download='aquarium-enquiry.txt';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  document.querySelector('#form-status').textContent='Your enquiry has been downloaded. Share it with MD Aquatic International using your preferred contact channel.';
});
