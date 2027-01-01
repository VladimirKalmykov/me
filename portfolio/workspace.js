// The last relay of the distributed system is also the first connector.
// Work in the tangent plane of that relay. Use world coordinates only for
// the travelling pulse and the lens, which are shared with the other sets.
import {terminal} from './devices.js';

const {sin,cos,PI}=Math,turn=2*PI,heading=36,slope=31,rad=PI/180;
const origin=[28,-3.54,5],S=sin(heading*rad),C=cos(heading*rad);
const world=([x,y,z])=>[origin[0]+C*x+S*z,origin[1]+y,origin[2]-S*x+C*z];
const knot=(time,dx,dy,x,y,z,pitch,yaw,f,bank)=>
  [time,dx,dy,...world([x,y,z]),pitch,yaw,f,bank];
const panel=[25.4,2.86,0],width=9.6,height=width*9/16;
export const release=13.18;
export const landingScale=(w,h)=>1.035*Math.max(w/width,h/height);
export const rail=[
  // Time here includes the stretch used by the actors. The camera keeps
  // travelling right, following the ribbon across the top of the relay.
  knot(10.31,21,14.8,-3.65,1.52,-1.87,20.9,44.2,1.04,1.38),
  knot(10.98,13.1,9.17,.35,1.44,.24,20.4,43.8,1.01,.42),
  knot(11.78,9.55,6.51,5.86,1.55,.82,16.4,37,.96,-1.24),
  knot(12.61,10.25,7.31,11.58,1.29,.5,11.7,29.2,.98,-1.66),
  knot(13.35,11.24,7.78,15.73,1.33,.24,12.1,25,1,-.76),
  knot(14.23,12.14,8.18,21.26,2.28,.3,15.87,23.5,.99,.45),
  knot(14.99,10.26,6.94,24.57,2.73,.15,23.55,30.72,1.02,.7),
  knot(15.65,7.37,4.95,25.32,2.85,.014,29.65,35.52,1.02,.27),
  knot(release+3.2,6,4,...panel,slope,heading,1.02,0)
];
function bench(a){
  const g=a.part(a.root,...origin);
  g.rotation.y=heading*rad;
  return g;
}
export function* buildExchange(a){
  const {draw,root,part,path,light,ring,mark,colors,moves}=a;
  const [ice,pink,iris,mint]=colors,base=bench(a);
  // Three tilted rings knit the independent filaments together. Their
  // common bore is aligned with the bundle's outgoing tangent.
  const col=[ice,iris,mint];
  for(let i=0;i<3;i++){
    const band=part(base,.5+i*.66,1.87,0),r=1.42-i*.138;
    band.rotation.z=PI*.5;
    draw(band,b=>{
      b.loop(ring(0,0,0,r,80),col[i],1.53);
      b.ticks(ring(0,0,0,r+.086,116),col[i],1.01,.86);
      for(let j=0;j<3;j++){
        const points=a.sequence(23,k=>{
          const u=j*turn/3+k*.06+i*.9;
          return [cos(u)*(r-.136),0,sin(u)*(r-.136)];
        });
        b.line(points,col[(i+1)%3],1.9);
        b.link(points[0],points[0].map(x=>x*.91),pink,1.34);
      }
    },a.signal(7.17+i*.08,.6),{start:6.46+i*.088,duration:.56,scatter:.52});
    moves.push(t=>{band.rotation.y=.28*sin(2*t+i);band.rotation.x=(i===1?-1:1)*t*1.6});
  }
  mark(base,{ru:'ИНТЕГРАЦИИ',en:'INTEGRATIONS',x:.08,y:.51,z:0,radius:4.16,width:6.32,
    color:mint,yaw:.069,enter:6.55,leave:8.16});
  draw(root,b=>{
    const route=(points,color,at,span,lead)=>path(points.map(world),color,at,span,{
      smooth:true,pen:b,draw:at,length:span,repeat:1.84,weight:lead?1.48:.93,
      size:lead?.077:.054,bright:lead?1:.79,follow:lead});
    for(let i=-2;i<=2;i++){
      const tone=[iris,ice,mint,pink,ice][i+2],lag=Math.abs(i)*.054;
      const arc=[0,0,0],exit=[8.2,.13,1.9+i*.107];
      route([arc,[.07,1.24,i*.123],[.61,1.98,i*.26],[2.18,1.75,i*.139],
        [4.15,2.26+i*.47,-i*.68],[6.68,.43-i*.193,1.18+i*.54],exit],
        tone,7.05+lag,1.19,i===0);
      const end=[18.54,.16,1.82+i*.14];
      route([exit,[10.4,.11,2.17+i*.1],[12.76,.13,2.74+i*.15],[16.3,.14,2.41+i*.14],end],
        tone,8.24+lag,1.69,i===0);
      route([end,[20,.51+i*.21,1.55],[21.04,.68,-i*.47],[22.85,.08,-.34+i*.112],
        [24,.18,-.48],[25.4,1.6,-.19]],tone,9.93+lag,1.27,i===0);
    }
    for(const [x,z,at] of [[10.4,2.17,8.61],[14.56,2.59,9.24],[17,2.27,9.67]]){
      route([[x,.11,z],[x+.37,.46,z-.34],[x,.52,.43]],ice,at,.36,false);
      light(world([x,.11,z]),mint,at,.48,.94);
    }
  });
  yield;
}
export function* buildApps(a){
  const {part,draw,mark,colors}=a,base=bench(a);
  const [ice,pink,iris,mint]=colors;
  draw(base,b=>{
    b.box(13.58,-.05,.09,11.49,.21,6.32,'#092331',ice,.5);
    for(let s of [-1,1]){
      b.line([[8.43,-.42,s*2.93],[18.87,-.42,s*2.93],[19.21,-.42,s*2.55]],iris,1.17);
      for(let j=0;j<20;j++){
        const x=8.57+.119*j;
        b.link([x,.08,2.72*s],[x+.13,.08,2.46*s],ice,.72,.65);
      }
    }
    for(let i=0;i<3;i++)b.loop(a.ring(16.5,.076,-.31,2.04+.29*i,72),i===1?iris:ice,.73,.68);
  },undefined,{start:7.31,duration:.87,cover:7.9,scatter:.32});
  mark(base,{ru:'ПРИЛОЖЕНИЯ',en:'APPLICATIONS',x:13.68,y:-.78,z:3.17,
    width:7.19,color:ice,enter:7.93,leave:10.27});
  // Full-size cases share a physical desktop and cast real occlusions.
  const cases=[
    ['laptop','stats',0,11.42,1.874,-1.08,5.3,.204,-.045,7.47],
    ['tablet','gallery',2,16.22,1.99,-.45,2.86,-.22,-.133,7.75],
    ['phone','product',1,14.58,1.41,.95,1.32,-.05,-.11,7.99]
  ];
  for(const [kind,app,id,x,y,z,size,turn,lean,entry] of cases){
    const g=part(base,x,y,z);
    g.rotation.set(lean,turn,0,'YXZ');g.scale.setScalar(size);
    terminal(a,g,kind,app,id,entry);
    yield;
  }
}
const rect=(x,y,z,w,h,r)=>[
  [-w+r,-h],[w-r,-h],[w,-h+r],[w,h-r],[w-r,h],[-w+r,h],[-w,h-r],[-w,-h+r]
].map(([u,v])=>[x+u,y+v,z]);

