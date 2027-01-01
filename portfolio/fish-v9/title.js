import * as T from 'three';
import * as S from './shaders.js';

const sat=x=>Math.min(1,Math.max(0,x));
const mix=(a,b,u)=>a+(b-a)*u;
const ease=(a,b,x)=>{const u=sat((x-a)/(b-a));return u*u*(3-2*u)};
const rand=i=>{const x=Math.sin(i*127.1+311.7)*43758.545;return x-Math.floor(x)};

// Both cameras use this exact bundle at the cut. A direct visit to the
// network only needs the ink attributes, never the skinned fish model.
export const spliceAt=.76;
// The camera starts picking out the second fibre before the two scenes
// exchange buffers. Both sides of the cut use the same optical centre.
export const guideLane=1;
const glowEnd=spliceAt+2.29;
// Integral of the same acceleration profile drives the canyon and the streaks.
export function descent(t){
  const x=Math.max(0,t+1.96),u=Math.min(1,x/2.10);
  return {speed:u*u*(3-2*u),travel:2.10*u**3*(1-u*.5)+Math.max(0,x-2.10)};
}
let ink;
export function readInk(){
  return ink??=fetch(new URL('../art/goldfish-v9/ink.json',import.meta.url))
    .then(r=>{if(!r.ok)throw Error('Missing fish strokes: '+r.status);return r.json()})
    .catch(e=>{ink=null;throw e});
}
export {palette,leadIDs,spread,widths,brushHalf,stringSpan,power};
export const density=(w,h)=>Math.min(devicePixelRatio,Math.sqrt(1.46e6/(w*h)),2.25);
export const penSize=(w,h)=>(.30+.00029*Math.min(w,h*1.57))*1.22;
const palette=[[82,234,255],[255,159,226],[172,133,255]];
// The same caudal rays carry the drawing from the fish to the last screen.
// The projected spread of the brush grows by only eight percent.
const leadIDs=[90,91,92,94,95,97,100,102,105,108,109];
const spread=[-1,-.79,-.63,-.416,-.246,-.025,.169,.392,.55,.795,1];
const widths=[.93,.81,.94,1.04,.86,1.08,.88,.94,1.02,.82,.97];
const brushHalf=aspect=>.102-.047*ease(.52,1.55,aspect);
const stringSpan=aspect=>2*1.08*brushHalf(aspect);
const power=g=>.80+.145*g;
// The independent endpoint owns its geometry, camera and uniforms. It
// needs neither the GLB nor a final skeletal evaluation after a resize.
function stringObject(ink){
 const camera=new T.PerspectiveCamera(90,1,.1,3);
 camera.position.z=1;
 const geom=new T.BufferGeometry(),indices=[];
 const segments=94,perRay=2*(segments+1);
 const attr=(name,n)=>{
   const a=new T.BufferAttribute(new Float32Array(perRay*leadIDs.length*n),n);
   geom.setAttribute(name,a);return a;
 };
 const p=attr('position',3),d=attr('direction',3),tone=attr('tone',3),pen=attr('pen',4);
 const energy=attr('energy',1),r=attr('strandWidth',1),column=attr('column',1);
 leadIDs.forEach((id,i)=>{
   const [c,g]=ink.lines[id],k=perRay*i;
   for(let a=0;a<perRay;a++){
     const v=k+a,s=Math.floor(a/2)/segments;
     p.setXYZ(v,spread[i],1.1-2.2*s,0);d.setXYZ(v,0,-1,0);
     tone.setXYZ(v,...palette[c].map(a=>a/255));
     pen.setXYZW(v,2*(a%2)-1,s,widths[i],id*.618034%1);
     energy.setX(v,power(g));r.setX(v,widths[i]);column.setX(v,spread[i]);
   }
   for(let a=k;a<k+perRay-2;a+=2)indices.push(a,a+1,a+2,a+2,a+1,a+3);
 });
 geom.setIndex(indices);
 const uniforms={uTime:{value:0},uPixels:{value:new T.Vector2()},uExposure:{value:1.03},
   uWeight:{value:1},uStream:{value:1},uColumns:{value:0}};
 const mat=new T.ShaderMaterial({uniforms,vertexShader:S.strokeVS,fragmentShader:S.strokeFS,
   side:T.DoubleSide,transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending});
 mat.forceSinglePass=true;
 const mesh=new T.Mesh(geom,mat);
 mesh.name='CaudalStrings';mesh.frustumCulled=false;
 mesh.userData.rays=leadIDs.slice();
 // The very same vertices go from perfectly straight into the receiving socket.
 // A charge samples these segments, so it cannot drift off its strand.
 const levels=leadIDs.map(id=>power(ink.lines[id][1]));
 for(const a of [p,d,energy])a.setUsage(T.DynamicDrawUsage);
 function bend(lanes,shape,w,h,angle){
   lanes.forEach((lane,i)=>{
     const k=i*perRay;
     for(let j=0;j<=segments;j++){
       const idx=k+2*j;
       const {x,y,light}=shape(lane,i,j,segments);
       for(let a=idx;a<=idx+1;a++){
         p.setXYZ(a,2*x/w-1,1-2*y/h,0);energy.setX(a,levels[i]*light);
       }
     }
     for(let j=k;j<k+perRay;j+=2){
       let a=Math.max(k,j-2),b=Math.min(k+perRay-2,j+2);
       d.setXYZ(j,p.getX(b)-p.getX(a),p.getY(b)-p.getY(a),0);
       d.setXYZ(j+1,d.getX(j),d.getY(j),0);
     }
     // Keep only the visible stretch for the passing packets. Use a
     // distance lookup so the front never slows down around the curve.

     lane.path??=new Float32Array(3*(segments+1));
     const points=lane.path;
     let from=0,to=0,total=0;
     for(let j=0;j<=segments;j++){
       const a=k+2*j,q=3*j;
       const x=(1+p.getX(a))*w/2,y=(1-p.getY(a))*h/2;
       if(j){
         const dist=Math.hypot(x-points[q-3],y-points[q-2]);
         const part=py=>total+dist*sat((py-points[q-2])/(y-points[q-2]));
         if(y>points[q-2]){
           if(points[q-2]<-28)from=part(-28);
           if(points[q-2]<h+28)to=part(h+28);
         }
         total+=dist;
       }
       points[q]=x;points[q+1]=y;points[q+2]=total;
     }
     const follow=ease(.02,.53,angle);
     lane.from=from*(1-follow)+Math.max(0,total-h*1.08)*follow;
     lane.to=to*(1-follow)+total*follow;
   });
   p.needsUpdate=d.needsUpdate=energy.needsUpdate=true;
 }
 return {mesh,camera,uniforms,bend};
}
// Two depth planes stream past the observer, behind the glowing bundle.
// Each fragment's cycle and each spark's flight depend only on active time.
const debris=Array.from({length:94},(_,i)=>{
  const z=rand(i+31);
  return {x:.55*rand(i+82)+.025,side:i%2?1:-1,offset:rand(7*i+92),
    speed:.63+1.03*z,len:.025+.16*z*rand(i*39),width:.5+z**3*4.2,level:.06+.19*z};
});
// Accelerating packet stream. The same arrival times excite the tips.
const pulses=Array.from({length:80},(_,i)=>{
  const start=i*.081+.066*(1-Math.exp(-i*.28))+.039*rand(i+7);
  const flight=(.295-.075*ease(0,.6,start))*(.86+.29*rand(i*14+25));
  return {lane:Math.floor(rand(871+i*12)*11),start,flight,length:.12+.13*rand(i+412)};
});
function packet(lane,u){
  const a=lane.path,d=mix(lane.from,lane.to,sat(u));
  let q=5;
  while(q<a.length-1&&a[q]<d)q+=3;
  const f=sat((d-a[q-3])/Math.max(1e-7,a[q]-a[q-3]));
  return [mix(a[q-5],a[q-2],f),mix(a[q-4],a[q-1],f)];
}
// Build the three soft light profiles once. Every frame uses the same
// small textures, including the stroke fading behind a moving charge.
function stamp(w,h,paint){
  const tile=document.createElement('canvas');
  tile.width=w;tile.height=h;
  const c=tile.getContext('2d',{willReadFrequently:true});
  paint(c);
  return tile;
}
const dash=stamp(4,128,c=>{
  const paint=c.createLinearGradient(0,0,0,128);
  paint.addColorStop(0,'#3f6c8e');paint.addColorStop(1,'#17293e00');
  c.fillStyle=paint;c.fillRect(0,0,4,128);
});
function profiles(hex){
  function radial(c,colors){
    const g=c.createRadialGradient(0,0,0,0,0,1);
    for(const [at,color] of colors)g.addColorStop(at,color);
    c.fillStyle=g;c.fillRect(-1,-1,2,2);
  }
  const point=stamp(96,96,c=>{
    c.translate(48,48);c.scale(48,48);
    radial(c,[[0,hex+'e6'],[.18,hex+'89'],[.41,hex+'37'],[.72,hex+'0a'],[1,hex+'00']]);
    c.globalCompositeOperation='lighter';c.scale(.18,.34);c.translate(0,-.15);
    radial(c,[[0,'#e8fcff'],[.32,hex+'e0'],[1,hex+'00']]);
  });
  const head=stamp(128,128,c=>{
    c.translate(64,64);c.scale(64,64);
    radial(c,[[0,'#ffffff'],[.078,'#fffaff'],[.16,hex+'cd'],[.37,hex+'47'],[1,hex+'00']]);
  });
  const tail=stamp(128,8,c=>{
    const paint=c.createLinearGradient(0,0,128,0);
    paint.addColorStop(0,hex+'00');paint.addColorStop(.8,hex+'d0');paint.addColorStop(1,'#fff');
    c.fillStyle=paint;c.fillRect(0,0,128,8);
  });
  return {point,head,tail};
}
function corona(c,lane,i,t,spacing,scale){
  const p=lane.path,x=p.at(-3),y=p.at(-2);
  let contact=0;
  for(const pulse of lane.packets){
    const delta=t-pulse.start-pulse.flight;
    if(Math.abs(delta)<.24)contact=Math.max(contact,Math.exp(-delta*delta/.006));
  }
  const shimmer=.058*Math.sin(t*7.4+i*4.13)+.038*Math.sin(t*12.2-i*2.7);
  const power=(.76+shimmer+.14*contact)*(1-ease(1.22,1.43,t));
  const radius=Math.min(.75*spacing,15*scale)*(1+.09*contact+shimmer*.4);
  c.save();
  c.translate(x,y);
  c.rotate(Math.atan2(y-p.at(-5),x-p.at(-6))-Math.PI*.5);
  c.globalAlpha=power;
  c.drawImage(lane.light.point,-radius,-radius*1.27,radius*2,radius*2.54);
  c.restore();
}

