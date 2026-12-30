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
  const steps=DesignAssets.steps.map(({id,section})=>{
    const node=document.getElementById(section||id);
    const lastPart=Math.max(0,node.querySelectorAll('.print-steps button').length-1);
    return {id,section:node,lastPart};
  });
  const indexOfHash=hash=>steps.findIndex(step=>'#'+step.id===hash);
  const layers=new Map();
  const mix=(a,b,t)=>a+(b-a)*t;
  function ease(t,a=0,b=1){
    const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
    return u*u*(3-2*u);
  }
  // The input cursor advances immediately. The visible index changes only
  // when all dependencies are ready and the request is still current.
  let current=-1,cursor=-1,part=0,revision=0,failed=false;
  let automatic=false,visiblePart=0,lastAuto=-Infinity;
  let chain=true;
  const waiting=makeWaitingScreen(main,()=>select(cursor,false,true));
  const parked=new Set();

  function position(section,index=0){
    visiblePart=index;
    for(const dot of dots){
      const same=dot.hash==='#'+section.id;
      const parent=dot.hasAttribute('data-group')&&dot.hash==='#'+(section.dataset.chapter||section.id);
      dot.toggleAttribute('data-parent',parent);
      if(same&&!parent&&Number(dot.dataset.part||0)===index){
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
      Sources.show(section.id);
      const title=link.getAttribute('aria-label')||link.textContent;
      menu.firstElementChild.textContent=section.id==='start'?'Разделы':link.firstChild.textContent;
      menu.setAttribute('aria-label',section.id==='start'?'Разделы':'Разделы. '+title);
    }
    else link.removeAttribute('aria-current');
  }
  sections.forEach(s=>exposure(s,false));

  // Early skips from the sky use the same animation timestamp for both scenes.
  const liftTime=840,inkAt=420;
  function advanceLift(lift,now,first){
    if(reduced.matches)lift.elapsed=liftTime;
    else if(lift.stamp!==now){
      if(!first)lift.elapsed=Math.min(liftTime,lift.elapsed+Math.max(0,now-lift.stamp));
      lift.stamp=now;
    }
    return lift.elapsed;
  }

  function clock(section,draw,reenter,moveWithin){
    const layout=section.querySelector('.layout');
    const studio=section.querySelector('.studio'), copy=section.querySelector('.intro');
    const footer=section.querySelector('footer'), tools=section.querySelector('.tools');
    const side=section.id==='booklet'?1:-1;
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
      copy.style.transform=view.words===1||transition?.footerGain!=null?'none':'translateX('+side*(1-view.words)*112+'%)';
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
        // Keep the sheet blank while its first strokes are below the fold.
        dt=Math.max(0,transition.elapsed-(active?Math.max(previous,inkAt):previous));
        paint();
        if(transition.elapsed===liftTime){
          transition=null;
          if(active)settle();
          else{
            section.style.visibility='hidden';
            section.removeAttribute('data-lift');
          }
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
      const again=draw(active||lifting?dt:0,view.depth);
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
      draw(0,view.depth);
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
        if(show)moveWithin?.(steps[current].id,part);
        return;
      }
      if(show){
        // A new packaging drawing must start with a clean sheet, even
        // when reversing before the old textured box has finished exiting.
        if(transition&&section.id!=='packaging'&&!(lift&&section.hasAttribute('data-lift')))finishExit();
        settle();
        view={object:0,depth:1,words:0};
        reenter?.(steps[current].id,part);
      }
      // Interrupting the incoming layout must not flash its hidden footer.
      const footerGain=!show&&transition?.lift?Number(footer.style.opacity):null;
      if(lift){
        section.setAttribute('data-lift','');
        if(!show){
          studio.style.transform='none';
          measureLift(lift);
        }
      }
      active=show;
      if(instant)view=show?{object:1,depth:0,words:1}:{object:0,depth:1,words:0};
      transition=instant?null:{from:{...view},elapsed:0,handoff,lift,footerGain};
      last=null;
      paint();
      if(show&&instant&&section.id==='architecture')draw(0,0);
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
    const work=DesignAssets.mount(index,images);
    if(work?.then){
      const ready=work.finally(()=>preparing.delete(section));
      preparing.set(section,ready);
      return ready;
    }
  }
  function display(index,handoff){
    const old=steps[current]?.section,next=steps[index].section;
    current=index;
    position(next,part);
    if(old===next){
      layers.get(next)(true);
      return;
    }
    if(old?.contains(document.activeElement)||document.activeElement.closest('.waiting')||
       (!compact.matches&&navigation.contains(document.activeElement))){
      (compact.matches?menu:links[sections.indexOf(next)]).focus({preventScroll:true});
    }
    const lift=old?.id==='expertise'&&next.id==='architecture'&&!reduced.matches
      ?{stamp:null,elapsed:0}:null;
    const instant=waiting.visible()&&!lift;
    if(old){
      exposure(old,false);
      layers.get(old)(false,instant,handoff,lift);
    }
    exposure(next,true);
    layers.get(next)(true,!old||instant,handoff,lift);
  }

  // Give the current scene its first paint. Start the nearest bundle first,
  // then the second at idle priority. A new request invalidates queued work.
  const primed=new Set();
  function lookAhead(index,token){
    const valid=()=>token===revision&&!document.hidden;
    if(!steps[index+1])return;
    // The name finishes revealing at 1120 ms. If the visitor lingers,
    // prepare only these two already downloaded 2D drawings, once each.
    function afterName(offset){
      const next=steps[index+offset];
      if(steps[index].id!=='author'||!['expertise','architecture'].includes(next.id)||
          !window.createImageBitmap||primed.has(next.id))return;
      const warm=()=>{
        if(!valid()||reduced.matches||primed.has(next.id)||layers.has(next.section))return;
        primed.add(next.id);
        DesignAssets.get(next.id)([],true);
      };
      setTimeout(()=>{
        if(!valid())return;
        if(window.requestIdleCallback)requestIdleCallback(warm);
        else warm();
      },offset===1?1150:1930);
    }
    requestAnimationFrame(()=>requestAnimationFrame(async()=>{
      if(!valid())return;
      try{
        await DesignAssets.load(index+1,'high');
        afterName(1);
      }catch{/* retry on demand */}
      if(!valid()||!steps[index+2])return;
      const later=()=>{
        if(valid())DesignAssets.load(index+2,'low').then(()=>afterName(2)).catch(()=>{});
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
    part=visiblePart;
    uncover();
    lookAhead(current,revision);
  }
  function canAdvance(section){
    return !document.hidden&&!reduced.matches&&!section.inert&&current===cursor&&
      steps[current]?.section===section&&(chain||section.id==='start');
  }
  function prepareHandoff(section){
    if(!canAdvance(section))return;
    const token=revision,index=current+1;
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
    select(current+1,true,false,0,true);
  }
  function inspect(){
    cancelAutomatic();
    chain=false;
  }
  reduced.addEventListener('change',()=>{if(reduced.matches)cancelAutomatic()});
  async function select(index,write=true,retry=false,entry=0,auto=false){
    if(!steps[index]||(index===cursor&&!retry&&!failed))return;
    const hash='#'+steps[index].id;
    automatic=auto;
    if(!auto)lastAuto=-Infinity;
    if(write&&!auto&&hash!==location.hash)history.pushState(null,'',hash);
    const token=++revision;
    cursor=index;
    if(!retry)part=entry;
    failed=false;
    clearTimeout(delay);
    if(current===cursor){
      uncover();
      if(steps[current].lastPart)layers.get(steps[current].section)(true);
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
      const images=await DesignAssets.load(index,'high');
      if(token!==revision)return;
      await prepare(index,images);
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
      display(index,auto&&steps[current]?.id==='packaging');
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
    const entry=Number(link.dataset.part||0);
    cancelAutomatic();
    lastAuto=-Infinity;
    if(index===cursor&&(steps[index]?.lastPart||steps[index]?.section.dataset.chapter)&&!failed){
      part=entry;
      if(index===current)layers.get(steps[index].section)(true);
    }else select(index,true,false,entry);
  });

  // The player reports the chapter it has actually painted, including
  // automatic changes. While loading, only input can move the pending part.
  function playingPart(section,index,natural){
    if(steps[current]?.section!==section)return;
    position(section,index);
    if(current===cursor){
      part=index;
      lastAuto=natural?performance.now():-Infinity;
    }
  }
  function advance(dir,began=performance.now()){
    // One gesture can start before the next frame and cross the threshold
    // after it. Count that automatic step once, including chapter changes.
    if(dir>0&&(began-lastAuto<150||(automatic&&!waiting.visible())))return;
    lastAuto=-Infinity;
    toggleMenu(false);
    if(automatic&&dir<0&&!waiting.visible())cancelAutomatic();
    const step=steps[cursor],next=part+dir;
    if(step && !step.section.classList.contains('unavailable') && next>=0 && next<=step.lastPart){
      part=next;
      if(failed)select(cursor,false,true);
      else if(current===cursor)layers.get(step.section)(true);
      return;
    }
    const dest=cursor+dir;
    if(steps[dest])select(dest,true,false,dir<0?steps[dest].lastPart:0);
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
      if(automatic&&section?.id!=='start'&&section?.id!=='expertise')return cancelAutomatic();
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
    reduced,clock,label,action,playingPart,prepareHandoff,finished,inspect,cancelAutomatic,ease,mix,
    get nextId(){return steps[current+1]?.id}
  };
})();
