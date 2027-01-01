// Each light draws its own orbit and peels away before the loop closes.
DesignAssets.define('seal',canvas=>{
  function svg(parent,name,attrs){
    const n=document.createElementNS('http://www.w3.org/2000/svg',name);
    for(const [key,value] of Object.entries(attrs))n.setAttribute(key,value);
    parent.append(n);return n;
  }
  const mark=svg(canvas.parentElement,'svg',{
    class:'seal',viewBox:'-54 -54 108 108','aria-hidden':'true'
  });
  const period=720,checked=408,leave=period*.75;
  const tracks=Sources.palette().map((stroke,i)=>{
    const angle=60+120*i,rad=angle*Math.PI/180;
    const path=svg(mark,'path',{
      d:'M0 20a48 20 0 1 1 0 -40a48 20 0 1 1 0 40',
      transform:'rotate('+angle+')',stroke,'stroke-width':1.06,opacity:.81,
      pathLength:1,'stroke-dasharray':'1 1'
    });
    const length=path.getTotalLength();
    return {path,point(t){
      // Use arc length for both the dash and the moving tip.
      const {x,y}=path.getPointAtLength(length*t);
      return [Math.cos(rad)*x-Math.sin(rad)*y,Math.sin(rad)*x+Math.cos(rad)*y];
    }};
  });
  const check=svg(mark,'path',{d:'M-15 -1 Q-10 1 -6 11 C-2 6 7 -7 16 -12',
    stroke:'#93ffe2','stroke-width':4.1,pathLength:1,'stroke-dasharray':'1 1'});
  let cx,cy,size;
  function place(w,h,corner,safe){
    const x=w*corner.x,y=h*corner.y;
    size=Math.max(42,Math.min(148,57+w*.106,(y-safe-3)*.97));
    cx=Math.min(w-size*.59,x-size*.4);
    cy=Math.max(safe+size*.55,y-size*.69);
    Object.assign(mark.style,{left:(cx-size/2)+'px',top:(cy-size/2)+'px',
      width:size+'px',height:size+'px'});
  }
  function point(i,ms){
    const phase=Math.max(0,ms)/period;
    const [x,y]=tracks[i].point(Math.min(1,phase));
    return {x:cx+x*size/108,y:cy+y*size/108};
  }
  function draw(ms,focus,depth,departure=0){
    const ease=DesignMotion.ease;
    mark.style.display=ms>0&&focus<.32&&depth<.65?'':'none';
    if(mark.style.display==='none')return;
    mark.style.opacity=(1-ease(focus,0,.32))*(1-ease(depth,0,.65));
    mark.style.transform='translateX('+(-90*depth)+'%) scale('+(1-.42*depth)+')';
    const arc=Math.min(1,ms/period+departure);
    for(const {path} of tracks)path.setAttribute('stroke-dashoffset',1-arc);
    const u=ease(ms,88,checked);
    check.style.visibility=u?'':'hidden';
    check.setAttribute('stroke-dashoffset',1-u);
    check.setAttribute('transform','scale('+(1+.12*(ease(ms,292,checked)-ease(ms,checked,leave)))+')');
  }
  return {draw,point,place,checked,leave,period,get size(){return size}};
});