function rushing(c,t,w,h,x,span,lanes){
  const {speed,travel}=descent(t);
  const ambient=(.23*speed+.77*Math.sqrt(speed))*(1-ease(.55,1.91,t));
  c.save();
  c.globalCompositeOperation='lighter';
  if(ambient>0){
    const depth=Math.max(.52,Math.min(1.52,w/1210));
    for(const r of debris){
      const distance=span+Math.min(w,h*1.98)*r.x;
      const a=x+r.side*distance;
      if(a<0||a>w)continue;
      const b=(1-((r.offset+travel*1.58*r.speed)%1)*1.37)*h;
      const wide=r.width*depth;
      c.globalAlpha=Math.min(.48,ambient*r.level*1.66*Math.min(1,wide));
      c.drawImage(dash,a,b,Math.max(1,wide),r.len*h*(.14+speed));
    }
  }
  const size=Math.min(1.23,Math.max(.69,w/1170));
  if(t<=0){c.restore();return}
  if(t<glowEnd){
    lanes.forEach((lane,i)=>{
      if(lane.path.at(-2)<h+24)corona(c,lane,i,t,span*.2,size);
    });
  }
  for(const p of pulses){
    const u=(t-p.start)/p.flight;
    if(u<0||u>1.07)continue;
    const lane=lanes[p.lane];
    const [sx,sy]=packet(lane,u);
    const alpha=ease(0,.06,u)*(1-ease(.91,1.07,u))*(1-ease(glowEnd-.61,glowEnd-.07,t));
    if(alpha<=0)continue;
    c.save();
    c.globalAlpha=alpha;
    // Sample the actual strand under each part of the trail on the bend.
    const rear=sat(u-p.length),front=sat(u);
    let [ax,ay]=packet(lane,rear);
    const pieces=lane.turn>0?9:1;
    for(let i=1;i<=pieces;i++){
      const [bx,by]=i===pieces?[sx,sy]:packet(lane,mix(rear,front,i/pieces));
      const length=Math.hypot(bx-ax,by-ay);
      if(length>.1){
        c.save();c.translate(ax,ay);c.rotate(Math.atan2(by-ay,bx-ax));
        c.drawImage(lane.light.tail,128*(i-1)/pieces,0,128/pieces,8,0,-size,length,2*size);
        c.restore();
      }
      ax=bx;ay=by;
    }
    c.drawImage(lane.light.head,sx-24*size,sy-28*size,48*size,56*size);
    c.restore();
  }
  c.restore();
}

