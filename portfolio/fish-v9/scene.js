import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as S from './shaders.js';
import {choreograph} from './motion.js';
import {createWater} from './water.js';
import {createFall} from './fall.js';
import {createTitle,titleTime,revealTime} from './title.js';

// Integrated from goldfish-rig-v9. No playback loop, document events or
// global Three.js instance: all frames use the portfolio's active time.
const tempo=1.5,transfer=16.36,stringsAt=16.56/tempo;
const sat=x=>Math.min(1,Math.max(0,x));
const ease=(a,b,v)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t)};
const V=(...a)=>new T.Vector3(...a);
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
 const segments=256,perRay=2*(segments+1);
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
 // The very same vertices go from perfectly straight to a slight bow.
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
       if(angle===2*Math.PI&&(j===k||j===k+2||j===k+perRay-2)){a=k+perRay-4;b=k+4}
       d.setXYZ(j,p.getX(b)-p.getX(a),p.getY(b)-p.getY(a),0);
       d.setXYZ(j+1,d.getX(j),d.getY(j),0);
     }
     // Keep only the visible stretch for the passing packets. Use a
     // distance lookup so the front never slows down around the curve.
     if(angle>=2*Math.PI)return;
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
     lane.from=from*(1-follow)+Math.max(0,total-h*.91)*follow;
     lane.to=to*(1-follow)+total*follow;
   });
   p.needsUpdate=d.needsUpdate=energy.needsUpdate=true;
 }
 return {mesh,camera,uniforms,bend};
}
function lights(scene){
 const N=32,geo=new T.BufferGeometry();
 const p=new T.BufferAttribute(new Float32Array(12*N),3);
 const meta=new T.BufferAttribute(new Float32Array(12*N),3);
 const xy=[],tri=[];
 for(let i=0;i<N;i++){
   xy.push(-1,-1,1,-1,1,1,-1,1);
   const j=i*4;tri.push(j,j+1,j+2,j,j+2,j+3);
 }
 geo.setIndex(tri);
 geo.setAttribute('position',p);geo.setAttribute('sizeKind',meta);
 geo.setAttribute('corner',new T.Float32BufferAttribute(xy,2));
 const batch=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthTest:false,
    depthWrite:false,blending:T.AdditiveBlending,vertexShader:S.lightVS,fragmentShader:S.lightFS}));
 batch.frustumCulled=false;batch.renderOrder=2;scene.add(batch);
 let n=0;
 return {
  add(point,size,power,kind=0){
    if(power<.0005||n>=N)return;
    for(let j=n*4;j<n*4+4;j++){
      p.setXYZ(j,point.x,point.y,point.z);
      meta.setXYZ(j,size,power,kind);
    }
    n++;
  },
  flush(){geo.setDrawRange(0,n*6);p.needsUpdate=meta.needsUpdate=true;n=0}
 };
}
function strokes(scene,skin,ink,uniforms){
 const count=ink.lines.reduce((sum,line)=>sum+line[6].length/7,0);
 const geom=new T.BufferGeometry();
 function attr(key,n){
   const a=new T.BufferAttribute(new Float32Array(count*2*n),n);
   geom.setAttribute(key,a);return a;
 }
 const p=attr('position',3),d=attr('direction',3),tone=attr('tone',3),pen=attr('pen',4),energy=attr('energy',1);
 const starts=new Float32Array(count*3),joints=new Uint16Array(count*4),weights=new Float32Array(count*4);
 const meshIdx=[],runs=[];
 let base=0;
 const mapping=ink.bones.map(name=>skin.bones.findIndex(b=>b.name===name));
 if(mapping.includes(-1))throw Error('Rig and drawing are out of sync.');
 ink.lines.forEach(([c,g,w,kind,sign,tips,packed],id)=>{
   const n=packed.length/7;
   const run={base,n,g,kind,sign,id};
   runs.push(run);
   for(let i=0;i<n;i++){
     const v=base+i,k=2*v,u=i/(n-1),start=i*7;
     for(let j=0;j<3;j++)starts[v*3+j]=packed[start+j]/10000;
     for(let j=0;j<4;j++){
       const pair=packed[start+3+j];
       joints[4*v+j]=mapping[pair>>12]*16;
       weights[4*v+j]=(pair&4095)/4095;
     }
     const taper=tips===3?(.48+.52*ease(0,.16,u))*(1.-.98*ease(.64,1,u)):
       tips===2?(.84+.16*ease(0,.12,u))*(1.-.71*ease(.79,1.,u)):
         (.17+.83*ease(-.02,.19,u))*(1.-.89*ease(.78,1.03,u));
     for (let s=0;s<2;s++){
       tone.setXYZ(k+s,...palette[c].map(a=>a/255));
       pen.setXYZW(k+s,2*s-1,u,w*(.22+.78*taper),id*.618034%1);
     }
     if(i+1<n)meshIdx.push(k,k+1,k+2,k+2,k+1,k+3);
   }
   base+=n;
 });
 geom.setIndex(meshIdx);
 const mat=new T.ShaderMaterial({uniforms,vertexShader:S.strokeVS,fragmentShader:S.strokeFS,
   side:T.DoubleSide,transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending});
 mat.forceSinglePass=true;
 const drawn=new T.Mesh(geom,mat);
 drawn.frustumCulled=false;
 scene.add(drawn);
 const raw=new Float32Array(count*3),flex=new Float32Array(count*3);
 // Distal rays have different lengths and stiffness. Propagate one softened
 // wave along each strand, tapering the extra movement to zero at its base.
 for(const {id,base,n,kind} of runs){
   const tail=kind==='tail',crest=kind==='crest';
   const amplitude=tail?.031:crest?.016:kind==='pelvic'||kind==='ventral'?.012:0;
   if(!amplitude)continue;
   for(let i=0;i<n;i++){
     const j=(base+i)*3,u=i/(n-1);
     const phase=u*(tail?6.1:3.4)+.51*Math.sin(.67*id)+.35*starts[j+1];
     const a=amplitude*u*u*(.87+.13*Math.cos(id*2.1));
     flex[j]=a*Math.cos(phase);flex[j+1]=-a*Math.sin(phase);flex[j+2]=tail?.66:.53;
   }
 }
 const tangent=new Float32Array(count*3);
 const freeRay=new Uint8Array(count);
 // Preserve the arc length of each ray through sharp banks and the kick.
 // The skinned root and the tangent field come from the articulated model.
 const tailRuns=runs.filter(r=>r.kind==='tail'),rest=new Float32Array(count);
 // Keep the actual drawn caudal rays and their vertex colours, sorted from
 // the dorsal edge to the ventral edge of the fan. No extra line geometry.
 const strandWidth=attr('strandWidth',1),column=attr('column',1);
 for(const r of tailRuns){
   r.order=leadIDs.indexOf(r.id);
   r.lag=.5+.5*Math.sin(4.87*r.id+.41);
   r.soft=.34+.17*(.5+.5*Math.cos(2.72*r.id));
   r.length=1;
   if(r.order>=0)for(let i=0;i<r.n;i++){
     const v=2*(r.base+i);
     strandWidth.setX(v,widths[r.order]);strandWidth.setX(v+1,widths[r.order]);
     column.setX(v,spread[r.order]);column.setX(v+1,spread[r.order]);
   }
   r.arc=0;
   for(let i=1;i<r.n;i++){
     const k=r.base+i,j=3*k;
     freeRay[k]=1;
     rest[k]=Math.hypot(starts[j]-starts[j-3],starts[j+1]-starts[j-2],starts[j+2]-starts[j-1]);
     r.arc+=rest[k];
   }
 }
 function relaxRays(){

   for(const {base,n} of tailRuns){
     let j=base*3;
     for(let i=1;i<n;i++){
       j+=3;
       // Transport short tangent vectors through the blended rotations.
       // A weighted sum of positions alone can fold near an inside turn.
       const dx=tangent[j]-tangent[j-3],dy=tangent[j+1]-tangent[j-2],dz=tangent[j+2]-tangent[j-1];
       let a=0,b=0,c=0;
       for(let k=4*(base+i);k<4*(base+i+1);k++){
         const w=weights[k],h=joints[k];
         if(!w)break;
         a+=w*(m[h]*dx+m[h+4]*dy+m[h+8]*dz);
         b+=w*(m[h+1]*dx+m[h+5]*dy+m[h+9]*dz);
         c+=w*(m[h+2]*dx+m[h+6]*dy+m[h+10]*dz);
       }
       const q=rest[base+i]/Math.max(1e-8,Math.sqrt(a*a+b*b+c*c));
       raw[j]=raw[j-3]+a*q;raw[j+1]=raw[j-2]+b*q;raw[j+2]=raw[j-1]+c*q;

     }

   }

 }
 // Transport the free part of every ray into the flow. Keep its bound root
 // and depth, so the fan and the final strings share a single 3D centreline.
 const wake=Array.from({length:tailRuns[0].n},()=>V()),centre=V();
 function stream(t,camera,pose){
   const {x:cx,y:cy,z:cz}=camera.position;
   const proj=camera.projectionMatrix.elements;
   const widen=ease(15.49,16.17,t);
   // As the head accelerates, use earlier 3D positions along its curled
   // course to carry the free ends through the water. Keep the local wave.
   pose.center(t,centre);
   const draw=ease(13.60,14.55,t),back=.86+.84*ease(14.1,15.31,t);
   for(let i=0;i<wake.length;i++){
     pose.center(t-back*i/(wake.length-1),wake[i]).sub(centre);
   }
   const halfWidth=brushHalf(camera.aspect)*(1+.08*widen);
   for(const r of tailRuns){
     const {base,n,order,arc,lag}=r,b=3*base;
     const grow=ease(13.52+.17*lag,14.35+.13*lag,t);
     const x=raw[b],y=raw[b+1],z=raw[b+2],depth=cz-z;
     const lane=order>=0?spread[order]:(r.id-102)/12;
     const tipX=cx-.035*(1-widen)+lane*halfWidth*2*depth/proj[0];
     // Carry shorter paint strokes a little farther into the peduncle
     // as the neighbouring rays lose light. Preserve the skinned base.
     const overlap=Math.max(0,.379-starts[b+2])*ease(13.74,14.32,t);
     raw[b+1]-=overlap;
     const restLength=.50+.56*arc+.06*Math.sin(r.id*5.9);
     const height=.54+.21*Math.sin(r.id*7.17)+1.37*ease(14.37+.18*lag,15.73+.17*lag,t);
     const extended=cy-y+height*depth/proj[5];
     const length=r.length=restLength+grow*(Math.max(extended,restLength)-restLength);
     for(let i=1;i<n;i++){
       const u=i/(n-1),j=b+3*i;
       const straighten=ease(14.41+(.42+.17*lag)*u,15.25+(.46+.22*lag)*u,t);
       const lagged=wake[i];
       const bend=draw*(.20+.095*lag)*ease(0,.42,u);
       raw[j]+=bend*lagged.x;
       raw[j+2]+=bend*lagged.z;
       // A short neck still joins the caudal peduncle. All other points of
       // a ray have identical world x and z by the time its root is hidden.
       const neck=ease(0,.29+.12*lag,u*length);
       const tx=neck===1?tipX:x+(tipX-x)*neck;
       const ty=y+u*length-overlap*(1-neck);
       raw[j]+=(tx-raw[j])*straighten;
       raw[j+1]+=(ty-raw[j+1])*grow;
       raw[j+2]+=(z-raw[j+2])*straighten;
     }
   }
 }
 const m=skin.boneMatrices,hi=mapping[ink.bones.indexOf('Head')]*16;
 const mark=V(),plumes=new Set(['crest','tail','pelvic','gill','ventral']);
 // Cast a view ray into a smooth proxy for the head. Points of the fan
 // on the far side gradually disappear without adding a solid visible mesh.
 let cx,cy,cz,ox,oy,oz;
 function headSpace(camera){
   cx=m[hi+12]+m[hi]*.027+m[hi+4]*.029+m[hi+8]*.69;
   cy=m[hi+13]+m[hi+1]*.027+m[hi+5]*.029+m[hi+9]*.69;
   cz=m[hi+14]+m[hi+2]*.027+m[hi+6]*.029+m[hi+10]*.69;
   const x=camera.position.x-cx,y=camera.position.y-cy,z=camera.position.z-cz;
   ox=(m[hi]*x+m[hi+1]*y+m[hi+2]*z)/.118;
   oy=(m[hi+4]*x+m[hi+5]*y+m[hi+6]*z)/.158;
   oz=(m[hi+8]*x+m[hi+9]*y+m[hi+10]*z)/.25;
 }
 function visibility(j){
   const x=raw[j]-cx,y=raw[j+1]-cy,z=raw[j+2]-cz;
   const X=(m[hi]*x+m[hi+1]*y+m[hi+2]*z)/.118;
   const Y=(m[hi+4]*x+m[hi+5]*y+m[hi+6]*z)/.158;
   const Z=(m[hi+8]*x+m[hi+9]*y+m[hi+10]*z)/.25;
   const u=ox-X,v=oy-Y,w=oz-Z;
   const h=sat(-(X*u+Y*v+Z*w)/(u*u+v*v+w*w));
   const a=X+h*u,b=Y+h*v,c=Z+h*w;
   return .035+.965*ease(.81,1.34,a*a+b*b+c*c);
 }
 // A single batch of 3D paths, with the same inverse bind matrices as the source.
 return function update(t,view,lit,camera,sparks,cycles,pose){
   skin.update();
   headSpace(camera);
   const sin=Math.sin(2*Math.PI*cycles),cos=Math.cos(2*Math.PI*cycles);
   for(let i=0;i<count;i++){
     const j=i*3,x=starts[j]+flex[j]*sin+flex[j+1]*cos;
     const y=starts[j+1]+flex[j+2]*(flex[j]*cos-flex[j+1]*sin),z=starts[j+2];
     if(freeRay[i]||freeRay[i+1]){
       tangent[j]=x;tangent[j+1]=y;tangent[j+2]=z;
       if(freeRay[i])continue;
     }
     let X=0,Y=0,Z=0;
     for(let h=i*4;h<i*4+4;h++){
       const a=weights[h];if(!a)break;
       const k=joints[h];
       X+=a*(m[k]*x+m[k+4]*y+m[k+8]*z+m[k+12]);
       Y+=a*(m[k+1]*x+m[k+5]*y+m[k+9]*z+m[k+13]);
       Z+=a*(m[k+2]*x+m[k+6]*y+m[k+10]*z+m[k+14]);
     }
     raw[j]=X;raw[j+1]=Y;raw[j+2]=Z;
   }
   relaxRays();
   if(t>13.52)stream(t,camera,pose);
   const gather=ease(14.48,15.72,t);
   const steady=ease(14.94,16.10,t);
   uniforms.uStream.value=steady;
   uniforms.uColumns.value=t>=16.20?stringSpan(camera.aspect):0;
   // The two banked turns expose the back of the head. Keep the existing
   // dorsal and ventral contours visible when the fish pitches away.
   const reverse=ease(.28,.76,-view.z);
   const section=Math.hypot(view.x,view.y*reverse);
   const foreshorten=ease(.57,.99,Math.abs(view.z));
   for(const {id,base,n,kind,sign,g,order,length,soft,lag} of runs){
     let a=g;
     const fin=plumes.has(kind);
     if(sign){
       let q=sign*view.x;
       if(kind==='eye')q=.90*q+.43*view.z;
       if(kind==='pelvic'||kind==='gill')a*=.085+.915*ease(-.76,.33,q);
       else if(kind==='body'||kind==='scale')a*=ease(-.19,.43,q+view.z*.13+.18*reverse);
       else if(kind==='jaw'||kind==='lip')a*=.09+.91*ease(-.67,.3,q+.36*view.z);
       else a*=ease(-.19,.43,q+view.z*.13);
     }
     if(kind==='eye')a*=1+.48*lit;
     if(kind==='front')a*=ease(.58,.98,view.z);
     if(kind==='lip'||kind==='jaw')a*=1.-.99*ease(.74,.99,view.z);
     if(kind==='ridge')a*=ease(.11,.79,section);
     if(kind==='scale'||kind==='body')a*=1-.93*foreshorten;
     if(fin)a*=1.-.4*foreshorten;
     for(let i=0;i<n;i++){
       const v=base+i,j=v*3,lo=i>0?j-3:j,hi=i<n-1?j+3:j,k=2*v;
       const u=i/(n-1);
       let alpha=a*(kind==='crest'||kind==='tail'?(.60+.4*ease(0,.21,u))*(1-.72*ease(.78,1,u)):1.);
       if(fin)alpha*=visibility(j);
       if(kind==='tail'&&t>13.52){
         if(order<0){
           // Dissolve the fine rays individually, from free tip to root.
           const off=15.47+.44*lag-.29*u;
           alpha*=1-ease(off-.87,off,t);
         }else{
           // Measure the fade in world units back from the moving tip.
           // The point itself stays dark until safely above the screen.
           const cap=ease(0,soft,length*(1-u));
           const root=ease(0,.16,length*u);
           const value=power(g)*(.46+.54*root);
           alpha+=steady*(value-alpha);
           alpha*=1-(1-cap)*ease(14.09,14.81,t);
         }
       }
       if(kind==='ridge'&&starts[j+1]<-.06){
         alpha*=.23+.77*ease(.021,.11,Math.abs(starts[j+2]-.57));
       }
       if(kind==='pelvic'||kind==='ventral')alpha*=.26+.74*ease(.005,.19,u);
       if(kind==='gill'&&u<.26)alpha*=.37+.63*ease(.03,.26,u);
       p.setXYZ(k,raw[j],raw[j+1],raw[j+2]);
       p.setXYZ(k+1,raw[j],raw[j+1],raw[j+2]);
       d.setXYZ(k,raw[hi]-raw[lo],raw[hi+1]-raw[lo+1],raw[hi+2]-raw[lo+2]);
       d.setXYZ(k+1,raw[hi]-raw[lo],raw[hi+1]-raw[lo+1],raw[hi+2]-raw[lo+2]);
       energy.setX(k,alpha);energy.setX(k+1,alpha);
     }
     if((kind==='tail'||kind==='crest')&&id%6===2&&t<15.72){
       const q=(id*.741+uniforms.uTime.value)%1;
       const l=q*(n-1),j=3*(base+Math.floor(l)),s=l%1;
       mark.set(raw[j]+s*(raw[j+3]-raw[j]),raw[j+1]+s*(raw[j+4]-raw[j+1]),raw[j+2]+s*(raw[j+5]-raw[j+2]));
       sparks.add(mark,.061,.68*Math.sin(Math.PI*q)**2*energy.getX(Math.floor(j/3)*2)*uniforms.uExposure.value*(1-gather),id%3);
     }
   }
   p.needsUpdate=d.needsUpdate=energy.needsUpdate=true;

 };
}

