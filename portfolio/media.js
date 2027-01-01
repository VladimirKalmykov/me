// The print scene releases three lights into the cutting room.
DesignAssets.define('media',()=>{
  'use strict';
  const section=document.getElementById('media');
  const host=section.querySelector('.studio'),svg=host.querySelector('.editor');
  const play=section.querySelector('.start'),repeat=section.querySelector('.reset');
  const {ease,mix,clock,action,reduced,cancelAutomatic}=DesignMotion;
  const colors=Sources.palette(),[pink,iris,cyan]=colors;
  const lights=DesignAssets.get('charges')(host);
  const tau=Math.PI*2,clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  const ns='http://www.w3.org/2000/svg';
  function add(root,tag,attrs){
    const node=document.createElementNS(ns,tag);
    for(const [k,v] of Object.entries(attrs||{}))node.setAttribute(k,v);
    root.append(node);
    return node;
  }
  const group=(root,attrs)=>add(root,'g',attrs);
  const line=(root,d,stroke,width=1,opacity=1)=>add(root,'path',{
    d,stroke,'stroke-width':width,opacity,fill:'none'
  });
  // Single-line drafting characters stay hollow even in macro.
  const glyphs={
    '0':'M3 0Q0 0 0 3V7Q0 10 3 10T6 7V3Q6 0 3 0Z',
    '1':'M0 3L3 0V10M0 10H6',
    '2':'M0 2.5C0 -1 6 -1 6 2.5Q6 4 4 6L0 10H6',
    '3':'M0 0H6L2.5 4Q6 4 6 7C6 10.5 1.5 11 0 8.5',
    '5':'M6 0H.5L0 4.9C2 3 6 3.5 6 7S1 11 0 8.6',
    'A':'M0 10L3 0 6 10M1.3 6H4.7', 'V':'M0 0L3 10 6 0',
    ':':'M1 3v.6M1 8v.6'
  };
  function label(root,x,y,text,size,ink,anchor='start'){
    const s=size/11;
    const width=Array.from(text).reduce((n,c)=>n+(c===':'?4:9),-3);
    const left=x-s*width*(anchor==='end'?1:anchor==='middle'?.5:0);
    const g=group(root,{transform:'translate('+left+' '+(y-10*s)+') scale('+s+')'});
    let at=0;
    for(const c of text){
      const letter=line(g,glyphs[c],ink,.94,.87);
      letter.setAttribute('transform','translate('+at+' 0)');
      letter.setAttribute('vector-effect','non-scaling-stroke');
      at+=c===':'?4:9;
    }
  }
  function guide(root,d,opacity=.31,dash=''){
    const p=line(root,d,'#79bfdf',.82,opacity);
    p.setAttribute('vector-effect','non-scaling-stroke');
    if(dash)p.setAttribute('stroke-dasharray',dash);
  }
  function ramp(defs,id,from,to,attrs={}){
    const gradient=add(defs,'linearGradient',{id,...attrs});
    add(gradient,'stop',{'stop-color':from,offset:0});
    add(gradient,'stop',{'stop-color':to,offset:1});
    return 'url(#'+id+')';
  }
  function viewfinder(root,x,y,w,h,s){
    const inset=Math.min(w*.065,h*.077,22*s),len=12*s;
    const g=group(root);
    const tick=Math.min(5*s,inset*.8);
    // Witness lines, corner overrun and a centre axis on the drawing plane.
    for(const X of [x,x+w])for(const Y of [y,y+h]){
      guide(g,'M'+(X-tick)+' '+Y+'h'+(2*tick)+'M'+X+' '+(Y-tick)+'v'+(2*tick),.65);
    }
    guide(g,'M'+(x+w/2)+' '+(y-tick)+'v'+(h+2*tick)+'M'+(x-tick)+' '+(y+h/2)+'h'+(w+2*tick),.32,'14 5 2 5');
    for(const u of [-1,1])for(const v of [-1,1]){
      const a=x+w/2+u*(w/2-inset),b=y+h/2+v*(h/2-inset);
      line(g,'M'+(a-u*len)+' '+b+'H'+a+'v'+(-v*len),'#a3dbe9',1.04*s,.57);
    }
    for(const k of [-1,1]){
      const x0=x+w/2,y0=y+h/2;
      line(g,'M'+x0+' '+(y0+k*(h/2-inset))+'v'+(-k*6*s)+
        'M'+(x0+k*(w/2-inset))+' '+y0+'h'+(-k*6*s),'#93bed9',s,.49);
    }
    return g;
  }
  function transport(root,x,y,w,s){
    const g=group(root,{transform:'translate('+x+' '+y+') scale('+s+')'});
    const width=w/s,mid=width/2,small=width<460;
    const ink='#b5d9ec',icon=(at,d,color=ink)=>line(group(g,{transform:'translate('+at+' 0)'}),d,color,1.12);
    label(g,0,4,small?'00:00:00':'00:00:00:00',small?11.5:12.5,cyan);
    const compass=group(g,{transform:'translate('+mid+' 0)'});
    guide(compass,'M-23 0H23M0 -18V18M-6 -13V13M9 -11V11',.39);
    guide(compass,'M-13 0a13 13 0 1 0 26 0a13 13 0 1 0 -26 0',.69,'13 3 2 3');
    line(compass,'M-6 -8.6L9 0L-6 8.6Z',cyan,1.38);
    guide(g,'M0 -8H'+(small?53:83)+'M0 8H'+(small?53:83),.31);
    guide(g,'M'+(mid-(small?44:84))+' 0H'+(mid+(small?44:84)),.32,'5 3 1 3');
    for(const side of [-1,1]){
      const direction=group(g,{transform:'translate('+mid+' 0) scale('+side+' 1)'});
      line(direction,'M26 -6L34 0L26 6Z M37 -6V6',ink,1.36);
      if(!small)line(direction,'M57 -5L64 0L57 5Z M65 -5L72 0L65 5Z',ink,1.25,.8);
    }
    if(width>305)icon(width-45,'M-9 -3H-5L0 -7V7L-5 3H-9Z M3 -3Q6 0 3 3 M6 -6Q12 0 6 6');
    icon(width-9,'M-8 -3V-7H-3 M3 -7H8V-3 M8 3V7H3 M-3 7H-8V3');
    return g;
  }

  // Three independent masks follow the ink in local drawing coordinates.
  // The camera and the lights use precisely the same transform.
  function timeline(root,defs,width){
    const rig=group(root,{class:'cut'});
    const channel=width<465?28:53,span=width-channel,units=width<465?3:6;
    const leadIn=group(rig,{class:'guides'});
    guide(leadIn,'M-2 34H51M-2 58H32M-2 66H53M-2 90H43',.33,'19 4 1 4');
    guide(leadIn,'M-1 78H72M-1 46H48M-1 0H60',.5,'3 4');
    guide(leadIn,'M0 27V62M0 63V96M-1 78h2M-1 46h2',.33);
    const lanes=[78,46,0].map((y,i)=>{
      const id='cut-row-'+i;
      const clip=add(defs,'clipPath',{id,clipPathUnits:'userSpaceOnUse'});
      const mask=add(clip,'rect',{x:-2,y:-8,width:0,height:112});
      const g=group(rig,{'clip-path':'url(#'+id+')'});
      return {mask,g,y};
    });
    const [{g:audio},{g:video},{g:ruler}]=lanes;
    const steel='#92b5c7',mint='#6af3d5';
    const pencil=(g,d,c,weight=1,opacity=1)=>{
      const path=line(g,d,c,weight,opacity);
      path.setAttribute('vector-effect','non-scaling-stroke');
      return path;
    };
    for(const [g,y] of [[ruler,0],[video,30],[audio,62]]){
      pencil(g,'M0 '+y+'H'+width+'M'+channel+' '+y+'v32','#79aac4',1,.5);
    }
    pencil(audio,'M0 94H'+width,'#79aac4',1,.5);
    for(let i=0;i<=units;i++){
      const x=channel+span*i/units;
      guide(ruler,'M'+x+' -5V34',.48,'9 3 1 3');
      label(ruler,x+(i===0?5:0),23,'00:'+String(30*i/units).padStart(2,'0'),10.2,steel,i===units?'end':i?'middle':'start');
      if(i===units)continue;
      let ticks='';
      for(let j=0;j<20;j++){
        ticks+='M'+(x+j*span/(20*units))+' 0v'+(!j?9:j===10?6:j%2?1.65:3);
      }
      pencil(ruler,ticks,steel,1,.73);
    }
    label(video,1,50,'V1',11.5,'#9ecfe4');
    label(audio,1,82,'A1',11.5,mint);
    if(channel>30){
      pencil(video,'M27 46Q35 36 43 46Q35 56 27 46Z M32.5 46a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0',steel,1.15);
      pencil(audio,'M28 76H31L35 72V84L31 80H28Z M38 76Q40 78 38 80 M41 74Q45 78 41 82',steel,1.16);
    }
    const cuts=[0,.237,.395,.728,.837,1],tones=[cyan,iris,cyan,pink,iris];
    for(let i=0;i<cuts.length-1;i++){
      const a=channel+span*cuts[i]+2.2,b=channel+span*cuts[i+1]-1;
      const tone=tones[i];
      guide(video,'M'+a+' 27V64M'+b+' 30V61M'+(a-3)+' 46H'+(b+3),.46,'9 4 2 4');
      guide(video,'M'+(a-2)+' 34h6M'+(b-4)+' 58h6M'+a+' 31v6M'+b+' 55v6',.8);
      add(video,'rect',{x:a,y:34,width:b-a,height:24,rx:.8,fill:'none',
        stroke:tone,'stroke-opacity':.78,'stroke-width':1,'vector-effect':'non-scaling-stroke'});
      pencil(video,'M'+(a+1.8)+' 34H'+(b-1.8),tone,1.32,.92);
      // Fine hatching follows each cut, with different registration at the seams.
      let hatch='';
      for(let j=a-15;j<b-3;j+=5.4){
        const left=Math.max(a+1.6,j),right=Math.min(b-1.6,j+18);
        hatch+='M'+left+' '+(56-left+j)+'L'+right+' '+(56-right+j);
      }
      pencil(video,hatch,tone,.75,.29);
      if(b-a>30)pencil(video,'M'+(a+5)+' 42v9m3 -9v9M'+(b-5)+' 42v9',tone,1.15,.85);
    }
    const start=channel+2.2;
    pencil(audio,'M'+start+' 66H'+(width-1)+'V90H'+start+'Z',mint,.92,.58);
    pencil(audio,'M'+start+' 78H'+(width-1),mint,.82,.54);
    const inner=span-10;
    // Draft the modulation envelope, then plot fine sample strokes inside it.
    // All of these paths are clipped by the pen's current position.
    let peaks='',troughs='',samples='',ticks='',grid='';
    const heights=[],guides=[];
    let from=0;
    const count=Math.ceil(inner/2.23);
    for(let j=0;j<=count;j++){
      const u=j/count,x=(channel+5+inner*u).toFixed(2);
      const tone=15*u+1.41*Math.sin(20*u);
      const a=1.2+9.15*Math.sin(tone)**2;
      const value=a*(.24+.76*Math.abs(Math.cos(j*1.18)*Math.sin(j*.59+.4)));
      heights.push((j%2?1:-1)*value);
      samples+='M'+x+' '+(78-value).toFixed(2)+'v'+(value*2).toFixed(2);
      const hi=x+' '+(78-a).toFixed(2),lo=x+' '+(78+a).toFixed(2);
      peaks+=(j?'L':'M')+hi;
      troughs+=(j?'L':'M')+lo;
      if(j%10===0){
        ticks+='M'+x+' 64v4m0 20v4';
        grid+='M'+x+' 63V93';
      }
      // At macro scale a full dashed envelope spans tens of thousands
      // of pixels. Split on grid marks so only nearby dashes need painting.
      if(j===count || (j>0 && j%20===0)){
        const node=group(audio);
        guide(node,grid,.24,'5 5');
        guide(node,ticks,.66);
        guide(node,peaks+troughs,.51,'8 4 2 4');
        guides.push({node,from,to:+x,visible:true});
        from=+x;
        peaks='M'+hi;
        troughs='M'+lo;
        grid=ticks='';
      }
    }
    const bars=pencil(audio,samples,mint,1.08,.94);
    const close=group(audio);
    const wave=pencil(close,'',mint,1.56,.95),knots=pencil(close,'',pink,1.02,.88);
    // Plot only the visible samples. Unfurl each peak behind the tip so
    // even at maximum zoom the pen never jumps between the two envelopes.
    const step=inner/count,x0=channel+5;
    function trace(end,reach,detail){
      for(const strip of guides){
        const visible=strip.to>=end-reach && strip.from<=end;
        if(visible===strip.visible)continue;
        strip.visible=visible;
        strip.node.style.display=visible?'':'none';
      }
      if(!detail)return;
      let d='',dots='',prevX,prevY;
      function plot(x,y){
        const pt=x.toFixed(2)+' '+y.toFixed(2);
        if(d){
          const dx=(x-prevX)*.41;
          d+='C'+(prevX+dx).toFixed(2)+' '+prevY.toFixed(2)+' '+(x-dx).toFixed(2)+' '+y.toFixed(2)+' '+pt;
        }else d='M'+pt;
        prevX=x;
        prevY=y;
      }
      const first=Math.max(0,Math.floor((end-reach-x0)/step));
      for(let j=first;j<=count;j++){
        const x=x0+step*j;
        if(x>=end)break;
        const y=78+heights[j]*ease(end-x,0,1.6*step);
        plot(x,y);
        if(j%4===0 && end-x>1.6*step){
          dots+='M'+x.toFixed(2)+' '+y.toFixed(2)+'m-.13 0a.13 .13 0 1 0 .26 0a.13 .13 0 1 0 -.26 0';
        }
      }
      if(d)plot(end,78);
      wave.setAttribute('d',d);
      knots.setAttribute('d',dots);
    }
    const head=group(rig,{transform:'translate('+(channel+1.5)+' 0)'});
    pencil(head,'M0 3V96',pink,1.26);
    pencil(head,'M-5 -4H5V3L0 8L-5 3Z',pink,1.27);
    return {rig,lanes,head,width,bars,close,leadIn,trace};
  }

  // Positions are taken from the sketch. Each tuple gives the left edge,
  // top and width. Slots 3 and 4 are the two landscape shots.
  const wide=[[0,0,244],[288,147,260],[590,58,248],
    [884,43,374],[977,344,365],[1384,32,222]];
  const square=[[0,23,134],[151,58,128],[305,0,139],
    [40,301,242],[311,316,260],[467,34,138]];
  const tall=[[0,0,105],[121,36,108],[249,7,103],
    [0,255,181],[24,378,179],[219,245,133]];
  function screens(root,defs,w,top,bottom,s,tw){
    const height=bottom-top,aspect=tw/height;
    const scheme=aspect>1.86?wide:aspect>.96?square:tall;
    const frames=scheme.map(([x,y,b],i)=>({x,y,b,h:b*(i===3||i===4?9/16:16/9)}));
    const W=Math.max(...frames.map(f=>f.x+f.b)),H=Math.max(...frames.map(f=>f.y+f.h));
    // Stretch the gaps on intermediate viewports, keeping every frame true
    // to its aspect and both edges clear of the navigation and transport.
    const span=Math.min(tw,height*3.6),k=Math.min(span/W,height/H);
    const focus=scheme===tall?1:2;
    const reels=group(root,{class:'reels'});
    const surfaces=frames.map((f,i)=>{
      const fw=f.b*k,fh=f.h*k;
      const x=(w-span)/2+f.x*(span-fw)/(W-f.b),y=top+f.y*(height-fh)/(H-f.h);
      const panel=group(reels,{class:'screen',transform:'translate('+x+' '+y+')'});
      const r=Math.min(5*s,fw*.04,fh*.06);
      add(panel,'rect',{class:i===focus?'monitor':'preview',width:fw,height:fh,rx:r,fill:'none'});
      const detail=viewfinder(panel,0,0,fw,fh,Math.min(s,fw/135,fh/132));
      const ink=ramp(defs,'edge-'+i,i%2?'#84bcff':cyan,[iris,pink,iris][i%3],{x2:1,y2:.95});
      // One continuous stroke around each panel, starting near the foot.
      const d='M'+r+' '+fh+'Q0 '+fh+' 0 '+(fh-r)+'V'+r+'Q0 0 '+r+' 0H'+(fw-r)+
        'Q'+fw+' 0 '+fw+' '+r+'V'+(fh-r)+'Q'+fw+' '+fh+' '+(fw-r)+' '+fh+'Z';
      const path=line(panel,d,ink,clamp(1.16*s,1,1.84));
      path.setAttribute('pathLength',1);
      path.setAttribute('stroke-dasharray','1 1');
      const pen=group(panel,{class:'helper'});
      const color=[2,0,1,2,1,0][i];
      const tail=line(pen,d,colors[color],1.68,.92);
      tail.setAttribute('pathLength',1);
      const tip=lights.tip(pen,color);
      return {panel,detail,path,length:path.getTotalLength(),pen,tail,tip,
        fw,fh,cx:x+fw/2,cy:y+fh/2};
    });
    const {fw,fh,cx,cy}=surfaces[focus];
    return {reels,surfaces,fw,fh,cx,cy};
  }
  function compose(w,h){
    const portrait=h>w;
    const s=portrait?clamp(Math.min(w/408,h/514),.72,1.4):clamp(Math.min(w/852,h/548),.55,1.55);
    const margin=clamp(h*.029,5,32);
    const tw=w*(portrait?.888:.868),l=(w-tw)/2;
    const ruler=h-margin-96*s,bottom=ruler-55*s;
    const root=document.createDocumentFragment(),defs=add(root,'defs');
    const cut=timeline(root,defs,tw/s);
    const stage=screens(root,defs,w,margin,bottom,s,tw);
    const controls=transport(stage.reels,l,bottom+27*s,tw,s);
    controls.setAttribute('fill','none');
    const loader=group(root,{class:'loader',fill:'none'});
    const edges=colors.map((c,i)=>{
      // A horizontal or vertical edge has an empty SVG bounding box.
      // Define each blend along the edge in actual screen coordinates.
      const ink=ramp(defs,'beam-'+i,c,colors[(i+1)%3],{gradientUnits:'userSpaceOnUse'});
      return {gradient:defs.lastElementChild,path:line(loader,'',ink,clamp(1.28*s,1,2),.82)};
    });
    svg.setAttribute('viewBox',[-w/2,-h/2,w*2,h*2].join(' '));
    svg.replaceChildren(root);
    lights(0,null);
    return {w,h,s,l,ruler,cut,controls,edges,loader,...stage};
  }

  const curve=(a,b,c,d,u)=>{
    const v=1-u;
    return {
      x:v**3*a.x+3*u*v*(v*b.x+u*c.x)+u**3*d.x,
      y:v**3*a.y+3*u*v*(v*b.y+u*c.y)+u**3*d.y
    };
  };
  const attenuation=(node,k)=>node.setAttribute('opacity',k);
  let layout,flight,elapsed=0,playing=false,approach=0,settled=false;
  const traceTime=3.96;
  // Pitch a single drawing plane into perspective. Its SVG paths stay sharp
  // because the dolly changes their drawing scale before the plane is tilted.
  // Project the three foreground lights through that same lens in CSS pixels.
  function camera(t,p,advance){
    const {w,h,s,l,ruler,cut}=layout;
    const macro=ease(p,.03,.28),pull=ease(p,.46,.98);
    const level=ease(t/traceTime,.74,1.12);
    const pitch=(.79+.14*macro-.34*pull)*(1-level);
    const yaw=(-.41-.23*macro+.97*ease(p,.27,.82))*(1-level);
    const lens=Math.max(w*.88,h*1.38);
    const sx=Math.sin(pitch),cx=Math.cos(pitch),sz=Math.sin(yaw),cz=Math.cos(yaw);
    const first=Math.min(h/84,w/92),close=Math.min(h/18,w/19.5);
    const mag=s*Math.pow(mix(first,close,macro)/s,1-pull);
    const start=flight?clamp(flight.points[1].x-.055,.28,.79):.395;
    const aim=mix(start,.7,ease(p,0,.32))-.08*ease(p,.33,.67);
    const focus=43+33*ease(p,0,.215)-30*ease(p,.51,.8);
    const x=mix(w*aim,l+s*cut.width*advance,pull);
    const y=mix(h*(.47-.101*macro),ruler+s*focus,pull);
    // In a tall viewport, far corners project back into view on the turn.
    // Keep the raster bounded while the pens are still in close-up.
    svg.style.overflow=w<h*1.6 && mag/s<4.5 && level<1?'visible':'';
    svg.style.transformOrigin=(x+w/2)+'px '+(y+h/2)+'px';
    svg.style.transform=level===1?'none':
      'perspective('+lens+'px) rotateX('+pitch+'rad) rotateZ('+yaw+'rad)';
    return {mag,left:x-advance*cut.width*mag,top:y-focus*mag,project(dx,dy){
      const v=sz*dx+cz*dy,scale=lens/(lens-v*sx);
      return {x:x+(cz*dx-sz*dy)*scale,y:y+cx*v*scale};
    },focus};
  }
  function drawCut(t){
    const {w,h,s,l,ruler,offset,cut,reels,surfaces}=layout;
    const {rig,head,lanes,width}=cut;
    const progress=clamp(t/traceTime,0,1);
    // Ease the travelling speed at macro scale without stopping the camera.
    const advance=progress+.101*Math.sin(tau*progress/.82)*(1-ease(progress,.56,.82));
    const {mag,left,top,focus,project}=camera(t,progress,advance);
    rig.setAttribute('transform','translate('+left+' '+top+') scale('+mag+')');
    attenuation(head,ease(progress,.67,.97));
    const detail=ease(mag/s,4,9);
    attenuation(cut.bars,.94-.68*detail);
    attenuation(cut.close,detail);
    cut.leadIn.setAttribute('transform','translate('+advance*width+' 0)');
    attenuation(cut.leadIn,ease(progress,0,.05)*(1-ease(progress,.71,.92)));
    const zoom=mag/s;
    reels.setAttribute('transform','translate('+(left-l*zoom)+' '+(top-ruler*zoom)+') scale('+zoom+')');
    surfaces.forEach((screen,i)=>outline(screen,i,progress,zoom));
    return lanes.map(({mask,y},i)=>{
      const lead=(i-1)*Math.min(4,w*.079/mag)*Math.sin(Math.PI*progress);
      const span=advance*width+lead;
      if(i===0)cut.trace(span,2*w/mag+12,detail);
      mask.setAttribute('width',progress?span+2+2*ease(progress,.99,1):0);
      const tip=project(lead*mag,(y-focus)*mag);
      if(t>=0)return tip;
      const prev=flight?.points[i],u=clamp(elapsed/approach,0,1);
      const a=prev?prev.x*w:-16;
      const b=prev?prev.y*innerHeight-offset:tip.y+mag*(i-1)*6;
      return {x:mix(a,tip.x,u*(2-u)),y:mix(b,tip.y,ease(u)),alpha:mix(prev?.alpha??1,1,ease(u,0,.3))};
    });
  }
  // As the camera lifts, the extra lights are already on the last sides.
  // Land the lower edges at slightly different times before the cut ends.
  const finishAt=[.971,.935,.998,.957,.898,.945];
  function outline(screen,i,progress,zoom){
    const u=clamp(1+(progress-finishAt[i])/.45,0,1);
    // Non-scaling strokes also change how browsers interpret dash length
    // under zoom. Adjust only the width so the dash still ends on the tip.
    screen.path.setAttribute('stroke-width',clamp(1.16*layout.s,1,1.84)/zoom);
    if(screen.last===u)return;
    screen.last=u;
    const ink=.7*u+.3*ease(u);
    attenuation(screen.panel,u?1:0);
    attenuation(screen.detail,.8*ease(u,.55,1));
    screen.path.setAttribute('stroke-dashoffset',1-ink);
    const alpha=ease(u,0,.12)*(1-ease(u,.93,1));
    attenuation(screen.pen,alpha);
    if(!alpha)return;
    // The luminous tail is a second dash on the same rounded rectangle.
    // Both the core and its trail stay in CSS pixels during the pullback.
    const p=screen.path.getPointAtLength(screen.length*ink);
    const span=32/(screen.length*zoom);
    screen.tail.setAttribute('stroke-width',1.74/zoom);
    screen.tail.setAttribute('stroke-dasharray',span+' 1');
    screen.tail.setAttribute('stroke-dashoffset',span-ink);
    screen.tip.setAttribute('transform','translate('+p.x+' '+p.y+') scale('+
      clamp(layout.s*.86,.66,1)/zoom+')');
  }

  const gather=.86;
  function frame(){
    const {w,h,fw,fh,cx,cy,s,controls,edges,loader}=layout;
    const t=elapsed-approach,done=t-traceTime,spin=elapsed-(approach+traceTime+gather);
    const pens=settled?null:drawCut(t);
    if(!settled)attenuation(controls,ease(done,-.39,0));
    const rotation=Math.max(0,spin);
    const angle=tau*(rotation-.09*(1-Math.exp(-rotation/.09)))/2.62;
    const radius=Math.min(fw*.26,fh*.15,Math.max(28*s,fh*.109),72)*
      (1+.14*Math.sin(tau*rotation/1.94));
    const points=colors.map((_,i)=>{
      if(done<=0)return pens[i];
      const a=angle+tau*(i+1)/3-tau/4;
      const target={x:cx+radius*Math.cos(a),y:cy+radius*Math.sin(a)};
      if(spin>=0)return target;
      const start=pens[i],u=done/gather;
      const bend={x:Math.min(w-8,start.x+w*.059),y:start.y-h*[.19,.3,.48][i]};
      const near={x:cx+fw*[.61,-.32,.25][i],y:cy+fh*[.24,.46,-.42][i]};
      return curve(start,bend,near,target,u+u*u*(1-u));
    });
    settled=spin>=0;
    const connect=ease(spin,-.27,0);
    attenuation(loader,connect);
    if(connect)edges.forEach(({path,gradient},i)=>{
      const a=points[i],b=points[(i+1)%3];
      gradient.setAttribute('x1',a.x);gradient.setAttribute('y1',a.y);
      gradient.setAttribute('x2',b.x);gradient.setAttribute('y2',b.y);
      path.setAttribute('d','M'+a.x+' '+a.y+'L'+b.x+' '+b.y);
    });
    const scale=clamp(s,.76,1.3);
    lights(elapsed*1000,points,mix(flight?.size??scale,scale,ease(elapsed,0,.62)));
  }

  function buttons(){
    play.hidden=repeat.hidden=reduced.matches;
    action(section,playing?'Пауза':'Продолжить',playing);
  }
  function restart(_id,_handoff,sparks){
    flight=sparks;
    approach=flight?.36:.26;
    elapsed=reduced.matches?approach+traceTime+gather:0;
    playing=!reduced.matches;
    settled=false;
    lights(0,null);
    buttons();
    // The outgoing plate has already released its lights. Render in the
    // same turn, before the browser can composite an empty in-between frame.
    fit();
    if(layout)frame();
  }
  function fit(){
    // SVG and the light overlay share fractional CSS pixels at all zooms.
    const {width:w,height:h,top}=host.getBoundingClientRect();
    if(!w||!h)return;
    if(layout?.w!==w||layout.h!==h){
      layout=compose(w,h);
      settled=false;
    }
    layout.offset=top;
  }
  function render(dt){
    if(!layout)fit();
    if(!layout)return false;
    if(playing)elapsed+=Math.min(60,dt)/1000;
    frame();
    return playing;
  }
  const invalidate=clock(section,render,restart);
  new ResizeObserver(()=>{
    fit();
    if(!section.inert&&layout)frame();
  }).observe(host);
  play.onclick=()=>{cancelAutomatic();playing=!playing;buttons();invalidate()};
  repeat.onclick=()=>{cancelAutomatic();restart();invalidate()};
  reduced.addEventListener('change',()=>{restart();invalidate()});
  play.disabled=repeat.disabled=false;
});
