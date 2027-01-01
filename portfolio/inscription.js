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

  // Each edge starts where the previous one ends. For letters with an
  // enclosed counter, the third pen follows its separate inner contour.
  const english=/^en(-|$)/i.test(new URLSearchParams(location.search).get('lang')||document.documentElement.lang);
  if(english&&fish){
    canvas.lang='en';
    canvas.setAttribute('aria-label','Three sparks trace IDEA, a send button and a woven ribbon. Beneath the words “Graphics & Animation”, a goldfish catches the sparks and dives past three glowing jellyfish, trailing eleven luminous threads.');
  }
  function glyph(parts,counter=''){
    const edges=parts.map(([at,d])=>'M'+at+d);
    if(counter)edges.push(counter);
    const outline='M'+parts[0][0]+parts.map(([,d])=>d).join('')+'Z';
    return {edges,face:new Path2D(outline+counter)};
  }
  const letters=[
    english?glyph([
      ['10 -50','H70V-36H48V36'],
      ['48 36','H70V50H10V36H32'],
      ['32 36','V-36H10V-50']
    ]):glyph([
      ['16 21','L66 -50H82V50'],
      ['82 50','H66V-21L16 50'],
      ['16 50','H0V-50H16V21']
    ]),
    english?glyph([
      ['96 50','V-50H130C166 -50 186 -33 186 0'],
      ['186 0','C186 33 166 50 130 50H96']
    ],'M112 36V-36H130C156 -36 170 -24 170 0C170 24 156 36 130 36Z'):glyph([
      ['101 36','H107C116 28 121 12 121 -11V-50H182V36'],
      ['182 36','H194V66H179V50H116V66H101V36']
    ],'M125 36C132 24 136 10 136 -10V-36H166V36Z'),
    glyph([
      ['212 50','V-50H280V-36'],
      ['280 -36','H228V-8H274V6H228'],
      ['228 6','V36H280V50H212']
    ]),
    english?glyph([
      ['294 50','L332 -50H350L388 50'],
      ['388 50','H371L364 26H318L311 50H294']
    ],'M323 12L341 -36L359 12Z'):glyph([
      ['296 50','L323 11C310 8 301 -2 301 -19C301 -39 315 -50 337 -50H378'],
      ['378 -50','V50H362V13H340L315 50H296']
    ],'M362 -36V-1H337C324 -1 317 -7 317 -19C317 -30 324 -36 337 -36Z')
  ];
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
  const begin=6.46,cadence=.645,stagger=.022,strokeTime=.60;
  function reflect(t,fade){
    for(let i=0;i<letters.length;i++){
      const age=t-(begin+cadence*i+strokeTime+2*stagger);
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
      c.fill(letters[i].face,'evenodd');
    }
  }
  letters.forEach(({edges},i)=>edges.forEach((d,j)=>{
    const t=begin+i*cadence+j*stagger;
    cut(j,t,t+strokeTime,d);
  }));
  cut(3,6.29,7.93,'M-45 -50H280',.28);
  cut(4,6.28,7.12,english?'M48 -96V98':'M82 -96V98',.29);
  cut(5,6.55,8.13,'M-38 50H280',.31);
  cut(6,6.4,7.18,english?'M32 95V-98':'M16 95V-98',.28);
  cut(7,6.68,7.56,'M-46 36H212',.32);
  cut(8,6.33,7.09,english?'M96 -87V90':'M-7 54L89 -82',.26);
  // Carry the last letter into the send button, then the folded paper.
  cut(3,8.12,9.15,'M280 -50H418',.27);
  cut(4,8.14,8.97,english?'M341 -95V96':'M362 -95V96',.35);
  cut(5,8.18,9.22,'M280 50H438',.3);
  cut(6,8.15,9.08,english?'M364 26H243':'M362 13H243',.31);
  cut(7,8.1,9.05,english?'M286 12H420':'M286 -1H420',.28);
  cut(8,8.13,9.1,english?'M339 -79L400 82':'M346 -22L276 79',.26);
  cut(0,9.10,9.66,'M414 20V14C414 -2.57 427.43 -16 444 -16H528C544.57 -16 558 -2.57 558 14V20');
  cut(2,9.14,9.70,'M414 20V26C414 42.57 427.43 56 444 56H528C544.57 56 558 42.57 558 26V20');
  cut(1,9.21,9.41,english?'M364 26H392C414 26 418 20 444 20H465':'M378 20H465',.5);
  cut(3,9.20,9.77,'M385 -16H600',.28);
  cut(4,9.08,9.60,'M444 -58V90',.26);
  cut(5,9.31,9.89,'M408 56H593',.29);
  cut(6,9.25,9.81,'M444 -16A30 30 0 1 1 414 14',.26);
  cut(7,9.23,9.93,'M486 -68V99',.27);
  cut(8,9.18,9.85,'M387 20H582',.29);
  const wing='M465 20L511 -3L499 43L483 30L511 -3L478 26Z';
  cut(1,9.43,9.85,wing,1.21);
  cut(0,9.70,9.87,'M478 26L480 39L489 35',1.08);
  cut(2,9.74,9.89,'M480 39L483 30',1.03);
  cut(3,9.81,10.27,'M433 36L557 -26',.28);
  cut(4,9.67,10.21,'M528 -67V79',.27);
  cut(5,9.91,10.58,'M511 -3C559 -27 579 -29 618 -29',.48);
  cut(6,9.87,10.64,'M504 -30L596 -30Q618 -30 618 -52V-96',.34);
  cut(7,10.00,10.86,'M534 -29H710',.25);
  cut(8,9.89,10.37,'M462 69L551 -43',.26);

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
    if(t>=10.24)return;
    // A brief specular sweep across the two planes of the paper.
    const x=450+92*ease(t,9.58,10.09);
    const light=c.createLinearGradient(x-21,0,x+21,12);
    light.addColorStop(0,colors[1]+'00');
    light.addColorStop(.33,colors[1]+'48');
    light.addColorStop(.59,colors[2]+'a8');
    light.addColorStop(1,colors[2]+'00');
    c.globalAlpha=fade*ease(t,9.71,9.89)*(1-ease(t,10,10.24));
    c.fillStyle=light;c.fill(paper);
  }

  // Keep the lettering's dolly speed through the paper folds. The
  // integral of each smoothstep ramp covers half its duration at cruise.
  const ramp=x=>x<=0?0:x<1?x*x*x*(1-.5*x):x-.5;
  const volley=5.65,release=volley+dropAt-launch+.8;
  const pitch=444/4.39,cruise=pitch/cadence;
  const coast=2*(release-begin-cadence*.5-(680-41)/cruise);
  function camera(t){
    const distance=pitch*ramp((t-begin)/cadence);
    const x=41+distance-cruise*coast*ramp(1+(t-release)/coast);
    const macro=Math.max(w/218,Math.min(h/78,w/79));
    const z=mix(macro,Math.min(h/97,w/103),ease(t,10.38,11.39));
    const panY=8*cos(3*PI*clamp(distance/444))+18*ease(t,8.52,9.32);
    const y=mix(panY+10*ease(t,9.09,9.57),-29,ease(t,9.58,10.66));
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
  const firstLight=volley-(launch-emission);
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
    ...(english?[
      [32,-36,32,-70],[48,36,48,71],[130,-50,166,-50],[186,0,186,-33],
      [170,0,170,24],[130,36,156,36],[332,-50,322,-76],[341,-36,341,-72]
    ]:[
      [16,21,0,44],[66,-21,82,-44],[121,-11,121,12],[136,-10,136,10],
      [301,-19,301,-39],[337,-50,315,-50],[317,-19,317,-7],[337,-1,324,-1]
    ]),
    [212,-50,212,-73],[228,36,228,76],[274,6,299,6],
    [414,14,414,-4],[444,-16,426,-16],[528,-16,546,-16],[558,14,558,-4],
    [444,56,426,56],[414,26,414,44],[558,26,558,44],[528,56,546,56],
    [465,20,455,24],[511,-3,517,-9],[499,43,508,50],
    [618,-29,618,2],[618,-29,618,-60],[717,-86,744,-70],[717,-86,690,-102],
    [717,28,744,12],[717,28,690,44]
  ];
  function details(t,cam,pixel,fade){
    for(const [x,y,u,v] of marks){
      const start=x<389?begin+x*.0064:x<600?9.17+(x-414)*.003:10.48+(x-618)*.006;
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
    // Let the distant caption materialize behind the last strokes before release.
    const ocean=fish&&age>=-.34;
    if(fish)fish.canvas.style.display=ocean?'block':'none';
    const elapsed=Math.min(seconds,dropAt)-launch;
    const t=volley+elapsed+.8*ease(elapsed,.46,1.76);
    if(seconds<emission){ink.style.opacity=0;orbitOnly=false;return}
    if(ratio!==dpr||w!==document.documentElement.clientWidth||h!==layout.clientHeight||
        top!==h-height||base!==(w-width)/2)resize(width,height,dpr);
    px=cx+base;py=cy+top;radius=r;
    const exit=1-depth;
    if(ocean){
      if(age<lead+.5)start=camera(release);
      fish.canvas.style.opacity=exit*ease(age,-.34,0);
      fish.render(age-lead,w,h,fall,age);
      const flight=age-lead-fish.stringsAt;
      if(flight>=-1.96){
        ink.style.opacity=exit;
        c.setTransform(ink.width/w,0,0,ink.height/h,0,0);
        c.clearRect(0,0,w,h);
        fish.cable.overlay(c,flight,w,h);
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
