// Drawing primitives for the expertise scene.
DesignAssets.define('currents',canvas=>{
  'use strict';
  const ctx=canvas.getContext('2d');
  const tau=Math.PI*2;
  const colors=Sources.palette();

  function frame(w,h,dpr){
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.globalAlpha=1;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.globalCompositeOperation='lighter';
    ctx.lineCap='round';
    ctx.lineJoin='round';
  }
  function line(color,width,alpha){
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.globalAlpha=Math.min(1,Math.max(0,alpha));
    ctx.stroke();
  }
  function glow(x,y,r,color,alpha){
    if(alpha<=0||r<=0)return;
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(.22,color+'86');
    g.addColorStop(.54,color+'29');
    g.addColorStop(1,color+'00');
    ctx.fillStyle=g;
    ctx.globalAlpha=Math.min(1,alpha);
    ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function spark(x,y,r,color,a){
    ctx.beginPath();ctx.arc(x,y,r,0,tau);
    ctx.fillStyle=color;
    ctx.globalAlpha=Math.max(0,Math.min(1,a));ctx.fill();
  }
  return {ctx,frame,line,glow,spark,colors};
});