export function* buildDisplay(a){
  const {draw,colors,part}=a,base=bench(a);
  const [ice,pink,iris,mint]=colors;
  // An inclined desktop pen display with two folding supports.
  draw(base,b=>{
    b.box(panel[0],-.12,.4,11.93,.21,6.16,'#051221',ice,.47);
    for(const x of [panel[0]-2.92,panel[0]+2.92]){
      b.line([[x,.01,2.1],[x,.01,-1.72],[x,2.73,-.42],[x,.01,1.73]],ice,1.33);
      b.line([[x+.22,.01,1.76],[x+.22,.01,-1.37],[x+.22,2.69,-.51]],iris,1.36);
    }
  },undefined,{start:8.89,duration:.65,scatter:.29});
  const pad=a.screen=part(base,...panel);
  pad.rotation.x=-slope*rad;
  draw(pad,b=>{
    const upper=rect(0,0,0,5.53,2.97,.174),lower=rect(0,0,-.245,5.48,2.92,.16);
    b.rim(upper);b.wall(lower,upper);
    b.loop(upper,ice,1.52);b.loop(lower,iris);
    b.loop(rect(0,0,.008,5.473,2.91,.17),ice,.65,.6);
    b.at(9.59,.67,.36);
    b.loop(rect(0,0,.011,width/2,height/2,.026),mint,1.54);
    for(const s of [-1,1]){
      const x=5.16*s;
      for(const r of [.225,.172,.081])b.loop(a.wheel(x,0,.023,r),ice,1.23);
      for(let i=0;i<26;i++){
        const u=i*.21-1.1,v=i%5?.27:.29;
        b.link([x+.248*cos(u),.248*sin(u),.023],[x+v*cos(u),v*sin(u),.023],ice,.89,.79);
      }
      for(const side of [-1,1])for(let i=0;i<5;i++){
        const y=side*(.65+.36*i);
        b.loop(rect(x,y,.018,.177,.099,.044),i===1?iris:ice,.98);
        b.link([x-.066,y,.02],[x+.066,y,.02],ice,1.19);
        if(i%2)b.link([x,y-.045,.02],[x,y+.045,.02],mint,1.18);
      }
      for(let i=0;i<15;i++)b.link([x-.27+i*.037,-2.65,.01],[x-.25+i*.037,-2.51,.01],iris,.73);
    }
    // Small engraved XP-Pen lettering centred on the bottom bevel.
    for(const stroke of [
      [[0,0],[3,4]],[[0,4],[3,0]],[[4,0],[4,4],[6.6,4],[6.6,2],[4,2]],
      [[8,2],[10,2]],[[11.5,0],[11.5,4],[14.1,4],[14.1,2],[11.5,2]],
      [[18,4],[15.5,4],[15.5,0],[18,0]],[[15.5,2],[17.5,2]],
      [[19.5,0],[19.5,4],[22.2,0],[22.2,4]]
    ])b.line(stroke.map(([x,y])=>[(x-11.1)*.033,-2.895+y*.033,.016]),ice,1.1);
    b.link([4.57,-2.832,.016],[4.76,-2.832,.016],mint,2.5);
  },undefined,{start:9.24,duration:.82,scatter:.36,cover:9.88});
  yield;
}

