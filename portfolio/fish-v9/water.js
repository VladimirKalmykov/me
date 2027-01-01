import { descent } from './title.js';
import { captionInk } from '../caption.js';
import { addJellies, jellyVertex, jellyFragment } from './jellies.js';

function oceanCaption(T){
  const english=/^en(-|$)/i.test(new URLSearchParams(location.search).get('lang')||document.documentElement.lang);
  const words=english?['GRAPHICS &','ANIMATION']:['ГРАФИКА И','АНИМАЦИЯ'];
  const rows=words.map(word=>captionInk(word,'#1c3944','solid').canvas);
  const canvas=document.createElement('canvas'),pad=24,gap=23;
  canvas.width=2*pad+Math.max(rows[0].width,rows[1].width);
  canvas.height=2*pad+rows[0].height+gap+rows[1].height;
  const c=canvas.getContext('2d');
  let top=pad;
  for(const row of rows){
    c.drawImage(row,Math.round((canvas.width-row.width)/2),top);
    top+=row.height+gap;
  }
  return new T.CanvasTexture(canvas);
}

// An optional stage behind the drawing. One immutable mesh, no image assets,
// frame buffers or per-frame geometry updates. Screen coordinates are bottom-up.
export function createWater(T, scene) {
  const p = [], ink = [], detail = [], wind = [], indices = [];
  let seed = 271828;
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  const rgb = (a, k) => [a[0]*k, a[1]*k, a[2]*k];
  const cyan=[82,234,255],pink=[255,159,226],violet=[172,133,255];
  const palette=[cyan,violet,pink,cyan,violet,cyan,pink];
  const staticPoint = [0,0,0];
  // kind 0: water, 1: stone, 2: fine filaments, 3: air, 4: lettering, 5/6: jelly ink/light.
  function vertex(x,y,depth,c,power,kind=1,u=0,v=0,motion=staticPoint) {
    const i = p.length / 3;
    p.push(x,y,depth);
    ink.push(c[0]/255,c[1]/255,c[2]/255,power);
    detail.push(kind,u,v);
    wind.push(...motion);
    return i;
  }
  // One static index buffer holds both the exact opening and the deeper cut.
  // The extended shelves must stay behind the original nearer layers.
  const opening = [];
  let deep = false;
  function quad(a,b,c,d) {
    indices.push(a,b,c,a,c,d);
    if(!deep)opening.push(a,b,c,a,c,d);
  }
  const blue = [2,14,22];
  for (const x of [0,1]) for (const y of [0,1]) vertex(x,y,0,blue,1,0);
  quad(0,1,3,2);

  // Draw behind every ledge. The distant plane shares the dive projection.
  const lettering=oceanCaption(T);
  const label=p.length/3, labelStart=opening.length;
  for(const u of [0,1])for(const v of [0,1])
    vertex(.5,.817,18,[255,255,255],1,4,u,v);
  quad(label,label+1,label+3,label+2);

  // Each shelf has a broken outline and two planes. Keep the edges of the
  // canyon asymmetric, with the illuminated facets pointing into open water.
  function wall(side,depth,profile,colour) {
    const map = x => side > 0 ? x : 1-x;
    const edge = [], shade = [];
    for (let i=1;i<profile.length;i++) {
      const [a,b]=profile[i-1], [c,d]=profile[i];
      const n=Math.min(7,1+Math.floor(Math.hypot(c-a,d-b)/.033));
      for(let j=0;j<n;j++) {
        const f=j/n;
        edge.push([a+(c-a)*f+(j ? .016*(random()-.5) : 0),b+(d-b)*f]);
        shade.push(.72+.27*random());
      }
    }
    edge.push(profile[profile.length-1]); shade.push(.84);
    let prev;
    for(let i=0;i<edge.length;i++) {
      const [x,y]=edge[i];
      const last=edge[Math.max(i-1,0)],next=edge[Math.min(i+1,edge.length-1)];
      const facing=Math.max(0,next[0]-last[0])/(.022+last[1]-next[1]);
      const l=shade[i]+Math.min(.38,facing*.36);
      const rim=.006+.014*random()+Math.min(.017,facing*.025);
      const ledge=vertex(map(x),y,depth,rgb(colour,1.14*l),.94);
      const bevel=vertex(map(x-rim),y,depth,rgb(colour,.77*l),.97);
      const face=vertex(map(x-rim-.03-.08*random()),y,depth,rgb(colour,.45*shade[i]),.96);
      const foot=vertex(map(-.16),y,depth,rgb(colour,.21),1);
      if(prev) {
        quad(prev[0],ledge,bevel,prev[1]);
        quad(prev[1],bevel,face,prev[2]);
        quad(prev[2],face,foot,prev[3]);
      }
      prev=[ledge,bevel,face,foot];
    }
    // Continue the four existing columns from their last shared vertices.
    // This deterministic rock profile leaves the opening's RNG untouched.
    deep=true;
    const [baseX,baseY]=edge[edge.length-1];
    const near=depth<2, mid=depth<10;
    const length=near?5.1:mid?2.5:1.55;
    const phase=depth*1.23+side*2.1;
    let priorX=baseX;
    for(let i=1;i<=Math.ceil(length/.058);i++){
      const d=.058*i, y=baseY-d;
      const rough=.040*Math.sin(8*d+phase)+.017*Math.sin(21*d+2*phase)
                 +.008*Math.cos(37*d+phase);
      const shoulder=(near ? .136 : mid ? .242 : .346)+.071*Math.cos(3.9*d+phase)+rough;
      const x=baseX+(shoulder-baseX)*smooth(0,.46,d);
      const light=(.81+.13*Math.sin(12*d+phase)+Math.min(.24,4*Math.max(0,x-priorX)))
                 *(1-.21*smooth(.5,3,d));
      const rim=.015+.009*Math.cos(9*d+phase);
      const ledge=vertex(map(x),y,depth,rgb(colour,1.14*light),.94);
      const bevel=vertex(map(x-rim),y,depth,rgb(colour,.77*light),.97);
      const face=vertex(map(x-rim-.068-.022*Math.sin(15*d)),y,depth,rgb(colour,.45*light),.96);
      const foot=vertex(map(-.16),y,depth,rgb(colour,.21),1);
      quad(prev[0],ledge,bevel,prev[1]);
      quad(prev[1],bevel,face,prev[2]);
      quad(prev[2],face,foot,prev[3]);
      prev=[ledge,bevel,face,foot];
      priorX=x;
    }
    deep=false;
  }
  wall(1,14,[[-.12,.93],[.032,.81],[.055,.738],[.104,.716],[.132,.65],
    [.114,.622],[.17,.57],[.178,.477],[.204,.452],[.232,.364],[.222,.231],
    [.285,.186],[.301,.121],[.335,.099],[.366,.01],[.431,-.028],[.465,-.8]], [7,21,30]);
  wall(-1,12,[[-.14,.98],[.064,.834],[.089,.779],[.15,.744],[.163,.674],
    [.213,.641],[.192,.524],[.16,.492],[.168,.387],[.196,.37],[.205,.298],
    [.298,.215],[.316,.139],[.353,.094],[.42,.056],[.453,-.8]], [7,17,28]);
  wall(1,6, [[-.1,.716],[.061,.589],[.096,.561],[.107,.457],[.079,.411],
    [.12,.344],[.134,.223],[.224,.181],[.242,.097],[.253,.052],[.333,.018],
    [.344,-.115],[.323,-.171],[.343,-.201],[.392,-.27],[.37,-.95]], [5,14,21]);
  wall(-1,5.6,[[-.12,.73],[.025,.659],[.054,.552],[.042,.443],[.084,.41],
    [.108,.329],[.151,.278],[.168,.148],[.241,.076],[.242,-.023],[.294,-.086],
    [.268,-.137],[.293,-.217],[.372,-.253],[.393,-.95]], [6,13,23]);

  // A soft central vein fades along the width of each blade. The geometry
  // includes its own faint halo, avoiding a full-screen glow pass.
  function strand(x,y,depth,height,reach,bow,phase,colour,weight,power,steps,leaf,attach=0,filament=0) {
    let prev;
    for(let i=0;i<=steps;i++) {
      const u=i/steps, s=Math.sin(Math.PI*u);
      const part=filament*u*(.011+.006*Math.sin(5.7*u+phase));
      const mid=x+reach*u+bow*s*(leaf ? 1 : Math.sin(5*u+phase))+part;
      const cy=y+height*u;
      // The wide skirt of the strip is only the light falloff. The core
      // gets antialiased independently in the fragment shader.
      const w=weight*(leaf ? .49+.51*s : .64+.36*(1-u*u*u));
      const station=leaf ? attach+.22*u:u;
      const flow=[phase+.17*filament*u, .018*station*station,station];
      const stem=(.55+.45*s)*smooth(0,.215,u);
      const a=power*(leaf ? s**.82 : stem)*(1-.98*u**8);
      const left=vertex(mid-w,cy,depth,colour,a,2,-1,u,flow);
      const right=vertex(mid+w,cy,depth,colour,a,2,1,u,flow);
      if(i)quad(prev,prev+1,right,left);
      prev=left;
    }
  }
  function kelp(side,x,y,depth,height,n,offset) {
    for(let i=0;i<n;i++) {
      const h=height*(.5+random()*.5),phase=6.28*random();
      const reach=side*((i+.4)/n-.32)*.14;
      const bow=side*(.012+.023*random());
      const colour=palette[(i+offset)%palette.length];
      const power=(.79+.34*random())*(1.09-.14*depth);
      const start=(side>0?x:1-x)+.015*(random()-.5);
      // Two or three tapered fibres share a root and separate gradually.
      // Each inherits the same current without a bright central shaft.
      strand(start,y,depth,h,reach,bow,phase,colour,.011,.59*power,32,false);
      strand(start,y,depth,h*(.93+.024*Math.cos(phase)),reach,bow,phase,
        colour,.009,.40*power,28,false,0,i%2?-1:1);
      if(i%3===0)strand(start,y,depth,h*.82,reach,bow,phase,colour,
        .009,.28*power,24,false,0,i%2?1:-1);
      // Short, alternating fronds spring from a few of the taller stems.
      if(i%3)continue;
      for(let j=1;j<=5;j++) {
        const u=.115+j*.117;
        const dx=reach*u+bow*Math.sin(Math.PI*u)*Math.sin(5*u+phase);
        const sign=(j%2?1:-1)*side;
        strand(start+dx,y+h*u,depth,h*(.15+.16*random()),sign*.021+.17*reach,
          sign*(.008+random()*.012),phase,j%3===2 ? palette[(i+offset+1)%palette.length] : colour,.009,.36*power,14,true,u);
      }
    }
  }
  kelp(1,.029,.092,2.75,.279,6,0);
  kelp(1,.102,-.044,1.86,.238,4,2);
  kelp(-1,.032,.037,2.20,.325,7,1);
  kelp(-1,.115,-.055,1.55,.229,5,4);
  wall(1,1.09,[[-.13,.336],[-.003,.161],[.035,.104],[.071,.074],[.13,.01],
    [.153,-.028],[.212,-.05],[.23,-.132],[.182,-.21],[.183,-.343],
    [.116,-.45],[.209,-.533],[.31,-.619],[.346,-.96]], [3,10,17]);
  wall(-1,1,[[-.09,.338],[.02,.084],[.06,.05],[.119,.001],[.185,-.042],
    [.221,-.11],[.169,-.18],[.138,-.302],[.178,-.348],[.241,-.404],
    [.192,-.56],[.254,-.614],[.327,-.745],[.366,-.97]], [4,9,18]);

  // Foreground plants in the lower ravine are revealed during the dive.
  kelp(1,.064,-.478,1.05,.511,6,3);
  kelp(-1,.084,-.496,.98,.472,6,0);
  kelp(1,.034,-.635,.85,.35,5,2);
  kelp(-1,.12,-.690,.91,.34,4,4);
  // Small, irregularly spaced bubble chains. Quads are expanded in the
  // vertex shader to preserve round silhouettes on portrait and wide screens.
  let bead=0;
  for(const [x,y,count] of [[.056,.30,4],[.814,.192,3],[.937,.50,3],
                            [.24,-.28,5],[.77,-.53,4],[.104,.69,2]]) {
    let h=y;
    for(let i=0;i<count;i++) {
      const first=p.length/3, r=.0035+.005*random();
      const depth=2+random()*4, cx=x+.058*(random()-.5);
      const flow=[random()*6.28, .012+.01*random(), r*(2.98-.235*depth)];
      const power=(1.13+.22*random())*(1.09-.083*depth);
      const hue=palette[bead++%palette.length];
      for(const sx of [-1,1])for(const sy of [-1,1])
        vertex(cx,h,depth,hue,power,3,sx,sy,flow);
      quad(first,first+1,first+3,first+2);
      h+=.016+.065*random();
    }
  }

  // Sparse, offset clusters on narrow ledges. Vary the depth as well as
  // the height so the plants slide past one another through the plunge.
  deep=true;
  for(const [side,x,y,depth,height,n] of [
    [ 1,.081,-1.03,1.78,.43,4], [-1,.119,-1.23,1.14,.61,5],
    [ 1,.034,-1.59,.84,.51,4],  [-1,.062,-1.73,2.71,.39,3],
    [ 1,.125,-2.04,2.23,.55,3], [-1,.074,-2.21,.72,.66,4],
    [ 1,.058,-2.74,.95,.63,4],  [-1,.131,-2.95,1.6,.40,3],
    [ 1,.095,-3.31,1.22,.49,3], [-1,.095,-3.57,.86,.57,4],
    [ 1,.041,-4.05,.73,.67,3],  [-1,.122,-4.47,.8,.56,3],
    [ 1,.11,-4.98,.85,.53,3]
  ]) {
    const offset=Math.floor(random()*palette.length);
    for(let i=0;i<n;i++) {
      const colour=palette[(i+offset)%palette.length];
      const h=height*(.62+.38*random()), phase=6.28*random();
      const start=(side>0?x:1-x)+.025*(random()-.5);
      const reach=side*((i+.5)/n-.42)*.142, bow=side*(.014+.024*random());
      const power=(.44+.15*random())*(1-.26*smooth(1.1,3.6,-y));
      strand(start,y,depth,h,reach,bow,phase,colour,.011,power,21,false);
      if(!(i%2))strand(start,y,depth,h*.88,reach,bow,phase,colour,.009,.59*power,18,false,0,i===0?1:-1);
    }
  }
  for(const [x,y,depth,count] of [[.174,-1.07,3.1,3],[.81,-1.39,2.5,4],
                                  [.094,-1.86,1.6,3],[.72,-2.43,2.1,2],
                                  [.20,-3.14,1.1,3],[.89,-3.78,.94,3]]) {
    let h=y;
    for(let i=0;i<count;i++){
      const first=p.length/3,cx=x+.052*(random()-.5);
      const flow=[random()*6.28,.013+.006*random(),.007+.009*random()];
      const hue=palette[bead++%palette.length];
      for(const sx of [-1,1])for(const sy of [-1,1])
        vertex(cx,h,depth,hue,.89,3,sx,sy,flow);
      quad(first,first+1,first+3,first+2);
      h+=.023+.054*random();
    }
  }

  // Do not submit the trailing bell geometry until the camera reaches the floor.
  const canyonCount=indices.length;
  addJellies(vertex,quad);
  const geometry=new T.BufferGeometry();
  for(const [key,data,size] of [['position',p,3],['ink',ink,4],['detail',detail,3],['wind',wind,3]])
    geometry.setAttribute(key,new T.Float32BufferAttribute(data,size));
  const originalCount=opening.length, diveCount=indices.length;
  geometry.setIndex(opening.concat(indices));
  const uniforms={
    clockSec:{value:0}, opacityWater:{value:0}, aspect:{value:1},
    parallax:{value:new T.Vector3()},
    lettering:{value:lettering},letterHeight:{value:lettering.image.height/lettering.image.width}
  };
  const material=new T.ShaderMaterial({
    uniforms, transparent:true, side:T.DoubleSide, depthWrite:false, depthTest:false,
    vertexShader:`
      attribute vec4 ink;
      attribute vec3 detail;
      attribute vec3 wind;
      uniform vec3 parallax;
      uniform float aspect,clockSec,letterHeight;
      varying vec3 vDetail;
      varying vec4 vInk;
      varying vec2 screen;
      varying float shimmer;
      void main(){
        vec2 xy=position.xy;
        if(detail.x>.5)xy+=parallax.xy/(parallax.z+position.z);
        shimmer=0.;
        if(detail.x>4.5){
          ${jellyVertex}
        }else if(detail.x>3.5){
          float width=.85*min(mix(.79,.56,smoothstep(.56,1.28,aspect)),.84/aspect);
          vec2 span=width*vec2(1.,aspect*letterHeight)*22./(parallax.z+position.z);
          xy+=(detail.yz-.5)*span;
          // Rise from below the ribbon as the three lights break away.
          float rise=clamp(clockSec+1.,0.,3.);
          xy.y+=rise*(.047+.023*rise)-.245*(1.-smoothstep(-1.08,.25,clockSec));
        }else if(detail.x>2.5){
          xy+=detail.yz*wind.z*1.86*min(vec2(1.,aspect),vec2(1./aspect,1.));
          xy+=vec2(.014*sin(wind.x+clockSec*.78),clockSec*wind.y);
          shimmer=wind.x+1.18*clockSec;
        }else if(detail.x>1.5){
          // The bases stay fixed. Each leaflet inherits exactly the flow
          // of its attachment before picking up its own tip motion.
          float wave=clockSec*.87+wind.x-2.8*wind.z;
          xy.x+=wind.y*(.83*sin(wave)+.38*sin(1.57*wave+1.74*wind.x));
          xy.y+=.16*wind.y*cos(wave);
          shimmer=.5+.5*cos(7.2*wind.z+wind.x-1.52*clockSec);
        }
        screen=xy;
        vInk=ink;
        vDetail=detail;
        gl_Position=vec4(xy*2.-1.,.999,1.);
      }
    `,
    fragmentShader:`
      varying vec3 vDetail;
      varying vec4 vInk;
      varying vec2 screen;
      varying float shimmer;
      uniform float opacityWater;
      uniform sampler2D lettering;
      void main(){
        float a=vInk.a*opacityWater;
        vec3 c=vInk.rgb;
        if(vDetail.x<.5){
          float x=abs(screen.x-.5)*2.;
          float pool=.42*screen.y*screen.y+.48*x*x;
          c=mix(vec3(1.,4.,9.)/255.,c,pool);
        }else if(vDetail.x>4.5){
          ${jellyFragment}
        }else if(vDetail.x>3.5){
          vec4 ink=texture2D(lettering,vDetail.yz);
          c=ink.rgb;
          a=ink.a*(1.-smoothstep(.94,1.,screen.y));
        }else if(vDetail.x>2.5){
          // An air bubble is a pair of moving arcs and a reflected glint.
          // The middle stays optically clear. No sprite or bloom buffer.
          vec2 uv=1.86*vDetail.yz;
          float r=length(uv);
          vec2 radial=uv/max(.001,r);
          float px=clamp(length(vec2(dFdx(r),dFdy(r))),.015,.8);
          float d=abs(r-1.);
          float w=.014+.139*px;
          float rim=smoothstep(-.60*px,.60*px,d+w)-smoothstep(-.60*px,.60*px,d-w);
          vec2 light=normalize(vec2(-.67+.32*sin(shimmer),.74+.21*cos(shimmer)));
          float wave=dot(radial,light);
          float glint=pow(max(0.,wave),28.);
          float reflectArc=pow(max(0.,-wave),7.);
          float edge=.36*smoothstep(.12,.94,wave)+.23*smoothstep(.37,.95,-wave)+.19*glint;
          vec3 cyan=vec3(82.,234.,255.)/255.;
          vec3 pink=vec3(255.,159.,226.)/255.;
          vec3 violet=vec3(172.,133.,255.)/255.;
          vec3 hue=mix(cyan,pink,.5+.5*sin(.71*shimmer+2.2*radial.x));
          c=mix(c,hue,.18+.68*reflectArc);
          c=mix(c,violet,.48*(1.-abs(wave)));
          c=mix(c,vec3(.91,.99,1.),.36*glint);
          float glow=.045*exp(-12.*d);
          a*=edge*(rim+glow);
        }else if(vDetail.x>1.5){
          float d=abs(vDetail.y);
          float px=clamp(length(vec2(dFdx(vDetail.y),dFdy(vDetail.y))),.012,.58);
          float w=.015+.153*px;
          float line=smoothstep(-.59*px,.59*px,d+w)-smoothstep(-.59*px,.59*px,d-w);
          float glow=(.074*exp(-10.*d)+.022*exp(-4.*d))*(1.-smoothstep(.55,1.,d));
          float crest=shimmer*shimmer;
          c=mix(c,vec3(.86,.97,1.),.135*crest*crest);
          a*=(line+glow)*(.79+.26*crest+.13*crest*crest);
        }
        gl_FragColor=vec4(c,a);
      }
    `
  });
  material.forceSinglePass=true;
  const backdrop=new T.Mesh(geometry,material);
  backdrop.frustumCulled=false;
  backdrop.renderOrder=-100;
  scene.add(backdrop);

  function smooth(a,b,x) {
    const f=Math.min(1,Math.max(0,(x-a)/(b-a)));
    return f*f*(3-2*f);
  }
  return function water(t,camera,enabled,cue=t,flight) {
    const opacity=enabled ? smooth(-.75,0,cue)*(1-smooth(14.86,16.34,cue)) : 0;
    uniforms.opacityWater.value=opacity;
    backdrop.visible=enabled&&(cue<0||opacity>0);
    if(!backdrop.visible)return;
    // Only the lettering is visible before the water fades in.
    if(cue<0&&!opacity)geometry.setDrawRange(labelStart,6);
    else if(cue<=6.50)geometry.setDrawRange(0,originalCount);
    else geometry.setDrawRange(originalCount,cue<13.8?canyonCount:diveCount);
    const a=camera.aspect;
    const f=.5/Math.max(.43,Math.tan(camera.fov*Math.PI/360));
    // Negative camera displacement moves the water up. Each depth plane
    // receives a distinct projected offset, with only a little lateral drift.
    uniforms.parallax.value.set(-.031*camera.position.x*f/a,-camera.position.y*f+descent(flight).travel*4.8,camera.position.z);
    uniforms.aspect.value=a;
    uniforms.clockSec.value=t;
  };
}
