import * as THREE from '../source/vendor/three.module.js';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../source/tour-scene.js', import.meta.url),'utf8')
  .replace(/^import[^\n]+\n/,'').split('function initScene()')[0];
const gradient={addColorStop(){}};
const ctx={
  fillRect(){},beginPath(){},moveTo(){},bezierCurveTo(){},stroke(){},
  createLinearGradient(){return gradient;},
  createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},
  putImageData(){}
};
const doc={querySelector(){return {};},createElement(){return {getContext(){return ctx;}};}};
const run=new Function('THREE','document','matchMedia','window','performance',
  source+'\nscene=new THREE.Scene();createSystem();let meshes=0,invalid=0;scene.traverse(o=>{if(o.isMesh){meshes++;const a=o.geometry.attributes.position;if(a&&Array.from(a.array).some(v=>!Number.isFinite(v)))invalid++;}});return {meshes,invalid,fish:fish.length};');
console.log(run(THREE,doc,()=>({matches:false}),{},performance));
