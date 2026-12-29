import * as THREE from './vendor/three.module.js';
import {buildJelly,buildFish} from './ambient-models.js';

const canvas=document.querySelector('#marine-atmosphere');
const ctx=canvas.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const motion=document.querySelector('#motion');
const stage=document.querySelector('.tour-stage');
const protectedSelector=[
  '.header','.tour-copy','.chapter-nav','.tour-footer','.part-label',
  '.section-heading','.section h2','.section h3','.section p',
  '.section .eyebrow','.card','.steps article','.about-image',
  '.section form','.section a','.service-band','footer','.tour-stage.is-fallback #tour-canvas'
].join(',');
let width=innerWidth,height=innerHeight,dpr=1,renderer,scene,camera;
let objects=[],bubbles=[],rects=[],stageRect,dirty=true,frame=0,last=0,elapsed=0;
const clamp=n=>Math.max(0,Math.min(1,n));
const smooth=n=>{n=clamp(n);return n*n*(3-2*n);};
let seed=812;
function random(){seed=seed*16807%2147483647;return (seed-1)/2147483646;}

function resize(){
  width=innerWidth;height=innerHeight;dpr=Math.min(devicePixelRatio||1,1.25);
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
  if(renderer){
    renderer.setSize(Math.round(width*.8),Math.round(height*.8),false);
    const aspect=width/height;
    camera.left=-5*aspect;camera.right=5*aspect;camera.top=5;camera.bottom=-5;camera.updateProjectionMatrix();
  }
  dirty=true;
}
function collect(){
  rects=[...document.querySelectorAll(protectedSelector)].map(el=>el.getBoundingClientRect())
    .filter(r=>r.width&&r.height&&r.bottom>0&&r.top<height&&r.right>0&&r.left<width)
    .map(r=>({left:r.left-15,top:r.top-15,right:r.right+15,bottom:r.bottom+15}));
  stageRect=stage.getBoundingClientRect();dirty=false;
}
function clearance(x,y,r){
  let distance=Infinity;
  for(const b of rects){
    const dx=Math.max(b.left-x,0,x-b.right),dy=Math.max(b.top-y,0,y-b.bottom);
    distance=Math.min(distance,Math.hypot(dx,dy));
  }
  if(stageRect&&window.aquariumScreenBounds&&stageRect.bottom>0&&stageRect.top<height){
    const b=window.aquariumScreenBounds;
    const left=stageRect.left+b.left,top=stageRect.top+b.top,right=stageRect.left+b.right,bottom=stageRect.top+b.bottom;
    distance=Math.min(distance,Math.hypot(Math.max(left-x,0,x-right),Math.max(top-y,0,y-bottom)));
  }
  return smooth((distance-r*.45)/(r*.85+24));
}
function makeFadingObject(g){
  const materials=new Map();
  g.traverse(o=>{
    if(!o.material)return;
    const m=o.material;
    if(materials.has(m)){o.material=materials.get(m);return;}
    const copy=m.clone();materials.set(m,copy);o.material=copy;
    if(copy.isShaderMaterial){
      copy.uniforms.uFade={value:1};
      copy.fragmentShader='uniform float uFade;\n'+copy.fragmentShader.replace('min(alpha,.96)','min(alpha,.96)*uFade');
    }else{copy.transparent=true;copy.depthWrite=false;}
  });
  return [...materials.values()].map(m=>({m,opacity:m.opacity}));
}
function init(){
  try{
    renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
    renderer.setPixelRatio(1);renderer.setClearColor(0,0);
    scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-5,5,5,-5,.1,60);camera.position.z=20;
    scene.add(new THREE.AmbientLight(0x9ae9e8,2));
    const light=new THREE.DirectionalLight(0xb8ffea,2.6);light.position.set(2,5,6);scene.add(light);
    for(let i=0;i<2;i++){
      const g=buildJelly();scene.add(g);
      objects.push({g,kind:'jelly',materials:makeFadingObject(g),phase:i*2.7,base:i===0?.52:.35});
    }
    for(let i=0;i<7;i++){
      const g=buildFish();scene.add(g);
      objects.push({g,kind:'fish',materials:makeFadingObject(g),phase:i*.34,base:.35+random()*.28});
    }
  }catch(e){renderer=null;}
  bubbles=Array.from({length:55},()=>({x:random(),y:random(),r:1+random()*4,s:random(),phase:random()*6.28}));
  resize();
}
function drawBubbles(t){
  for(const b of bubbles){
    const x=(b.x*width+Math.sin(t*.55+b.phase)*15+width)%width;
    const y=((b.y-t*(.008+b.s*.012))%1+1)%1*height;
    const fade=clearance(x,y,b.r*2);
    if(fade<.02)continue;
    ctx.globalAlpha=.36*fade;
    const g=ctx.createRadialGradient(x-b.r*.3,y-b.r*.35,0,x,y,b.r);
    g.addColorStop(0,'rgba(220,255,246,.85)');g.addColorStop(.38,'rgba(111,230,221,.08)');
    g.addColorStop(.77,'rgba(78,196,198,.03)');g.addColorStop(1,'rgba(153,247,228,.65)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,b.r,0,Math.PI*2);ctx.fill();
  }
  ctx.globalAlpha=1;
}
function fallbackJelly(x,y,size,t,fade){
  ctx.save();ctx.translate(x,y);ctx.globalAlpha=.35*fade;
  ctx.strokeStyle='#7de1d5';ctx.lineWidth=1;
  for(let j=0;j<12;j++){
    const dx=(j/11-.5)*size;
    ctx.beginPath();ctx.moveTo(dx,0);
    ctx.bezierCurveTo(dx+Math.sin(t+j)*8,size*.35,dx-9,size*.7,dx*.7,size*(.9+j%3*.12));ctx.stroke();
  }
  const grad=ctx.createRadialGradient(-size*.15,-size*.35,1,0,0,size*.7);
  grad.addColorStop(0,'#b1fff0');grad.addColorStop(.45,'#4baeb9');grad.addColorStop(1,'#1a6979');
  ctx.fillStyle=grad;ctx.beginPath();ctx.ellipse(0,0,size*.55,size*.42,0,Math.PI,Math.PI*2);ctx.closePath();ctx.fill();ctx.restore();
}
function fallbackFish(x,y,size,dir,fade){
  ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.globalAlpha=.26*fade;
  ctx.fillStyle='#6cc9c4';ctx.beginPath();ctx.ellipse(0,0,size,size*.32,0,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.moveTo(-size*.75,0);ctx.lineTo(-size*1.5,-size*.5);ctx.lineTo(-size*1.5,size*.5);ctx.closePath();ctx.fill();ctx.restore();
}
function render(now){
  if(last&&now-last<32){requestAnimationFrame(render);return;}
  const dt=last?Math.min(.05,(now-last)/1000):0;last=now;
  const paused=reduced.matches||motion.getAttribute('aria-pressed')==='true';
  if(!paused&&!document.hidden)elapsed+=dt;
  if(dirty||frame%8===0)collect();
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
  const t=elapsed;
  if(renderer){
    const aspect=width/height,unit=height/10;
    objects.forEach((o,i)=>{
      let x,y,r;
      if(o.kind==='jelly'){
        x=(i===0?.08:.77)*width+Math.sin(t*.19+o.phase)*width*.012;
        y=(i===0?.83:.17)*height+Math.sin(t*.48+o.phase)*height*.012;
        r=o.base*unit*1.85;
        o.g.rotation.set(.28+.05*Math.sin(t*.5),-.2+.12*Math.sin(t*.35),-.19+.05*Math.sin(t*.6));
      }else{
        const j=i-2,dir=j%2?1:-1;
        x=((.18+j*.105+dir*Math.sin(t*.20+j*.3)*.09)*width);
        y=(.15+(j%3)*.34+Math.sin(t*.6+j)*.025)*height;
        r=o.base*unit*.42;
        o.g.rotation.set(0,dir===1?-.08:Math.PI+.08,.05*Math.sin(t*2+j));
      }
      const fade=clearance(x,y,r);
      o.g.visible=fade>.015;
      o.g.position.set((x-width/2)/unit,(height/2-y)/unit,0);
      const pulse=o.kind==='jelly'?1+.025*Math.sin(t*1.6+o.phase):1;
      o.g.scale.setScalar(o.base*pulse);
      if(o.g.userData.bellMaterial)o.g.userData.bellMaterial.uniforms.time.value=t+o.phase;
      if(o.g.userData.tails)o.g.userData.tails.rotation.z=.045*Math.sin(t*1.3+o.phase);
      for(const {m,opacity} of o.materials){
        if(m.isShaderMaterial){m.uniforms.uFade.value=.55*fade;m.uniforms.time.value=t+o.phase;}
        else m.opacity=opacity*.55*fade;
      }
    });
    renderer.render(scene,camera);
    ctx.drawImage(renderer.domElement,0,0,width,height);
  }else{
    for(let i=0;i<2;i++){
      const x=(i?.12:.91)*width+Math.sin(t*.19+i)*width*.03,y=(i?.74:.35)*height;
      const size=Math.min(width,height)*.14,fade=clearance(x,y,size);
      fallbackJelly(x,y,size,t+i,fade);
    }
    for(let i=0;i<6;i++){
      const x=(.12+i*.15+Math.sin(t*.2+i)*.04)*width,y=(.19+i%3*.31)*height;
      const size=Math.min(width,height)*.018;
      fallbackFish(x,y,size,i%2?1:-1,clearance(x,y,size*1.5));
    }
  }
  drawBubbles(t);
  // Cut out protected foreground areas after rendering, including the 3D display.
  for(const r of rects)ctx.clearRect(r.left,r.top,r.right-r.left,r.bottom-r.top);
  if(stageRect&&window.aquariumScreenBounds&&stageRect.bottom>0&&stageRect.top<height){
    const b=window.aquariumScreenBounds;
    ctx.clearRect(stageRect.left+b.left-12,stageRect.top+b.top-12,b.right-b.left+24,b.bottom-b.top+24);
  }
  frame++;
  requestAnimationFrame(render);
}
addEventListener('resize',resize,{passive:true});
addEventListener('scroll',()=>{dirty=true;},{passive:true});
new ResizeObserver(()=>{dirty=true;}).observe(document.body);
init();requestAnimationFrame(render);
