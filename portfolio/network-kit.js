// Hidden-line drawing. Faces stop the far strokes, while each stroke
// carries its own arrival time, integrated along its length in object space.
import * as T from 'three';
import { captionInk } from './caption.js';
const tau=2*Math.PI,{sin,cos}=Math;
const cyan='#92d9f2',blue='#6dafd4',base='#142e41';
const rgb=hex=>Array.isArray(hex)?hex:[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const tint=(hex,a)=>rgb(hex).map(v=>v*a);
const pass=`
 uniform float farFog,light,clock,etch;
 varying float range;
 float air(){return exp(-pow(max(0.,range)/farFog,2.));}
`;
const maskVS=pass+`
 void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   range=-p.z;
   gl_Position=projectionMatrix*p;
 }`;
const maskFS=pass+`
 uniform float cover;
 void main(){
   // Depth only. The drafting light behind a component stays continuous.
   if(clock<cover)discard;
   gl_FragColor=vec4(0.);
 }`;
const lineVS=pass+`
 attribute vec3 next,tone;
 attribute vec2 pen;
 attribute float score;
 uniform vec2 resolution;
 uniform float detail;
 varying vec2 stripe;
 varying vec3 pigment;
 varying float arrival;
 void main(){
   vec4 p=modelViewMatrix*vec4(position,1.),q=modelViewMatrix*vec4(next,1.);
   range=-p.z;
   vec4 a=projectionMatrix*p,b=projectionMatrix*q;
   if(a.w<.06||b.w<.06){gl_Position=vec4(2.,2.,2.,1.);return;}
   vec2 d=(b.xy*a.w-a.xy*b.w)*resolution;
   vec2 dir=d*inversesqrt(max(dot(d,d),.000000001));
   float weight=abs(pen.y)*detail;
   float width=1.05+.53*weight;
   a.xy+=2.*(vec2(-dir.y,dir.x)*pen.x*width-dir*.12)*a.w/resolution;
   a.z-=.000001*a.w;
   gl_Position=a;
   stripe=vec2(sign(pen.y)*pen.x*width,weight);
   pigment=tone;arrival=score;
 }`;
const lineFS=pass+`
 varying vec2 stripe;
 varying vec3 pigment;
 varying float arrival;
 void main(){
   float t=clock-arrival;
   if(t<-.009)discard;
   float x=abs(stripe.x),r=stripe.y*.5;
   float nib=smoothstep(-.63,.63,x+r)-smoothstep(-.63,.63,x-r);
   float tip=(1.-smoothstep(0.,.052,t))*smoothstep(-.009,.006,t);
   vec3 ink=mix(1.07*pigment,vec3(.79,1.,.97),.56*tip+.24*light);
   gl_FragColor=vec4(ink,air()*etch*smoothstep(-.009,.006,t)*nib*(.96+.15*light));
 }`;
function material(uniforms,lines){
  const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
    vertexShader:lines?lineVS:maskVS,fragmentShader:lines?lineFS:maskFS,
    transparent:true,colorWrite:lines,depthWrite:!lines,polygonOffset:!lines,polygonOffsetFactor:1,polygonOffsetUnits:1});
  mat.forceSinglePass=true;
  return mat;
}
export function batch(parent,state,heat={value:0},cue={}){
  const vertices=[],coords=[],other=[],pens=[],ink=[],indices=[],times=[];
  let stroke=0,begin=cue.start??-2,span=cue.duration??.58,spread=cue.scatter??.42;
  const cover=cue.cover??begin+span*.32;
  function tri(a,b,c){vertices.push(...a,...b,...c)}
  function quad(a,b,c,d){tri(a,b,c);tri(c,d,a)}
  function at(t,d,j=0){begin=t;span=d;spread=j;stroke=0}
  function line(points,color=cyan,weight=1,alpha=1){
    const tone=tint(color,alpha);
    const phase=stroke++*.61803399%1;
    const start=begin+phase*span*spread;
    const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
    let distance=0;
    for(let i=1;i<points.length;i++)distance+=len(points[i-1],points[i]);
    const secondsPerUnit=span*(1-spread)/Math.max(distance,1e-5);
    let stamp=start;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],n=coords.length/3;
      const end=stamp+len(a,b)*secondsPerUnit;
      coords.push(...a,...a,...b,...b);other.push(...b,...b,...a,...a);
      ink.push(...tone,...tone,...tone,...tone);
      pens.push(-1,weight,1,weight,1,-weight,-1,-weight);
      times.push(stamp,stamp,end,end);
      indices.push(n,n+1,n+2,n+2,n+1,n+3);
      stamp=end;
    }
  }
  function link(a,b,color,weight,alpha){line([a,b],color,weight,alpha)}
  function loop(pts,...args){line([...pts,pts[0]],...args)}
  function ticks(points,color=blue,weight=.77,alpha=.61,stride=2){
    for(let i=0;i<points.length-1;i+=stride)link(points[i],points[i+1],color,weight,alpha)
  }
  function rim(points,fill){
    for(let i=2;i<points.length;i++)tri(points[0],points[i-1],points[i],fill);
  }
  function wall(a,b,fill){
    for(let i=0;i<a.length;i++){const j=(i+1)%a.length;quad(a[i],a[j],b[j],b[i],fill)}
  }
  function box(x,y,z,w,h,d,fill=base,accent=blue,cut=.055){
    const u=w*.5,v=d*.5,k=Math.min(cut,u*.45,v*.45);
    const corners=[[-u+k,-v],[u-k,-v],[u,-v+k],[u,v-k],[u-k,v],[-u+k,v],[-u,v-k],[-u,-v+k]];
    const ring=(dy,f)=>corners.map(([a,b])=>[x+a*f,y+dy,z+b*f]);
    const bevel=Math.min(h*.14,.029),a=ring(-h*.5,1),b=ring(h*.5-bevel,1),c=ring(h*.5,.968);
    rim(a,fill);wall(a,b,fill);wall(b,c,tint(fill,1.56));rim(c,fill);
    if(accent){
      loop(c,accent,1.07,.98);loop(a,accent,.83,.65);
      for(const i of [0,2,4,6])link(a[i],b[i],accent,.8,.65);
    }
  }
  function drum(x,y,z,r,h,fill,accent,n=44){
    const top=ring(x,y+h/2,z,r,n),bottom=ring(x,y-h/2,z,r,n);
    wall(bottom,top,fill);rim(top,fill);rim(bottom,fill);
    if(accent){loop(top,accent,1.17);loop(bottom,accent,.8,.63)}
  }
  function finish(){
    const params={...state,light:heat,cover:{value:cover}};
    function add(points,edges){
      const g=new T.BufferGeometry();
      const set=(key,data,n=3)=>g.setAttribute(key,new T.Float32BufferAttribute(data,n));
      set('position',points);
      if(edges){
        set('tone',ink);set('next',other);set('pen',pens,2);set('score',times,1);g.setIndex(indices);
      }
      const m=new T.Mesh(g,material(params,edges));
      m.renderOrder=edges?2:0;parent.add(m);
    }
    if(vertices.length)add(vertices,false);
    if(coords.length)add(coords,true);
  }
  return {box,drum,tri,quad,link,line,loop,rim,wall,at,ticks,finish};
}
const plot=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/n));
const ring=(x,y,z,r,n=52)=>plot(n,u=>[x+cos(tau*u)*r,y,z+sin(tau*u)*r]);
const wheel=(x,y,z,r,n=44)=>plot(n,u=>[x+cos(tau*u)*r,y+sin(tau*u)*r,z]);