// Project the live vector drawing through the same lens as the casing.
// Keeping the paper in SVG makes the fine facial strokes resolution independent.
export function mountDisplay(T,studio,proofFactory,plate){
  const screen=document.createElement('div'),surface=document.createElement('div');
  screen.className='pen-screen';screen.setAttribute('aria-hidden','true');
  screen.append(surface);studio.append(screen);
  const proof=proofFactory(surface);
  proof.attach();
  const view=document.getElementById('view');
  const tools=document.createElement('div');
  tools.className='pen-tools';
  // The drawing tools are part of the projected screen.
  // No additional focusable controls belong to the film.
  const ns='http://www.w3.org/2000/svg',bar=document.createElementNS(ns,'svg');
  bar.setAttribute('viewBox','0 0 64 640');
  const glyphs=[
    'M19 19L43 29L32 33L27 45Z M32 33L44 45',
    'M16 37L23 22L42 17L47 22L41 41L26 48Z M33 31L44 19 M33 29a3 3 0 1 0 0 6a3 3 0 1 0 0 -6',
    'M21 36L39 15L47 22L28 43L17 47Z M22 36L28 42 M35 20L42 27',
    'M18 37L36 16L47 26L29 47H25Z M27 27L38 37 M29 47H48',
    'M19 17H46V45H19Z M19 23V17H25 M40 45H46V39',
    'M16 32a16 16 0 1 0 32 0a16 16 0 1 0 -32 0',
    'M19 25V18H45V25 M32 18V46 M26 46H38',
    'M17 30L32 21L47 30L32 39Z M17 37L32 46L47 37',
    'M37 37L48 48 M16 28a12 12 0 1 0 24 0a12 12 0 1 0 -24 0 M22 28H34 M28 22V34',
    'M16 29H38A9 9 0 0 1 38 47H29 M25 20L16 29L25 38'
  ];
  for(const [i,d] of glyphs.entries()){
    const glyph=document.createElementNS(ns,'path');
    glyph.setAttribute('d',d);glyph.setAttribute('transform','translate(0 '+i*64+')');
    bar.append(glyph);
  }
  tools.append(bar);
  screen.append(tools);
  const sprite=new T.Matrix4(),toPixels=new T.Matrix4();
  const toPlane=new T.Matrix4().makeScale(width/1600,-height/900,1);
  toPlane.setPosition(-width/2,height/2,.012);
  let fittedW,fittedH,dest;
  const mix=(x,y,t)=>x+(y-x)*t;
  const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
  return function present(pad,t,{camera,width:w,height:h},finish){
    screen.hidden=!pad||t<9.93;
    if(screen.hidden)return;
    if(fittedW!==w||fittedH!==h){
      fittedW=w;fittedH=h;
      const bounds=studio.getBoundingClientRect(),target=view.getBoundingClientRect();
      const unit=plate.units(plate.flatHeight(view.clientWidth/view.clientHeight))/view.clientHeight;
      const {l,r,t:top,b}=plate.trim;
      // The destination is the measured print studio, including the stacked
      // phone layout. Nothing here depends on a particular screen ratio.
      // The camera uses client sizes, while SVG can occupy fractional
      // CSS pixels. Account for the sub-pixel remainder on each axis.
      const ux=unit*view.clientWidth/target.width,uy=unit*view.clientHeight/target.height;
      dest={ux,uy,x:(l+r)/2-(target.left+target.width/2-bounds.left-w/2)*ux,
        y:(top+b)/2-(target.top+target.height/2-bounds.top-h/2)*uy};
      // The print studio has a soft pool of light under the drawing.
      const density=landingScale(w,h)*width/1600;
      const rx=target.width/(2*density),ry=target.height/(2*density);
      const x=800+((l+r)/2-dest.x)/(ux*density);
      const y=450+((top+b)/2-dest.y)/(uy*density);
      screen.style.setProperty('--pool','radial-gradient(ellipse '+rx+'px '+ry+'px at '+x+'px '+y+'px,#10425080,transparent)');
      toPixels.set(w/2,0,0,w/2, 0,-h/2,0,h/2, 0,0,0,0, 0,0,0,1);
    }
    pad.updateWorldMatrix(true,false);
    sprite.copy(toPixels).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse)
      .multiply(pad.matrixWorld).multiply(toPlane);
    const m=sprite.elements;
    if(m[15]<=0){screen.hidden=true;return}
    const factor=m[15];
    for(let i=0;i<16;i++)m[i]/=factor;
    // CSS drops singular transforms. The plane lives at z=0, so preserve
    // the local z basis without applying clip-space depth to the paper.
    m[10]=1;
    screen.style.transform='matrix3d('+m.join(',')+')';
    screen.style.opacity=ease((t-9.93)/.54);
    const inside=ease((t-release)/(finish-release));
    const density=t>=release?m[0]:landingScale(w,h)*width/1600;
    const ux=mix(.936,density*dest.ux,inside),uy=mix(.936,density*dest.uy,inside);
    const cx=mix(889,dest.x,inside),cy=mix(555,dest.y,inside);
    // Start while the whole display is still in view. Ease up to the
    // product clock's 1 ms/ms speed as we cross the glass.
    const remaining=Math.max(0,finish-t);
    // Catch the three charges arriving at the foot of the inclined panel.
    const ms=Math.max(0,plate.entry-365*remaining-95.25*(1-Math.exp(-remaining/.15)));
    const weight=mix(2.14,1/density,ease((t-11.59)/1.56));
    proof(ms,1,1600*ux,900*uy,0,cx,cy,weight);
    tools.style.opacity=1-ease((t-11.67)/.97);
    screen.style.setProperty('--silk',1-ease((t-12.04)/1.26));
    proof.lights(ms,proof.points(ms),Math.min(2.6,weight*1.22));
  };
}
