// One cap is 100 units high. Each path describes one of the eleven
// parallel rails, measured at a signed distance from its centre line.
import * as T from 'three';

const sat=x=>Math.min(1,Math.max(0,x));
const mix=(a,b,u)=>a+(b-a)*u;
const ease=(a,b,x)=>{const u=sat((x-a)/(b-a));return u*u*(3-2*u)};
const rand=i=>{const x=Math.sin(i*127.1+311.7)*43758.545;return x-Math.floor(x)};
const pi=Math.PI,tau=2*pi;
const radius=41.5,half=8.5;
const curveStart=.55,closeAt=curveStart+3.28,heroAt=closeAt+1.02;
const glowEnd=closeAt-.33;
export const revealTime=heroAt+2.25;
const eraseAt=revealTime+.38;
export const titleTime=revealTime+4;

const arc=(x,y,r,start,end)=>{
  const count=Math.ceil(Math.abs(end-start)*44);
  return Array.from({length:count+1},(_,j)=>{
    const angle=pi*mix(start,end,j/count);
    return [x+r*Math.cos(angle),y+r*Math.sin(angle)];
  });
};
const bar=(y,lo,hi)=>[[lo,y],[hi,y]];
const post=(x,lo=0,hi=100)=>[[x,lo],[x,hi]];
const stem=(a,w=82)=>[post(half+a),post(w-half+a)];
// A continuous folded stroke instead of three superimposed strokes.
// Intersect each offset diagonal with the two uprights and the cap box.
function diagonal(a,invert){
  const slope=.76,base=3-a*Math.hypot(1,slope);
  const l=half+a,r=82-half+a;
  const p=[[l,100],[l,Math.max(0,(l-base)/slope)]];
  if(l<base)p.push([base,0]);
  if(r>base+76)p.push([base+76,100]);
  p.push([r,Math.min(100,(r-base)/slope)],[r,0]);
  return invert?p.map(([x,y])=>[x,100-y]):p;
}
function bowl(a){
  // Trim each concentric arc exactly where its crossbar starts.
  // Beyond the tangent the outer rails have a short vertical return.
  const r=radius-a,y=49.5+a;
  const p=arc(50,50,r,1.79,Math.asin(Math.max(0,y-50)/r)/pi);
  if(y<50)p.push([50+r,y]);
  p.push([54,y]);
  return [p];
}
const glyph={
  Т:[78,a=>[bar(half+a,0,78),post(39+a,17)]],
  Е:[67,a=>[[[67,half+a],[half+a,half+a],[half+a,91.5-a],[67,91.5-a]],bar(49+a,17,58)]],
  Х:[85,a=>{
    const x=10.25+a*Math.hypot(1,.645);
    const y=(85-x-10.25)/1.29,edge=10.1/1.29;
    const at=q=>[85-x-.645*q,q];
    return [[[x,0],[x+64.5,100]],[at(0),at(y-edge)],[at(y+edge),at(100)]];
  }],
  Н:[82,a=>[...stem(a),bar(50+a,17,65)]],
  О:[100,a=>[arc(50,50,radius-a,1,-1)]],
  Л:[84,a=>[[[0,91.5-a],...arc(2,71,20.5-a,.5,0),[22.5-a,half-a],[75.5+a,half-a],[75.5+a,100]]]],
  Г:[66,a=>[[[half+a,100],[half+a,half+a],[66,half+a]]]],
  И:[82,a=>[diagonal(a,true)]],
  Й:[82,a=>[diagonal(a,true),arc(41,-38,23+a*.68,.07,.93)]],
  Д:[99,a=>[
    [[15+a,83],[27+a*.87,half+a],[74-a,half+a],[74-a,83]],
    [[half+a,116],[half+a,91.5+a],[90.5-a,91.5+a],[90.5-a,116]]]],
  З:[72,a=>{
    // Start the lower bowl at the outer rail of the upper one.
    const r=21-a,meet=(41.5**2+r*r-29**2)/(83*r);
    const widen=([x,y])=>[32+1.29*(x-32),y];
    return [[...arc(32,29,20.5+a,-.81,.5).map(widen),[20,49.5+a]],
      arc(32,70.5,r,-Math.asin(Math.min(1,meet))/pi,.81).map(widen)];
  }],
  А:[94,a=>{
    const dx=a*Math.hypot(1,.35),y=69+a,top=(a+half)*1.76;
    const cap=44+dx-.35*top;
    return [[[9+dx,100],[cap,top],[94-cap,top],[85-dx,100]],
      bar(y,53-.35*y,41+.35*y)];
  }],
  C:[93,a=>[arc(50,50,radius-a,.214,1.786)]],
  L:[65,a=>[[[half+a,0],[half+a,91.5-a],[65,91.5-a]]]],
  G:[100,bowl],
  Y:[88,a=>{
    const x=10+a*1.18,y=(44-x)/.64;
    return [[[x,0],[44,y],[88-x,0]],post(44+a,68.8-Math.abs(a)/.64)];
  }],
  D:[91,a=>[[[half+a,half+a],...arc(41,50,radius-a,-.5,.5),[half+a,91.5-a],[half+a,half+a]]]],
  S:[73,a=>[[...arc(36.5,29.25,20.75-a,-.19,-1.5),...arc(36.5,70.75,20.75+a,-.5,.81).slice(1)]
    .map(([x,y])=>[36.5+1.22*(x-36.5),y])]],
  I:[17,a=>[post(half+a)]], N:[82,a=>[diagonal(a,false)]]
};
Object.assign(glyph,{T:glyph.Т,E:glyph.Е,H:glyph.Н,O:glyph.О});
function compose(word){
  const spacing={'ТЕ':16,'ЕХ':15,'ОЛ':9,'ЛО':14,'ОГ':14,'ГИ':15,'ИЗ':14,'ЗА':6,'АЙ':14,
    TE:16,EC:13,CH:12,NO:15,OL:14,LO:6,OG:11,GY:5,DE:14,ES:13,SI:14,IG:15};
  let width=0;
  const letters=Array.from(word,(ch,i)=>{
    const [size,draw]=glyph[ch],left=width;
    width+=size;
    if(i<word.length-1)width+=spacing[word.slice(i,i+2)]??17;
    return {ch,left,draw};
  });
  const anchor=letters.findIndex(({ch})=>ch==='О'||ch==='O');
  return {letters,width,anchor};
}

