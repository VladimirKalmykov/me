// The axonometric devices and five-strand links follow styleguide/network.svg.
// All geometry is time-addressed. Going back, pausing and resizing require no
// stateful simulation or additional animation loop.
DesignAssets.define('kiosks', ()=>{
  'use strict';
  // The publish press starts at 3.61 - .25. Keep every signal, reply and
  // device response on the same score. The display has its own real seconds.
  const press=3.36, speed=2, delivered=6.91;
  const at=t=>Math.round(1000*(press+(t-press)/speed));
  let ctx,display,headset;
  const {PI,sin,cos,min,max,hypot}=Math, tau=2*PI;
  const mint='#6af3d5',ice='#85c6ff',paper='#ddfff9',amber='#ffb477';
  const clamp=x=>max(0,min(1,x));
  const smooth=x=>clamp(x)**2*(3-2*clamp(x));
  let time,seconds,scale,plan;
  const during=(start,length)=>smooth((time-start)/length);
  const beat=(at,width=.38)=>smooth(1-Math.abs(time-at)/width);

  function grad(x0,y0,x1,y1,...colors){
    const g=ctx.createLinearGradient(x0,y0,x1,y1);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
    return g;
  }
  function wash(x,y,r,color,alpha,aspect=1){
    if(alpha<=0)return;
    ctx.save();
    ctx.translate(x,y);ctx.scale(1,aspect);
    const g=ctx.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,color);g.addColorStop(1,color+'00');
    ctx.globalAlpha*=alpha;ctx.fillStyle=g;
    ctx.fillRect(-r,-r,2*r,2*r);
    ctx.restore();
  }
  function pin(x,y,r,color,glow=0){
    if(glow)wash(x,y,r*6.8,color,glow);
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
  }
  // Strokes advance by distance along their own paths, before any surface
  // becomes opaque. Compensate the smallest pen widths for phone displays.
  function pen(color,weight){
    ctx.strokeStyle=color;
    ctx.lineWidth=max(.71/scale,weight);
  }
  function outline(path,length,t,color,weight,fill){
    if(t<=0)return;
    if(fill&&t>.58){
      ctx.save();ctx.globalAlpha*=smooth((t-.58)/.42);
      ctx.fillStyle=fill;ctx.fill(path);ctx.restore();
    }
    if(t<1)ctx.setLineDash([length*t,length+1]);
    pen(color,weight);ctx.stroke(path);
    if(t<1)ctx.setLineDash([]);
  }
  function rect(x,y,w,h,r,t,color,weight=1,fill){
    if(t<=0)return;
    const p=new Path2D();
    p.roundRect(x,y,w,h,r);outline(p,(w+h)*2+(tau-8)*r,t,color,weight,fill);
  }
  function stroke(coords,t,color,weight=1,fill){
    if(t<=0)return;
    let length=0;
    const p=new Path2D();
    p.moveTo(coords[0],coords[1]);
    for(let i=2;i<coords.length;i+=2){
      p.lineTo(coords[i],coords[i+1]);
      length+=hypot(coords[i]-coords[i-2],coords[i+1]-coords[i-1]);
    }
    outline(p,length,t,color,weight,fill);
  }
  function arc(x,y,r,aspect,t,color,weight=1,start=0){
    if(t<=0)return;
    ctx.beginPath();ctx.ellipse(x,y,r,r*aspect,0,start,start+tau*min(t,1));
    pen(color,weight);ctx.stroke();
  }
  function ring(x,y,r,aspect,birth,energy){
    const t=during(birth,.57);
    if(!t)return;
    const a=-.86+seconds*.31;
    wash(x,y,r*1.38,'#20cfc2',t*(.16+.24*energy),aspect);
    ctx.setLineDash([2,5]);arc(x,y,r*1.09,aspect,t,'#699fc1ad',.9,-PI/2);
    ctx.setLineDash([]);arc(x,y,r,aspect,t,'#4b94b9',1,PI);
    for(let i=0;i<2;i++){
      const start=a+i*PI;
      arc(x,y,r,aspect,t*.15,mint,1.3,start);
      pin(x+r*cos(start),y+r*aspect*sin(start),t*2,paper,.46);
    }
    for(const sign of [-1,1]){
      stroke([x+sign*r*.96,y,x+sign*r*1.17,y],t,ice);
      stroke([x,y+sign*r*aspect*.9,x,y+sign*r*aspect*1.22],t,ice);
    }
  }
  function tick(x,y,r,u){
    stroke([x-r,y,x-r*.34,y+r*.64,x+r,y-r*.72],u,paper,1.8);
  }
  function label(x,y,name,at,active,receipt){
    const q=during(at,.24);
    if(q<=0)return;
    ctx.save();ctx.globalAlpha*=q;
    const size=plan.font;
    ctx.font='340 '+size+'px Geologica,sans-serif';
    ctx.textBaseline='middle';
    const start=x-ctx.measureText(name).width/2+size*.68;
    const col=receipt>0?mint:active?amber:'#b2dcf0';
    const cx=start-size;
    arc(cx,y,size*.42,1,q,col,1.1,-PI/2);
    if(receipt>0)tick(cx,y,size*.22,receipt);
    else pin(cx,y,size*.15,col,active?.63:.08);
    ctx.fillStyle=receipt>0?mint:active?paper:'#c4dce8';
    ctx.fillText(name,start,y);
    ctx.restore();
  }

  // A small catalog editor, viewed on the same axes as the keyboard and
  // the server. Its pointer edits a procedure, then presses Publish.
  function editor(){
    const t=during(.18,.66),q=during(.55,.62),click=beat(3.61,.25),done=during(9.65,.32);
    ring(0,0,128,.41,.04,click+done*.5);
    stroke([-49,-13,0,-32,49,-13,0,6,-49,-13],t,ice,1,'#133b50');
    stroke([-15,-59,-15,-15,4,-7,15,-11,15,-59],t,'#6dabd2',1,'#16415a');
    ctx.save();
    ctx.transform(.95,.42,-.89,.42,-51,-14);
    rect(0,0,92,31,3,during(.41,.55),'#78cdea',1,'#091b2c');
    for(let y=0;y<4;y++)for(let x=0;x<12;x++){
      const key=x+12*y;
      if(y===3&&x>2&&x<9)continue;
      stroke([4+7.15*x,5+6.8*y,(y===3&&x===2?49:6.7)+7.15*x,5+6.8*y],
        during(.8+key*.009,.13),beat(2.72+key*.011,.06)>.4?mint:'#477c9f',3.9);
    }
    rect(104,-4,16,22,7,during(.7,.38),'#7ec5e7',1,'#1e4e68');
    stroke([112,-4,112,4],q,ice);ctx.restore();
    ctx.save();
    ctx.transform(1,.41,0,1,-89,-182);
    rect(7,-5,178,107,7,t,'#76adcb',1.3,'#17405b');
    rect(0,0,178,107,7,during(.28,.68),grad(0,0,178,100,ice,paper,mint),1.55,'#13364c');
    rect(6,6,166,95,4,q,'#5696b2',1,'#0a2236');
    stroke([44,7,44,100],q,'#316582');
    for(let i=0;i<7;i++)stroke([14,18+i*9,32+5*sin(i),18+i*9],during(.85+i*.048,.24),i===1?mint:'#5792b5',2);
    stroke([53,18,100,18],during(.83,.34),paper,2.4);
    rect(125,12,39,12,3,during(.85,.35),done?mint:'#63e9d3',1,click>.4?amber:done?'#204850':'#6adcc2');
    if(done)tick(145,18,4,done);
    else stroke([134,18,155,18],q,'#0a3449',2.3);
    for(let i=0;i<3;i++){
      const y=31+22*i;
      const typed=i===1?during(2.58,.56):0;
      const p=during(.95+i*.08,.42);
      rect(50,y,114,18,2,p,typed?mint:'#3f7a9c',1,typed?'#123c49':null);
      rect(54,y+3,16,12,2,p,'#377b99',1,'#245673');
      stroke([74,y+6,100+7*cos(i)+22*typed,y+6],p,typed?mint:'#80c4dd',1.7);
      stroke([74,y+12,92+i*3,y+12],p,'#527e9b',1.5);
      stroke([148,y+9,158,y+9],p,mint,2);
      if(typed&&time<3.18)stroke([104+22*typed,y+3,104+22*typed,y+12],1,paper);
    }
    const cursor=during(2.35,.25)-during(4.12,.35);
    if(cursor>0){
      const move=during(3.04,.55);
      ctx.globalAlpha=cursor;
      ctx.translate(92+53*move,65-47*move+8*sin(PI*move));
      const s=1.06-.2*click;
      ctx.scale(s,s);
      arc(0,0,17*during(3.6,.3),1,click,amber,1.5);
      stroke([0,0,2.5,18,7,13,11,20,15,18,10,11,17,11,0,0],1,'#071629',1.35,paper);
    }
    ctx.restore();
  }

  function server(){
    const working=beat(4.95,.78)+beat(8.66,.47);
    ring(0,0,119,.445,.45,working);
    for(let i=0;i<3;i++){
      ctx.save();
      const birth=.52+i*.16;
      const q=during(birth,.59),p=during(birth+.27,.5);
      const busy=beat(4.67+i*.26,.38)+beat(8.63+i*.11,.26);
      const y=-51-i*36-(1-q)*10;
      ctx.translate(0,y);
      stroke([-79,0,0,37,79,0,79,26,0,63,-79,26,-79,0],q,'#6ca5c9',1.1,'#09223a');
      stroke([0,37,79,0,79,26,0,63,0,37],q,'#70a6c5',1,'#153f56');
      stroke([-79,0,0,-37,79,0,0,37,-79,0],q,grad(-79,0,79,0,ice,paper,mint),1.28,
        grad(-67,-26,79,27,'#2b6077','#133a53','#0c263d'));
      ctx.save();ctx.transform(1,.468,0,1,-79,0);
      rect(5,5,68,16,2,p,'#356287',1,'#041420');
      stroke([11,13,11+(23+14*busy)*(.82+.18*sin(seconds*3+i)),13],p,mint,2.1);
      if(p){
        pin(56,13,2.05*p,busy>.4?amber:ice,.55);
        pin(65,13,2.1*p,mint,.32+busy*.46);
      }
      ctx.restore();ctx.transform(1,-.468,0,1,0,37);
      for(let n=0;n<10;n++){
        stroke([7+n*4,7,7+n*4,19],p,'#5182a3',1.9);
      }
      for(let n=0;n<3;n++)stroke([52,7+6*n,70,7+6*n],p,'#6c9eb9');
      ctx.restore();
    }
    const q=during(1.12,.65);
    for(const w of [61,45]){
      stroke([-w,-123,0,-123-w*.47,w,-123,0,-123+w*.47,-w,-123],q,'#629abb');
    }
    wash(0,-123,61,mint,working*.5,.57);
    arc(0,-123,25,.47,q,'#6cdadf',1.1);
    arc(0,-123,20,.47,q*.57,mint,1.7,seconds*1.9);
    arc(0,-123,11,.47,q,mint,2);
    if(q)pin(0,-123,3.4*q,paper,.52);
    ctx.setLineDash([2,4]);stroke([0,-123,0,-178],q,'#7fced1');ctx.setLineDash([]);
    for(let n=0;n<3;n++){
      const v=(time*1.3+n/3)%1;
      if(working>.01)arc(0,-123-42*v,12+v*19,.47,1,'rgba(135,255,234,'+(working*(1-v))+')',1.4);
    }
  }

  function desks(){
    ring(0,0,143,.37,.71,beat(6.45,.82));
    for(let i=0;i<2;i++){
      ctx.save();
      const birth=.83+i*.18,q=during(birth,.63);
      const update=during(6.15+.32*i,.3);
      ctx.translate(46-i*97,-21+i*33);
      stroke([-57,6,5,33,61,7,-2,-21,-57,6],q,'#4989ac',1,'#0d2c40');
      stroke([-21,4,3,15,26,5,-2,-6,-21,4],q,ice,1,'#1a465e');
      stroke([-8,-23,-8,1,4,6,9,3,9,-16],q,'#73aace',1,'#1b455e');
      ctx.transform(1,.45,-.2,1,-39,-88);
      const s=during(birth+.14,.52);
      rect(-3,3,100,63,6,q,'#6498b4',1,'#193954');
      rect(0,0,100,63,6,s,update?mint:'#a2e8fa',1.2,'#092036');
      const p=during(birth+.36,.47);
      rect(6,6,88,51,3,p,'#5794ac',1,'#14334c');
      rect(10,10,24,43,2,p,'#407f9b',1,'#29627d');
      for(let j=0;j<3;j++){
        stroke([40,13+j*15,74-j*3,13+j*15],p,update?mint:'#7cb1d1',1.8);
        stroke([40,18+j*15,59+j*3+8*update,18+j*15],p,'#64a5b8');
        if(p)pin(86,15+j*15,1.6*p,update?mint:ice,update*.48);
      }
      wash(50,31,72,mint,.42*beat(6.3+.32*i,.31));
      ctx.restore();
    }
  }

  function orbit(){
    const {x,y,k}=plan.tablet;
    ctx.save();
    ctx.translate(x,y);ctx.scale(k,k);
    ctx.rotate(-.233+.067*during(6.63,1.05)+.017*cos(seconds*1.04));
    const v=during(1,.88);
    wash(0,36,384,'#19618a',v*.36,.71);
    for(let i=0;i<3;i++){
      if(i)ctx.setLineDash(i===1?[6,5]:[1,6]);
      arc(0,40,314+i*15,.48,v,i?'#79aed965':'#67b3d483',1,-PI-i*.17);
      ctx.setLineDash([]);
    }
    const angle=-2.57+seconds*.81;
    if(v)pin(314*cos(angle),40+151*sin(angle),v*2.5,mint,.5);
    ctx.restore();
  }
  function tablet(){
    const {x,y,k}=plan.tablet;
    ctx.save();
    ctx.translate(x,y);ctx.scale(k,k);
    const settle=during(1.1,1.65),open=during(6.63,1.05);
    const face=during(2.1,.85);
    const q=during(1.2,.84),p=during(1.56,.81),signal=beat(6.86,.56);
    ctx.rotate(-.138+.067*open+.06*face+.017*cos(seconds*1.04));
    wash(-208,67,156,mint,signal*.3);
    // Orthographic projection of a solid tablet. Rotate the entire housing
    // and the screen on the same axes, including their thickness offsets.
    const yaw=-.45+.16*face+.18*open-.17*(1-settle)+.022*sin(seconds*1.4);
    const pitch=.3-.08*face-.10*open+.08*(1-settle)+.03*cos(seconds*1.7);
    const a=cos(yaw),b=sin(yaw)*sin(pitch),d=cos(pitch);
    const edge=grad(-269,166,273,75,'#c8f4fa','#6998b6','#274861','#7a9fb1','#edffff','#557b97');
    for(let i=16;i>0;i-=2){
      ctx.save();
      ctx.transform(a,b,0,d,sin(yaw)*cos(pitch)*i,cos(yaw)*sin(pitch)*i);
      rect(-275,-180,550,360,30,q,i===16?edge:i===8?'#a6d5e8':'#41637c',1.28,i===16?'#18374e':null);
      ctx.restore();
    }
    ctx.transform(a,b,0,d,0,0);
    rect(-275,-180,550,360,30,q,edge,2.35,
      grad(-252,-182,229,197,'#34556a','#132c41','#091823','#07131e','#1f384b'));
    rect(-272,-177,544,354,27,q,'#577b90',.95);
    rect(-254,-158.75,508,317.5,12,p,'#6ca8b7',1.2,'#08131e');
    if(p){
      pin(-264,0,p*4,'#020b14');
      pin(-264,0,p*2,'#47809e');
      pin(-264.6,-.7,p*.78,'#aef8ff');
      stroke([-25,169,25,169],p,'#557180',2.5);
      for(let i=-4;i<=4;i++)pin(264,i*4,p*1,'#406171');
    }
    const show=during(2.1,.32);
    if(show>0){
      ctx.save();
      ctx.globalAlpha=show;
      display(seconds);
      const s=-400+840*open;
      ctx.fillStyle=grad(s-96,-10,s+86,52,'#c1fff600','#ecffff29','#ffffff00');
      ctx.fillRect(-254,-159,508,318);
      ctx.restore();
    }
    if(signal)rect(-274,-179,548,358,29,signal,mint,1.85);
    ctx.restore();

    // Lift the headphones out of the tablet plane, keeping the caption clear.
    const rise=smooth((seconds-5.865)/.245);
    if(rise>0){
      const turn=smooth((seconds-5.865)/1.065);
      ctx.save();ctx.translate(x,y);ctx.scale(k,k);
      ctx.globalAlpha=min(1,1.42*rise);
      wash(0,40,158,'#030e1b',.84,.112);
      arc(0,38,114,.13,1,'#8efcfa92',1.2);
      ctx.translate(0,-39-rise*(plan.stacked?39:51));
      wash(0,0,191,'#60d9f0',.26);
      headset(ctx,turn,(plan.stacked?292:332)*(.54+.46*rise));
      ctx.restore();
    }
  }

  // Build the filaments once per layout. Distance samples keep the signal's
  // speed independent of how sharply the cable bends at either endpoint.
  function bundle(from,c1,c2,to,draw,start,end,ack,back){
    const lines=[];
    for(let j=-2;j<=2;j++){
      const points=[];
      let dist=0;
      const amount=j*min(plan.font,16)*.36;
      for(let i=0;i<=80;i++){
        const t=i/80,u=1-t;
        const coord=n=>u**3*from[n]+3*t*u*u*c1[n]+3*t*t*u*c2[n]+t**3*to[n];
        const x=coord(0)+amount*sin(PI*t);
        const y=coord(1)+amount*.65*sin(tau*t);
        const last=points.at(-1);
        if(last)dist+=hypot(x-last.x,y-last.y);
        points.push({x,y,dist});
      }
      const path=new Path2D();
      for(const {x,y} of points)path.lineTo(x,y);
      lines.push({points,dist,path,j});
    }
    return ()=>{
      const current=(time-start)/(end-start);
      const reply=(time-ack)/(back-ack);
      const live=(current>0&&current<1)||(reply>0&&reply<1);
      for(const {points,dist,path,j} of lines){
        const t=clamp((time-draw-j*.044)/.78);
        if(!t)continue;
        const col=live?mint:ice;
        outline(path,dist,t,j===0?col:col+(live?'a2':'66'),j===0?1.28:.8);
        const u=t<1?t:reply>0?1-reply-j*.049:current-j*.048;
        if(u<=0||u>=1)continue;
        const mark=u*dist;
        const n=points.findIndex(p=>p.dist>=mark),p=points[n],prev=points[n-1];
        const f=(mark-prev.dist)/(p.dist-prev.dist);
        const x=prev.x+(p.x-prev.x)*f,y=prev.y+(p.y-prev.y)*f;
        const color=reply>0?ice:amber;
        if(t===1&&j===0){
          const tail=clamp(u+(reply>0?1:-1)*.23)*dist;
          ctx.setLineDash([0,min(tail,mark),Math.abs(mark-tail),dist]);
          pen(color,2);ctx.stroke(path);ctx.setLineDash([]);
        }
        pin(x,y,j===0?plan.font*.26:1.32,j===0?color:paper,j===0?.82:.18);
      }
      for(const [i,pos] of [from,to].entries()){
        const t=during(draw+i*.68,.24);
        if(!t)continue;
        arc(pos[0],pos[1],t*4.2,1,1,live?mint:ice,1.1);
        pin(pos[0],pos[1],t*2.4,live?paper:mint,live?.7:.07);
      }
    };
  }

  function layout(w,h){
    const stacked=w/h<1.28;
    const font=max(11,min(w/30,13),min(w/70,h/29,18));
    plan={w,h,font,stacked};
    let e,s,d,v;
    const point=(x,y,k,offset)=>({x,y,k,labelY:y+offset});
    if(stacked){
      // Reflow to a shallow V above the large guest display. Labels stay
      // horizontal and retain their screen size even on the smallest phone.
      const k=min(w/910,(h-4*font)/1010);
      const dx=min(w*.31,k*383),cx=w/2;
      const baseline=(h-4*font-431*k-min(w*.86,k*690)*.85)*.36+font;
      e=point(cx-dx,baseline+219*k+font,k, -219*k-font);
      d=point(cx+dx,baseline+219*k+font,k,-219*k-font);
      s=point(cx,baseline+365*k+font,1.04*k,-190*k-font);
      const below=s.y+67*k;
      const length=min(w*.84,(h-below-1.9*font)/.84,760);
      v=point(cx,below+length*.42,length/550,length*.42+font*.77);
    }else{
      const k=min(w/1280,(h-3*font)/527);
      const length=min((h-2.3*font)/.889,w*.448);
      const left=w*.535;
      const ey=h*.5-60*k,sy=h*.5+44*k,dy=h*.5+163*k;
      e=point(left*.226,ey,k,-202*k-font*.52);
      s=point(left*.713,sy,k,-190*k-font*.46);
      d=point(left*.294,dy,k,65*k+font*.55);
      v=point(w*.758,h*.5-3*k,length/550,length*.407+font*.53);
      v.labelY=d.labelY=max(v.labelY,d.labelY);
    }
    plan.editor=e;plan.server=s;plan.desks=d;plan.tablet=v;
    const pos=(p,x,y)=>[p.x+x*p.k,p.y+y*p.k];
    plan.wires=stacked?[
      bundle(pos(e,53,48),pos(e,126,127),pos(s,-155,-11),pos(s,-107,20),.24,3.7,4.62,8.96,9.72),
      bundle(pos(s,107,20),pos(s,155,-5),pos(d,-128,135),pos(d,-53,49),.67,5.25,6.34,7.26,8.52),
      bundle(pos(s,0,53),pos(s,0,115),pos(v,-164,-259),pos(v,-132,-134),.85,5.47,delivered,7.5,8.69)
    ]:[
      bundle(pos(e,127,0),pos(e,222,-167),pos(s,-206,-41),pos(s,-119,0),.27,3.7,4.62,8.96,9.72),
      bundle(pos(s,-40,49),pos(s,-126,52),pos(d,210,18),pos(d,143,0),.73,5.25,6.34,7.26,8.52),
      bundle(pos(s,119,0),pos(s,204,-10),pos(v,-361,-116),pos(v,-233,-49),.88,5.47,delivered,7.5,8.69)
    ];
  }
  function floor(){
    const {w,h,server:s}=plan;
    const t=during(0,1.2);
    if(t<=0)return;
    const r=min(w*.67,h*1.62);
    wash(s.x,s.y,r,'#154572',.42*t,.58);
    const g=ctx.createRadialGradient(s.x,s.y,0,s.x,s.y,r*.87);
    g.addColorStop(0,'#6cc4f829');g.addColorStop(1,'#77bcee00');
    ctx.globalAlpha=t;
    const delta=max(15,32*s.k);
    ctx.beginPath();
    for(const sign of [-1,1]){
      for(let i=-18;i<=18;i++){
        const x=s.x,y=s.y+i*delta;
        const l=r*clamp(t*1.3-Math.abs(i)/25);
        ctx.moveTo(x-l,y-sign*l*.46);ctx.lineTo(x+l,y+sign*l*.46);
      }
    }
    ctx.strokeStyle=g;ctx.lineWidth=.65;ctx.stroke();
    ctx.globalAlpha=1;
    orbit();
    // Feather the construction plane into the page, leaving every device
    // and its animated contacts crisp, including at the outer margins.
    ctx.save();
    ctx.globalCompositeOperation='destination-in';
    for(const [x,y,fade] of [[w,0,.072],[0,h,.17]]){
      const edge=ctx.createLinearGradient(0,0,x,y);
      edge.addColorStop(0,'transparent');edge.addColorStop(fade,mint);
      edge.addColorStop(1-fade,mint);edge.addColorStop(1,'transparent');
      ctx.fillStyle=edge;ctx.fillRect(0,0,w,h);
    }
    ctx.restore();
  }
  function render(elapsed,width,height,dpr){
    if(!width||!height)return;
    seconds=elapsed;
    time=elapsed+max(0,elapsed-press)*(speed-1);
    if(!plan||plan.w!==width||plan.h!==height)layout(width,height);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    ctx.lineJoin='round';ctx.lineCap='round';
    const {editor:e,server:s,desks:d,tablet:v,wires}=plan;
    scale=1;
    floor();
    wires.forEach(wire=>wire());
    for(const [node,draw] of [[e,editor],[s,server],[d,desks]]){
      scale=node.k;
      ctx.save();
      ctx.translate(node.x,node.y);ctx.scale(scale,scale);
      draw();
      ctx.restore();
    }
    scale=v.k;
    tablet();
    scale=1;
    label(e.x,e.labelY,'Редактор',.66,time>=2.4&&time<3.95,during(9.7,.25));
    label(s.x,s.labelY,'Сервер',1.16,time>=4.6&&time<5.52,during(8.7,.25));
    label(d.x,d.labelY,'Рабочие места',1.52,time>=6.1&&time<6.8,during(6.82,.27));
    label(v.x,v.labelY,'Планшет гостя',2.12,time>=6.8&&time<7.46,during(7.47,.28));
  }
  return DesignAssets.get('engineering')('kiosks',at(10.5),canvas=>{
    ctx=canvas.getContext('2d');
    display=DesignAssets.get('guestDisplay')(ctx);
    headset=DesignAssets.get('kioskHeadset')();
    return render;
  },undefined,at(delivered));
});
