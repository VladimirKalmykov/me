// Light sources for Expertise and the standing wave on the Media screen.
DesignAssets.define('currents',canvas=>{
  'use strict';
  const ctx=canvas.getContext('2d');
  const {cos,sin}=Math,tau=Math.PI*2;
  const {ease}=DesignMotion;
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
  let coils;
  function media(r,t,level){
    if(level<=0)return;
    const i=2;
    const color=colors[i],n=27,steps=164,radius=r;
    coils??=Array.from({length:n},(_,j)=>Sources.profile(i,j*2/(n-1)-1,steps));
    glow(0,0,radius*2.18,color,.14*level);
    const weight=Math.max(.73,r/100);
    for(let j=0;j<n;j++){
      const v=j/(n-1),p=ease(level,0,v*.31+.69);
      const scale=radius*(.878+.165*v+.014*sin(t*2.7+i*1.6+v*.75));
      const points=coils[j](t);
      const end=Math.ceil(p*steps);
      ctx.beginPath();
      for(let k=0;k<=end;k++){
        const ray=points[k%steps];
        ctx.lineTo(ray.x*scale,ray.y*scale);
      }
      if(j%5===0)line(color,weight*5.8,.05);
      line(j%7===0?'#e4f5ff':color,weight*(j%5?.98:1.38),j%5?.34:.59);
      // After construction the highlights pulse at fixed antinodes.
      if(j%5===0){
        const k=p<1?end%steps:Math.floor(((j*.069+i*.19+.13)%1)*steps);
        const ray=points[k],u=ray.x*scale,z=ray.y*scale;
        const flash=p<1?1:.27+.73*(.5+.5*cos(3.4*t+2*i+j))**3;
        glow(u,z,weight*8,color,.7*flash);
        spark(u,z,weight*1.43,'#ffffff',flash);
      }
    }
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillStyle=color;
    ctx.globalAlpha=ease(level,.24,.85);
    ctx.font='320 '+Math.max(17,r*.65)+'px Geologica, sans-serif';
    ctx.fillText('М',0,r*.022);
  }
  return {ctx,frame,line,glow,spark,media,colors};
});
