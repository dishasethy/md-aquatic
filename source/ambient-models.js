import * as THREE from './vendor/three.module.js';
const rand=Math.random;
export function buildJelly() {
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

export function buildFish() {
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