export {buildBoard,buildCase,buildCluster} from './board.js';
export {buildCity,buildTower,buildRoof} from './city.js';
export {buildAgents,buildCast,buildRooftops} from './rooftops.js';
export {buildDevices} from './devices.js';
export {ring,wheel};
export const colors=['#89cdf3','#ec9fcc','#b4a4f1','#75ecd8'];
export const clamp=x=>Math.max(0,Math.min(1,x));
export const ease=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
export const mix=(a,b,t)=>a+(b-a)*t;
export const sequence=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
export function dispose(root){
  root.removeFromParent();
  const textures=new Set();
  root.traverse(obj=>{
    obj.geometry?.dispose();
    if(obj.material?.map)textures.add(obj.material.map);
    obj.material?.dispose();
  });
  textures.forEach(t=>t.dispose());
  root.clear();
}
// A layer has its own animation list and a bounded lifetime. Shapes with
// matching lighting and motion share one solid and one engraved line pass.
export function layer(state,parent,lang){
  const root=new T.Group();parent.add(root);
  const etch={value:1};state={...state,etch};
  const moves=[],routes=[],lights=[],track=[];
  function part(owner=root,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);owner.add(g);return g;
  }
  function draw(owner,build,hot,fade){
    const pen=batch(owner,state,hot,fade);build(pen);pen.finish();
  }
  function signal(t0,width=.48){
    const uniform={value:0};
    moves.push(t=>uniform.value=ease(t0-.06,t0+.06,t)*(1-ease(t0+.11,t0+width,t)));
    return uniform;
  }
  function path(points,color,start,seconds,opts={}){
    const p=points.map(q=>V(...q));
    const pts=opts.smooth?new T.CatmullRomCurve3(p).getSpacedPoints(48):p;
    const distances=[0];
    for(let i=1;i<pts.length;i++)distances.push(distances[i-1]+pts[i-1].distanceTo(pts[i]));
    const len=distances.at(-1);
    const at=(u,q)=>{
      const d=clamp(u)*len;
      let i=1;while(i<pts.length-1&&distances[i]<d)i++;
      return q.lerpVectors(pts[i-1],pts[i],(d-distances[i-1])/Math.max(1e-6,distances[i]-distances[i-1]));
    };
    const pts3=pts.map(p=>p.toArray());
    if(opts.pen){
      opts.pen.at(opts.draw??start-.12,opts.length??seconds*.94);
      opts.pen.line(pts3,color,opts.weight??.94,opts.bright??.52);
    }
    // The lens and the travelling highlight sample the exact same trace as
    // the stroke. Its first pass belongs to the featured pulse alone.
    if(opts.follow)track.push({at,start,end:start+seconds});
    if(opts.repeat)routes.push({at,color,start:opts.follow?start+opts.repeat:start,seconds,...opts,pen:null});
  }
  function light(point,color,at,r,level=1){
    lights.push({point:V(...point),color,at,r,level});
  }
  // Upright type on the rim, with the baseline and the width in world units.
  // Let the frustum crop the lettering naturally during a close pass.
  function mark(owner,{ru,en,color,x,y,z,width,yaw=0,radius=0,enter,leave}){
    const text=lang==='en'?en:ru;
    const {canvas,baseline,advance}=captionInk(text,color);
    const unit=width/advance;
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const geometry=new T.PlaneGeometry(canvas.width*unit,canvas.height*unit,radius?80:1);
    if(radius){
      const pos=geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        const angle=pos.getX(i)/radius;
        pos.setXYZ(i,radius*sin(angle),pos.getY(i),radius*cos(angle));
      }
    }
    const caption=part(owner,x,y+(baseline-canvas.height/2)*unit,z);
    caption.rotation.y=yaw;
    // Two offset impressions share a single map. The second follows the
    // inner radius so the apparent depth changes as the lens goes past.
    const print=(order,shade)=>{
      const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({map,color:shade,transparent:true,depthWrite:false}));
      mesh.renderOrder=order;caption.add(mesh);
      return mesh;
    };
    const front=print(4,0xffffff),back=print(3,color),depth=.016;
    if(radius)back.scale.x=back.scale.z=1-depth/radius;
    else back.position.z=-depth;
    moves.push(t=>{
      const ink=ease(enter,enter+.31,t)*(1-ease(leave,leave+.56,t));
      caption.visible=ink>.002;
      front.material.opacity=ink;
      back.material.opacity=ink*.27;
    });
  }
  return {root,etch,part,draw,signal,path,light,moves,lights,routes,track,mark,colors,lang,ring,wheel,ease,mix,sequence,T};
}
