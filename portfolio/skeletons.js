DesignAssets.define('studio',(id,duration,build,images)=>{
  'use strict';
  const T=DesignAssets.get('three');
  const {clock,action,reduced}=DesignMotion;
  const PI=Math.PI;
  const ease=(x,a=0,b=1)=>{const f=Math.min(1,Math.max(0,(x-a)/(b-a)));return f*f*(3-2*f)};
  const mint='#82ffe1',ice='#beffef';
  function art(w,h,ratio=2){
    const el=document.createElement('canvas');
    el.width=w*ratio;el.height=h*ratio;
    const ctx=el.getContext('2d');
    ctx.scale(ratio,ratio);
    ctx.lineJoin=ctx.lineCap='round';
    return ctx;
  }
  function texture(ctx){
    const t=new T.CanvasTexture(ctx.canvas);
    t.colorSpace=T.SRGBColorSpace;
    t.anisotropy=4;
    return t;
  }
  function frame(ctx,x,y,w,h,r,fill,border,line=1){
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(border){ctx.lineWidth=line;ctx.strokeStyle=border;ctx.stroke()}
  }
  function path(c,d,color=mint,width=1.8,fill=false){
    c.lineWidth=width;
    const p=new Path2D(d);
    if(fill){c.fillStyle=color;c.fill(p)}
    else{c.strokeStyle=color;c.stroke(p)}
  }
  function circle(c,x,y,r,col){
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();
  }
  function words(c,title,x,y,size,color=ice,weight=380){
    c.font=weight+' '+size+'px Geologica, sans-serif';
    c.fillStyle=color;c.fillText(title,x,y);
  }
  function mesh(group,geometry,material){
    const obj=new T.Mesh(geometry,material);group.add(obj);return obj;
  }

  function show(id,factory,duration){
    const section=document.getElementById(id);
    const canvas=section.querySelector('.studio canvas'), button=section.querySelector('.start');
    let elapsed=reduced.matches?duration:0, playing=!reduced.matches;
    let scene,camera,renderer,model;
    const buttons=[...section.querySelectorAll('.print-steps button')];
    let chapter=-1,restartClock=false,tail=null,writeService;
    function setChapter(i,natural=false){
      if(chapter===i)return;
      chapter=i;
      DesignMotion.playingPart(section,i,natural);
      buttons.forEach((btn,n)=>n===i?btn.setAttribute('aria-current','step'):btn.removeAttribute('aria-current'));
      section.querySelector('.copy p').textContent=model.parts[i][2];
      canvas.setAttribute('aria-label',model.parts[i][3]);
    }
    // Keep the outgoing pose in the same WebGL layer. A DOM snapshot
    // would force a compositor handoff exactly as the next pen starts.
    function makeTail(){
      const frame={value:null},pose={value:new T.Vector3()};
      const plane=mesh(scene,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
        uniforms:{frame,pose},transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false,
        vertexShader:`
          uniform vec3 pose; varying vec2 st;
          void main(){
            st=uv;
            gl_Position=vec4(position.xy*pose.x+vec2(pose.y,0.),0.,1.);
          }`,
        fragmentShader:`
          uniform sampler2D frame; uniform vec3 pose; varying vec2 st;
          void main(){gl_FragColor=texture2D(frame,st)*pose.z;}`
      }));
      plane.frustumCulled=false;
      plane.renderOrder=100;
      const origin=new T.Vector2();
      let age=0,span=0,shift=0;
      function clear(){
        plane.visible=false;
      }
      function capture(i){
        const {width,height}=canvas;
        if(frame.value?.image.width!==width || frame.value.image.height!==height){
          frame.value?.dispose();
          frame.value=new T.FramebufferTexture(width,height);
          frame.value.minFilter=frame.value.magFilter=T.LinearFilter;
        }
        renderer.render(scene,camera);
        renderer.copyFramebufferToTexture(origin,frame.value);
        plane.visible=true;
        age=0;span=265;shift=i<chapter?.14:-.14;
      }
      function tick(dt){
        if(!plane.visible)return false;
        age+=dt;
        if(age>=span){clear();return false}
        const k=ease(age,0,span);
        pose.value.set(1-.21*k,shift*k,1-k);
        return true;
      }
      return {capture,clear,tick};
    }
    function choose(i,animate=true){
      if(!animate||reduced.matches)tail.clear();
      else if(!restartClock)tail.capture(i);
      setChapter(i);
      model.startAt(i);
      restartClock=true;
      elapsed=model.parts[i][reduced.matches?1:0];
      playing=!reduced.matches;
      invalidate();
    }
    buttons.forEach((item,i)=>{item.onclick=()=>{
      DesignMotion.cancelAutomatic();
      if(model)choose(i);
    }});
    function prepare(){
      try {renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})}
      catch {
        section.classList.add('unavailable');
        canvas.replaceWith(document.createTextNode(canvas.getAttribute('aria-label')));
        return;
      }
      scene=new T.Scene();
      model=factory(scene);
      tail=makeTail();
      writeService=printLettering(section.querySelector('.lettering'));
      camera=new T.PerspectiveCamera(35,1,5,4000);
      camera.position.z=model.distance;
      resize();
      button.disabled=false;
    }
    let dirtySize=true;
    function resize(force=false){
      dirtySize=true;
      if(!renderer||(section.inert&&force!==true))return;
      dirtySize=false;
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      kit.viewport.width=w;kit.viewport.height=h;
      kit.viewport.stacked=getComputedStyle(canvas.parentElement).position==='relative';
      renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(3500000/(w*h))));
      renderer.setSize(w,h,false);
      camera.aspect=w/h;
      const field=Math.max(model.height,model.width/camera.aspect);
      camera.fov=2*Math.atan(field/(2*model.distance))*180/PI;
      camera.updateProjectionMatrix();
      invalidate();
    }
    function render(dt,depth){
      if(!renderer)return false;
      if(dirtySize)resize();
      if(restartClock){dt=0;restartClock=false}
      if(playing)elapsed=Math.min(duration,elapsed+dt);
      if(reduced.matches)elapsed=model.parts[chapter][1];
      const i=model.parts.reduce((active,[ms],index)=>elapsed>=ms?index:active,0);
      setChapter(i,true);
      writeService(i,elapsed-model.parts[i][0],!playing||reduced.matches);
      const done=elapsed===duration;
      const finished=done&&playing;
      if(done)playing=false;
      // An immediate jump to the poster can overlap the scene entrance.
      // Its construction plane must already be head-on at full scale.
      if(chapter===1&&!section.inert)depth=0;
      camera.position.set(-285*depth,0,model.distance*(1+.84*depth));
      camera.quaternion.identity();
      model.pose(elapsed/duration,camera.aspect);
      const fading=tail.tick(dt);
      renderer.render(scene,camera);
      action(section,reduced.matches?'Следующий этап':done?model.again:playing?'Пауза':'Продолжить',playing);
      if(finished)DesignMotion.finished(section);
      return playing || fading;
    }
    const invalidate=clock(section,render,
      (_,part)=>{if(model)choose(part,false)},
      (_,part)=>{if(model)choose(part)});
    button.onclick=()=>{
      if(!model)return;
      DesignMotion.cancelAutomatic();
      if(reduced.matches)return choose((chapter+1)%model.parts.length);
      if(elapsed===duration)return choose(0);
      playing=!playing;
      invalidate();
    };
    reduced.addEventListener('change',()=>{
      if(reduced.matches){
        tail?.clear();
        elapsed=duration;playing=false;
      }
      invalidate();
    });
    window.addEventListener('resize',resize);
    if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(canvas);
    prepare();
    if(renderer)return primePrintStudio(renderer,scene,camera,resize);
  }

  const kit={T,duration,art,texture,mesh,ease,words,path,circle,frame,mint,ice,viewport:{}};
  return show(id,scene=>build(scene,kit,images),duration);
});
