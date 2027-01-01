// A single timeline inside #packaging. All units are millimetres. Boxes
// share the folded meshes of the hero, including its actual four bends.
DesignAssets.define('assortment',kit=>{
  const {T,scene,model,sheet,base,print,reverse,proof,paper,W,H,D,R,ease,mix,corners,camera,assembled}=kit;
  const count=new URLSearchParams(location.search).get('count')==='6'?6:5;
  // Keep the end-of-turn azimuth. The bent flaps extend slightly past
  // the back plate: their reach includes a quarter cylinder, then a flat.
  const pitch=.335,yaw=-.51,setback=325;
  const gap=D+2*R-R*Math.PI/2;
  const floor=-H/2;
  const fill=sheet.children[0].material.uniforms.studio;
  const rig=new T.Group();
  rig.name='Ассортимент';rig.rotation.set(pitch,yaw,0,'ZXY');
  scene.add(rig);
  const axes=new T.Matrix4().makeRotationFromEuler(rig.rotation);
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  const q=v(0,0,0);
  const start=assembled+3000;
  const dropAt=start+720, cadence=1080/(count-2);
  const spreadAt=dropAt+1080+500+147;
  const finish=start+3600;

  // A slot references an already prepared texture pair and its drawing.
  // Future slot-specific designs can use the same fold geometry.
  const selected={front:print,back:reverse,proof};
  const slots=Array.from({length:count},()=>selected);
  const wires=new Map();
  function outline(design){
    if(!wires.has(design.proof)){
      const group=new T.Group();
      const pen=drafting(T,group);
      const x=W/2,y=H/2,z=D/2;
      pen.rect(-x,y,W,H,z,0,156,0xb0fff1,1.06);
      pen.rect(-x,y,W,H,-z,64,248,0x60cdba,.84);
      for(const a of [-x,x])for(const b of [-y,y]){
        const t=34+(a>0?46:0)+(b<0?45:0);
        pen.path([[a,b,z],[a,b,-z]],t,t+68,0x81ffe0,.98);
      }
      design.proof.drawLid(pen,W,H,z+.15);
      pen.build();
      wires.set(design.proof,group.children[0]);
    }
    const source=wires.get(design.proof);
    const line=new T.Mesh(source.geometry,source.material.clone());
    line.renderOrder=12;line.frustumCulled=false;
    line.onBeforeRender=renderer=>{
      const u=line.material.uniforms;
      renderer.getDrawingBufferSize(u.viewport.value);
      u.dpr.value=renderer.getPixelRatio();
    };
    return line;
  }

  // A soft rectangular contact and a wider diffuse footprint, both on the
  // same ground as the lower edge. No upright billboards or platform.
  const shadowGeometry=new T.PlaneGeometry(W+158,D+196);
  function footprint(){
    const material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{weight:{value:0}},
      vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 st;uniform float weight;void main(){'+
        'vec2 d=abs(st-.5)*vec2(533.,251.)-vec2(186.,27.);'+
        'float r=length(max(d,0.));float shade=.64*exp(-r*.147)+.39*exp(-r*.035);'+
        'gl_FragColor=vec4(.002,.018,.029,min(1.,shade)*weight);}'
    });
    const item=new T.Mesh(shadowGeometry,material);
    item.rotation.x=-Math.PI/2;
    item.renderOrder=-3;
    rig.add(item);return item;
  }
  const ground=new T.Group();rig.add(ground);
  const marks=[];
  function ruling(a,b,tone){
    const pos=[],col=[];
    for(let j=0;j<=36;j++){
      const t=j/36;
      pos.push(a.clone().lerp(b,t));
      const f=Math.pow(Math.sin(t*Math.PI),.84);
      col.push(.2*f,f,.83*f);
    }
    const g=new T.BufferGeometry().setFromPoints(pos);
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    const line=new T.Line(g,new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{weight:{value:0}},
      vertexShader:'attribute vec3 color;varying vec3 tint;varying vec4 clip;void main(){'+
        'tint=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);clip=gl_Position;}',
      fragmentShader:'uniform float weight;varying vec3 tint;varying vec4 clip;void main(){'+
        'vec2 p=abs(clip.xy/clip.w);float edge=(1.-smoothstep(.68,.99,p.x))*(1.-smoothstep(.62,.87,p.y));'+
        'gl_FragColor=vec4(tint,edge*weight);}'
    }));
    line.renderOrder=-5;ground.add(line);marks.push({line,tone});
  }
  for(const z of [-337,-276,-215,-154,-91,-30,30,91,154])
    ruling(v(-630,floor,z),v(1120,floor,z),z===154?.22:.084);
  for(const x of [-378,-252,-126,0,126,252,378,504,630,756])
    ruling(v(x,floor,-560),v(x,floor,300),.079);
  const items=slots.map((design,index)=>{
    const shade=footprint();
    if(!index)return {shade};
    const body=new T.Group();
    body.name='Коробка '+(index+1);
    rig.add(body);
    const lines=outline(design);
    const shell=new T.Group();
    body.add(shell,lines);
    const ink={value:0},cast={value:0};
    const stock=paper(design.front,ink,cast),back=paper(design.back,ink,cast);
    for(const m of [stock,back]){
      m.transparent=true;m.forceSinglePass=true;m.side=T.FrontSide;
    }
    for(const source of sheet.children){
      const face=new T.Mesh(source.geometry,stock);
      face.position.z=D/2;
      face.frustumCulled=false;
      shell.add(face);
    }
    const rear=new T.Mesh(base.geometry,back);
    rear.rotation.copy(base.rotation);rear.position.copy(base.position);shell.add(rear);
    return {body,lines,shell,ink,cast,shade,drop:dropAt+(index-1)*cadence};
  });

  // Centre the image by shifting the film gate. Translating the hero in
  // world X to frame the group would turn its right edge towards the viewer.
  const air=168;
  function altitude(ms,index){
    const u=Math.max(0,Math.min(1,(ms-items[index].drop)/500));
    return air*(1-u*(.37+.63*u));
  }
  function place(stride,aspect,top,bottom){
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(let i=0;i<count;i++)for(const lift of !stride&&i?[0,air]:[0]){
      for(const corner of corners){
        q.set(i*stride+corner.x,corner.y+lift,-i*gap+corner.z).applyMatrix4(axes);
        const ratio=1320/(1320+setback-q.z);
        const x=q.x*ratio,y=q.y*ratio;
        x0=Math.min(x0,x);x1=Math.max(x1,x);
        y0=Math.min(y0,y);y1=Math.max(y1,y);
      }
    }
    const h=Math.max((x1-x0)/(.892*aspect),(y1-y0)/(top+bottom),365);
    const dx=-(x1+x0)/2,dy=((top-bottom)*h-y1-y0)/2;
    // Same film gate as the final pose. Anchor the seal just above the
    // far right top corner, accounting for perspective and card count.
    q.set((count-1)*stride+W/2,H/2,-(count-1)*gap-D/2).applyMatrix4(axes);
    const k=1320/(1320+setback-q.z);
    const corner={x:.5+(q.x*k+dx)/(h*aspect),y:.5-(q.y*k+dy)/h};
    return {stride,dx,dy,h,corner};
  }
  let packed,spread;
  function fit(aspect,top,bottom){
    packed=place(0,aspect,Math.min(.414,top),Math.min(.401,bottom+.045));
    spread=place(count===6?89:105,aspect,Math.min(.415,top),bottom);
    return spread.corner;
  }
  const target=rig.quaternion.clone();
  function pose(ms,focus,height,depth){
    // Pick up the last degrees of the spin without turning any further.
    const climb=Math.min(1,Math.max(0,(ms-start)/(dropAt-start)));
    const enter=ease(climb,0,1)+.54*climb*(1-climb)**2;
    const fan=ease(ms,spreadAt,finish);
    const leave=ease(focus,0,.44);
    const stand=enter*(1-ease(focus,.32,1));
    fill.value=stand;
    rig.visible=stand>0;
    if(!rig.visible){
      if(camera.view?.enabled)camera.clearViewOffset();
      return height;
    }
    const stride=mix(packed.stride,spread.stride,fan);
    const dx=mix(packed.dx,spread.dx,fan),dy=mix(packed.dy,spread.dy,fan);
    const room=mix(packed.h,spread.h,fan);
    const size=mix(height,room,stand);
    camera.setViewOffset(camera.aspect,1,-dx*stand/size,dy*stand/size,camera.aspect,1);
    rig.position.set(0,0,-setback);
    // ZXY keeps the local vertical turn separate from pitch and roll.
    // Free inspection may have arbitrary manual angles, use a short arc there.
    if(focus>0)model.quaternion.slerp(target,stand);
    else model.rotation.set(mix(model.rotation.x,pitch,stand),yaw,model.rotation.z*(1-stand),'ZXY');
    model.position.lerp(rig.position,stand);
    const footing=ease(stand,.72,1);
    for(const {line,tone} of marks)line.material.uniforms.weight.value=footing*tone;
    for(let i=0;i<count;i++){
      const {shade,body,lines,ink,cast,shell,drop}=items[i];
      const x=i*stride,z=-i*gap;
      shade.position.set(x,floor,z);
      if(!i){shade.material.uniforms.weight.value=footing;continue}
      const t=ms-drop;
      body.visible=t>0&&leave<1;
      shade.visible=body.visible;
      if(!body.visible)continue;
      const lift=altitude(ms,i);
      // Constant separation along local Z, even during the sideways spread.
      body.position.set(x+180*leave,lift,z-610*leave);
      shade.position.x=body.position.x;
      shade.position.z=body.position.z;
      shade.material.uniforms.weight.value=(1-leave)*Math.exp(-lift*.039);
      // A plate is physically absent in flight. Timings are absolute so
      // scrubbing back across contact always restores the original lines.
      const color=ease(t,500,647);
      lines.visible=color<1;
      lines.material.uniforms.time.value=t;
      lines.material.uniforms.alpha.value=1-color;
      shell.visible=color>0;
      // The preceding box completely covers this lid until it slides out.
      // Cull the coplanar contact area even at subpixel bevel seams.
      shell.children[0].visible=stride>0||leave>0;
      ink.value=color*(1-leave);
      // The nearest package casts a soft penumbra on its neighbour.
      cast.value=W/2-stride;
    }
    rig.position.x-=310*depth;
    return size;
  }
  // Follow the active upper edge. Ease between falling copies while two
  // successive presses overlap, then follow the actual spread of the row.
  function scan(ms,i){
    const pass=(ms-dropAt)/cadence;
    const k=Math.min(count-1,Math.max(1,1+Math.floor(pass)));
    const f=ease(pass,k-1,k-.54);
    const idx=mix(Math.max(1,k-1),k,f);
    const row=ease(ms,spreadAt,finish);
    const near=mix(idx,(count-1)*(.14+.4*i),row);
    const zig=Math.cos(Math.PI*(pass*.87+i*.27));
    const y=mix(altitude(ms,Math.max(1,k-1)),altitude(ms,k),f);
    const sweep=mix(zig*W*.46,W*.41,row);
    return rig.localToWorld(v(near*spread.stride*row+sweep,
      H/2+y+6+i*5+10*Math.sin(3*pass+i),-near*gap+D/2));
  }
  return {finish,start,dropAt,spreadAt,fit,pose,scan};
});
