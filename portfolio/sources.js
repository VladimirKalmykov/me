// Shared silhouette for the small signature and the full-size currents.
// This module has no drawing loop. Full scenes load their renderer on demand.
const Sources=(()=>{
  'use strict';
  const tau=Math.PI*2;
  const names=['development','design','media'];
  function palette(){
    const css=getComputedStyle(document.documentElement);
    return names.map(key=>css.getPropertyValue('--source-'+key).trim());
  }
  // A point stays on its own ray. Only modal amplitudes vary over time.
  // Precompute the directions and spatial modes once for each filament.
  function profile(index,layer,count){
    const {cos,sin}=Math;
    const offset=tau*index/3;
    const phase=layer*.94;
    const rays=[];
    for(let k=0;k<count;k++){
      const a=tau*k/count-Math.PI/2;
      const beat=Math.max(0,cos(a+offset-.55))**8;
      const echo=Math.max(0,cos(a+offset+1.87))**9;
      rays.push({
        dx:cos(a),dy:sin(a),x:0,y:0,
        five:cos(5*a+offset+phase),three:sin(3*a-offset-phase*.65),
        seven:cos(7*a+index+phase*.37),two:sin(2*a-offset+phase*.63),
        local:beat-echo*.74
      });
    }
    return t=>{
      const u=t*1.13+index*1.33;
      const a=.095+.067*cos(2*u)+.032*sin(5*u+phase);
      const b=.033+.064*sin(3*u+.9+phase*.56);
      const c=.035*cos(4*u+phase)+.013*sin(7*u);
      const d=.043*sin(u-.8)+.019*cos(3*u+phase);
      const kick=.101*((1+cos(3*u+1.1))*.5)**6-.063*((1+sin(2*u-1.7))*.5)**5;
      for(const p of rays){
        const radius=1+p.five*a+p.three*b+p.seven*c+p.two*d+p.local*kick;
        p.x=p.dx*radius;
        p.y=p.dy*radius;
      }
      return rays;
    };
  }

  const mark=document.querySelector('.signature');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const paths=Array.from(mark.querySelectorAll('g'),(g,i)=>{
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    const shape=profile(i,0,50);
    const scale=14.15+.84*i;
    function geometry(t){
      const points=shape(t);
      let d='';
      for(let k=0;k<points.length;k++){
        const p=points[k];
        d+=(k?'L':'M')+(p.x*scale).toFixed(2)+' '+(p.y*scale).toFixed(2);
      }
      return d+'Z';
    }
    path.setAttribute('d',geometry(0));
    g.append(path);
    return {path,geometry};
  });

  // The small SVG interpolates radial poses natively. It has no frame loop
  // of its own, and its three centres stay at the same point in every pose.
  function animateMark(){
    if(still.matches){mark.pauseAnimations();return}
    for(const {path,geometry} of paths){
      if(path.firstChild)continue;
      const anim=document.createElementNS('http://www.w3.org/2000/svg','animate');
      anim.setAttribute('attributeName','d');
      anim.setAttribute('dur','8.8s');
      anim.setAttribute('repeatCount','indefinite');
      anim.setAttribute('values',Array.from({length:49},(_,k)=>geometry(k*tau/(1.13*48))).join(';'));
      path.append(anim);
    }
    mark.unpauseAnimations();
  }
  still.addEventListener('change',animateMark);
  requestAnimationFrame(()=>requestAnimationFrame(animateMark));
  let introduced=false;
  function show(id){
    if(id==='expertise')introduced=true;
    const kind={architecture:'development',kiosks:'development',packaging:'design',booklet:'design',media:'media'};
    mark.dataset.tone=introduced&&kind[id]||'all';
  }
  return {palette,profile,show};
})();
