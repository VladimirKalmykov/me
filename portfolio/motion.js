// One stationary viewport. The document position never drives a scene clock.
const DesignMotion=(()=>{
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const main=document.querySelector('main');
  const sections=Array.from(main.querySelectorAll('.scene'));
  const links=sections.map(s=>main.querySelector('header a[href="#'+(s.dataset.chapter||s.id)+'"]'));
  const dots=Array.from(main.querySelectorAll('.journey a'));
  const menu=main.querySelector('header .chapters');
  const navigation=main.querySelector('header nav');
  const compact=matchMedia('(max-width: 670px)');
  function toggleMenu(open){
    menu.setAttribute('aria-expanded',String(open));
  }
  menu.onclick=()=>toggleMenu(menu.getAttribute('aria-expanded')!=='true');
  compact.addEventListener('change',()=>toggleMenu(false));
  main.addEventListener('pointerdown',e=>{if(!e.target.closest('header'))toggleMenu(false)});
  main.addEventListener('focusin',e=>{if(!e.target.closest('header'))toggleMenu(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){
      toggleMenu(false);menu.focus({preventScroll:true});
    }
  });
  const steps=DesignAssets.steps.map(({id,section})=>({id,section:document.getElementById(section||id)}));
  const indexOfHash=hash=>steps.findIndex(step=>'#'+step.id===hash);
  // Keep the kiosk case independently addressable. The camera route and
  // the next-page controls share the same destination, including on touch.
  const systems=indexOfHash('#architecture'),product=indexOfHash('#packaging');
  const forward=index=>index===systems&&!DesignAssets.overview&&!reduced.matches?product:index+1;
  let fromDisplay=false;
  function setSystemLink(){
    const arrow=steps[systems].section.querySelector('.jump');
    const link=forward(systems)===product?main.querySelector('header a[href="#packaging"]'):
      steps[systems].section.querySelector('.engineering-steps a[href="#kiosks"]');
    arrow.setAttribute('href',link.hash);
    arrow.firstChild.textContent=link.getAttribute('aria-label');
    arrow.setAttribute('aria-label',arrow.firstChild.textContent);
  }
  setSystemLink();
  reduced.addEventListener('change',setSystemLink);
  const layers=new Map();
  const mix=(a,b,t)=>a+(b-a)*t;
  function ease(t,a=0,b=1){
    const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
    return u*u*(3-2*u);
  }
  // The input cursor advances immediately. The visible index changes only
  // when all dependencies are ready and the request is still current.
  let current=-1,cursor=-1,revision=0,failed=false;
  let automatic=false,lastAuto=-Infinity;
  let chain=true;
  const waiting=makeWaitingScreen(main,()=>select(cursor,false,true));
  const parked=new Set();

  function position(section){
    for(const dot of dots){
      const same=dot.hash==='#'+section.id;
      const parent=dot.hasAttribute('data-group')&&dot.hash==='#'+(section.dataset.chapter||section.id);
      dot.toggleAttribute('data-parent',parent);
      if(same&&!parent){
        dot.setAttribute('aria-current','step');
      }else dot.removeAttribute('aria-current');
    }
  }

  function exposure(section,active){
    section.toggleAttribute('data-active',active);
    section.inert=!active;
    if(active)section.removeAttribute('aria-hidden');
    else section.setAttribute('aria-hidden','true');
    const link=links[sections.indexOf(section)];
    if(active){
      link.setAttribute('aria-current','location');
      const title=link.getAttribute('aria-label')||link.textContent;
      menu.firstElementChild.textContent=section.id==='start'?'Разделы':link.firstChild.textContent;
      menu.setAttribute('aria-label',section.id==='start'?'Разделы':'Разделы. '+title);
    }
    else link.removeAttribute('aria-current');
  }
  sections.forEach(s=>exposure(s,false));

  // Both halves of a sliding transition share one animation timestamp.
  const liftTime=840,inkAt=420;
  function advanceLift(lift,now,first){
    if(reduced.matches)lift.elapsed=liftTime;
    else if(lift.stamp!==now){
      if(!first){
        // A cold GPU can stall while the horizon is being rasterised.
        // Don't skip a screenful of motion to catch up with wall time.
        const step=Math.max(0,now-lift.stamp);
        lift.elapsed=Math.min(liftTime,lift.elapsed+(lift.scroll||lift.press?Math.min(step,34):step));
      }
      lift.stamp=now;
    }
    return lift.elapsed;
  }

  function clock(section,draw,reenter,moveWithin,release){
    const layout=section.querySelector('.layout');
    const studio=section.querySelector('.studio'), copy=section.querySelector('.intro');
    const footer=section.querySelector('footer'), tools=section.querySelector('.tools');
    let active=false,frame=0,last=null,transition=null,paused=false;
    let view={object:0,depth:1,words:0};

    parked.add(hold=>{
      paused=hold;
      if(hold){
        cancelAnimationFrame(frame);frame=0;last=null;
        if(!active&&transition){
          transition=null;
          view={object:0,depth:1,words:0};
          paint();
        }
      }else invalidate();
    });

    function settle(){
      if(!section.hasAttribute('data-lift')&&!layout?.style.transformOrigin)return;
      section.removeAttribute('data-lift');
      layout.style.translate=footer.style.translate='';
      layout.style.transform='';
      layout.style.transformOrigin='';
      layout.style.opacity='';
    }
    function measureLift(lift){
      // Keep an early skip anchored on the vortex.
      const top=studio.offsetTop;
      const origin=section.hasAttribute('data-inscription') ? .5 :
        (top+studio.offsetHeight*.5)/layout.offsetHeight;
      layout.style.transformOrigin='50% '+origin*100+'%';
      // At 80% scale the sheet's bottom just clears the header.
      lift.travel=origin+.8*(1-origin);
    }
    function paintLift(){
      const {lift,from}=transition;
      const t=transition.elapsed/liftTime;
      // Keep the aperture steady during a manual skip.
      view.depth=0;
      view.object=view.words=1;
      copy.style.transform='none';
      if(lift.press){
        const x=(active?1:0)-ease(t);
        // Keep the three charges in viewport space while the paper rolls
        // off to the left. The editor itself is drawn into the cleared space.
        footer.style.translate=x*100+'vw 0';
        layout.style.translate=active?'':footer.style.translate;
        copy.style.opacity=studio.style.opacity=footer.style.opacity=1;
        return;
      }
      if(lift.scroll){
        // The two pages touch at the moving seam. Only the heading fades.
        const sky=section.id==='expertise';
        const position=ease(lift.down?t:1-t);
        const offset=(sky?1:0)-position;
        layout.style.translate=footer.style.translate='0 calc((100dvh - var(--head))*'+offset+')';
        view.words=sky?ease(position,.16,.86):1;
        copy.style.opacity=view.words;
        studio.style.opacity=footer.style.opacity=1;
        return;
      }
      if(active){
        // Preserve the initial pickup from below. Follow the bottom two
        // sources at a safe distance, easing to rest in the last 6%.
        const end=Math.min(1,(1-t)/.06);
        const follow=1.095*(1-t)*end*(2-end);
        const offset=mix(1-ease(t,.065,.99),follow,ease(t,.38,.70));
        layout.style.transform='translate3d(0,calc((100dvh - var(--head))*'+offset+'),0)';
        footer.style.opacity=ease(t,.77,1);
      }else{
        const orange=1-Math.sqrt(1-t**6);
        const green=1-(1-t**13)**.15;
        layout.style.transform='translateY(-'+100*lift.travel*t+'%) scale('+(1-.2*orange)+')';
        layout.style.opacity=1-green;
        footer.style.opacity=from.words*(1-ease(t,0,.16));
      }
      studio.style.opacity=view.object;
      copy.style.opacity=view.words;
    }
    function paint(){
      section.style.visibility=active || transition?'visible':'hidden';
      if(transition?.lift)return paintLift();
      if(!transition)settle();
      studio.style.opacity=view.object;
      copy.style.opacity=view.words;
      footer.style.opacity=view.words*(transition?.footerGain??1);
      copy.style.transform=view.words===1||transition?.footerGain!=null?'none':'translateX('+(view.words-1)*112+'%)';
      if(tools)tools.style.opacity=view.words;
    }
    function tick(now){
      frame=0;
      const first=last===null;
      let dt=first?0:Math.max(0,now-last);
      last=now;
      // The first composite of two large WebGL canvases can cost a frame
      // even after both are compiled. Keep the start of the dissolve and
      // the first pen strokes in sync instead of skipping over them.
      if(transition?.handoff&&transition.elapsed<80)dt=Math.min(dt,34);
      const lifting=transition?.lift;
      if(lifting){
        const previous=transition.elapsed;
        transition.elapsed=advanceLift(lifting,now,first);
        if(lifting.press){
          dt=active?transition.elapsed-previous:0;
        }else if(lifting.scroll){
          dt=transition.elapsed-previous;
          // Let the horizon rise during the scroll, then launch the sparks
          // as their part of the sky comes into view.
          if(active&&lifting.down)dt*=ease(transition.elapsed/liftTime,.18,.6);
        }else{
          // Keep the sheet blank while its first strokes are below the fold.
          dt=Math.max(0,transition.elapsed-(active?Math.max(previous,inkAt):previous));
        }
        paint();
        if(transition.elapsed===liftTime){
          transition=null;
          if(!active)section.style.visibility='hidden';
          settle();
        }
      }else if(transition){
        const {from}=transition;
        transition.elapsed+=dt;
        const t=reduced.matches?1:Math.min(1,transition.elapsed/(active?505:440));
        if(active){
          view.object=mix(from.object,1,ease(t,.025,.53));
          view.depth=mix(from.depth,0,ease(t,0,.68));
          view.words=mix(from.words,1,ease(t,.55,1));
        }else{
          view.object=from.object*(1-ease(t,.08,1));
          view.depth=mix(from.depth,1,ease(t));
          view.words=from.words*(1-ease(t,0,.39));
        }
        if(t>=1)transition=null;
        paint();
      }
      const departure=lifting?.press&&!active?lifting.elapsed/liftTime:0;
      const again=draw(active||lifting?dt:0,view.depth,false,departure);
      // rAF can carry a timestamp from before a just-completed setup task.
      if(first&&active)last=Math.max(now,performance.now());
      if(transition || (active && again))invalidate();
      else last=null;
    }
    function invalidate(){
      if((active||transition) && !paused && !document.hidden && !frame)frame=requestAnimationFrame(tick);
    }
    // A very fast reversal can need the same WebGL canvas for a new entry
    // while its previous rendering is still on screen. Retain only that last
    // frame for the remaining dissolve. It has no controls or scene clock.
    let tail;
    function dissolve(image,opacity,duration){
      tail?.remove();
      tail=image;
      const fade=image.animate([{opacity},{opacity:0}],{duration,easing:'ease-out',fill:'forwards'});
      fade.onfinish=fade.oncancel=()=>{
        image.remove();
        if(tail===image)tail=null;
      };
    }
    function finishExit(){
      const source=studio.querySelector('canvas');
      if(!source || !source.width || view.object<.04 || reduced.matches)return;
      if(transition.lift){
        // Keep the type and artwork together at their current scale and alpha.
        const plane=layout.cloneNode(true);
        plane.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
        plane.setAttribute('aria-hidden','true');
        plane.inert=true;
        plane.classList.add('lift-echo');
        const originals=layout.querySelectorAll('canvas');
        plane.querySelectorAll('canvas').forEach((c,i)=>c.getContext('2d').drawImage(originals[i],0,0));
        section.append(plane);
        dissolve(plane,Number(layout.style.opacity),175);
        return;
      }
      draw(0,view.depth,section.id==='architecture');
      const image=document.createElement('canvas');
      const rect=source.getBoundingClientRect();
      image.width=source.width;image.height=source.height;
      image.getContext('2d').drawImage(source,0,0);
      image.setAttribute('aria-hidden','true');
      Object.assign(image.style,{position:'absolute',pointerEvents:'none',
        width:rect.width+'px',height:rect.height+'px',top:rect.top+'px',left:rect.left+'px'});
      main.append(image);
      dissolve(image,view.object,Math.min(175,440-transition.elapsed));
    }
    function switchTo(show,instant=false,handoff=false,lift=null){
      if(show===active){
        if(show)moveWithin?.(steps[current].id);
        return;
      }
      // Reverse from the current frame without restarting either scene.
      if(!show&&lift?.press)lift.sparks=release?.();
      const reversing=lift?.scroll&&transition?.lift?.scroll;
      if(reversing&&!show)lift.elapsed=liftTime-transition.elapsed;
      if(show&&!reversing){
        // A new packaging drawing must start with a clean sheet, even
        // when reversing before the old textured box has finished exiting.
        if(transition&&section.id!=='packaging'&&!(lift&&section.hasAttribute('data-lift')))finishExit();
        settle();
        view={object:0,depth:1,words:0};
        reenter?.(steps[current].id,handoff,lift?.sparks);
      }
      // Interrupting the incoming layout must not flash its hidden footer.
      const footerGain=!show&&transition?.lift?Number(footer.style.opacity):null;
      if(lift){
        section.setAttribute('data-lift',lift.press?'press':lift.scroll?'scroll':'');
        if(!show&&!lift.scroll&&!lift.press){
          studio.style.transform='none';
          measureLift(lift);
        }
      }
      active=show;
      if(instant)view=show?{object:1,depth:0,words:1}:{object:0,depth:1,words:0};
      transition=instant?null:{from:{...view},elapsed:lift?.elapsed??0,handoff,lift,footerGain};
      last=null;
      paint();
      if(show&&instant&&(section.id==='architecture'||(handoff&&section.id==='packaging')))draw(0,0);
      invalidate();
    }
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){cancelAnimationFrame(frame);frame=0;last=null}
      else invalidate();
    });
    reduced.addEventListener('change',()=>{
      if(reduced.matches)tail?.remove();
      invalidate();
    });
    layers.set(section,switchTo);
    paint();
    invalidate();
    return invalidate;
  }
  function label(node,str){
    if(node.textContent!==str)node.textContent=str;
  }
  function action(section,title,playing){
    const btn=section.querySelector('.start');
    label(btn.lastElementChild,title);
    const path=btn.querySelector('path');
    const d=playing?'M6 5H9V19H6ZM15 5H18V19H15Z':'M7 4.5 19 12 7 19.5Z';
    if(path.getAttribute('d')!==d)path.setAttribute('d',d);
  }

  // A requested scene and the imminent handoff from the completed seal can
  // share one GPU preparation. Neither can start the other player's clock.
  const preparing=new Map();
  function prepare(index,images){
    const {section}=steps[index];
    if(preparing.has(section))return preparing.get(section);
    if(layers.has(section))return;
    // Prepare the editor alongside the existing WebGL setup. Its
    // clock stays parked until the first horizontal frame. Navigation
    // still owns the foreground retry if the speculative load fails.
    if(index===product&&!reduced.matches){
      const next=forward(index);
      if(!layers.has(steps[next].section)){
        DesignAssets.load(next,'low').then(assets=>prepare(next,assets)).catch(()=>{});
      }
    }
    const work=DesignAssets.mount(index,images);
    if(work?.then){
      const ready=work.finally(()=>preparing.delete(section));
      preparing.set(section,ready);
      return ready;
    }
  }
  function display(index,handoff,automaticStep){
    const old=steps[current]?.section,next=steps[index].section;
    if(index===product&&old!==next)fromDisplay=current===systems;
    current=index;
    position(next);
    if(old===next){
      layers.get(next)(true);
      return;
    }
    if(old?.contains(document.activeElement)||document.activeElement.closest('.waiting')||
       (!compact.matches&&navigation.contains(document.activeElement))){
      (compact.matches?menu:links[sections.indexOf(next)]).focus({preventScroll:true});
    }
    const throughGlass=automaticStep&&old?.id==='architecture'&&next.id==='packaging';
    const splice=throughGlass||automaticStep&&old?.id==='expertise'&&next.id==='architecture';
    const down=old?.id==='author'&&next.id==='expertise';
    const scroll=down||old?.id==='expertise'&&next.id==='author';
    const skipSky=!splice&&old?.id==='expertise'&&next.id==='architecture';
    const press=old?.id==='packaging'&&next.id==='media';
    const lift=(scroll||skipSky||press)&&!reduced.matches?{stamp:null,elapsed:0,scroll,down,press}:null;
    const instant=splice||(scroll||press)&&reduced.matches||waiting.visible()&&!lift;
    if(old){
      exposure(old,false);
      layers.get(old)(false,instant,handoff,lift);
    }
    exposure(next,true);
    layers.get(next)(true,!old||instant,handoff||throughGlass,lift);
  }

  // Give the current scene its first paint. Start the nearest bundle first,
  // then the second at idle priority. A new request invalidates queued work.
  function lookAhead(index,token){
    const valid=()=>token===revision&&!document.hidden;
    const nearest=forward(index),second=nearest===index+1?index+2:index+1;
    if(!steps[nearest])return;
    // The title settles at 1120 ms. Warm just the next scene on idle,
    // keeping its clock stopped until the visitor actually scrolls.
    function afterName(images){
      const next=steps[nearest];
      if(steps[index].id!=='author'||next.id!=='expertise')return;
      const warm=async()=>{
        if(!valid()||reduced.matches||layers.has(next.section)||preparing.has(next.section))return;
        try{
          if(window.createImageBitmap)DesignAssets.get(next.id)([],true);
          await prepare(nearest,images);
        }catch{/* Navigation owns the foreground retry and error state. */}
      };
      setTimeout(()=>{
        if(!valid())return;
        if(window.requestIdleCallback)requestIdleCallback(warm);
        else warm();
      },1150);
    }
    requestAnimationFrame(()=>requestAnimationFrame(async()=>{
      if(!valid())return;
      try{
        const images=await DesignAssets.load(nearest,'high');
        if(valid())afterName(images);
      }catch{/* retry on demand */}
      if(!valid()||!steps[second])return;
      const later=()=>{
        if(valid())DesignAssets.load(second,'low').catch(()=>{});
      };
      if(window.requestIdleCallback)requestIdleCallback(later,{timeout:500});
      else setTimeout(later,50);
    }));
  }
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&current>=0&&cursor===current)lookAhead(current,revision);
  });

  function cover(){
    if(waiting.visible())return;
    const old=steps[current]?.section;
    if(old){
      if(old.contains(document.activeElement))links[sections.indexOf(old)].focus({preventScroll:true});
      old.inert=true;
    }
    for(const hold of parked)hold(true);
    waiting.show();
  }
  function uncover(){
    if(!waiting.visible())return;
    waiting.hide();
    if(current>=0)steps[current].section.inert=false;
    for(const hold of parked)hold(false);
  }
  let delay=0;
  // The active frame owns automatic completion. A later manual choice can
  // invalidate its pending load without discarding the prepared assets.
  function cancelAutomatic(){
    if(!automatic)return;
    ++revision;
    clearTimeout(delay);
    automatic=failed=false;
    cursor=current;
    uncover();
    lookAhead(current,revision);
  }
  function canAdvance(section){
    return !document.hidden&&!reduced.matches&&!section.inert&&current===cursor&&
      steps[current]?.section===section&&(chain||section.id==='start');
  }
  function prepareHandoff(section){
    if(!canAdvance(section))return;
    const token=revision,index=forward(current);
    // Let the completed tick reach the screen first. No navigation here:
    // only the last frame of the outgoing scene can commit the handoff.
    requestAnimationFrame(async()=>{
      if(token!==revision||!canAdvance(section)||layers.has(steps[index]?.section))return;
      try{
        const images=await DesignAssets.load(index,'high');
        if(token===revision&&canAdvance(section))await prepare(index,images);
      }catch{/* The foreground load owns error reporting and retry. */}
    });
  }
  function finished(section){
    if(!canAdvance(section))return;
    select(forward(current),true,false,true);
  }
  function inspect(){
    cancelAutomatic();
    chain=false;
  }
  reduced.addEventListener('change',()=>{if(reduced.matches)cancelAutomatic()});
  async function select(index,write=true,retry=false,auto=false){
    if(!steps[index]||(index===cursor&&!retry&&!failed))return;
    const hash='#'+steps[index].id;
    automatic=auto;
    if(!auto)lastAuto=-Infinity;
    if(write&&!auto&&hash!==location.hash)history.pushState(null,'',hash);
    const token=++revision;
    cursor=index;
    failed=false;
    clearTimeout(delay);
    if(current===cursor){
      uncover();
      lookAhead(current,token);
      return;
    }
    if(waiting.visible())waiting.busy();
    else {
      // When the files are in memory, a final GPU fence can arrive
      // a frame after the usual threshold. Keep the finished seal
      // instead of flashing the loading screen during this handoff.
      const warming=auto&&preparing.has(steps[index].section);
      delay=setTimeout(cover,warming?450:200);
    }
    try{
      // Prepare the adjoining lens while the GLB is loading. Allocating
      // a second WebGL context during the last catch can cost many frames.
      const dive=steps[index].id==='expertise'&&!reduced.matches;
      const warm=dive&&DesignAssets.load(index+1,'high').then(images=>{
        if(token===revision)return prepare(index+1,images);
      }).catch(()=>{}); // normal handoff retries failed background loads
      const images=await DesignAssets.load(index,'high');
      if(token!==revision)return;
      await Promise.all([prepare(index,images),warm]);
      if(token!==revision)return;
      if(document.hidden)await new Promise(resolve=>requestAnimationFrame(resolve));
      if(token!==revision)return;
      clearTimeout(delay);
      if(auto){
        history.replaceState(null,'',hash);
        lastAuto=performance.now();
      }
      automatic=false;
      chain=index>=current;
      display(index,auto&&steps[current]?.id==='packaging',auto);
      uncover();
      lookAhead(index,token);
    }catch(error){
      if(token!==revision)return;
      clearTimeout(delay);
      failed=true;
      if(auto)history.replaceState(null,'',hash);
      automatic=false;
      cover();
      waiting.error();
      console.warn(error);
    }
  }
  // Legacy résumé links share this domain. Only #expertise now belongs
  // to the interactive page; its old counterpart is resume/#expertise.
  const resumeAnchors=new Set(['top','hero-title','canvas-container','skills-overview','expertise-title',
    'skill-frontend','skill-backend','skill-devops','skill-ai','skill-design','chronology',
    'chronology-title','prettifai','yougile','kaspersky','smartpack','infotech','closing-title']);
  function route(){
    if(location.hash==='#booklet')history.replaceState(null,'','#packaging');
    if(resumeAnchors.has(location.hash.slice(1))){
      location.replace('resume/'+location.search+location.hash);
      return;
    }
    select(Math.max(0,indexOfHash(location.hash)),false);
  }
  window.addEventListener('hashchange',route);
  window.addEventListener('popstate',route);
  main.addEventListener('click',e=>{
    const link=e.target.closest('a[href^="#"]');
    if(!link||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    if(compact.matches&&navigation.contains(link)){
      toggleMenu(false);
      menu.focus({preventScroll:true});
    }
    const index=indexOfHash(link.hash);
    cancelAutomatic();
    lastAuto=-Infinity;
    if(index===cursor&&steps[index]?.section.dataset.chapter&&!failed){
      // A backward scroll stays manual. Explicitly replaying Systems
      // restarts the complete flight, including the screen crossing.
      if(index===systems&&forward(index)===product)chain=true;
      if(index===current)layers.get(steps[index].section)(true);
    }else select(index);
  });

  function advance(dir,began=performance.now()){
    // One gesture can start before the next frame and cross the threshold
    // after it. Count that automatic step once, including chapter changes.
    if(dir>0&&(began-lastAuto<150||(automatic&&!waiting.visible())))return;
    lastAuto=-Infinity;
    toggleMenu(false);
    if(automatic&&dir<0&&!waiting.visible())cancelAutomatic();
    const dest=dir>0?forward(cursor):cursor===product&&fromDisplay?systems:cursor-1;
    if(steps[dest])select(dest);
  }

  let last=0,direction=0,amount=0,locked=false,began=0;
  main.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||Math.abs(e.deltaY)<=Math.abs(e.deltaX))return;
    if(e.cancelable)e.preventDefault();
    const now=performance.now(),dir=Math.sign(e.deltaY);
    if(direction!==dir || now-last>190){locked=false;amount=0;began=now}
    last=now;direction=dir;
    if(locked)return;
    amount+=Math.abs(e.deltaY)*(e.deltaMode===0?1:40);
    if(amount<16)return;
    locked=true;
    advance(dir,began);
  },{passive:false});

  // Horizontal motion on the box is for inspection. A vertical swipe across
  // the viewport changes section once. Range inputs keep their native input.
  let touch=null;
  main.addEventListener('touchstart',e=>{
    const p=e.touches[0];
    touch=e.touches.length===1 && !e.target.closest('input')?
      {x:p.clientX,y:p.clientY,axis:null,began:performance.now()}:null;
  },{passive:true});
  main.addEventListener('touchmove',e=>{
    if(e.touches.length!==1){touch=null;return}
    if(!touch)return;
    const dx=e.touches[0].clientX-touch.x,dy=e.touches[0].clientY-touch.y;
    if(!touch.axis && Math.max(Math.abs(dx),Math.abs(dy))>8)touch.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';
    if(touch.axis==='y' && Math.abs(dy)>=42){
      const start=touch.began;
      touch=null;
      advance(-Math.sign(dy),start);
    }
  },{passive:true});
  for(const type of ['touchend','touchcancel'])main.addEventListener(type,()=>{touch=null},{passive:true});
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.target.matches('input,textarea,select'))return;
    if(e.code==='KeyP'&&!reduced.matches){
      e.preventDefault();
      if(e.repeat)return;
      const section=steps[current]?.section;
      // A live scene's own pause button also cancels the pending handoff.
      if(automatic&&section?.id!=='start')return cancelAutomatic();
      const control=section?.querySelector('.light-control,.start');
      if(control&&!control.hidden&&!control.disabled&&
         (section.id==='start'||['Пауза','Продолжить'].includes(control.lastElementChild.textContent)))control.click();
      return;
    }
    let target,dir;
    if(e.key==='PageDown'||e.key==='ArrowDown'||e.key==='ArrowRight')dir=1;
    if(e.key==='PageUp'||e.key==='ArrowUp'||e.key==='ArrowLeft')dir=-1;
    if(e.key==='Home')target=0;
    if(e.key==='End')target=steps.length-1;
    if(e.key===' '&&!e.target.closest('button,a'))dir=e.shiftKey?-1:1;
    if(target===undefined&&!dir)return;
    e.preventDefault();
    if(e.repeat)return;
    if(dir)advance(dir);
    else select(target);
  });
  route();
  return {
    reduced,clock,label,action,prepareHandoff,finished,inspect,cancelAutomatic,ease,mix,
    get nextId(){return steps[forward(current)]?.id}
  };
})();
