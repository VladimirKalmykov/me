// Three animated disciplines draw one continuous sketch.
(()=>{
  'use strict';
  const emission=2.4,launch=4.65,dropAt=10.22,lead=1.03;
  DesignAssets.define('expertise',async(_images,preview)=>{
    const fish=preview?null:await DesignAssets.get('fish-v9')();
    const duration=fish?Math.round((dropAt+lead+fish.hold)*1000):dropAt*1000;
    const quick=fish&&new URLSearchParams(location.search).get('from')==='strings';
    const startAt=quick?Math.round((dropAt+lead+fish.stringsAt)*1000):0;
    if(fish){
      const label=document.getElementById('expertise-phrase');
      label.textContent=fish.title.phrase;
      label.lang=fish.title.lang;
    }
    return DesignAssets.get('engineering')('expertise',duration,
      canvas=>drawing(canvas,fish),preview&&[.45,1.43,3.21],fish?duration-3600:null,startAt);
  });
  const {sin,cos,PI,hypot}=Math,tau=2*PI;
  const ice='#ccf7ff';
  const count=76,wakeLength=6;
  // Signed wrap radii, in multiples of the luminous core.
  const wraps=[2.02,-2.38,2.58,-1.62,1.34],strands=wraps.length;

  // Paths are measured once per layout. A packet advances along arc length,
  // rather than slowing down or jumping at the join between the cubics.
  function pathFor(node,r,cx,cy,cap){
    const [u,v,controls]=node;
    const a=Math.atan2(controls[1]-v,controls[0]-u);
    // Leave just enough room to sweep tightly around the light before
    // joining the measured path. The first handle stays beyond the light.
    const reach=Math.max(1.65*cap,hypot(controls[0]-u,controls[1]-v)*r);
    const points=[cx+u*r+.46*cap*cos(a),cy+v*r+.46*cap*sin(a),
      cx+u*r+reach*cos(a),cy+v*r+reach*sin(a),
      ...controls.slice(2).map((z,i)=>(i%2?cy:cx)+r*z)];
    const curve=[],axis=[];
    let length=0;
    for(let k=0;k<=count*2;k++){
      const d=k<count?0:6,t=k/count-d/6,q=1-t;
      const at=j=>q*q*q*points[j]+3*q*q*t*points[j+2]+3*q*t*t*points[j+4]+t*t*t*points[j+6];
      const x=at(d),y=at(d+1);
      if(k)length+=hypot(x-curve[k-1].x,y-curve[k-1].y);
      curve.push({x,y,length});
    }
    for(let k=0,j=1;k<=count;k++){
      const s=k/count,target=s*length;
      while(j<curve.length-1&&curve[j].length<target)j++;
      const a=curve[j-1],b=curve[j],len=b.length-a.length||1;
      const x=(b.x-a.x)/len,y=(b.y-a.y)/len;
      const width=r*(.026+.075*sin(PI*s))*(1-.75*s**6);
      const blend=DesignMotion.ease(s,0,.36);
      const release=DesignMotion.ease(s*length,0,cap*1.13);
      const spread=width*release*(1-DesignMotion.ease(s,.9,1));
      axis.push({x:a.x+x*(target-a.length),y:a.y+y*(target-a.length),nx:-y*spread,ny:x*spread,anchor:1-blend,root:1-release});
    }
    return {axis,length};
  }

  function drawing(canvas,fish){
    const {ctx,frame,line,spark,colors}=DesignAssets.get('currents')(canvas);
    const {ease,mix}=DesignMotion;
    const lights=new Map();
    let r,cx,cy,stroke,cap,font,nodes,paths,width,height;
    const ports=[{},{},{}];
    const stage=canvas.closest('.sky-stage');
    const section=canvas.closest('.scene');
    const inscription=DesignAssets.get('inscription')(canvas,colors,emission,launch,fish,dropAt,lead);
    const trail=new Float32Array((count+1)*2);

    // Reuse small radial stamps instead of building a gradient for every
    // light along each strand. Only their intensity and placement change.
    function light(x,y,size,col,alpha){
      if(alpha<=.001||size<.1)return;
      let tile=lights.get(col);
      if(!tile){
        tile=document.createElement('canvas');
        tile.width=tile.height=96;
        const c=tile.getContext('2d'),g=c.createRadialGradient(48,48,0,48,48,48);
        g.addColorStop(0,col);
        g.addColorStop(.12,col+'ac');
        g.addColorStop(.36,col+'48');
        g.addColorStop(.71,col+'0e');
        g.addColorStop(1,col+'00');
        c.fillStyle=g;c.fillRect(0,0,96,96);lights.set(col,tile);
      }
      ctx.globalAlpha=Math.min(1,alpha);
      ctx.drawImage(tile,x-size,y-size,2*size,2*size);
    }

    // Two smoothly joined cubics per arm. The final handles feed the
    // spiral clockwise. The free space outside the arms is for margin notes.
    const labels=['Разработка','Дизайн','Медиа'];
    const notes=[];
    function layout(w,h){
      width=w;height=h;
      cx=w*.5;cy=h*.5;
      const scale=.75;
      const full=Math.min(h*.199,w*.192);
      // Keep enough space for the spiral on short landscape screens.
      r=Math.max(full*scale,Math.min(full,49));
      cap=Math.min(w*.096,h*.086)*.625;
      stroke=Math.min(1.18,Math.max(.66,r/109));
      const x=scale*Math.min(w*.345,h*.742)/r;
      const gap=Math.max(scale*.364*h/r,1.76),low=scale*.287*h/r;
      const high=-Math.max(1.04,Math.min(gap*.705,gap-2*cap/r));
      const left=-Math.min(x*.82,1.63);
      const bottom=Math.max(1.02,low*.8);
      const start=-.22;
      nodes=[
        [start,-gap,[start-.87,-gap*.77,-1.12,high-.098,-.06,high,
          .92,high+.09,1.17,-.24,0,0]],
        [x,low*.91,[x*.64,low*.56,Math.min(.93,x*.28),bottom-.04,.04,bottom,
          -1.08,bottom+.063,-1.04,.57,0,0]],
        [-x,low,[-x*.67,low*.63,left+.13,.83,left,.12,
          left-.08,-.82,-.91,-.88,0,0]]
      ];
      nodes.forEach((node,i)=>{
        ports[i].angle=Math.atan2(node[2][1]-node[1],node[2][0]-node[0]);
        node[2][10]=outer*cos(contacts[i]);
        node[2][11]=outer*sin(contacts[i]);
      });
      paths=nodes.map(node=>pathFor(node,r,cx,cy,cap));
      font=Math.max(18,Math.min(w*.063,h*.054+3,42));
      ctx.font='400 '+font+'px Caveat, cursive';
      const gapText=font*.32,pad=Math.max(10,w*.025);
      const length=i=>ctx.measureText(labels[i]).width;
      // Label positions are fixed. Only the foot of the leader drifts.
      const topX=cx+start*r,topY=cy-gap*r;
      const right=Math.min(topX+cap+Math.min(.13*w,.18*h),w-pad-length(0)-gapText);
      notes[0]=[right,topY+.32*r,right+gapText,topY+.32*r,'left'];
      const endX=cx+x*r-cap-Math.min(.135*w,.21*h);
      const endY=Math.min(cy+low*.91*r+.61*r,h-font*.85);
      notes[1]=[endX,endY,endX-gapText,endY+.03*r,'right'];
      const west=Math.max(pad+length(2)*.5,cx-x*r-.62*r);
      const midY=cy+.09*r;
      notes[2]=[west,midY,west,midY-font*.85,'center'];
    }

    function note(i,x,y,t){
      // Read clockwise, independently of the nearly simultaneous landings.
      const age=t-landing[0]-i*.7;
      const draw=ease(age,.37,.77);
      // In portrait the lower note sits in the path of the vertical jet.
      const visibility=width<height*1.35?1-ease(t,launch-.09,launch+.11):1;
      if(!draw||!visibility)return;
      const [endX,endY,tx,ty,align]=notes[i];
      const a=Math.atan2(endY-y,endX-x);
      const startX=x+cap*.61*cos(a),startY=y+cap*.61*sin(a);
      ctx.save();
      ctx.globalCompositeOperation='source-over';
      ctx.beginPath();ctx.moveTo(startX,startY);
      ctx.lineTo(mix(startX,endX,draw),mix(startY,endY,draw));
      line('#b7d7df',Math.min(1,Math.max(.72,font*.028)),.74*visibility);
      const opacity=ease(age,.77,1.08);
      if(opacity){
        const size=.9+.1*opacity;
        ctx.translate(tx,ty);ctx.scale(size,size);
        ctx.textAlign=align;ctx.textBaseline='middle';
        ctx.font='400 '+font+'px Caveat, cursive';
        ctx.fillStyle='#d4e5e8';ctx.globalAlpha=.94*opacity*visibility;
        ctx.fillText(labels[i],0,0);
      }
      ctx.restore();
    }


    // Start inside the light, wind outwards and peel directly onto
    // the first moving segment. One path carries the filament and its glow.
    function wind(port,j,time,x,y,nextX,nextY){
      const side=Math.sign(wraps[j]),phase=j*tau/strands;
      const radius=port.core*(Math.abs(wraps[j])+.16*sin(time*1.48+phase));
      const span=5.36+.61*sin(time+phase);
      const end=port.angle+side*1.16;
      ctx.beginPath();
      ctx.moveTo(port.x,port.y);
      // Cubic handles follow the derivative of r(u) = R u (2-u).
      // At u=1 the radial speed vanishes, leaving a pure tangent.
      const steps=5,turn=side*span;
      let hx=port.x,hy=port.y,px,py;
      for(let k=0;k<=steps;k++){
        const u=k/steps,angle=end+turn*(1-u);
        const c=cos(angle),s=sin(angle);
        const r=radius*u*(2-u),dr=2*radius*(1-u);
        const vx=(dr*c+turn*r*s)/(3*steps),vy=(dr*s-turn*r*c)/(3*steps);
        px=port.x+r*c;py=port.y+r*s;
        if(k)ctx.bezierCurveTo(hx,hy,px-vx,py-vy,px,py);
        hx=px+vx;hy=py+vy;
      }
      const tangent=end-side*PI*.5;
      const dx=nextX-x,dy=nextY-y;
      const handle=hypot(x-px,y-py)*.38;
      const h=handle/(hypot(dx,dy)||1);
      ctx.bezierCurveTo(px+handle*cos(tangent),py+handle*sin(tangent),x-h*dx,y-h*dy,x,y);
    }

    function current(i,t,progress,packet,age){
      const {axis}=paths[i],color=colors[i],time=t*3.7+i*3;
      const port=ports[i],strength=ease(t,departures[i],departures[i]+.1);
      const nx=-sin(port.angle)*port.core*.38,ny=cos(port.angle)*port.core*.38;
      for(let j=0;j<strands;j++){
        const limit=(1-.035*j*(1-progress))*progress*count;
        const end=Math.ceil(limit);
        const phase=j*tau/strands;
        const offsetX=nx*wraps[j],offsetY=ny*wraps[j];
        const rootX=axis[0].x+port.dx+offsetX,rootY=axis[0].y+port.dy+offsetY;
        if(!j){trail[0]=rootX;trail[1]=rootY}
        for(let k=1;k<=end;k++){
          const p=axis[k],u=k/count;
          const offset=.75*sin(u*11-time+phase)+.33*cos(17*u-time*.65+1.6*phase);
          const x=p.x+port.dx*p.anchor+offsetX*p.root+p.nx*offset;
          const y=p.y+port.dy*p.anchor+offsetY*p.root+p.ny*offset;
          if(k===1)wind(port,j,time,rootX,rootY,x,y);
          if(k>limit&&j===0){
            // Stop the leading filament exactly at its moving head.
            ctx.lineTo(mix(x,trail[2*k-2],k-limit),mix(y,trail[2*k-1],k-limit));
          }else ctx.lineTo(x,y);
          if(!j){trail[2*k]=x;trail[2*k+1]=y}
        }
        if(!j)line(color,stroke*5,.09*strength);
        line(color,stroke*(j?.94:1.28),(j?.39:.83)*strength);
      }
      // The wake straddles the join for six samples of the incoming beam.
      const remaining=wakeLength-age*count/(arrivals[i]-departures[i]);
      if(age>=0&&remaining>0){
        ctx.beginPath();
        for(let k=count;k>=count-remaining;k--)ctx.lineTo(trail[2*k],trail[2*k+1]);
        const k=Math.min(count-1,Math.floor(count-remaining))*2;
        const f=count-remaining-k/2;
        ctx.lineTo(mix(trail[k],trail[k+2],f),mix(trail[k+1],trail[k+3],f));
        wake(color,1);
      }
      // Both bright fronts travel inwards. Their tails follow the same
      // animated filament as their heads and taper towards the source.
      for(let j=0;j<(age<period/2?1:2);j++){
        const head=age<0?progress:(packet+.5*j)%1;
        const s=Math.min(count-.0001,head*count),k=Math.floor(s)*2;
        const x=mix(trail[k],trail[k+2],s%1),y=mix(trail[k+1],trail[k+3],s%1);
        const power=ease(head,0,.065)*(1-.37*j);
        if(k){
          ctx.beginPath();ctx.moveTo(x,y);
          for(let n=k;n>=Math.max(0,k-wakeLength*2);n-=2)ctx.lineTo(trail[n],trail[n+1]);
          wake(color,power);
        }
        if(power)headLight(x,y,color,power);
      }
    }
    function wake(color,power){
      line(color,stroke*3.4,power*.36);
      line(ice,stroke*1.3,power*.84);
    }
    function headLight(x,y,color,power){
      light(x,y,Math.min(stroke*19,r*.165),color,.95*power);
      light(x,y,stroke*8,color,power);
      spark(x,y,stroke*2.05,'#ffffff',power);
    }

    // Open spirals feed a translucent volume. Bake the colour and corona
    // once and vary their radius, orientation and exposure on the scene clock.
    const contacts=[.59,3.41,4.65],outer=.794;
    function plasma(){
      const tile=document.createElement('canvas');
      tile.width=tile.height=320;
      const g=tile.getContext('2d');
      g.translate(160,160);g.scale(100,100);
      const body=g.createRadialGradient(0,0,0,0,0,1.55);
      for(const [a,col] of [[0,'#e8f8ff'],[.14,'#b6d2ffec'],[.29,'#837ce8a4'],
        [.43,'#6354c868'],[.56,'#6058c647'],[.615,'#aebfff61'],
        [.645,'#7e8df047'],[.69,'#795ff02e'],[.81,'#725efd13'],[1,'#4932cd00']]){
        body.addColorStop(a,col);
      }
      g.fillStyle=body;g.fillRect(-1.6,-1.6,3.2,3.2);
      g.globalCompositeOperation='lighter';
      for(let i=0;i<3;i++){
        g.rotate(tau/3);
        const col=colors[i],edge=g.createRadialGradient(.12,-.73,0,.12,-.73,1.04);
        edge.addColorStop(0,col+'92');edge.addColorStop(.43,col+'38');edge.addColorStop(1,col+'00');
        g.fillStyle=edge;
        g.beginPath();g.arc(0,0,1,0,tau);g.fill();
        // Soft caustics just inside the limb. Never draw a stroked disc.
        const sheen=g.createLinearGradient(-.91,0,.88,0);
        sheen.addColorStop(0,col+'00');sheen.addColorStop(.4,col+'85');sheen.addColorStop(1,col+'00');
        for(let j=0;j<6;j++){
          g.beginPath();
          g.ellipse(0,-.1*j,.98-.07*j,1-.12*j,.05*j,3.5,5.96);
          g.strokeStyle=sheen;g.globalAlpha=.58/(1+.6*j);g.lineWidth=.015+j*.007;g.stroke();
        }
        g.globalAlpha=1;
      }
      return tile;
    }
    let volume;
    const beats=[2.38,2.97,3.49,3.86,4.16,4.38,4.59];
    function spiralProgress(age,tangentTime){
      return age>=.73?1:age/(age+(1-age/.73)*tangentTime);
    }
    function vortex(t,charge){
      if(t<arrivals[0])return;
      const age=t-arrivals[0],phase=2.64*age+.73*age*age;
      const release=ease(t,launch+.07,launch+.43);
      if(release===1)return;
      let kick=0;
      for(const strike of beats){
        const dt=t-strike;
        if(dt>=0&&dt<.59)kick+=Math.exp(-dt*6.3)*sin(dt*24);
      }
      const birth=ease(age,.22,.84);
      // Growth precedes instability. Only the last few beats shake the whole volume.
      const tension=ease(t,launch-1.29,launch-.08);
      const ripple=.011*sin(t*7.35)+tension*(.036*sin(23*t)+.024*sin(41*t));
      const pulse=1+ripple+(.035+.415*tension)*kick-.15*ease(t,launch-.25,launch-.07);
      const size=r*birth*(.245+.25*charge)*pulse*(1-.86*release);
      const intensity=birth*(1-release);
      ctx.save();ctx.translate(cx,cy);
      // The incoming fibres retain their original contact points. Each
      // opens into a short cubic arc and sinks behind the moving surface.
      for(let i=0;i<3;i++){
        const dt=t-arrivals[i];
        if(dt<0)continue;
        const span=arrivals[i]-departures[i];
        const speed=paths[i].length/span;
        ctx.save();ctx.rotate(contacts[i]);
        const col=colors[i],d=outer*r;
        for(let j=-1;j<=1;j++){
          const y=r*(.63+.075*j+.07*sin(phase+i+j))+.27*size;
          const x=-r*(.68+.06*j)+size*.25*cos(i+phase);
          // The cubic starts at 3y pixels per unit of its parameter. Match
          // that derivative to this beam's incoming speed, including on phones.
          const u=spiralProgress(dt,3*y/speed);
          // Subdivide at u to grow the arc from the end of the beam.
          const q=1-u;
          const ex=q*q*q*d+3*q*q*u*d+3*q*u*u*x;
          const ey=3*q*q*u*y+3*q*u*u*y;
          ctx.beginPath();ctx.moveTo(d,0);
          ctx.bezierCurveTo(d,u*y,mix(d,x,u*u),y*(1-q*q),ex,ey);
          line(col,stroke*(j?.8:1.33),(j?.45:.86)*(1-release));
          if(!j&&u<1){
            const power=1-ease(u,.76,1);
            ctx.beginPath();ctx.moveTo(ex,ey);
            const tail=Math.max(0,dt-wakeLength*span/count);
            const start=spiralProgress(tail,3*y/speed);
            for(let n=1;n<=6;n++){
              const v=mix(u,start,n/6),b=1-v;
              ctx.lineTo(b*b*b*d+3*b*b*v*d+3*b*v*v*x,3*b*v*y);
            }
            wake(col,power);
            headLight(ex,ey,col,power);
          }
        }
        ctx.restore();
      }
      if(size>0){
        volume??=plasma();
        const peak=ease(t,launch-.14,launch+.07)*(1-ease(t,launch+.07,launch+.32));
        const heat=intensity*(.76+.2*charge+(.02+.19*tension)*kick);
        light(0,0,2.64*size,colors[1],.55*heat);
        ctx.save();
        ctx.rotate(phase*.37);
        ctx.globalAlpha=Math.min(1,heat);
        ctx.drawImage(volume,-size*1.6,-size*1.6,3.2*size,3.2*size);
        ctx.restore();
        const a=phase*1.6;
        const dx=size*.24*cos(a),dy=size*.24*sin(a);
        light(dx,dy,size*.92,colors[2],.52*heat);
        light(-dx,-dy,size*.92,colors[0],.52*heat);
        light(0,0,size*(.68+.57*peak),ice,.44*heat+.5*peak);
        ctx.scale(1,.07);
        light(0,0,r*2.28,ice,.66*peak);
      }
      ctx.restore();
    }


    // Bake two veils at modest resolution. Individual rays lean with
    // each fold. Only their relative positions change during playback.
    let aurora,veils;
    function curtain(layer,w,h){
      const tile=document.createElement('canvas');
      tile.width=w;tile.height=h;
      const c=tile.getContext('2d');
      const tone=c.createLinearGradient(0,0,w,0);
      const stops=layer?[[0,2],[.18,1],[.36,2],[.63,1],[.86,0],[1,1]]:
        [[0,1],[.21,2],[.38,1],[.61,0],[.76,1],[.92,2],[1,1]];
      for(const [stop,index] of stops)tone.addColorStop(stop,colors[index]);
      const ray=c.createLinearGradient(0,-1,0,.32);
      for(const [p,a] of [[0,0],[.32,.13],[.56,.48],[.69,.86],[.745,1],[.775,.74],[.81,.33],[.89,.075],[1,0]]){
        ray.addColorStop(p,'rgba(255,255,255,'+a+')');
      }
      c.fillStyle=ray;
      c.globalCompositeOperation='lighter';
      for(let x=0;x<w;x++){
        const u=x/w,f=tau*u,phase=layer*2.32;
        const bend=f+.12*sin(3*f+phase)+.057*sin(8*f+.84*phase);
        const fold=sin(3*bend+phase);
        const shape=.44+.155*sin(2*bend+phase)+.078*fold+.033*sin(8*bend-phase);
        const y=h*(shape-.14*layer+.114*cos(f+phase));
        const length=h*(.57+.15*sin(f*5+.8*phase));
        const angle=.13*sin(3*f+phase)+.16*cos(f+phase);
        const rayPower=.78+.1*sin(63*f+phase+2.1*sin(7*f))+.064*sin(117*f-3.1*fold)+.05*sin(23*f+.9*cos(13*f));
        c.globalAlpha=rayPower*(.57+.27*sin(5*bend+phase)+.12*cos(f*12+phase));
        c.setTransform(1,0,angle*length,length,x,y);
        c.fillRect(0,-1,1.18,1.32);
      }
      c.resetTransform();
      c.globalCompositeOperation='source-in';
      c.globalAlpha=1;c.fillStyle=tone;c.fillRect(0,0,w,h);
      return tile;
    }
    function polarLight(t,exit){
      if(!canvas.isConnected)return;
      const amount=ease(t,emission,emission+1.28)*(1-ease(t,launch+.30,launch+.78))*(1-ease(exit,0,.75));
      if(!amount){
        if(aurora)aurora.style.opacity=0;
        return;
      }
      if(!aurora){
        aurora=document.createElement('canvas');
        aurora.className='aurora';
        aurora.setAttribute('aria-hidden','true');
        canvas.parentElement.after(aurora);
      }
      const w=Math.min(1060,skyWidth),h=144;
      if(!veils||aurora.width!==w){
        aurora.width=w;aurora.height=h;
        veils=[curtain(0,w,h),curtain(1,w,h)];
      }
      const c=aurora.getContext('2d');
      c.clearRect(0,0,w,h);
      c.globalCompositeOperation='lighter';
      const age=t-emission;
      for(let i=0;i<2;i++){
        const x=w*(-.10+.058*sin(age*.34+i*2.5));
        const y=h*(-.036+.03*cos(age*.49+i*2.2));
        c.globalAlpha=i?.38:.56;
        c.drawImage(veils[i],x,y,1.2*w,h*(1.155+.09*sin(age*.44+i*2.3)));
      }
      aurora.style.opacity=amount;
    }


    // The horizon has its own plane behind the sources. Only the near
    // plane carries the labels, title and centre out of the aperture.
    let sky,skyWidth,skyHeight,sun;
    const night=.29;
    function dawn(t,loopFade){
      const dim=ease(t,1.48,3.77);
      const visible=mix(.84+.16*ease(t,0,1.04),night,dim);
      // The idle preview on the name screen warms the same paints at
      // thumbnail size. Its canvas and sky never enter the document.
      const preview=!canvas.isConnected;
      const w=preview?width:document.documentElement.clientWidth,h=height;
      if(!sky||skyWidth!==w||skyHeight!==h){
        if(!sky){
          sky=document.createElement('canvas');
          sky.setAttribute('aria-hidden','true');
          sky.className='dawn';
          if(!preview)stage.after(sky);
        }
        skyWidth=w;skyHeight=h;
        const scale=preview?canvas.width/w:Math.min(2,Math.max(1,devicePixelRatio),2200/w);
        sky.width=Math.round(w*scale);sky.height=Math.round(h*scale);
        sky.style.width=w+'px';
        sky.style.height=h+'px';
        const c=sky.getContext('2d');
        c.setTransform(scale,0,0,scale,0,0);
        const drop=Math.min(h*.255,w*.112);
        const R=(w*w*.25+drop*drop)/(2*drop),y=h*.61+R;
        const sunX=-.094*w,sunY=y-Math.sqrt(R*R-sunX*sunX);
        const air=Math.min(w*.147,h*.29);
        sun={x:sunX+width*.5,y:sunY,angle:Math.asin(sunX/R),air};
        c.translate(w*.5,0);
        // Night side and atmospheric scattering on the limb of a much
        // larger sphere. The warm source is entirely below the horizon.
        const rim=c.createRadialGradient(0,y,R-air*.4,0,y,R+air);
        for(const [k,color] of [[0,'#020610'],[.21,'#050d1a'],[.266,'#0a1d31'],[.279,'#276ba3'],
          [.285,'#bcefff'],[.29,'#49adf3'],[.308,'#2261a7'],[.361,'#133a75'],[.48,'#0c2349'],
          [.71,'#091832'],[1,'#050e1600']])rim.addColorStop(k,color);
        c.fillStyle=rim;c.fillRect(-w/2,0,w,h);
        c.save();
        c.beginPath();c.rect(-w*.5,0,w,h);c.moveTo(R,y);c.arc(0,y,R,0,tau);c.clip('evenodd');
        c.translate(sunX,sunY);c.rotate(Math.asin(sunX/R));
        c.globalCompositeOperation='lighter';
        function bloom(rx,ry,color,power){
          c.save();c.scale(rx,ry);
          const fog=c.createRadialGradient(0,0,0,0,0,1);
          fog.addColorStop(0,color);fog.addColorStop(.19,color+'a6');
          fog.addColorStop(.49,color+'36');fog.addColorStop(1,color+'00');
          c.globalAlpha=power;c.fillStyle=fog;c.fillRect(-1,-1,2,2);c.restore();
        }
        bloom(.42*w,air*1.7,'#b94838',.49);
        bloom(.282*w,air*.8,'#f67232',.76);
        bloom(.19*w,air*.30,'#ffba51',.9);
        bloom(.099*w,air*.111,'#fff29c',.93);
        bloom(.074*w,air*.049,'#fff8dc',1);
        c.restore();
        c.globalCompositeOperation='lighter';
        const gleam=c.createLinearGradient(-w*.5,0,w*.5,0);
        gleam.addColorStop(0,'#283f8500');gleam.addColorStop(.27,'#8dbbfa91');
        gleam.addColorStop(.406,'#fff3d8');gleam.addColorStop(.58,'#96e4ffad');gleam.addColorStop(1,'#2bb4e600');
        c.strokeStyle=gleam;c.lineWidth=1.06;
        c.beginPath();c.arc(0,y,R,PI*1.5-1.1,PI*1.5+1.1);c.stroke();
        c.globalCompositeOperation='destination-in';
        const edges=c.createLinearGradient(-w/2,0,w/2,0);
        const fade=c.createLinearGradient(0,0,0,h);
        for(const [k,a] of [[0,0],[.09,.6],[.18,1],[.82,1],[.91,.6],[1,0]])edges.addColorStop(k,'rgba(0,0,0,'+a+')');
        for(const [k,a] of [[0,0],[.18,1],[.88,1],[1,0]])fade.addColorStop(k,'rgba(0,0,0,'+a+')');
        for(const mask of [edges,fade]){
          c.fillStyle=mask;c.fillRect(-w/2,0,w,h);
        }
      }
      // The foreground overtakes the horizon. Let the horizon linger
      // briefly in the space it leaves, then dim it before the first glyph.
      const rise=ease(t,launch+.08,skyEnd);
      const lift=h*(.395*(1-Math.min(t/4,1))**2-.65*rise);
      if(preview){
        ctx.globalAlpha=visible;
        ctx.drawImage(sky,0,lift,w,h);
        ctx.globalAlpha=1;
      }else{
        sky.style.opacity=visible*(1-ease(t,launch+.52,skyEnd))*(1-loopFade);
        sky.style.transform='translate3d(-50%,'+lift+'px,0)';
      }
      // Finish the near-plane lens flare before the layers separate.
      const flare=dim*(1-ease(t,launch-.12,launch+.08));
      if(flare){
        ctx.save();
        ctx.translate(sun.x,sun.y+lift);
        ctx.rotate(sun.angle);
        ctx.scale(1,.19);
        light(0,-.22*sun.air,sun.air,'#ff8845',flare*.46);
        light(0,-.17*sun.air,sun.air*.46,'#ffdf93',flare*.54);
        ctx.restore();
      }
    }

    const period=1.18;
    const landing=[.64,.74,.83];
    const departures=landing.map(t=>t+.08);
    const arrivals=[1.62,1.68,1.74];
    // A small drift in screen space, independent of radial wave motion.
    // Ease in from the landing point, keeping the caption on its baseline.
    function drift(port,i,t,still){
      const age=Math.max(0,t-landing[i]);
      const amplitude=still?0:Math.min(4,cap*.14,width*.00365)*ease(age,0,1.24);
      const phase=i*2.18;
      const axis=phase+.53*sin(age*.73+phase)+.19*age;
      const arc=phase+(i===1?-1:1)*age*(1.19+.187*i)+.23*sin(age*.87+phase);
      const a=amplitude*(.88+.12*sin(age*.94+phase))*cos(arc);
      const b=amplitude*(.55+.21*cos(age*.81-phase))*sin(arc);
      port.dx=a*cos(axis)-b*sin(axis);
      port.dy=a*sin(axis)+b*cos(axis);
    }
    function fly(i,t,x,y){
      const u=(t-.16-i*.077)/(landing[i]-.16-i*.077);
      if(u<=0||u>1.26)return;
      const a=width*[.018,.98,.44][i],b=height*[.5,.21,.998][i];
      const dx=width*[.035,-.23,-.14][i],dy=height*[-.15,.04,-.01][i];
      function trace(v){
        const q=1-(1-v)**1.42;
        return [mix(a,x,q)+dx*q*(1-q)*3,mix(b,y,q)+dy*q*(1-q)*3];
      }
      const [X,Y]=trace(Math.min(1,u));
      const flash=ease(u,0,.12)*(1-ease(u,1,1.26));
      const v=Math.max(0,u-.23);
      if(v<1){
        const [tx,ty]=trace(v);
        const tail=ctx.createLinearGradient(X,Y,tx,ty);
        tail.addColorStop(0,colors[i]);
        tail.addColorStop(.42,colors[i]+'7a');
        tail.addColorStop(1,colors[i]+'00');
        ctx.beginPath();ctx.moveTo(X,Y);
        for(let n=1;n<=10;n++)ctx.lineTo(...trace(mix(Math.min(1,u),v,n/10)));
        line(tail,stroke*1.78,flash);
      }
      light(X,Y,cap*(1.312+.496*ease(u,.84,1)),colors[i],flash);
      light(X,Y,cap*.576,colors[i],flash);
      spark(X,Y,stroke*(2.1+ease(u,.84,1)*1.1),ice,flash);
    }

    const skyEnd=launch+.96;
    let finishedSky=false;
    return (seconds,w,h,dpr,still,exit)=>{
      const t=seconds;
      // The full-bleed ink layer takes over after the release. Stop
      // clearing the now empty sky canvas until a replay needs it.
      if(!finishedSky||t<skyEnd)frame(w,h,dpr);
      finishedSky=t>=skyEnd;
      if(w!==width||h!==height)layout(w,h);
      if(stage){
        const rise=ease(t,launch+.08,launch+.78);
        stage.style.transform=rise?'translate3d(0,'+(-110*rise)+'%,0)':'none';
        section.toggleAttribute('data-inscription',t>=launch+.35);
      }
      if(t<skyEnd){
        dawn(t,0);
      }else if(sky)sky.style.opacity=0;
      polarLight(t,exit);
      inscription(t,w,h,dpr,cx,cy,r,exit);
      if(t>=skyEnd)return;
      if(exit){
        ctx.translate(cx,cy);
        ctx.scale(1-.34*exit,1-.34*exit);
        ctx.translate(-cx,-cy);
      }
      const charge=ease(t,2.10,launch-.05);
      const field=1-.61*ease(t,launch-.27,launch+.43);
      for(let i=0;i<3;i++){
        const [u,v]=nodes[i],x=cx+u*r,y=cy+v*r;
        fly(i,t,x,y);
        const port=ports[i];
        drift(port,i,t,still);
        port.x=x+port.dx;port.y=y+port.dy;
        const level=ease(t,landing[i],landing[i]+.14);
        const pulse=.5+.5*cos(t*8+i*2.1);
        port.core=Math.max(1.85,cap*.112)*(.96+.085*pulse);
        if(level){
          light(port.x,port.y,cap*1.47,colors[i],level*(.52+.12*pulse));
          light(port.x,port.y,port.core*4.4,colors[i],level*.86);
          spark(port.x,port.y,port.core,ice,.96*level);
        }
        note(i,port.x,port.y,t);
        if(t<=departures[i])continue;
        // One front, sampled along the measured path. Its arrival also
        // sets phase zero of subsequent pulses on this particular filament.
        const age=t-arrivals[i];
        const flow=Math.min(1,(t-departures[i])/(arrivals[i]-departures[i]));
        // Integrate an accelerating stream so pulse positions never jump.
        const age2=Math.max(0,age);
        const packet=(age2/period+.13*age2*age2)%1;
        current(i,t,flow,packet,age);
      }
      // Dim the emitters first. The suspended spiral and its escaping
      // particles are drawn after this pass, so they can outlive the sky.
      if(field<1){
        ctx.save();ctx.globalCompositeOperation='destination-in';
        ctx.globalAlpha=field;ctx.fillStyle='#fff';ctx.fillRect(-1,-1,w+2,h+2);
        ctx.restore();
      }
      vortex(t,charge);
    };
  }
})();