// The pen front advances by path length, even on arcs and across corners.
// Join normals meet at the exact miter. Ends are flat, including diagonals.
const wireVS=`
attribute vec2 normal2;
attribute vec3 tint, detail;
uniform vec4 frame;
uniform vec2 pixels;
uniform float advance, rowGap, radius, gain;
varying vec3 vInk, vBrush;
void main(){
  vec2 p=position.xy+vec2(0.,position.z*rowGap);
  float d=detail.x*max(2.5,6.*radius);
  gl_Position=vec4(frame.xy+p*frame.zw+vec2(1.,-1.)*normal2*2.*d/pixels,0.,1.);
  vInk=tint*gain;
  vBrush=vec3(d,radius*detail.y,advance-detail.z);
}`;
const wireFS=`
varying vec3 vInk, vBrush;
void main(){
  if(vBrush.z<0.)discard;
  float d=abs(vBrush.x),r=vBrush.y;
  float core=smoothstep(-.79,.79,d+r)-smoothstep(-.79,.79,d-r);
  float halo=.26*exp(-1.75*d/(.68+r))+.083*exp(-d/(1.6+1.7*r));
  float hot=exp(-vBrush.z*116.);
  gl_FragColor=vec4((vInk+hot*vec3(.74,.83,.94))*(core+halo),1.);
}`;
function lettering(top,bottom,lanes,anchor){
  const xyz=[],normal=[],tint=[],detail=[],indices=[];
  const runs=[],bounds=[[],[]];
  function write(row,{letters,width}){
    const start=(top.width-width)*.5-anchor;
    letters.forEach(({draw,left},i)=>{
      if(!row&&i===top.anchor)return; // drawn by the actual tail, never doubled
      const delay=row ? .543+.174*i/(letters.length-1) : .067+.115*Math.abs(i-top.anchor);
      const box={delay,lo:Infinity,hi:-Infinity,top:Infinity,bottom:-Infinity,accentLo:Infinity,accentHi:-Infinity};
      bounds[row].push(box);
      lanes.forEach(({color,weight},lane)=>{
        const blue=lane===4||lane===9||color[1]>.85;
        const rgb=blue?[.25,.9,1]:color;
        const paths=draw(half*(lane/5-1));
        paths.forEach((points,k)=>{
          const lengths=[0],normals=[];
          for(let j=1;j<points.length;j++){
            const dx=points[j][0]-points[j-1][0],dy=points[j][1]-points[j-1][1];
            const length=Math.hypot(dx,dy);
            lengths.push(lengths[j-1]+length);
            normals.push(length?[-dy/length,dx/length]:[0,0]);
          }
          if(lane===5&&lengths.at(-1)>63)runs.push({row,points,lengths,x:left+start});
          for(let j=0;j<points.length;j++){
            const [a,b]=points[j],idx=xyz.length/3;
            const px=a+left+start,py=b-50;
            box.lo=Math.min(box.lo,px);box.hi=Math.max(box.hi,px);
            box.top=Math.min(box.top,py);box.bottom=Math.max(box.bottom,py);
            if(py<-51){
              box.accentLo=Math.min(box.accentLo,px);box.accentHi=Math.max(box.accentHi,px);
            }
            const [ax,ay]=normals[j-1]||normals[0],[bx,by]=normals[j]||normals.at(-1);
            const divider=Math.max(.04,1+ax*bx+ay*by);
            const u=lengths[j]/lengths.at(-1);
            const begin=delay+.019*k+.169*u+.006*Math.abs(lane-5);
            for(const side of [-1,1]){
              xyz.push(px,py,row);
              normal.push((ax+bx)/divider,(ay+by)/divider);
              tint.push(...rgb.map(n=>n*(blue?1:.91)));
              detail.push(side,weight,begin);
            }
            if(j)indices.push(idx-2,idx-1,idx,idx,idx-1,idx+1);
          }
        });
      });
    });
  }
  write(0,top);write(1,bottom);
  const geom=new T.BufferGeometry();
  for(const [key,data,n] of [['position',xyz,3],['normal2',normal,2],['tint',tint,3],['detail',detail,3]]){
    geom.setAttribute(key,new T.Float32BufferAttribute(data,n));
  }
  geom.setIndex(indices);
  const uniforms={frame:{value:new T.Vector4()},pixels:{value:new T.Vector2()},
    advance:{value:0},rowGap:{value:0},radius:{value:1},gain:{value:1}};
  const material=new T.ShaderMaterial({uniforms,vertexShader:wireVS,fragmentShader:wireFS,
    transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false,depthTest:false});
  material.forceSinglePass=true;
  const mesh=new T.Mesh(geom,material);
  mesh.frustumCulled=false;
  return {mesh,runs,bounds};
}

