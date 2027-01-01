DesignAssets.define('packaging',async (images) => {
  'use strict';
  const T = DesignAssets.get('three');
  const section=document.getElementById('packaging');
  const $=selector=>section.querySelector(selector);
  const canvas = $('#view');
  function fallback(){
    section.classList.add('fallback');
    const poster=$('#poster');
    if(!poster.querySelector('img')){
      const sheetImage=images[0];
      sheetImage.alt='Плоская развёртка упаковки';
      poster.prepend(sheetImage);
    }
    poster.hidden=false;
    canvas.hidden=true;
  }
  let renderer;
  try { renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true}); }
  catch {
    fallback();
    DesignMotion.clock(section,()=>false);
    return;
  }
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(35, 1, 5, 4000);
  camera.position.z = 1320;
  const model = new T.Group();
  const sheet = new T.Group();
  const skeleton = new T.Group();
  scene.add(model);
  model.add(sheet, skeleton);
  const PI = Math.PI;
  const clamp = (x,l=0,h=1) => Math.min(h,Math.max(l,x));
  const ease = (x,a,b) => { const t=clamp((x-a)/(b-a)); return t*t*(3-2*t); };
  const vector = (x,y,z) => new T.Vector3(x,y,z);
  const {W,H,D,R,uv,flatHeight,units,entry}=DesignAssets.get('plate');
  const zTop=D/2;
  const [print,reverse]=images.map(image=>{
    const tex=new T.Texture(image);
    tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    tex.needsUpdate=true;
    return tex;
  });
  const highlight = {value:0};
  const studio={value:0};
  function paper(map,amount={value:1},castEdge={value:-1000}) {
    return new T.ShaderMaterial({
      side:T.DoubleSide,
      uniforms:{art:{value:map},sweep:highlight,coverage:amount,studio,castEdge},
      vertexShader:`
        varying vec2 st;
        varying vec3 N, V;
        varying float across,reach;
        void main() {
          vec4 p = modelViewMatrix * vec4(position,1.);
          N = normalize(normalMatrix * normal);
          V = -p.xyz;
          st = uv;across=position.x;reach=-position.z;
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader:`
        uniform sampler2D art;
        uniform float sweep,coverage,studio,castEdge;
        varying vec2 st;
        varying vec3 N, V;
        varying float across,reach;
        void main(){
          vec3 c = texture2D(art,st).rgb;
          if(!gl_FrontFacing) c = vec3(.92,.896,.85);
          vec3 n = normalize(N) * (gl_FrontFacing ? 1. : -1.);
          vec3 eye = normalize(V);
          vec3 sun = normalize(vec3(-.34,.57,.83));
          float diff = max(0.,dot(n,sun));
          float sheen = pow(max(dot(n,normalize(sun+eye)),0.),26.);
          float edge = pow(1.-max(0.,dot(eye,n)),4.);
          float gold = smoothstep(.09,.28,c.r-c.b)*smoothstep(.32,.73,c.r)*
                       smoothstep(.045,.17,c.g-c.b)*(1.-smoothstep(.40,.47,st.x));
          float strip = exp(-pow(abs(st.x+.16*st.y-sweep)*15.,2.));
          vec3 light = vec3(.58,.60,.63) + vec3(.415,.395,.365)*diff;
          light += vec3(.14,.105,.075)*max(0.,n.x)*max(0.,n.x);
          light *= .975+.025*st.y;
          vec3 ink = c*light + .023*sheen + edge*.055;
          ink += vec3(1.,.81,.5)*gold*strip*.61;
          ink+=studio*c*(.08+.065*st.y)*smoothstep(.44,.8,n.z);
          if(castEdge>-900.){
            // Contact on a newly exposed cover, narrow creases on the two
            // folded edges. Keep the entire top under the same studio light.
            float front=smoothstep(.52,.78,n.z);
            float contact=exp(-max(across-castEdge+19.,0.)*.044);
            float joint=exp(-max(reach-1.3,0.)*.47);
            float covered=smoothstep(-4.,0.,castEdge-across);
            ink*=mix(.99-(.07+.25*covered)*joint,.963-.34*contact,front);
          }
          gl_FragColor=vec4(ink,coverage);
        }`
    });
  }
  const surface = paper(print);
  surface.transparent=true;
  surface.forceSinglePass=true;
  const lid = new T.PlaneGeometry(W-2*R,H-2*R);
  for(let i=0;i<4;i++) lid.attributes.uv.setXY(i,...uv(lid.attributes.position.getX(i),lid.attributes.position.getY(i)));
  sheet.add(new T.Mesh(lid,surface));
  const base = new T.Mesh(new T.PlaneGeometry(W,H),paper(reverse));
  base.rotation.y=PI;
  base.position.z=-zTop;
  model.add(base);

  // Arc length s is measured on the flat artwork. A cylindrical bend
  // consumes R*angle millimetres, the remaining card leaves tangentially.
  function flap(nx,ny) {
    const root=(nx ? W : H)/2-R;
    const half=(ny ? W : H)/2;
    const lengths=Array.from({length:17},(_,i)=>R*PI*.5*i/16).concat(D+R);
    const pos=new T.BufferAttribute(new Float32Array(lengths.length*6),3);
    const normal=new T.BufferAttribute(new Float32Array(lengths.length*6),3);
    const tex=[],indices=[];
    for(const [i,s] of lengths.entries()) {
      const span=half-Math.max(0,R-s);
      for(const u of [-span,span]) tex.push(...uv(nx*(root+s)+ny*u,ny*(root+s)-nx*u));
      const k=i*2;
      if(i) indices.push(k-2,k-1,k,k,k-1,k+1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',pos);
    g.setAttribute('normal',normal);
    g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
    g.setIndex(indices);
    const part=new T.Mesh(g,surface);
    part.frustumCulled=false;
    sheet.add(part);
    let previous;
    return angle=>{
      if(previous===angle) return;
      previous=angle;
      lengths.forEach((s,i)=>{
        const a=Math.min(s/R,angle), remaining=s-R*a;
        const sn=Math.sin(a), cs=Math.cos(a);
        const d=root+R*sn+remaining*cs;
        const z=R*(cs-1)-remaining*sn;
        const span=half-Math.max(0,R-s);
        for(let side=0;side<2;side++){
          const j=i*2+side, u=(side?1:-1)*span;
          pos.setXYZ(j,nx*d+ny*u,ny*d-nx*u,z);
          normal.setXYZ(j,nx*sn,ny*sn,cs);
        }
      });
      pos.needsUpdate=normal.needsUpdate=true;
    };
  }
  const hinges=[flap(0,1),flap(0,-1),flap(-1,0),flap(1,0)];
  const box=new T.BoxGeometry(W-.6,H-.6,D-.65);
  const shell=new T.Mesh(box,new T.MeshStandardMaterial({color:0x65e3ca,transparent:true,opacity:.19,depthWrite:false}));
  skeleton.add(shell);
  const key = new T.DirectionalLight(0xe2fffa,2);
  key.position.set(-.4,1,1);
  scene.add(key,new T.AmbientLight(0x92c6dd,1.2));

  function wire(geometry,color,opacity,segments=false) {
    const material=new T.LineBasicMaterial({color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false});
    const line=segments ? new T.LineSegments(geometry,material) : new T.Line(geometry,material);
    skeleton.add(line);
    return line;
  }
  const edgeGeometry=new T.EdgesGeometry(box);
  wire(edgeGeometry,0x76ffe2,.94,true);
  const rim=wire(edgeGeometry,0x4cf2cc,.55,true);
  rim.scale.set(.983,.976,.88);
  // Fine contours live inside the box, in the same coordinate system as the flaps.
  const grid=[];
  for(let i=-6;i<=6;i++){
    grid.push(vector(i*28,-H/2,-zTop),vector(i*28,H/2,-zTop));
    if(Math.abs(i)<=4) grid.push(vector(-W/2,i*28,-zTop),vector(W/2,i*28,-zTop));
  }
  wire(new T.BufferGeometry().setFromPoints(grid),0x67ffe0,.21,true);
  const contours=[];
  for(let j=0;j<66;j++){
    const arr=[];
    const f=j/65;
    for(let i=0;i<=128;i++){
      const t=i/128;
      const y=H*(.15*Math.sin(t*6.3+4*f)+.24*Math.sin(8.4*t-2.8*f));
      arr.push(vector((t-.5)*W,y,D*(f-.5)*.91));
    }
    contours.push(wire(new T.BufferGeometry().setFromPoints(arr),j%4?0x6af3d5:0x78b9ff,.46));
  }
  const nodes = new T.Points(new T.BufferGeometry().setFromPoints(
    Array.from({length:8},(_,i)=>vector((i&1?1:-1)*W/2,(i&2?1:-1)*H/2,(i&4?1:-1)*D/2))
  ),new T.PointsMaterial({size:5,color:0xa4fff0,transparent:true}));
  skeleton.add(nodes);
  const pins=[];
  for (const x of [-W/2,W/2]) for(const y of [-H/2,H/2]){
    const line=new T.Line(new T.BufferGeometry().setFromPoints([vector(0,0,0),vector(0,0,1)]),
      new T.LineDashedMaterial({dashSize:.025,gapSize:.024,color:0x87fbeb,transparent:true,opacity:.48}));
    line.computeLineDistances();
    line.position.set(x,y,zTop);
    skeleton.add(line);
    pins.push(line);
  }
  const glowMap=document.createElement('canvas');
  glowMap.width=glowMap.height=128;
  const g=glowMap.getContext('2d');
  const gradient=g.createRadialGradient(64,64,0,64,64,64);
  for(const [at,opacity] of [[0,1],[.1,.86],[.24,.27],[.51,.09],[1,0]]) gradient.addColorStop(at,'rgba(255,255,255,'+opacity+')');
  g.fillStyle=gradient;g.fillRect(0,0,128,128);
  const glowTex=new T.CanvasTexture(glowMap);
  const signals=[];
  for(const [j,i] of [[10,27],[26,79],[51,94],[58,43],[44,23]]){
    const signal=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:j===26?0xffb477:0x8effe8,
      transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    signal.position.fromBufferAttribute(contours[j].geometry.attributes.position,i);
    signal.scale.setScalar(25);
    signals.push({signal,j,i});
    skeleton.add(signal);
  }
  for(const item of skeleton.children) item.userData.alpha=item.material.opacity;
  const orbit = new T.Group();
  scene.add(orbit);
  for(const [radius,opacity] of [[289,.34],[298,.2],[244,.16]]){
    const path=Array.from({length:257},(_,i)=>vector(radius*Math.cos(i*PI/128),radius*Math.sin(i*PI/128),0));
    const ring=new T.Line(new T.BufferGeometry().setFromPoints(path),
      new T.LineDashedMaterial({color:0x67c6da,transparent:true,opacity,dashSize:radius===289?3000:2,gapSize:5,depthWrite:false}));
    ring.computeLineDistances();
    orbit.add(ring);
  }
  const plane=new T.Mesh(new T.PlaneGeometry(940,780),new T.MeshBasicMaterial({
    map:glowTex,transparent:true,depthWrite:false,color:0x156059,opacity:.47,blending:T.AdditiveBlending
  }));
  orbit.add(plane);
  orbit.rotation.x=-1.23;
  orbit.position.set(0,-107,-390);

  const cage=drafting(T,model);
  const x=W/2,y=H/2,z=D/2;
  cage.rect(-x,y,W,H,-z,0,255,0x79fddd,1.2);
  for(const sx of [-1,1])for(const sy of [-1,1]){
    const delay=sx===sy?65:126;
    cage.path([[sx*x,sy*y,-z],[sx*x,sy*y,z]],delay,delay+120,0xb7ffeb,1.15);
    cage.path([[sx*x,sy*y,z],[sx*x,sy*y,z+229]],delay+108,delay+339,0x448f87,1);
  }
  cage.rect(-x,y,W,H,z,128,389,0x84ffe5,1.2);
  for(let i=-5;i<=5;i++)cage.path([[i*30,-y,-z],[i*30,y,-z]],92+(i+5)*10,278+(i+5)*10,0x29736e,1);
  const traceCage=cage.build();
  const proof=DesignAssets.get('proof')(canvas);

  const {reduced,clock,label,action}=DesignMotion;
  const tools=$('.tools');
  const play=$('.start'), reset=$('.reset');
  const mix=(a,b,p)=>a+(b-a)*p;
  // Project the eight box corners before framing a freely rotated pose.
  // The short edge can fill more height on screen than the whole lid.
  const corners=Array.from({length:8},(_,i)=>vector(
    (i&1?1:-1)*W/2,(i&2?1:-1)*H/2,(i&4?1:-1)*(zTop+1)
  ));
  // The pen, ink, tilt and folds hand off on the same frame. Give each
  // action its own interval rather than scaling the complete animation.
  const colorAt=proof.finish,tiltAt=Math.max(2520,colorAt+310);
  const cageAt=tiltAt+402,landAt=cageAt+410,assembled=landAt+1600;
  await proof.prepareLid();
  const range=DesignAssets.get('assortment')({
    T,scene,model,sheet,base,print,reverse,proof,paper,W,H,D,R,ease,mix,corners,camera,assembled
  });
  const seal=DesignAssets.get('seal')(canvas);
  const stillAt=range.finish+seal.checked,leaveAt=range.finish+seal.leave;
  const duration=range.finish+seal.period, end=.56;
  const fromSeal=new URLSearchParams(location.search).get('from')==='seal';
  const stills=[602,colorAt,tiltAt,landAt,landAt+510,landAt+940,assembled,range.spreadAt,duration];
  let elapsed=reduced.matches?duration:0, running=!reduced.matches;
  let spinX=0,spinY=0,rotation=null,drag=null,dirtySize=true;
  let focus=0,inspect=false,change=null;
  const progress=()=>clamp((elapsed-landAt)/(assembled-landAt));
  // Time in seconds, yaw travelled in radians, angular speed in rad/s.
  // Two gentle tangents keep the back readable without a stop or reversal.
  const rear=PI-.51;
  const views=[[0,0,.85],[.70,1.66,3.04],[1.16,rear-.065,.38],
    [1.57,rear+.065,.38],[2.23,4.42,3.66],[3,2*PI,.42]];
  function orbitAngle(t){
    if(t<=0||t>=3)return 0; // exactly the original inspection pose at rest
    const i=views.findIndex(k=>k[0]>=t);
    const [a,x,v]=views[i-1],[b,y,w]=views[i];
    const span=b-a,u=(t-a)/span;
    return x+(y-x)*u*u*(3-2*u)+span*u*(1-u)*(v*(1-u)-w*u);
  }
  const invalidate=clock(section,render,(_id,throughGlass)=>{
    running=!reduced.matches;
    elapsed=running?(throughGlass?entry:fromSeal?range.spreadAt:0):duration;
    if(running&&throughGlass){
      for(const target of [$('.intro'),$('footer')]){
        target.animate([{opacity:0},{opacity:1}],{duration:425,easing:'ease-out'});
      }
    }
    focus=0;inspect=false;change=null;
    proof(0,0);
    proof.lights(0,null);
    lastLights=null;
    seal.draw(0,0,0);
    canvas.style.visibility='hidden';
    spinX=spinY=0;
    rotation=drag=null;
    sync(end*progress());
  },undefined,releaseLights);
  function field(height,cam=camera){
    cam.fov=2*Math.atan(height/2640)*180/PI;
    cam.updateProjectionMatrix();
  }
  const projection=vector(0,0,0);
  let topRoom=.42,bottomRoom=.35;
  function inspectionField(){
    model.updateMatrix();
    let required=0;
    for(const corner of corners){
      const {x,y,z}=projection.copy(corner).applyMatrix4(model.matrix);
      const scale=camera.position.z/(camera.position.z-z);
      required=Math.max(required,scale*Math.max(y/topRoom,-y/bottomRoom,Math.abs(x)/(.45*camera.aspect)));
    }
    return required;
  }
  function packagePose(p){
    const land=ease(p,0,.18);
    const fold=ease(p,.19,.41);
    const turning=clamp((p-.39)/(end-.39));
    const turn=ease(turning,0,1);
    const turnYaw=turn-.58*turning**2*(1-turning);
    const lift=(1-land)*229;
    const fade=1-ease(p,.27,.41);
    sheet.position.z=zTop+lift;
    hinges.forEach((bend,i)=>bend(ease(p,.175+i*.017,.338+i*.022)*PI/2));
    const tilt=ease(elapsed,tiltAt,tiltAt+710);
    const ms=elapsed-cageAt;
    traceCage(ms,1-ease(ms,413,540));
    // The fully painted proof covers the opaque sheet until the lighting
    // takes over. Fading both layers would let the dark background bleed in.
    sheet.visible=elapsed>=tiltAt-88;
    orbit.visible=ms>70;
    for(const ring of orbit.children.slice(0,-1))ring.geometry.setDrawRange(0,Math.floor(257*ease(ms,70,540)));
    plane.material.opacity=.47*ease(ms,190,545);
    skeleton.visible=fade>.001 && ms>210;
    for(const item of skeleton.children){
      const delay=item.isLineSegments||item===nodes||item===shell?382:210;
      item.material.opacity=fade*item.userData.alpha*ease(ms,delay,delay+150);
    }
    contours.forEach(({geometry},j)=>{
      const start=213+1.76*j;
      geometry.setDrawRange(0,Math.floor(129*ease(ms,start,start+244)));
    });
    for(const pin of pins)pin.scale.z=lift;
    for(const {signal,j,i} of signals){
      const count=contours[j].geometry.drawRange.count;
      signal.visible=count>2;
      signal.position.fromBufferAttribute(contours[j].geometry.attributes.position,Math.max(0,Math.min(count-1,i+Math.round(92*p))));
    }
    base.visible=p>.32;
    highlight.value=-.3+1.8*ease(p,.33,.575);
    const extra=ease(p,.41,.51);
    const tour=(elapsed-assembled)/1000;
    // In ZXY order the last Y rotation is about the upright edge of the box.
    const yaw=orbitAngle(tour);
    model.rotation.set(-.86*tilt+land*.12+turn*.29+extra*spinX,
      -.34*tilt+.54*land-.71*turnYaw+extra*spinY-yaw,-.38*tilt+.27*land-.01*turn,'ZXY');
    model.position.set(0,-lift*.42*tilt+turn*9,0);
    return {land,fold,tilt,tour};
  }

  // The same three lights live on the flat proof, on the camera-projected
  // axes, on the printing row and finally on the check mark.
  const handles=[[1,0,0],[0,1,0],[0,0,1]];
  let lastLights,lastSize;
  // Sample the visible pose, including a paused or manually skipped frame.
  // The receiving scene can now continue from the same pixels on any aspect.
  function releaseLights(){
    if(!lastLights)return null;
    const {left,top}=canvas.getBoundingClientRect();
    const points=lastLights.map(({x,y,alpha})=>({
      x:(left+x)/innerWidth,y:(top+y)/innerHeight,alpha
    }));
    proof.lights(0,null);
    return {points,size:lastSize};
  }
  function illuminate(departure,depth){
    const ms=elapsed-range.finish;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const scale=clamp(Math.min(w,h)/560,.69,1.18);
    const size=mix(scale,clamp(seal.size/141,.47,.84),ease(ms,-260,50));
    if(departure||section.dataset.lift==='press')return;
    if(reduced.matches||focus>.3||depth>.2||elapsed<310){
      lastLights=null;
      return proof.lights(elapsed,null);
    }
    const project=v=>{
      v.project(camera);
      return {x:w*(.5+v.x*.5),y:h*(.5-v.y*.5)};
    };
    const join=(a,b,u,arch=0)=>({x:mix(a.x,b.x,u),
      y:mix(a.y,b.y,u)-4*u*(1-u)*arch,alpha:mix(a.alpha??1,b.alpha??1,u)});
    const drawing=elapsed<landAt?proof.points(elapsed):null;
    if(elapsed<colorAt){
      lastLights=drawing;
    }else if(ms>=0){
      lastLights=handles.map((_,i)=>seal.point(i,ms));
    }else{
      const cam=model.worldToLocal(camera.position.clone());
      lastLights=handles.map(([ax,ay,az],i)=>{
        const pin=project(model.localToWorld(vector(ax*W/2,ay*H/2,az*zTop)));
        const reach=42+13*Math.sin(i*2+elapsed*.006);
        const tip=project(model.localToWorld(vector(ax*(W/2+reach),ay*(H/2+reach),az*(zTop+reach*2.5))));
        const front=cam.x*ax+cam.y*ay+cam.z*az;
        const attach=ease(elapsed,colorAt,landAt);
        const print=ease(elapsed,range.start,range.dropAt);
        let p=tip;
        if(drawing){
          p=join(drawing[i],tip,attach,h*(i===1?.05:i===2?-.17:.16));
          p.x+=Math.sin(Math.PI*attach)*w*[.06,-.15,-.07][i];
        }
        // Keep the far handle visible like a modelling gizmo, with a dimmer core.
        p.alpha=1-.48*ease(elapsed,landAt+530,assembled)*(1-ease(front,-340,120));
        if(attach>.85&&print<.08)p.pin=pin;
        if(print)p=join(p,project(range.scan(elapsed,i)),print,h*.06);
        if(ms>-494)p=join(p,seal.point(i,0),ease(ms,-494,0),h*.038);
        return p;
      });
    }
    if(lastLights){
      const fade=(1-ease(focus,0,.3))*(1-ease(depth,0,.2));
      for(const p of lastLights)p.alpha=(p.alpha??1)*fade;
    }
    lastSize=size;
    proof.lights(elapsed,lastLights,size);
  }
  function render(dt,depth,_snapshot,departure){
    const advancing=running;
    const before=elapsed;
    if(running){
      elapsed=Math.min(duration,elapsed+dt);
      running=elapsed<duration;
    }
    // Composite the box layer with the strokes until the glint is over.
    // Parking WebGL earlier can defer the first SVG frames in Chromium.
    // During the horizontal exit only the charges move within this layer.
    // Leave the finished row on the compositor instead of drawing it again.
    const sliding=departure>0&&before>=stillAt&&!focus&&!change&&!rotation;
    if(dirtySize||!sliding&&(before<stillAt||!advancing||section.inert||change||rotation||focus)){
      if(dirtySize)resize();
      drawBoxes(dt,depth);
    }
    seal.draw(elapsed-range.finish,focus,section.inert?depth:0,departure);
    illuminate(departure,depth);
    sync(end*progress());
    if(advancing&&before<stillAt&&elapsed>=stillAt)DesignMotion.prepareHandoff(section);
    // Leave the last quarter of the three orbits to the moving page.
    // Manual inspection and reduced motion still get a complete mark.
    if(advancing&&before<leaveAt&&elapsed>=leaveAt)DesignMotion.finished(section);
    return running || !!rotation || !!change;
  }
  function drawBoxes(dt,depth){
    if(change){
      change.time+=dt;
      const k=ease(change.time,0,change.ms);
      focus=mix(change.from,inspect?1:0,k);
      if(k===1){
        change=null;
        if(!inspect){spinX=spinY=0;rotation=drag=null}
      }
    }
    if(rotation){
      rotation.time+=dt;
      const f=ease(rotation.time,0,rotation.ms);
      spinX=mix(rotation.x,rotation.toX,f);
      spinY=mix(rotation.y,rotation.toY,f);
      if(f>=1)settle();
    }
    const p=end*progress();
    const {land,fold,tilt,tour}=packagePose(p);
    if(!section.inert)depth=0;
    const mobile=camera.aspect<1;
    const inspection=ease(p,.48,.535);
    const focusFit=Math.abs(Math.sin(spinX))*42+Math.abs(Math.sin(spinY))*42;
    let height=Math.max(470-91*fold+116*(1-land)+inspection*(49+focusFit),
      (710-130*fold-inspection*(mobile?67:0))/camera.aspect);
    if(tour>0&&elapsed<range.start){
      // Reserve room for the whole sweep once instead of chasing the
      // nearest corner twice per turn. Keep the original framing at rest.
      const room=Math.max(233/topRoom,182/bottomRoom,215/(.45*camera.aspect));
      const pull=ease(tour,0,.40)*(1-ease(tour,2.44,3));
      height+=Math.max(0,room-height)*pull;
    }
    if(p>.45)height+=Math.max(0,inspectionField()-height)*ease(p,.45,.515);
    const distance=1-(zTop+229)/1320;
    const flatH=flatHeight(camera.aspect);
    height=mix(flatH/distance,height,tilt);
    if(tilt>0&&p<.41){
      // At intermediate inclinations the nearest two flap tips can project
      // beyond both end poses. Measure the live bends before framing.
      model.updateMatrix();
      for(const flap of sheet.children.slice(1)){
        const positions=flap.geometry.attributes.position;
        for(const index of [0,1,positions.count-2,positions.count-1]){
          projection.fromBufferAttribute(positions,index);
          projection.z+=sheet.position.z;
          const q=projection.applyMatrix4(model.matrix);
          const safe=Math.max(Math.abs(q.y)/.435,Math.abs(q.x)/(.46*camera.aspect));
          height=Math.max(height,safe/(1-q.z/1320));
        }
      }
    }
    height=range.pose(elapsed,focus,height,depth);
    field(height);
    proof(elapsed,1-ease(elapsed,tiltAt-88,tiltAt),units(flatH)*camera.aspect,units(flatH),depth);
    const retreat=ease(elapsed,range.start,range.start+510)*(1-ease(focus,.48,1));
    orbit.visible=orbit.visible&&retreat<1;
    orbit.scale.setScalar((1-.135*fold)*(1-retreat));
    orbit.position.y=-129+fold*30;
    // Move the physical object away from the eye, preserving parallax.
    camera.position.z=1320+depth*1640;
    model.position.x-=310*depth;
    if(elapsed<=range.start||inspect)model.rotation.y+=.36*depth;
    // An untouched WebGL buffer can be opaque until its first render.
    // Keep the transparent drafting plane above the studio background.
    canvas.style.visibility=sheet.visible?'':'hidden';
    if(sheet.visible)renderer.render(scene,camera);
  }
  function resize(force=false){
    dirtySize=true;
    if(section.inert&&force!==true)return;
    dirtySize=false;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(3900000/(w*h))));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    const inset=document.querySelector('main > header').getBoundingClientRect().bottom-canvas.getBoundingClientRect().top;
    topRoom=Math.max(.24,.5-Math.max(14,inset+16)/h);
    const stacked=getComputedStyle($('.studio')).position==='relative';
    const bottom=matchMedia('(max-height:550px) and (orientation:landscape)').matches ? .02 :
      stacked ? .04 : .067;
    bottomRoom=Math.max(.21,.5-bottom-54/h);
    const corner=range.fit(camera.aspect,topRoom,bottomRoom);
    const safe=stacked?0:inset;
    seal.place(w,h,corner,safe+5);
    invalidate();
  }

  function detail(){
    const back=Math.cos((rotation?.toY??spinY)-.51)*Math.cos((rotation?.toX??spinX)-.45)<0;
    label($('#detail'),back?'Лицевая сторона':'Показать оборот');
    return back;
  }
  function sync(p){
    const done=elapsed>=duration;
    const ready=elapsed>=range.finish;
    const step=ready?(inspect?'Осмотр':'Ассортимент'):elapsed<602?'Развёртка':elapsed<colorAt?'Рисунок':
      elapsed<tiltAt?'Цвет':elapsed<cageAt?'Наклон':elapsed<landAt?'Каркас':
      p<.175?'На крышке':p<.39?'Сгибы':elapsed<assembled?'Поворот':
      elapsed<range.start?(elapsed>=assembled+1010&&elapsed<assembled+1720?'Оборот':'Обзор 360°'):
      elapsed<range.dropAt?'Установка':elapsed<range.spreadAt?'Серия':'Расстановка';
    label($('#step'),step);
    const next=reduced.matches?(done?'К развёртке':'Следующий этап'):
      done?'Повторить сборку':running?'Пауза':'Продолжить';
    action(section,next,running);
    label($('#focus'),inspect?'Весь ряд':'Крупнее');
    tools.hidden=!ready;
    canvas.classList.toggle('interactive',ready);
    canvas.tabIndex=ready?0:-1;
    reset.title=inspect?'Вернуться к ассортименту':reduced.matches?'К развёртке':'Повторить сборку';
    reset.setAttribute('aria-label',reset.title);
    if(ready){
      if(inspect)detail();
      else label($('#detail'),'Показать оборот');
    }
  }
  function examine(value){
    DesignMotion.inspect();
    if(inspect===value)return;
    inspect=value;
    change={from:focus,time:0,ms:reduced.matches?1:540};
    if(reduced.matches)change.time=1;
    if(!value)rotation=drag=null;
    invalidate();
  }
  $('#focus').onclick=()=>examine(!inspect);
  function center(){
    focus=0;inspect=false;change=null;
    spinX=spinY=0;
    drag=rotation=null;
    invalidate();
  }
  function seek(n,auto=false){
    if(!auto)DesignMotion.inspect();
    center();
    elapsed=duration*clamp(n);
    if(elapsed<range.finish)seal.draw(0,0,0);
    running=auto && !reduced.matches;
    sync(end*progress());
    invalidate();
  }
  play.onclick=()=>{
    DesignMotion.cancelAutomatic();
    if(reduced.matches){
      const i=(stills.findIndex(t=>t>=elapsed-.01)+1)%stills.length;
      return seek(stills[i]/duration);
    }
    if(elapsed===duration)return seek(0,true);
    running=!running;
    sync(end*progress());
    invalidate();
  };
  reset.onclick=()=>{
    DesignMotion.cancelAutomatic();
    if(inspect)examine(false);
    else seek(0,true);
  };
  function settle(){
    rotation=null;
    spinY=Math.atan2(Math.sin(spinY),Math.cos(spinY));
    spinX=Math.atan2(Math.sin(spinX),Math.cos(spinX));
    detail();
  }
  function rotate(dx,dy){
    const entering=!inspect;
    examine(true);
    const toX=(rotation?.toX??spinX)+dx,toY=(rotation?.toY??spinY)+dy;
    rotation={x:spinX,y:spinY,toX,toY,time:entering?-390:0,ms:entering?460:235};
    if(reduced.matches){
      spinX=toX;spinY=toY;
      settle();
    }
    detail();
    invalidate();
  }
  $('#prev').onclick=()=>rotate(0,-PI/4);
  $('#next').onclick=()=>rotate(0,PI/4);
  $('#detail').onclick=()=>{
    const desired=detail()?0:PI+.51;
    const a=rotation?.toY??spinY;
    rotate(-(rotation?.toX??spinX),Math.atan2(Math.sin(desired-a),Math.cos(desired-a)));
  };
  canvas.addEventListener('pointerdown',e=>{
    if(elapsed<range.finish||!e.isPrimary||e.button!==0)return;
    DesignMotion.inspect();
    rotation=null;
    drag={x:e.clientX,y:e.clientY,rx:spinX,ry:spinY,id:e.pointerId};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(section.inert||!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(e.pointerType==='touch' && !drag.horizontal){
      if(Math.abs(dx)<8 || Math.abs(dx)<Math.abs(dy))return;
      drag.horizontal=true;
    }
    if(!inspect&&Math.hypot(dx,dy)<4)return;
    examine(true);
    spinX=drag.rx+dy*PI/canvas.clientHeight;
    spinY=drag.ry+dx*2*PI/canvas.clientWidth;
    detail();
    invalidate();
  });
  canvas.addEventListener('lostpointercapture',()=>{
    if(drag)settle();
    drag=null;
  });
  canvas.addEventListener('keydown',e=>{
    if(elapsed<range.finish)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')rotate(0,e.key==='ArrowLeft'?-PI/4:PI/4);
    else if(e.key==='ArrowUp'||e.key==='ArrowDown')rotate(e.key==='ArrowUp'?-.47:.47,0);
    else return;
    e.preventDefault();
  });
  reduced.addEventListener('change',()=>{
    if(change&&reduced.matches)change.time=change.ms;
    if(reduced.matches && elapsed<duration)seek(1);
    else if(rotation){spinX=rotation.toX;spinY=rotation.toY;settle()}
    invalidate();
  });
  window.addEventListener('resize',resize);
  reset.disabled=play.disabled=false;
  await primePrintStudio(renderer,scene,camera,resize);
});