export async function prepareFish(){
 const asset=name=>new URL('../art/goldfish-v9/'+name,import.meta.url);
 const [model,ink]=await Promise.all([
   new GLTFLoader().loadAsync(asset('goldfish.glb').href),
   fetch(asset('ink.json')).then(res=>{
     if(!res.ok)throw Error('Missing fish strokes: '+res.status);
     return res.json();
   })
 ]);
 return ()=>createDive(model,ink);
}

async function createDive(model,ink){
 const canvas=document.createElement('canvas');
 canvas.className='dive';
 canvas.setAttribute('aria-hidden','true');
 canvas.style.display='none';
 const context=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'low-power'});
 if(!context)return null;
 const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:false});
 renderer.setClearColor(0x050e16);
 const camera=new T.PerspectiveCamera(42,1,.05,50),scene=new T.Scene();
 const take=new T.Group();
 take.name='Dive';scene.add(take);
 const water=createWater(T,take);
 const fish=new T.Group();
 take.add(fish);fish.add(model.scene);
 const find=name=>model.scene.getObjectByName(name);
 const skin=find('Goldfish').skeleton;
 find('Goldfish').visible=false;
 const uniforms={uTime:{value:0},uPixels:{value:new T.Vector2()},uExposure:{value:1},uWeight:{value:1},uStream:{value:0},uColumns:{value:0}};
 const update=strokes(take,skin,ink,uniforms),sparks=lights(take);

 const pose=choreograph(T,model,fish,camera);
 const drawFall=createFall(T,take,pose,tempo);
 const strings=stringObject(ink);
 const title=createTitle(strings,spread,widths,palette,ink,leadIDs);
 let width,height,aspect,ratio;
 function resize(w,h){
   const dpr=Math.min(devicePixelRatio,Math.sqrt(1.46e6/(w*h)),2.25);
   if(width===w&&height===h&&ratio===dpr)return;
   width=w;height=h;ratio=dpr;aspect=w/h;
   renderer.setDrawingBufferSize(w,h,dpr);
   uniforms.uPixels.value.set(canvas.width,canvas.height);
   uniforms.uWeight.value=(.30+.00029*Math.min(canvas.width,canvas.height*1.57))*1.22;
   strings.uniforms.uPixels.value.set(canvas.width,canvas.height);
 }
 const view=V(),inv=new T.Quaternion(),origin=V();
 const socket=find('MouthSocket'),eyes=[find('Eye_L'),find('Eye_R')];
 const swallow=V(),point=V(),forward=V(),tmp=V();

 function contact(out){
   return socket.getWorldPosition(out).add(tmp.set(0,-.01,0).applyQuaternion(fish.quaternion));
 }

 function render(seconds,w,h,entry,age){
   resize(w,h);
   const t=seconds*tempo;
   // The ring is built from the same eleven caudal strips.
   if(t>=transfer){
     if(take.parent){scene.remove(take);scene.add(title.group)}
     title.project(seconds-stringsAt,w,h,stringSpan(aspect),uniforms.uWeight.value,uniforms.uPixels.value);
     renderer.render(scene,strings.camera);
     return;
   }
   if(!take.parent){scene.remove(title.group);scene.add(take)}
   const cycles=pose(Math.max(0,t),aspect);
   if(t<0){
     pose.cameraPosition(t,aspect,camera.position);
     camera.updateMatrixWorld(true);
   }
   find('Head').getWorldPosition(origin);
   inv.copy(fish.quaternion).invert();
   view.subVectors(camera.position,origin).normalize().applyQuaternion(inv);
   const response=hit=>ease(hit+.155,hit+.216,t)*(1-ease(hit+.216,hit+.435,t));
   const lit=ease(6.86,7.085,t)*(1+.37*Math.exp(-((t-7.1)**2)/.026))+
      1.03*(response(9.05)+response(12));
   uniforms.uTime.value=t*.186;
   uniforms.uExposure.value=(.85+.18*ease(0,3,t))*ease(0,.37,t);
   if(t>=0)update(t,view,lit,camera,sparks,cycles,pose);
   contact(swallow);
   forward.set(0,0,1).applyQuaternion(fish.quaternion);
   drawFall(seconds,camera,canvas,swallow,forward,entry,w,h,age);
   if(lit>0){
     eyes.forEach((eye,i)=>{
        eye.getWorldPosition(point);
        const facing=ease(.04,.48,(i?-.9:.9)*view.x+.43*view.z);
        const glow=facing*lit;
        sparks.add(point,.101,glow*.88,1);
        sparks.add(point,.181*(1+.40*Math.max(0,lit-1.37)),glow*.48,0);
     });
   }

   sparks.flush();
   water(seconds,camera,true,t);
   renderer.render(scene,camera);
 }
 // Upload the buffers and warm both projections before the pen starts.
 render(0,320,180);
 render(stringsAt+revealTime,320,180);
 return {canvas,render,stringsAt,title,hold:stringsAt+titleTime};
}