// Thin rules occupy a single transparent pass behind the strands. Distances
// along each rule are in screen pixels, independent of the camera zoom.
function construction(bounds){
  const capacity=8+3*(bounds[0].length+bounds[1].length);
  const geometry=new T.BufferGeometry(),indices=[];
  const attribute=n=>new T.BufferAttribute(new Float32Array(capacity*4*n),n).setUsage(T.DynamicDrawUsage);
  const point=attribute(3),ink=attribute(4);
  geometry.setAttribute('position',point);
  geometry.setAttribute('ink',ink);
  for(let i=0;i<capacity*4;i+=4)indices.push(i,i+1,i+2,i+2,i+1,i+3);
  geometry.setIndex(indices);
  const viewport=new T.Vector2();
  const material=new T.ShaderMaterial({
    uniforms:{viewport:{value:viewport}},
    transparent:true,side:T.DoubleSide,depthTest:false,depthWrite:false,
    vertexShader:`
      uniform vec2 viewport;
      attribute vec4 ink;
      varying vec4 rule;
      varying float strength;
      void main(){
        gl_Position=vec4((2.*position.xy/viewport-1.)*vec2(1.,-1.),0.,1.);
        rule=vec4(position.z,ink.xyz);
        strength=ink.w;
      }`,
    fragmentShader:`
      varying vec4 rule;
      varying float strength;
      void main(){
        float tip=smoothstep(0.,rule.w,min(rule.x,rule.y));
        float aa=.85*fwidth(rule.z);
        float width=smoothstep(-aa,aa,rule.z+.41)-smoothstep(-aa,aa,rule.z-.41);
        gl_FragColor=vec4(.38,.59,.73,strength*tip*width);
      }`
  });
  material.forceSinglePass=true;
  const mesh=new T.Mesh(geometry,material);
  mesh.renderOrder=-1;
  mesh.frustumCulled=false;
  function draw(t,{x,y,outer,scale,gap,w,h,ratio}){
    const fade=1-ease(revealTime+.04,eraseAt,t);
    const contact=ease(curveStart+1.13,curveStart+1.39,t);
    mesh.visible=fade>0&&contact>0;
    if(!mesh.visible)return;
    viewport.set(w,h);
    const pad=Math.min(30,.046*w),edge=.5+w/ratio;
    let count=0;
    function line(vertical,at,lo,hi,alpha,tail=pad){
      const start=lo-tail,end=hi+tail;
      if(alpha<=0||end<0||start>(vertical?h:w)||at<-edge||at>(vertical?w:h)+edge)return;
      for(let i=0;i<4;i++){
        const u=i<2?start:end,v=i%2?edge:-edge;
        point.setXYZ(4*count+i,vertical?at+v:u,vertical?u:at+v,u-start);
        ink.setXYZW(4*count+i,end-u,v,tail,alpha*fade);
      }
      count++;
    }

    // The first baseline is tangent to the outside caudal ray, even while
    // the centre is offscreen. Extend these same two lines across the word.
    const progress=sat((t-heroAt)/(revealTime-heroAt));
    const extent=outer*mix(.12,1,ease(curveStart+1.13,curveStart+1.57,t));
    const extend=ease(0,.62,progress);
    const left=x+mix(-extent,bounds[0][0].lo*scale,extend);
    const right=x+mix(extent,bounds[0].at(-1).hi*scale,extend);
    line(false,y+outer,left,right,.34*contact);
    line(false,y-outer,left,right,.31*ease(closeAt-.43,closeAt,t));
    const sides=ease(curveStart+1.97,curveStart+2.58,t);
    for(const sign of [-1,1])line(true,x+sign*outer,y-outer,y+outer,.26*sides);
    const mark=.49*ease(closeAt-.05,closeAt+.47,t)*(1-ease(.12,.47,progress));
    const tick=Math.min(10,outer*.065);
    line(false,y,x-tick,x+tick,mark,3);
    line(true,x,y-tick,y+tick,mark,3);

    // Use the actual pen bounds, including kerning and overhangs. Only
    // the breve and descenders have a local line beyond the cap box.
    const lower=ease(.36,.76,progress),base=y+gap*scale;
    if(lower>0){
      const lo=bounds[1][0].lo,hi=bounds[1].at(-1).hi;
      for(const sign of [-1,1])line(false,base+sign*50*scale,
        x+lo*scale,x+mix(lo,hi,lower)*scale,.31*ease(0,.2,lower));
    }
    bounds.forEach((row,n)=>{
      const baseline=n?base:y;
      for(const b of row){
        const show=ease(b.delay-.117,b.delay+.034,progress);
        if(!show)continue;
        const top=baseline+b.top*scale,bottom=baseline+b.bottom*scale;
        line(true,x+b.lo*scale,top,bottom,.225*show);
        line(true,x+b.hi*scale,top,bottom,.225*show);
        if(b.top<-51)line(false,top,x+b.accentLo*scale,x+b.accentHi*scale,.24*show);
        if(b.bottom>51)line(false,bottom,x+b.lo*scale,x+b.hi*scale,.24*show);
      }
    });
    point.needsUpdate=ink.needsUpdate=true;
    geometry.setDrawRange(0,count*6);
  }
  return {mesh,draw};
}