export function createCable(ink){
  const strings=stringObject(ink);
  const ids=leadIDs;
  const lights=palette.map(rgb=>profiles('#'+rgb.map(c=>c.toString(16).padStart(2,'0')).join('')));
  const lanes=spread.map((column,i)=>{
    const rgb=palette[ink.lines[ids[i]][0]];
    return {column,weight:widths[i],lag:Math.abs(i/5-1)**1.55,packets:pulses.filter(p=>p.lane===i),
      color:rgb.map(c=>c/255),light:lights[ink.lines[ids[i]][0]]};
  });

  const {mesh,camera,uniforms}=strings;
  const scene=new T.Scene();
  scene.add(mesh);
  let span=0,axis=0;
  function project(t,w,h,pixels,target){
    // The last vertical frame in the dive and the first frame of the
    // board share positions, widths, arrival times and endpoint lights.
    const age=Math.max(0,t-spliceAt);
    const front=ease(.055,.79,t);
    const landing=ease(0,.43,age);
    span=mix(stringSpan(w/h)*w*.5,Math.min(.31*w,.51*h),ease(.02,1.24,t));
    axis=w*.5-spread[guideLane]*span*ease(.08,1.1,t);
    strings.bend(lanes,(lane,i,j,count)=>{
      const s=j/count;
      const lag=lane.lag*Math.min(h*.158,w*.21)*front*(1-ease(.03,.47,age));
      const edge=h*(1.125-.289*front)-lag;
      lane.turn=landing;
      const x=axis+lane.column*span,y=mix(-.19*h,edge,s);
      if(!target||!landing)return {x,y,light:1};
      const q=target(i,s);
      return {x:mix(x,q.x,landing),y:mix(y,q.y,landing),light:1};
    },w,h,landing);
    uniforms.uPixels.value.copy(pixels);
    uniforms.uWeight.value=penSize(pixels.x,pixels.y)*(1-.22*landing);
    uniforms.uExposure.value=1.03*(1-ease(1.72,2.52,age));
  }
  function overlay(c,t,w,h){rushing(c,t,w,h,t<0?w*.5:axis,t<0?stringSpan(w/h)*w*.5:span,lanes)}
  // Follow the actual blended strip at the bend, even before its
  // projected motion is entirely in board space.
  function alongGuide(u,out){
    const path=lanes[guideLane].path;
    const s=sat(u)*(path.length/3-1),i=Math.min(Math.floor(s),path.length/3-2);
    out.x=mix(path[i*3],path[i*3+3],s-i);
    out.y=mix(path[i*3+1],path[i*3+4],s-i);
    return out;
  }
  return {mesh,camera,scene,project,overlay,alongGuide,colors:lanes.map(l=>l.color)};
}
