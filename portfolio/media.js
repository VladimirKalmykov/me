DesignAssets.define('media',()=>DesignAssets.get('engineering')('media',Infinity,canvas=>{
  const {frame,media,colors,glow,ctx}=DesignAssets.get('currents')(canvas);
  return (t,w,h,dpr)=>{
    frame(w,h,dpr);
    const r=Math.min(w,h)*.319;
    ctx.translate(w*.5,h*.5);
    glow(0,0,1.61*r,colors[2],.12);
    media(r,t,DesignMotion.ease(t,0,1.25));
  };
}));
