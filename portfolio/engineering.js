// Browser outline and tips in the architecture sketch.
DesignAssets.define('window-sketch',()=>{
  const colors=Sources.palette();
  const anchors=[[103,-42],[-103,-42],[0,77]];
  const zoom=h=>Math.min(document.documentElement.clientWidth/249,h/195,1780/236);
  function tip(c,x,y,index,size){
    const col=colors[index];
    const r=24*size;
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#ffffff');
    g.addColorStop(.09,col+'ca');
    g.addColorStop(.34,col+'4b');
    g.addColorStop(1,col+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
    c.fillStyle='#f6fcff';
    c.beginPath();c.arc(x,y,1.85*size,0,Math.PI*2);c.fill();
  }
  return {colors,anchors,zoom,tip};
});

// Lazy Canvas 2D scenes share the landing clock, including visibility,
// transition, manual pause and cancellation of a pending automatic handoff.
DesignAssets.define('engineering',(id,duration,makeDrawing,samples,prepareAt,startAt)=>{
  'use strict';
  if(samples){
    // Exercise partial and complete paths at low resolution while the
    // name is stationary. No scene clock, visible layers or retained images.
    const sample=document.createElement('canvas');
    sample.width=420;sample.height=192;
    const draw=makeDrawing(sample);
    for(const time of samples){
      draw(time,1282,582,.31,false,0);
      createImageBitmap(sample).then(image=>image.close()).catch(()=>{});
    }
    sample.width=sample.height=0;
    return;
  }
  const section=document.getElementById(id);
  const canvas=section.querySelector('canvas');
  const studio=canvas.parentElement;
  const button=section.querySelector('.start');
  const {clock,reduced,action,finished,cancelAutomatic}=DesignMotion;
  const render=makeDrawing(canvas,restart);
  const expertise=id==='expertise';
  let elapsed=0,playing=false,dirty=true,prepared=false,replay=false;
  let width,height,dpr;
  function controls(){
    button.hidden=button.disabled=reduced.matches;
    action(section,playing?'Пауза':replay?'Повторить':'Продолжить',playing);
  }
  function reset(){
    playing=!reduced.matches;
    replay=!playing&&Number.isFinite(duration);
    elapsed=playing?(startAt??0):Number.isFinite(duration)?duration:2500;
    prepared=false;
    dirty=true;
    controls();
  }
  function draw(dt,depth){
    // A cold graphics context may miss several frames on first use. Keep
    // the three individual strikes legible even then (60 ms apart).
    if(expertise&&elapsed<2900)dt=Math.min(dt,50);
    if(expertise&&elapsed>=10000&&elapsed<duration-4000)dt=Math.min(dt,80);
    // Chrome can expose the new preference before firing a change event.
    // Settle the title before checking for an automatic handoff.
    if(expertise&&playing&&reduced.matches)reset();
    const before=elapsed;
    if(playing)elapsed=Math.min(duration,elapsed+dt);
    if(dirty){
      width=studio.clientWidth;
      height=studio.clientHeight;
      dpr=Math.min(2.5,Math.max(1.4,devicePixelRatio),Math.sqrt(4100000/Math.max(1,width*height)));
      // A font event or repeat invalidates the drawing, not the GPU buffer.
      const w=Math.round(width*dpr),h=Math.round(height*dpr);
      if(canvas.width!==w)canvas.width=w;
      if(canvas.height!==h)canvas.height=h;
    }
    const handoff=section.inert&&!reduced.matches&&(expertise&&!section.hasAttribute('data-lift')||
      id==='architecture'&&document.getElementById('kiosks').hasAttribute('data-active'));
    if((dirty||playing||handoff)&&width&&height){
      render(elapsed/1000,width,height,dpr,reduced.matches,handoff?depth:0);
    }
    dirty=false;
    studio.style.transform=depth?'scale('+(1-.12*depth)+')':'none';
    // Prepare the next renderer before the visual handoff.
    if(prepareAt!=null&&playing&&!prepared&&elapsed>=prepareAt){
      prepared=true;
      DesignMotion.prepareHandoff(section);
    }
    // Cross the cue only once, even if the next bundle is still loading.
    if(before<duration&&elapsed>=duration){
      playing=false;
      replay=true;
      controls();
      finished(section);
    }
    return playing;
  }
  function restart(){cancelAutomatic();reset();invalidate()}
  const invalidate=clock(section,draw,reset,restart);
  button.onclick=()=>{
    cancelAutomatic();
    if(replay)reset();
    else {playing=!playing;controls()}
    invalidate();
  };
  new ResizeObserver(()=>{dirty=true;invalidate()}).observe(studio);
  reduced.addEventListener('change',()=>{
    if(reduced.matches)reset();
    else controls();
    invalidate();
  });
  document.fonts.ready.then(()=>{dirty=true;invalidate()});
});
