// Paths use local object coordinates. Every segment carries the time at which
// the pen reaches its endpoints, in milliseconds, proportional to arc length.
function drafting(T,parent,leafWidth=0){
  const positions=[],other=[],metrics=[],colors=[],indices=[];
  const mint=0x78f9d8;
  function path(points,start,finish,color=mint,width=.92){
    const lengths=[0];
    const rgb=new T.Color(color);
    const p=[];
    // Split long rules at the same columns as the curved paper mesh.
    for(const xyz of points){
      const b=xyz.isVector3?xyz:new T.Vector3(...xyz),a=p.at(-1);
      if(leafWidth&&a&&a.x!==b.x){
        const dx=leafWidth/48,sign=Math.sign(b.x-a.x);
        let x=(Math.floor(sign*a.x/dx+.00001)+1)*sign*dx;
        for(;sign*(b.x-x)>.0001;x+=sign*dx)p.push(a.clone().lerp(b,(x-a.x)/(b.x-a.x)));
      }
      p.push(b);
    }
    for(let i=1;i<p.length;i++)lengths.push(lengths[i-1]+p[i-1].distanceTo(p[i]));
    const at=i=>start+(finish-start)*lengths[i]/lengths.at(-1);
    for(let i=1;i<p.length;i++){
      if(lengths[i]===lengths[i-1])continue;
      const j=positions.length/3;
      for(const [a,b,sign] of [[i-1,i,1],[i,i-1,-1]]){
        for(const side of [-1,1]){
          positions.push(p[a].x,p[a].y,p[a].z);
          other.push(p[b].x,p[b].y,p[b].z);
          metrics.push(at(a),side*sign,width*sign);
          colors.push(rgb.r,rgb.g,rgb.b);
        }
      }
      indices.push(j,j+1,j+2,j+2,j+1,j+3);
    }
  }
  function curve(count,point,...args){
    path(Array.from({length:count+1},(_,i)=>point(i/count)),...args);
  }
  function rect(x,y,w,h,z,t0,t1,color,width){
    path([[x,y,z],[x+w,y,z],[x+w,y-h,z]],t0,t1,color,width);
    path([[x,y,z],[x,y-h,z],[x+w,y-h,z]],t0,t1,color,width);
  }
  function build(project='return p;'){
    const g=new T.BufferGeometry();
    for(const [name,data] of Object.entries({position:positions,other,metrics,tint:colors})){
      g.setAttribute(name,new T.Float32BufferAttribute(data,3));
    }
    g.setIndex(indices);
    const time={value:0},alpha={value:1},size={value:new T.Vector2()};
    const dpr={value:1},bend={value:new T.Vector2()};
    const mat=new T.ShaderMaterial({
      transparent:true,side:T.DoubleSide,depthWrite:false,
      defines:leafWidth?{LEAF_WIDTH:leafWidth.toFixed(1)}:{},
      uniforms:{time,alpha,viewport:size,dpr,bend},
      vertexShader:`
        attribute vec3 other,metrics,tint;
        uniform vec2 viewport,bend;
        uniform float dpr;
        vec3 warp(vec3 p){
          #ifdef LEAF_WIDTH
          float u=clamp(abs(p.x)/LEAF_WIDTH,0.,1.);
          p.z+=(25.*sin(3.14159265*pow(u,.64))+3.*u)*bend.x+sin(3.14159265*u)*bend.y;
          #endif
          ${project}
        }
        varying float arrival,edge,radius;
        varying vec3 color;
        void main(){
          vec4 a=projectionMatrix*modelViewMatrix*vec4(warp(position),1.);
          vec4 b=projectionMatrix*modelViewMatrix*vec4(warp(other),1.);
          vec2 d=normalize((b.xy/b.w-a.xy/a.w)*viewport+vec2(.00001));
          radius=.5*abs(metrics.z)*dpr;
          float full=2.*radius+1.1;
          // Adjacent leaf segments share vertices. Extending their caps
          // would double the coverage at every paper subdivision.
          vec2 offset=vec2(-d.y,d.x)*metrics.y*full;
          #ifndef LEAF_WIDTH
          offset-=d*.28;
          #endif
          a.xy+=offset*a.w/viewport;
          gl_Position=a;
          edge=metrics.y*sign(metrics.z)*full*.5;arrival=metrics.x;color=tint;
        }`,
      fragmentShader:`
        uniform float time,alpha;
        varying float arrival,edge,radius;
        varying vec3 color;
        void main(){
          if(arrival>time)discard;
          float tip=1.-smoothstep(0.,21.,time-arrival);
          float coverage=clamp(radius+.5-abs(edge),0.,min(1.,2.*radius));
          gl_FragColor=vec4(color+tip*vec3(.55,.52,.43),alpha*coverage);
          #include <colorspace_fragment>
        }`
    });
    mat.forceSinglePass=true;
    const pen=new T.Mesh(g,mat);
    pen.frustumCulled=false;
    if(leafWidth)pen.renderOrder=3;
    pen.onBeforeRender=renderer=>{
      renderer.getDrawingBufferSize(size.value);
      dpr.value=renderer.getPixelRatio();
    };
    parent.add(pen);
    return (ms,opacity=1,curve=0,ripple=0)=>{
      pen.visible=ms>0&&opacity>.001;
      time.value=ms;alpha.value=opacity;
      bend.value.set(curve,ripple);
    };
  }
  return {path,curve,rect,build};
}

// Only the selected case prepares a GPU context. Compile later chapters,
// upload each distinct map once, then submit buffers at low resolution
// behind the waiting screen before starting the visible clock.
async function primePrintStudio(renderer,scene,camera,resize){
  const yieldFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  renderer.setSize(64,64,false);
  const maps=new Set();
  scene.traverse(object=>{
    const m=object.material;
    if(m?.map)maps.add(m.map);
    if(m?.isShaderMaterial){
      for(const u of Object.values(m.uniforms))if(u.value?.isTexture)maps.add(u.value);
    }
  });
  await yieldFrame();
  const shaders=renderer.compileAsync(scene,camera);
  let slice=performance.now();
  for(const map of maps){
    renderer.initTexture(map);
    if(performance.now()-slice>5){
      await yieldFrame();
      slice=performance.now();
    }
  }
  await shaders;
  renderer.render(scene,camera);
  renderer.clear();
  resize(true);
  // Do not start the pen until the GPU has also finished allocating the
  // full-resolution drawing buffer. Poll a fence without blocking JavaScript.
  const gl=renderer.getContext();
  renderer.clear();
  const fence=gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  if(fence){
    gl.flush();
    while(!gl.isContextLost()&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)await yieldFrame();
    gl.deleteSync(fence);
  }
  await yieldFrame();
}
