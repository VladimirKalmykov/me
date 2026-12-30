// Integrate speed once. Orbits, wakes and the light trails use
// the same curve and elapsed time, regardless of the display refresh rate.
DesignAssets.define('orbit-profile',(span,profile)=>{
  'use strict';
  const {mix}=DesignMotion;
  profile??=u=>.51*u+.49*u**3.55;
  const count=384,step=span/count;
  const angle=new Float64Array(count+1),speed=new Float64Array(count+1);
  for(let k=0;k<=count;k++){
    speed[k]=profile(k/count);
    if(k)angle[k]=angle[k-1]+step*(speed[k-1]+speed[k])/2;
  }
  function sample(table,t){
    if(t<=0)return 0;
    if(t>=span)return table[count];
    const index=t/step,k=Math.floor(index);
    return mix(table[k],table[k+1],index-k);
  }
  return {
    angle:t=>sample(angle,t)+Math.max(0,t-span),
    speed:t=>sample(speed,t)
  };
});

// The outgoing lights and the drawing tips have the same positions and
// clock. Distances along the lettering are in units of 1/100 cap height.
DesignAssets.define('inscription',(canvas,colors,emission,launch,fish,dropAt,lead)=>{
  'use strict';
  const layout=canvas.closest('.layout');
  if(!layout)return ()=>{};
  const {sin,cos,PI}=Math,{ease,mix}=DesignMotion;
  const clamp=x=>Math.max(0,Math.min(x,1));
  const ink=document.createElement('canvas');
  ink.className='engraving';
  ink.setAttribute('aria-hidden','true');
  if(fish)layout.append(fish.canvas);
  layout.append(ink);
  const c=ink.getContext('2d');
  let w,h,scale,top,base,px,py,radius,ratio,orbitOnly=false;
  function resize(width,height,dpr){
    w=document.documentElement.clientWidth;h=layout.clientHeight;
    base=(w-width)/2;top=h-height;
    ratio=dpr;
    scale=Math.min(dpr,Math.sqrt(3800000/(w*h)));
    ink.width=Math.round(w*scale);ink.height=Math.round(h*scale);
  }

  // Three independently cut edges meet exactly at the corners. The path
  // data also drives the luminous tips, including the counterforms.
  const letters=[
    ['M0 36H6C15 28 20 12 20 -11V-50H81V36H93V66',
     'M24 36C31 24 35 10 35 -10V-36H65V36Z',
     'M0 36V66H15V50H78V66H93'],
    ['M108 50V-50H124V21L173 -50H188',
     'M108 50H123L172 -21V50H188',
     'M188 -50V50'],
    ['M216 -26L204 -35C219 -56 274 -60 274 -24Q274 -7 258 -2',
     'M216 -26C226 -43 258 -43 258 -24Q258 -10 239 -10H228V4H240Q261 4 261 20C261 42 225 43 214 25',
     'M258 -2C270 1 277 8 277 21C277 57 223 63 202 34L214 25'],
    ['M284 50L322 -50H340L378 50',
     'M313 12L331 -36L349 12Z',
     'M284 50H301L308 26H354L361 50H378']
  ];
  // The near edge catches the travelling light just after a glyph closes.
  const facets=[
    'M0 36H6C15 28 20 12 20 -11V-50H81V36H93V66H78V50H15V66H0Z '+letters[0][1],
    'M108 50V-50H124V21L173 -50H188V50H172V-21L123 50Z',
    letters[2][0]+'C270 1 277 8 277 21C277 57 223 63 202 34L214 25'+
      'C225 43 261 42 261 20Q261 4 240 4H228V-10H239Q258 -10 258 -24C258 -43 226 -43 216 -26Z',
    'M284 50L322 -50H340L378 50H361L354 26H308L301 50Z '+letters[3][1]
  ].map(d=>new Path2D(d));
  const pens=Array.from({length:9},()=>[]);
  function cut(j,start,end,d,weight=1){
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',d);
    const length=path.getTotalLength();
    const a=path.getPointAtLength(0),b=path.getPointAtLength(length);
    // Reuse distances sampled by the fading trail and hot flecks. The
    // leading tip always takes the exact position on the original curve.
    const points=[];
    const hz=172;
    function sample(time){
      const n=Math.round((time-start)*hz);
      return points[n]??=path.getPointAtLength(length*clamp(n/(hz*(end-start))));
    }
    pens[j].push({path,length,a,b,sample,shape:new Path2D(d),start,end,weight});
  }
  const begin=6.46;
  function reflect(t,fade){
    for(let i=0;i<facets.length;i++){
      const age=t-(begin+.67*i+.62);
      if(age<0||age>2.4)continue;
      const y=-75+ease(age,0,1.23)*180;
      const sheen=c.createLinearGradient(0,y-i*18,20,y+73-i*18);
      sheen.addColorStop(0,colors[0]+'06');
      sheen.addColorStop(.28,colors[1]+'26');
      sheen.addColorStop(.51,colors[2]+'35');
      sheen.addColorStop(.53,'#c6fbff39');
      sheen.addColorStop(.74,colors[1]+'14');
      sheen.addColorStop(1,colors[1]+'03');
      c.fillStyle=sheen;
      c.globalAlpha=fade*ease(age,0,.18)*(1-ease(age,1,2.4));
      c.fill(facets[i],'evenodd');
    }
  }
  letters.forEach((edges,i)=>edges.forEach((d,j)=>{
    const t=begin+i*.67+j*.031;
    cut(j,t,t+.61,d);
  }));
  cut(3,6.29,7.93,'M-45 -50H273',.28);
  cut(4,6.28,7.12,'M81 -96V98',.29);
  cut(5,6.55,8.13,'M-38 50H279',.31);
  cut(6,6.4,7.18,'M20 95V-98',.28);
  cut(7,6.68,7.56,'M-46 36H175',.32);
  cut(8,6.33,7.09,'M35 -87V90',.26);
  // Carry the baseline of the A into the lower left radius of a send
  // button. Draw both halves of the perimeter, then the folded paper.
  cut(3,8.22,9.24,'M252 -50H403',.27);
  cut(4,8.29,8.96,'M331 -107V96',.35);
  cut(5,8.31,9.30,'M263 50H438',.3);
  cut(6,8.43,9.21,'M360 26H243',.31);
  cut(7,8.6,9.23,'M286 11.5H420',.28);
  cut(8,8.28,9.14,'M308 -85L388 117',.26);
  cut(0,9.10,9.88,'M414 20V14C414 -2.57 427.43 -16 444 -16H528C544.57 -16 558 -2.57 558 14V20');
  cut(2,9.16,9.93,'M414 20V26C414 42.57 427.43 56 444 56H528C544.57 56 558 42.57 558 26V20');
  cut(1,9.21,9.57,'M354 26H392C414 26 418 20 444 20H465',.5);
  cut(3,9.30,10.02,'M385 -16H600',.28);
  cut(4,9.08,9.74,'M444 -58V90',.26);
  cut(5,9.42,10.17,'M408 56H593',.29);
  cut(6,9.35,9.98,'M444 -16A30 30 0 1 1 414 14',.26);
  cut(7,9.36,10.17,'M486 -68V99',.27);
  cut(8,9.30,10.02,'M387 20H582',.29);
  const wing='M465 20L511 -3L499 43L483 30L511 -3L478 26Z';
  cut(1,9.59,10.26,wing,1.21);
  cut(0,9.97,10.28,'M478 26L480 39L489 35',1.08);
  cut(2,10,10.31,'M480 39L483 30',1.03);
  cut(3,10.06,10.62,'M433 36L557 -26',.28);
  cut(4,9.92,10.53,'M528 -67V79',.27);
  cut(5,10.23,10.78,'M511 -3C559 -27 579 -29 618 -29',.48);
  cut(6,10.04,10.74,'M504 -30L596 -30Q618 -30 618 -52V-96',.34);
  cut(7,10.24,10.86,'M534 -29H710',.25);
  cut(8,10.12,10.81,'M462 69L551 -43',.26);

  // The third shot is a trefoil. Leave an opening at each underpass.
  // Three sparks trace the centre folds and six follow the ribbon edges.
  function ribbon(lobe,offset){
    const start=Math.acos(.25)+(lobe-1)*2*PI/3,gap=.099;
    function point(t){
      // Offset along the normal, so the edges remain parallel as the
      // paper turns. Curvature adjusts the length of the cubic handles.
      const x=684-22*(2*cos(2*t)+cos(t)),y=-29-22*(2*sin(2*t)-sin(t));
      const dx=22*(4*sin(2*t)+sin(t)),dy=22*(cos(t)-4*cos(2*t));
      const ddx=22*(8*cos(2*t)+cos(t)),ddy=22*(8*sin(2*t)-sin(t));
      const speed=Math.hypot(dx,dy);
      const length=1-offset*(dx*ddy-dy*ddx)/speed**3;
      return {x:x-offset*dy/speed,y:y+offset*dx/speed,dx:dx*length,dy:dy*length};
    }
    const dt=(2*PI/3-2*gap)/20;
    let p=point(start+gap),d='M'+p.x+' '+p.y;
    for(let k=1;k<=20;k++){
      const q=point(start+gap+k*dt);
      d+='C'+[p.x+p.dx*dt/3,p.y+p.dy*dt/3,q.x-q.dx*dt/3,q.y-q.dy*dt/3,q.x,q.y].join(' ');
      p=q;
    }
    return d;
  }
  for(let i=0;i<3;i++){
    const start=10.52+i*.095;
    cut(i,start,start+1.03,ribbon(i,0),1.08);
    cut(i+3,start+.21,start+1.22,ribbon(i,-6),.76);
    cut(i+6,start+.33,start+1.31,ribbon(i,6),.74);
  }

  const paper=new Path2D(wing);
  function folds(t,fade){
    if(t>=10.76)return;
    // A brief specular sweep across the two planes of the paper.
    const x=450+92*ease(t,9.97,10.78);
    const light=c.createLinearGradient(x-21,0,x+21,12);
    light.addColorStop(0,colors[1]+'00');
    light.addColorStop(.33,colors[1]+'48');
    light.addColorStop(.59,colors[2]+'a8');
    light.addColorStop(1,colors[2]+'00');
    c.globalAlpha=fade*ease(t,10.04,10.32)*(1-ease(t,10.52,10.76));
    c.fillStyle=light;c.fill(paper);
  }

  // Pan at a constant reading speed between the first four glyphs.
  // Follow the lower join into the button, then the plane's diagonal.
  function camera(t){
    const ramp=x=>x<=0?0:x<1?x*x*x*(1-.5*x):x-.5;
    const run=(t-6.43)/.64;
    const travel=clamp((ramp(run)-ramp(run-3.28))/3.28);
    const button=ease(t,8.93,9.91),knot=ease(t,10.39,11.39);
    const macro=Math.min(h/78,w/79);
    const corner=mix(Math.min(h/68,w/93),Math.min(h/84,w/170),ease(t,9.72,10.24));
    const z=mix(mix(macro*(1+.05*sin(8.3*travel)),corner,button),
      Math.min(h/97,w/103),knot);
    const x=38+298*travel+149*button+2*ease(t,9.78,10.56)+193*knot;
    const panY=10*cos(10*travel)+16*ease(t,8.52,9.32);
    const y=mix(mix(panY,20,button),-29,knot);
    const catchUp=1.52*h*(1-ease(t,5.995,6.84));
    return {z,x:w*.5-z*x,y:h*.5-z*y+catchUp};
  }

  const halos=colors.map(col=>{
    const tile=document.createElement('canvas');
    tile.width=tile.height=96;
    const g=tile.getContext('2d'),wash=g.createRadialGradient(48,48,0,48,48,48);
    for(const [at,alpha] of [[0,'ff'],[.1,'b8'],[.25,'5b'],[.54,'1c'],[1,'00']])wash.addColorStop(at,col+alpha);
    g.fillStyle=wash;g.fillRect(0,0,96,96);
    return tile;
  });
  function glow(j,x,y,size,alpha){
    c.globalAlpha=clamp(alpha);
    c.drawImage(halos[j%3],x-size,y-size,size*2,size*2);
  }
  function stroke(color,size,opacity,path){
    c.lineWidth=size;c.strokeStyle=color;c.globalAlpha=clamp(opacity);
    if(path)c.stroke(path);else c.stroke();
  }
  function trace(j,now,width,fade){
    for(const edge of pens[j]){
      if(edge.start>now)break;
      const p=clamp((now-edge.start)/(edge.end-edge.start));
      const d=edge.length*p;
      const hot=1-ease(now-edge.end,0,1);
      const power=edge.weight*fade;
      const ruled=edge.weight<.4;
      if(p<1)c.setLineDash([d,edge.length+1]);
      else if(ruled)c.setLineDash([3*width,4*width]);
      const col=colors[j%3];
      stroke(col,width*6,power*(.045+.078*hot),edge.shape);
      stroke(col,width*(edge.weight<.6?.92:1.48),power*(.74+.21*hot),edge.shape);
      if(j<3)stroke('#d8f5ff',width*.58,power*(.23+.47*hot),edge.shape);
      if(p<1||ruled)c.setLineDash([]);
    }
  }


  // The pen score is keyed to the launch at 5.65. Aurora and first orbit
  // share the same cue in the sky, even when the buildup changes length.
  const volley=5.65,firstLight=volley-(launch-emission);
  const drive=DesignAssets.get('orbit-profile')(launch-emission);
  const emitted=j=>firstLight+j*.20;
  function orbit(j,t){
    const age=t-emitted(j);
    const phase=j*2.39996;
    const spin=drive.angle(t-firstLight);
    const theta=phase+(1.6+.33*(j%3))*age+.5*age*age+(20+2*(j%3))*spin;
    const tilt=1.23*j+.33*sin(t*.88+phase);
    const reach=radius*mix(.24,.96+.13*(j%3),ease(age,0,.58))*(1-.27*ease(t,5.28,5.79));
    const x=reach*cos(theta),y=reach*sin(theta)*(.48+.17*sin(phase+age));
    return {x:px+x*cos(tilt)-y*sin(tilt),y:py+x*sin(tilt)+y*cos(tilt),a:ease(age,0,.27)*(.76+.22*cos(theta))};
  }
  // A tight volley with slightly different speeds. The paths fan out
  // towards their pen positions only after leaving the bottom of the frame.
  const delays=[0,.078,.036,.114,.014,.089,.049,.125,.066];
  const descent=[.21,.26,.18,.24,.28,.23,.19,.25,.214];
  function tip(j,t,cam,trail=false){
    const departure=volley+delays[j];
    if(t<departure)return orbit(j,t);
    const edges=pens[j],first=edges[0];
    let x,y,a=1;
    if(t<first.start){
      const p=orbit(j,departure);
      const u=clamp((t-departure)/descent[j]);
      // Each spark keeps its departure x until it clears the aperture.
      // Staggered starts and lengths produce the irregular front of the jet.
      if(u<1)return {x:p.x,y:mix(p.y,1.39*h,u*(.48+.52*u)),a:mix(p.a,1,ease(u,0,.27))};
      // Fan out entirely below the frame. Only then catch the rising pen tips.
      const aligned=volley+.49;
      const target=camera(t);
      const ex=target.x+first.a.x*target.z,ey=target.y+first.a.y*target.z;
      x=mix(p.x,ex,ease(t,departure+descent[j],aligned));
      y=mix(1.39*h,ey,ease(t,aligned,first.start));
      return {x,y,a:1};
    }
    for(let k=0;k<edges.length;k++){
      const edge=edges[k],next=edges[k+1];
      if(next&&t>=next.start)continue;
      if(t<edge.end){
        const point=trail?edge.sample(t):edge.path.getPointAtLength(edge.length*(t-edge.start)/(edge.end-edge.start));
        x=point.x;y=point.y;
      }else if(next){
        const u=(t-edge.end)/(next.start-edge.end);
        x=mix(edge.b.x,next.a.x,u);
        y=mix(edge.b.y,next.a.y,u)+18*sin(PI*u)*(j%2?1:-1);
        const cut=next.start-edge.end>.32 ? .16 : .42;
        a=1-ease(u,0,cut)+ease(u,1-cut,1);
      }else{
        const age=j>=6?0:t-edge.end;
        a=1-ease(age,0,.26);
        x=edge.b.x+age*42;y=edge.b.y+age*19*sin(j);
      }
      break;
    }
    return {x:cam.x+cam.z*x,y:cam.y+cam.z*y,a};
  }
  // One tapered filament behind the independent tracks. The head is
  // drawn below the fold before the residual glow drains out of view.
  function discharge(t,size){
    const age=t-volley;
    if(age<=0||age>=.68)return;
    const level=ease(age,0,.086)*(1-ease(age,.25,.68));
    const from=py-radius*.24+(h-py)*ease(age,.22,.64);
    const to=py+(h-py)*1.4*clamp(age/.18);
    const ray=c.createLinearGradient(px,from,px,to);
    ray.addColorStop(0,colors[0]+'00');
    ray.addColorStop(.22,colors[0]+'b8');
    ray.addColorStop(.57,'#e2ecff');
    ray.addColorStop(.82,colors[2]+'e8');
    ray.addColorStop(1,colors[2]+'00');
    const middle=(from+to)*.5,half=(to-from)*.5;
    c.save();c.translate(px,middle);c.scale(radius*.93,half*1.45);
    glow(1,0,0,1,.56*level);glow(2,0,0,1,.28*level);
    c.restore();
    c.beginPath();c.moveTo(px,from);c.lineTo(px,to);
    stroke(ray,size*13,.10*level);stroke(ray,size*4,.26*level);stroke(ray,size*.94,.94*level);
  }
  function write(j,t,cam,size){
    if(t<=emitted(j)||t>pens[j].at(-1).end+.26)return;
    const at=tip(j,t,cam);
    if(!at.a)return;
    const {x,y}=at;
    const flying=ease(t,5.58,5.93);
    const alpha=at.a*(j<3?1:1-.44*flying);
    const major=j<3;
    const since=t-pens[j][0].start;
    const edge=pens[j].find(edge=>t>=edge.start&&t<=edge.end);
    const drop=t-volley-delays[j],falling=drop>=0&&drop<descent[j];
    const length=falling?Math.min(drop,.115):edge?Math.min(t-edge.start,major?.074:.042):
      since>0?.009:mix(.18,.053,drive.speed(t-firstLight))+.06*ease(t,volley+.01,volley+.22);
    if(y>h*1.1&&t>6.08)return;
    const tail=tip(j,t-length,cam,true);
    const col=colors[j%3];
    const light=c.createLinearGradient(x,y,tail.x,tail.y);
    light.addColorStop(0,'#f1fcff');light.addColorStop(.28,col+'c8');light.addColorStop(1,col+'00');
    c.beginPath();c.moveTo(x,y);
    for(let k=1;k<=9;k++){
      const s=tip(j,t-length*k/9,cam,true);
      c.lineTo(s.x,s.y);
    }
    stroke(light,size*4.8,alpha*.14);
    stroke(light,size*1.36,alpha);
    const heat=major?1+.48*flying:.83;
    if(major&&edge){
      // Hot flecks peel away from the cut and cool within 90 ms.
      const step=Math.floor(t*86);
      for(let n=0;n<7;n++){
        const seed=step-n;
        const age=t-seed/86;
        if(t-age<=edge.start)break;
        const p=edge.sample(t-age);
        const b=seed*2.39996;
        const dist=size*age*(175+96*sin(seed));
        const fx=cam.x+cam.z*p.x,fy=cam.y+cam.z*p.y;
        c.beginPath();c.moveTo(fx+dist*cos(b),fy+dist*sin(b));
        c.lineTo(fx+dist*.63*cos(b),fy+dist*.63*sin(b));
        stroke(col,size*.82,(1-age*10)*.92);
      }
    }
    glow(j,x,y,size*23*heat,alpha*.78);
    glow(j,x,y,size*7.6*heat,alpha);
    c.fillStyle='#f8fcff';c.globalAlpha=clamp(alpha);
    c.beginPath();c.arc(x,y,heat*size*1.52,0,PI*2);c.fill();
    if(falling){
      c.save();c.translate(x,y);c.scale(.08,1);
      glow(j,0,-size*14,size*28,alpha*.68*ease(drop,0,.05));
      c.restore();
    }else if(major&&flying) {
      c.save();c.translate(x,y);c.scale(1,.071);
      glow(j,0,0,size*44,alpha*.75*flying);
      c.restore();
    }
  }

  // Tangent handles and optical alignment marks stay anchored to the
  // letter geometry. They are drafted behind the illuminated strokes.
  const marks=[
    [20,-11,20,12],[35,-10,35,10],[81,-50,81,-74],[108,-50,108,-71],
    [239,-10,258,-10],[240,4,261,4],[277,21,277,57],[331,-50,331,-72],
    [414,14,414,-4],[444,-16,426,-16],[528,-16,546,-16],[558,14,558,-4],
    [444,56,426,56],[414,26,414,44],[558,26,558,44],[528,56,546,56],
    [465,20,455,24],[511,-3,517,-9],[499,43,508,50],
    [618,-29,618,2],[618,-29,618,-60],[717,-86,744,-70],[717,-86,690,-102],
    [717,28,744,12],[717,28,690,44]
  ];
  function details(t,cam,pixel,fade){
    for(const [x,y,u,v] of marks){
      const start=x<389?6.5+x*.0071:x<600?9.17+(x-414)*.004:10.71+(x-618)*.006;
      const age=t-start;
      const p=ease(age,0,.24);
      if(!p||cam.x+cam.z*x<-.4*w||cam.x+cam.z*x>1.4*w)continue;
      const a=fade*p;
      c.beginPath();c.moveTo(x,y);c.lineTo(mix(x,u,p),mix(y,v,p));
      stroke('#b2d4f8',pixel*.88,.46*a);
      c.fillStyle='#091120';c.globalAlpha=1;
      c.beginPath();c.rect(x-3*pixel,y-3*pixel,pixel*6,pixel*6);c.fill();
      stroke('#dbf9ff',pixel,.85*a);
      c.beginPath();c.arc(mix(x,u,p),mix(y,v,p),2.2*pixel,0,2*PI);
      stroke('#a7ddff',pixel,.86*a);
    }
  }
  // Connect the last three pen tips to v9 in *projected* coordinates.
  // Hermite slopes are fractions of the aperture per second. Match both
  // position and velocity at the first point of the original 3D flight.
  function span(u,dt,a,b,va,vb){
    return mix(a,b,u*u*(3-2*u))+dt*u*(1-u)*((1-u)*va-u*vb);
  }
  const release=volley+dropAt-launch+.8;
  const bends=[[.19,.62,-.38,-.22],[.05,.46,.59,.19],[-.18,.78,-.31,-.16]];
  const scroll=s=>ease(s,-lead,0);
  // Two pens have stopped. Carry the third pen's final tangent through
  // release, including the small piece of cyan trail already on the page.
  const tips=pens.slice(6).map(edges=>{
    const {path,length,start,end,b}=edges.at(-1);
    const dt=.001;
    const prev=path.getPointAtLength(length*clamp((release-dt-start)/(end-start)));
    return {b,vx:(b.x-prev.x)/dt,vy:(b.y-prev.y)/dt};
  });
  let start;
  function fall(j,s,now,join,xy,i){
    const {b,vx:penX,vy:penY}=tips[j];
    const x0=(start.x+start.z*b.x)/w,y0=(start.y+start.z*b.y)/h;
    const x1=.5+.5*join.at[0],y1=.5-.5*join.at[1];
    const vx=.5*join.velocity[0],vy=-.5*join.velocity[1];
    const stretch=Math.min(1,1.2*h/w);
    const [dx,by,tangent,drift]=bends[j],bx=.5+dx*stretch,bv=tangent*stretch;
    const crest=.155,turn=.67;
    // Keep some transverse speed even at the top of the screen-space arc.
    const av=drift*stretch,ax=x1-.5*crest*(vx+av),ay=y1-Math.min(.1,.066*vy);
    let x,y;
    if(s<-lead){
      const before=Math.max(-.042,s+lead);
      x=x0+penX*before*start.z/w;
      y=y0+penY*before*start.z/h;
    }else if(s<-turn){
      const u=clamp((s+lead)/(lead-turn));
      x=span(u,lead-turn,x0,bx,penX*start.z/w,bv);
      y=span(u,lead-turn,y0,by,penY*start.z/h,0);
    }else if(s<-crest){
      const u=(s+turn)/(turn-crest);
      x=span(u,turn-crest,bx,ax,bv,av);
      y=span(u,turn-crest,by,ay,0,0);
    }else{
      const u=1+s/crest;
      x=span(u,crest,ax,x1,av,vx);
      y=span(u,crest,ay,y1,0,vy);
    }
    // The camera overtakes the trio. Trails follow the same moving paper
    // and continue into the tank until their final samples have expired.
    const shift=scroll(now)-scroll(s);
    x+=.105*shift;
    y-=1.26*shift;
    xy[i]=2*x-1;xy[i+1]=1-2*y;
  }

  return (seconds,width,height,dpr,cx,cy,r,depth)=>{
    // Preserve the fall. Once below frame, accelerate the first strokes
    // and camera together, returning smoothly to normal drawing speed.
    const age=seconds-dropAt,diving=fish&&age>=0;
    if(fish)fish.canvas.style.display=diving?'block':'none';
    const elapsed=Math.min(seconds,dropAt)-launch;
    const t=volley+elapsed+.8*ease(elapsed,.46,1.76);
    if(seconds<emission){ink.style.opacity=0;orbitOnly=false;return}
    if(ratio!==dpr||w!==document.documentElement.clientWidth||h!==layout.clientHeight||
        top!==h-height||base!==(w-width)/2)resize(width,height,dpr);
    px=cx+base;py=cy+top;radius=r;
    const exit=1-depth;
    if(diving){
      if(age<lead+.5)start=camera(release);
      fish.canvas.style.opacity=exit;
      fish.render(age-lead,w,h,fall,age);
      const flight=age-lead-fish.stringsAt;
      if(flight>=0){
        ink.style.opacity=exit;
        c.setTransform(ink.width/w,0,0,ink.height/h,0,0);
        c.clearRect(0,0,w,h);
        fish.title.overlay(c,flight,w,h);
        return;
      }
      if(age>=.79){ink.style.opacity=0;return}
    }
    ink.style.opacity=exit;
    const size=Math.max(.83,Math.min(1.5,h/590,w/820));
    c.setTransform(ink.width/w,0,0,ink.height/h,0,0);
    // Until launch the orbits fit in a small area. Avoid clearing and
    // compositing an entire monitor for nine tiny points of light.
    if(t<volley&&orbitOnly){
      const pad=radius*1.54+size*26;
      c.clearRect(px-pad,py-pad,pad*2,pad*2);
    }else c.clearRect(0,0,w,h);
    orbitOnly=t<volley;
    c.lineJoin='round';c.lineCap='round';
    c.globalCompositeOperation='lighter';
    const cam=camera(t);
    discharge(t,size);
    if(t>5.8&&t<6.78){
      const after=ease(t,5.8,6.07)*(1-ease(t,6.07,6.78));
      for(let i=0;i<3;i++){
        c.save();c.translate(px+radius*(i-1)*.59,h*(1.07-.65*ease(t,6.02,6.8)));
        c.scale(.13,1);glow(i,0,0,h*.77,.135*after);c.restore();
      }
    }
    if(t>=6.28){
      c.save();
      if(diving)c.translate(.105*w*scroll(age-lead),-1.26*h*scroll(age-lead));
      const fade=diving?1-ease(age,.58,.79):1;
      const bloom=ease(t,6.28,7.22)*fade;
      glow(0,w*.08-cam.z*20,h*.85,h*1.02,.115*bloom);
      glow(1,w*.87,h*.28,h*.9,.119*bloom);
      glow(2,w*.39,h*1.1,h*.83,.074*bloom);
      c.translate(cam.x,cam.y);c.scale(cam.z,cam.z);
      const pixel=size/cam.z;
      reflect(t,fade);
      if(t>9.6)folds(t,fade);
      details(t,cam,pixel,fade);
      for(let j=8;j>=0;j--)trace(j,t,pixel,fade);
      c.restore();
    }
    if(diving)return;
    for(let j=8;j>=0;j--)write(j,t,cam,size);
  };
});