// Two depth planes stream past the observer, behind the glowing bundle.
// Each fragment's cycle and each spark's flight depend only on active time.
const debris=Array.from({length:94},(_,i)=>{
  const z=rand(i+31);
  return {x:.55*rand(i+82)+.025,side:i%2?1:-1,offset:rand(7*i+92),
    speed:.63+1.03*z,len:.025+.16*z*rand(i*39),width:.5+z**3*4.2,level:.06+.19*z};
});
// Accelerating packet stream. The same arrival times excite the tips.
const pulses=Array.from({length:62},(_,i)=>{
  const start=i*.081+.066*(1-Math.exp(-i*.28))+.039*rand(i+7);
  const flight=(.295-.075*ease(0,curveStart,start))*(.86+.29*rand(i*14+25));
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
  const power=(.76+shimmer+.14*contact)*(1-ease(glowEnd-.49,glowEnd,t));
  const radius=Math.min(.75*spacing,15*scale)*(1+.09*contact+shimmer*.4);
  c.save();
  c.translate(x,y);
  c.rotate(-Math.max(0,lane.turn));
  c.globalAlpha=power;
  c.drawImage(lane.light.point,-radius,-radius*1.27,radius*2,radius*2.54);
  c.restore();
}

function rushing(c,t,w,h,x,span,lanes){
  const ambient=ease(0,.19,t)*(1-ease(curveStart,curveStart+.94,t));
  const accel=Math.min(t,curveStart);
  const speed=.21*accel+.521*accel*accel/curveStart+1.252*(t-accel);
  c.save();
  c.globalCompositeOperation='lighter';
  if(ambient>0){
    const depth=Math.max(.52,Math.min(1.52,w/1210));
    for(const r of debris){
      const distance=span+Math.min(w,h*1.98)*r.x;
      const a=x+r.side*distance;
      if(a<0||a>w)continue;
      const b=(1-((r.offset+speed*r.speed)%1)*1.37)*h;
      const wide=r.width*depth;
      c.globalAlpha=ambient*r.level*Math.min(1,wide);
      c.drawImage(dash,a,b,Math.max(1,wide),r.len*h);
    }
  }
  const size=Math.min(1.23,Math.max(.69,w/1170));
  if(t>.18&&t<glowEnd){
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
    const pieces=lane.turn>0?8:1;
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


// A packet follows an already inked path. No idle pulse on the lettering.
const glint=stamp(96,96,c=>{
  const light=c.createRadialGradient(48,48,0,48,48,48);
  light.addColorStop(0,'#ffffff');light.addColorStop(.15,'#d7ffff');
  light.addColorStop(.32,'#64deff88');light.addColorStop(1,'#50d7ff00');
  c.fillStyle=light;c.fillRect(0,0,96,96);
});
function afterglow(c,elapsed,runs,scale,gap){
  if(elapsed<0)return;
  const beat=Math.floor(elapsed/.76);
  const travel=(elapsed%.76)/.58;
  if(travel>=1)return;
  const {row,points,lengths,x}=runs[(3+beat*7)%runs.length];
  const distance=travel*lengths.at(-1);
  const stop=Math.max(1,lengths.findIndex(n=>n>=distance));
  const f=(distance-lengths[stop-1])/(lengths[stop]-lengths[stop-1]);
  const a=points[stop-1],b=points[stop];
  c.save();
  c.translate((x+mix(a[0],b[0],f))*scale,(row*gap+mix(a[1],b[1],f)-50)*scale);
  c.globalCompositeOperation='lighter';
  c.globalAlpha=Math.sin(pi*travel)**.65;
  const radius=Math.min(14,Math.max(4.5,10*scale));
  c.drawImage(glint,-radius,-radius,radius*2,radius*2);
  c.fillStyle='#e6fcff';c.fillRect(-radius*.52,-.42,radius*1.04,.84);c.fillRect(-.42,-radius*.52,.84,radius*1.04);
  c.restore();
}

export function createTitle(strings,spread,widths,palette,ink,ids){
  const locale=new URLSearchParams(location.search).get('lang')||document.documentElement.lang;
  const english=/^en(-|$)/i.test(locale);
  const phrase=english?'At the intersection of technology and design':'На стыке технологий и дизайна';
  const words=english?['AT THE INTERSECTION OF','TECHNOLOGY','AND','DESIGN']:['НА СТЫКЕ','ТЕХНОЛОГИЙ','И','ДИЗАЙНА'];
  const top=compose(words[1]),bottom=compose(words[3]);
  const anchor=top.letters[top.anchor].left+50;
  const lights=palette.map(rgb=>profiles('#'+rgb.map(c=>c.toString(16).padStart(2,'0')).join('')));
  const lanes=spread.map((column,i)=>{
    const rgb=palette[ink.lines[ids[i]][0]];
    return {column,weight:widths[i],lag:Math.abs(i/5-1)**1.55,packets:pulses.filter(p=>p.lane===i),
      color:rgb.map(c=>c/255),light:lights[ink.lines[ids[i]][0]]};
  });
  const {mesh:letters,runs,bounds}=lettering(top,bottom,lanes,anchor);
  const guides=construction(bounds);
  const u=letters.material.uniforms;
  const {mesh,uniforms}=strings;
  const group=new T.Group();
  group.add(guides.mesh,mesh,letters);
  let view;
  function project(t,w,h,initialSpan,initialWeight,pixels){
    if(view?.settled&&t>=revealTime&&view.w===w&&view.h===h&&view.ratio===pixels.x){
      if(t<eraseAt||guides.mesh.visible)guides.draw(t,view);
      return;
    }
    const phone=1-ease(.65,1.45,w/h),size=Math.min(w,h);
    const frontX=w*.5;
    // The camera is still closing in as the first rays enter the turn.
    // Lag is measured in screen-space path length, never vertical offset
    // on the curved part. The shoulders reach the same angle in the bend.
    // Run down the short vertical lead-in, matching the original camera
    // position and speed at the first tangent. Keep arc time unscaled.
    const approachTime=t-curveStart-(1-sat(t/curveStart))**2;
    const lag=Math.min(.135*h,.211*w)*ease(-.93,-.34,approachTime)*(1-ease(curveStart+.11,curveStart+.77,t));
    const approach=.87*ease(-.59,.71,approachTime)+.13*ease(curveStart,curveStart+1.53,t);
    const travelSpan=mix(initialSpan*w*.5,Math.min(.234*w,.236*h),approach);
    const travelY=h*(1.285-.544*ease(-.845,.54,approachTime)-.431*ease(curveStart-.05,curveStart+2.80,t));
    // Down the left tangent, along the bottom and up the far side.
    // The camera follows the leading edge only to the three o'clock point.
    const age=Math.max(0,t-curveStart);
    const sweep=1.35*(age<.38?age*age/.76:age-.19);
    const angle=t>=closeAt?tau:mix(sweep,tau,ease(closeAt-.72,closeAt,t));
    const settle=sat((sweep-pi+.26)/.52);
    const track=sweep<pi-.26?sweep:pi-.26*(1-settle)**2;
    const field=Math.min(w,h*.84);
    // Track the leading point to the right without sliding the upright
    // part right and back, or backing away while the shoulders catch up.
    const pan=1-((Math.cos(Math.min(track,1.17))-Math.cos(1.17))/(1-Math.cos(1.17)))**1.75;
    const travelX=frontX+field*.216*pan+Math.max(0,w*.196-field*.216)*ease(.88,pi,track);
    const travelR=mix(field*1.54,Math.max(w*.938,h*.9),ease(.91,2.75,track));
    // Seal the loop while its left tangent and the moving tip are outside
    // the aperture. First reveal a centred ring, then track the word.
    const pull=ease(closeAt-.51,heroAt,t),centre=ease(closeAt-.51,heroAt-.25,t);
    const frame=ease(heroAt,heroAt+1.74,t);
    const unit=Math.min(w*(.76+.122*phone)/top.width,h*.00181);
    const hero=.301*size;
    // At pullback the camera is looking at the right tangent. Move that
    // edge monotonically inwards even as the centre settles slightly sooner.
    const shift=frontX-(travelX-travelR);
    const zoom=mix(pull,centre,shift/(travelR+travelSpan-hero*(1+half/radius)));
    const r=mix(travelR,hero,zoom)*(unit*radius/hero)**frame;
    const span=mix(travelSpan,hero*half/radius,zoom)*(unit*radius/hero)**frame;
    const gap=214+phone*31,centerY=120+phone*11;
    const x=mix(travelX+travelR*Math.cos(track),w/2,centre)+(anchor-top.width/2)*unit*frame;
    const y=mix(travelY-travelR*Math.sin(track),h/2,centre)+(50-centerY)*unit*frame;
    const taper=1-ease(-.87,.41,approachTime);
    const steps=[];
    strings.bend(lanes,(lane,i,j,count)=>{
      if(!j){
        lane.rad=r-mix(i/5-1,lane.column,taper)*span;
        lane.turn=angle-lag*lane.lag/lane.rad;
      }
      const {rad,turn}=lane;
      if(turn<=0){
        // Negative distance is the straight approach to the common tangent.
        return {x:x-rad,y:mix(-.47*h,y+rad*turn,j/count),light:1};
      }
      if(!j)return {x:x-rad,y:turn<tau?Math.min(y,-h*.5):y,light:1};
      const a=turn*(j-1)/(count-1);
      if(lag>0)return {x:x-rad*Math.cos(a),y:y+rad*Math.sin(a),light:1};
      if(!steps[j])steps[j]=j===count&&turn===tau?[1,0]:[Math.cos(a),Math.sin(a)];
      return {x:x-rad*steps[j][0],y:y+rad*steps[j][1],light:1};
    },w,h,angle);
    const scale=r/radius,dpr=pixels.x/w;
    const weight=Math.min(Math.max(.32,.4*dpr),.48*scale*dpr+.126);
    const gain=Math.min(1.04,.36+.53*scale*dpr);
    uniforms.uWeight.value=mix(initialWeight,weight,zoom);
    uniforms.uExposure.value=mix(1.03,gain,zoom);
    letters.visible=t>heroAt;
    u.frame.value.set(2*x/w-1,1-2*y/h,scale*2/w,-scale*2/h);
    u.pixels.value.copy(pixels);
    u.advance.value=sat((t-heroAt)/2.25);
    u.rowGap.value=gap;
    u.radius.value=weight;
    u.gain.value=gain;
    view={x,y,span,outer:r+span,frontX,scale,gap,phone,w,h,ratio:pixels.x,settled:t>=revealTime};
    guides.draw(t,view);
  }
  function overlay(c,t,w,h){
    const {x,y,frontX,span,scale,gap,phone}=view;
    if(t<glowEnd)rushing(c,t,w,h,frontX,span,lanes);
    if(t<revealTime-.95)return;
    c.save();
    c.globalCompositeOperation='source-over';
    c.translate(x,y);
    afterglow(c,t-revealTime,runs,scale,gap);
    c.translate((top.width/2-anchor)*scale,0);
    c.fillStyle='#507080';
    c.textAlign='center';c.textBaseline='alphabetic';
    function text(word,em,cy,alpha){
      c.font='230 '+Math.max(em*scale,12)+'px Geologica';
      c.letterSpacing=(em*scale*.115)+'px';
      c.globalAlpha=alpha;
      const m=c.measureText(word);
      c.fillText(word,0,cy*scale+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
    }
    text(words[0],29+phone*13,-130-phone*16,ease(revealTime-.95,revealTime-.26,t));
    text(words[2],27+phone*14,gap*.5-10,ease(revealTime-.8,revealTime-.08,t));
    c.restore();
  }
  return {phrase,lang:english?'en':'ru',group,project,overlay};
}
