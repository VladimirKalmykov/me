// A small guilloche drawn in the plane of the composition. All motion
// takes its time from the packaging player, including the single reflection.
DesignAssets.define('seal',canvas=>{
  const ns='http://www.w3.org/2000/svg';
  function svg(parent,name,attrs){
    const node=document.createElementNS(ns,name);
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
    parent.append(node);
    return node;
  }
  const mark=svg(canvas.parentElement,'svg',{
    class:'seal',viewBox:'-54 -54 108 108','aria-hidden':'true'
  });
  mark.style.display='none';
  const plate=svg(mark,'g',{});
  const stroke=(d,color,width,opacity=1)=>svg(plate,'path',{
    d,stroke:color,'stroke-width':width,opacity,pathLength:1,'stroke-dasharray':'1 1'
  });
  // Rotate only the starting point of the pen. The circle and every
  // strand share the plate's origin throughout the opening and recoil.
  const circle=svg(plate,'circle',{
    cx:0,cy:0,r:31,transform:'rotate(-121.065)',stroke:'#90f9df',
    'stroke-width':1.36,pathLength:1,'stroke-dasharray':'1 1'
  });
  const tau=2*Math.PI;
  // Each strand has a different radial offset and phase. Turning the
  // strands outwards from one circle opens the little woven loops.
  const count=8, samples=288;
  function point(a,f){
    const wave=12*a+4.8*f;
    const r=36+7*f+(3.4+1.15*f)*Math.cos(wave)-.52*Math.cos(2*wave);
    return [r*Math.cos(a),r*Math.sin(a)];
  }
  const wires=Array.from({length:count},(_,i)=>{
    const f=i/(count-1);
    let d='';
    for(let j=0;j<samples;j++){
      const [x,y]=point(tau*j/samples-1.95,f);
      d+=(j?'L':'M')+x.toFixed(2)+' '+y.toFixed(2);
    }
    const rim=i===count-1;
    const path=stroke(d+'Z',rim?'#97ffe5':i<2?'#78cce5':'#56f5cf',
      rim?1.63:1,rim?1:.48+.37*f);
    return {path,f};
  });
  // The line doubles back very slightly at the heel, then trails off
  // into a finer second strand at the end of the upstroke.
  const check=stroke('M-18.6 -1.7 Q-12 1 -6.6 13.1 C-2 6.7 8.6 -8.8 21.8 -15.8','#8affe0',4.15);
  const cut=stroke('M-13 4.9 Q-8 10 -6.3 16 Q9 -5 23 -14.4','#caffee',1.25);
  // Centre the visible ink, including the round cap and the finer heel.
  for(const path of [check,cut])path.setAttribute('transform','translate(-1.6 .625)');
  const glint=svg(plate,'g',{opacity:0});
  const streaks=['#84ffe9','#faffec','#fff1c5'].map((stroke,i)=>
    svg(glint,'path',{stroke,'stroke-width':1.1+i*.66}));
  const spark=svg(glint,'path',{fill:'#fffadd',stroke:'none',
    d:'M0 -8 Q.7 -.9 7 0 Q.7 .7 0 8 Q-.65 .7 -7 0 Q-.65 -.9 0 -8'});
  // The reflection follows the pen up the long leg, crosses the outer
  // crest at contact and fades as the plate springs back.
  const checked=650,litAt=checked-146,stillAt=checked+144;
  function place(w,h,corner,safe){
    const x=w*corner.x,y=h*corner.y;
    const headroom=y-safe;
    const size=Math.max(30,Math.min(140,40+w*.095,(headroom-3)*.87));
    const cx=Math.min(w-size*.55,x-size*.45);
    const cy=Math.max(safe+size*.55,y-size*.86);
    Object.assign(mark.style,{left:(cx-size/2)+'px',top:(cy-size/2)+'px',
      width:size+'px',height:size+'px'});
  }
  const unit=t=>Math.max(0,Math.min(1,t));
  const ease=t=>{const x=unit(t);return x*x*(3-2*x)};
  function ink(path,p){
    path.style.visibility=p>0?'visible':'hidden';
    path.setAttribute('stroke-dashoffset',1-p);
  }
  function shine(t){
    const light=ease(t/.16)*ease((1-t)/.28);
    glint.setAttribute('opacity',light);
    if(!light)return;
    const a=-2.49+2.86*(.6*t+.4*ease(t));
    streaks.forEach((path,i)=>{
      const start=a-(.65-i*.24)*light;
      let d='';
      for(let j=0;j<=32;j++){
        const [x,y]=point(start+(a-start)*j/32,1);
        d+=(j?'L':'M')+x+' '+y;
      }
      path.setAttribute('d',d);
    });
    const [x,y]=point(a,1);
    spark.setAttribute('transform','translate('+x+' '+y+') rotate(14) scale('+
      (light*(.45+.62*Math.exp(-80*(t-.53)**2)))+')');
  }
  let last=-1;
  function draw(ms,focus,depth){
    if(ms<=0||focus>=.32||depth>=.65){
      mark.style.display='none';
      last=-1;
      return;
    }
    mark.style.display='';
    mark.style.opacity=(1-ease(focus/.32))*(1-ease(depth/.65));
    mark.style.transform='translateX('+(-90*depth)+'%) scale('+(1-.42*depth)+')';
    const t=Math.min(stillAt,ms);
    if(t===last)return;
    if(last<500){
      ink(circle,1-(1-unit(t/255))**2);
      for(const {path,f} of wires){
        const at=t-75-f*86;
        const progress=unit(at/310);
        ink(path,1-(1-progress)**1.55);
        const lift=1-ease(at/335);
        path.setAttribute('transform','rotate('+(-lift*(15+f*10))+') scale('+(1-lift*(.16+f*.18))+')');
      }
    }
    if(last<checked){
      ink(check,ease((t-360)/290));
      ink(cut,ease((t-429)/221));
    }
    const impact=1-.066*ease((t-563)/87)+.093*ease((t-650)/64)-.027*ease((t-714)/80);
    plate.setAttribute('transform','scale('+impact+')');
    shine((t-litAt)/(stillAt-litAt));
    last=t;
  }
  return {draw,place,checked,stillAt};
});
