// A continuous tracking shot, from the fibres to the exchange.
// The same PCB closes inside the gateway suspended inside the exchange.
DesignAssets.define('architecture',()=>{
  'use strict';
  const kit=DesignAssets.get('network-kit'),T=DesignAssets.get('three');
  const {V,mix,ease,clamp}=kit;
  const {bundle,ink}=DesignAssets.get('input-cable')();
  const {min,max,sin,cos,PI}=Math,deg=PI/180;
  const english=/^en(-|$)/i.test(new URLSearchParams(location.search).get('lang')||document.documentElement.lang);
  const workspace=DesignAssets.get('workspace'),overview=DesignAssets.overview;
  const section=document.getElementById('architecture'),studio=section.querySelector('.studio');
  const intro=section.querySelector('.overview'),heading=intro.querySelector('h2');
  const overlay=studio.querySelector('canvas[role=img]'),c=overlay.getContext('2d');
  if(english){
    heading.lang='en';heading.firstChild.textContent='An integrated solution';
    heading.lastChild.textContent=' for your business';
    overlay.lang='en';
    overlay.setAttribute('aria-label','A pulse travels along a circuit board, past a helicopter landing at the entry point, business logic, databases and three AI agents. One listens through an earpiece while the other two use tablets. The view widens to show the connected services and devices.');
  }
  if(!overview)overlay.setAttribute('aria-label',english?
    'A signal passes the entry point, business logic, databases, load balancers, AI agents, proxies and integrations. The camera passes a laptop, phone and tablet and enters the drawing on a pen display.':
    'Сигнал проходит через точку входа, бизнес-логику, базы данных, балансировщики, ИИ-агентов, прокси и интеграции. Камера пролетает мимо ноутбука, телефона и планшета и входит в рисунок на перьевом дисплее.');
  const surface=document.createElement('canvas');
  surface.setAttribute('aria-hidden','true');studio.prepend(surface);
  const renderer=new T.WebGLRenderer({canvas:surface,antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.setClearColor(0x050e16);
  renderer.autoClear=false;
  renderer.setSize(16,16,false);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.04,1600);
  scene.add(camera);
  // Faint light reflected off the horizon, behind all solid surfaces.
  const air=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false,depthTest:false,
    uniforms:{origin:{value:new T.Vector2()},stretch:{value:new T.Vector2()},power:{value:0}},
    vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(v,.999,1.);}',
    fragmentShader:[
      'varying vec2 v;uniform vec2 origin,stretch;uniform float power;',
      'void main(){vec2 p=(v-origin)*stretch;',
      'float fog=exp(-2.7*dot(p,p));',
      'float rim=exp(-3.0*p.x*p.x-39.*(p.y+.45)*(p.y+.45));',
      'vec3 hue=mix(vec3(.028,.103,.176),vec3(.032,.137,.198),smoothstep(-.6,.66,p.x));',
      'vec3 light=hue*(fog+.34*rim)*(1.-smoothstep(.70,1.,abs(v.y)));',
      'gl_FragColor=vec4(vec3(.0196,.0549,.0863)+light*power,1.);}'
    ].join('\n')
  }));
  air.frustumCulled=false;air.renderOrder=-10;scene.add(air);
  const state={resolution:{value:new T.Vector2()},detail:{value:1},farFog:{value:22},clock:{value:0}};
  const lens={camera},cable=bundle.createCable(ink);
  const tones=cable.colors.map(rgb=>'#'+rgb.map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join(''));
  const extension=3.2,finish=14.35+extension,roofAt=7.84,firstContact=.49+.016*(bundle.guideLane%4),relayArrival=7.05;

  // Each generator contributes one batch per pre-roll frame. A seek or
  // reduced-motion entry completes only the layers needed at that time.
  const stages=[
    [kit.buildBoard,-1,.05,2.69],[kit.buildCase,.32,1.32,roofAt],
    [kit.buildCluster,.91,2.09,roofAt],[kit.buildTower,2.61,4.31,16],
    [kit.buildCity,3.62,5.28,16],[kit.buildRoof,5.86,roofAt,16],
    [kit.buildDevices,6.64,8.88,16],
    [kit.buildRooftops,.89,1.7,6.44],[kit.buildAgents,2.89,4.89,roofAt],
    [kit.buildCast,3.85,5.266,6.58],
    [workspace.buildExchange,5.19,6.33,11.37],[workspace.buildApps,6.36,7.31,11.96],
    [workspace.buildDisplay,7.42,8.75,16]
  ].map(([build,start,show,end])=>({build,start,show,end}));
  const display=stages.find(s=>s.build===workspace.buildDisplay);
  let paper;
  function free(s){
    if(!s.data)return;
    kit.dispose(s.data.root);s.data=s.jobs=null;
  }
  function prepare(t){
    const wide=overview||DesignMotion.reduced.matches;
    for(const s of stages){
      const outgoing=!wide&&(s.build===kit.buildTower||s.build===kit.buildCity);
      const cutaway=s.build===kit.buildDevices||s.build===kit.buildRoof;
      const desk=s.build===workspace.buildExchange||s.build===workspace.buildApps||s===display;
      if(t<s.start||t>=s.end||(wide?desk:cutaway)||(outgoing&&t>=9)){free(s);continue}
      if(!s.data){
        s.data=kit.layer(state,s.build===kit.buildDevices?camera:scene,english?'en':'ru');
        s.data.pinColors=tones;s.data.guideLane=bundle.guideLane;s.data.upload=texture=>renderer.initTexture(texture);s.jobs=s.build(s.data);
      }
      s.data.root.visible=t>=s.show;
      if(s.build===kit.buildTower||s.build===kit.buildCity)s.data.etch.value=outgoing?1-ease(7.68,8.97,t):1;
      // Reduce engraving and typography before switching to the small
      // roof mesh. Hold the contour brightness through the LOD boundary.
      if(s.build===kit.buildBoard)s.data.etch.value=1-ease(1.81,2.66,t);
      if(s.build===kit.buildCase||s.build===kit.buildCluster)s.data.etch.value=1-.39*ease(6.87,roofAt,t);
      if(s.build===kit.buildRoof)s.data.etch.value=.75+.17*ease(roofAt,8.4,t);
      if(s.build===kit.buildCast)s.data.etch.value=1-ease(6.26,6.57,t);
      if(s.build===kit.buildAgents)s.data.etch.value=1-ease(6.48,7.65,t);
      if(s.build===kit.buildRooftops)s.data.etch.value=1-ease(5.61,6.42,t);
      if(!s.jobs)continue;
      do{
        if(s.jobs.next().done){s.jobs=null;break}
      }while(t>=s.show);
    }
  }
  let presented=false;
  const close=new MutationObserver(()=>{
    if(section.style.visibility!=='hidden'||!presented)return;
    presented=false;
    paper?.(null,0,lens);
    for(const s of stages)free(s);
    renderer.renderLists.dispose();
  });
  close.observe(section,{attributes:true,attributeFilter:['style']});
  if(!DesignMotion.reduced.matches){
    // Preflight against the real uniforms in a 16px buffer. Geometry
    // remains mounted until the section has actually been presented.
    prepare(.06);state.resolution.value.set(16,16);
    camera.position.z=12;camera.updateMatrixWorld();
    renderer.render(scene,camera);
    cable.project(bundle.spliceAt,16,16,state.resolution.value);
    renderer.render(cable.scene,cable.camera);
  }

  // Follow the trace through the board. At the database, transfer the
  // aim to the rail so the foreground and next deck share one pan.
  // dx,dy are minimum extents at the focal plane, independent of aspect.
  const rail=[
    // time, dx, dy, aim X/Y/Z, elevation, azimuth, focal gain, bank
    [0,4.91,3.03,0,1.18,-4.97,8.5,-5,1.07,.4],
    [.41,3.18,1.94,0,.31,-2.94,15.1,-10,.99,1.1],
    [.83,2.08,1.33,0,.13,-1.45,22.9,-16,.94,2.3],
    [1.25,1.74,1.08,0,.36,.19,29.14,-24,.88,3.9],
    [1.58,2.12,1.35,0,.35,1.85,33.41,-31.8,.86,4.1],
    [1.99,3.86,2.38,0,.32,2.78,34.8,-30.6,.93,2.1],
    [2.46,5.91,3.83,0,.61,3.48,28.1,-17.8,1.02,-1.6],
    [2.74,5.49,3.4,0,.77,4.98,25.6,-8.18,.98,-2.9],
    [3.18,4.39,2.84,0,.83,6.82,30.1,9.6,.94,-3.4],
    [3.62,4.45,2.9,2.15,1.31,9.36,38.6,23.1,.95,-1.8],
    [4.04,4.53,3.07,4.42,.93,10.69,34.9,23.1,.9,1.47],
    [4.43,5.1225,3.475,5.93,.9075,13.7,25.375,13.1,.9225,3.1425],
    [4.8,5.945,4.03,7.87,1.4,14.28,24.91,9.42,.943,3.37],
    // Ease across the crown of the database with the load balancers beyond it.
    [5.14,6.41,4.37,9.87,1.684,13.64,24.32,7.81,.957,2.61],
    [5.74,6.08,4.17,12.07,1.57,11.95,20.37,5.47,.96,1.08],
    [6.24,4.91,3.42,13.24,1.551,11.27,13.65,2.64,.944,-.21],
    // Skim the three figures and clear the far rim in the same sweep.
    [7.17,2.37,1.64,14.94,1.88,11.04,5.82,4.95,.935,-.83],
    [8.14,5.02,3.56,16.69,1.14,10.74,10.93,16.7,.973,-.35],
    [8.94,8.36,5.93,17.85,-.37,9.54,15.51,27.6,.991,.85],
    [9.61,15.21,10.8,20.17,-1.93,6.15,17.52,37.34,1.03,1.57],
    [10.08,26.5,19,22.48,-2.84,4.77,19.95,42.66,1.108,1.76],
    [10.64,59.1,43.2,12.76,-4.16,3.82,23.14,43.31,1.34,1.51],
    [7.95+extension,99.3,72.5,0,-4.81,3.3,24.6,39.55,1.69,1.2],
    [8.91+extension,111.12,88.24,0,-4.17,3.86,23.55,21.31,2.08,0],
    [10.48+extension,116,93,0,-3.7,4.1,19.18,2.3,2.17,0],
    [14.35+extension,125,97,0,-3.54,4.14,15.52,-22.4,2.36,0]
  ];
  const route=[...rail.slice(0,rail.findIndex(k=>k[0]===10.08)),...workspace.rail];
  function sample(t,rail){
    let i=0;
    while(i<rail.length-2&&t>rail[i+1][0])i++;
    const b=rail[i],a=rail[max(0,i-1)],d=rail[min(i+2,rail.length-1)],e=rail[i+1],span=e[0]-b[0],u=clamp((t-b[0])/span);
    const tangent=(l,r)=>l*r>0?2*l*r/(l+r):0;
    return b.map((n,k)=>{
      const rate=(e[k]-n)/span;
      const m=i?tangent(rate,(n-a[k])/(b[0]-a[0])):rate;
      const p=e===d?0:tangent(rate,(d[k]-e[k])/(d[0]-e[0]));
      return mix(n,e[k],u*u*(3-2*u))+span*u*(1-u)*((1-u)*m-u*p);
    });
  }
  // Track the first pass of a single charge on the actual conductors.
  // The charge takes the etched corners exactly. For the camera, use
  // a symmetric time window, independent of frame rate, pause and seek.
  const aim=V(),guide=V(),probe=V();
  function pulse(t,out){
    for(const stage of stages){
      if(!stage.data)continue;
      for(const segment of stage.data.track){
        if(t>=segment.start-1e-6&&t<=segment.end+1e-6){
          return segment.at((t-segment.start)/(segment.end-segment.start),out);
        }
      }
    }
    return null;
  }
  // Distance to the input pad. Slow to the speed of its etched track
  // as the apparent size of each unit increases under the lens.
  const remaining=lag=>lag*(4.55+16.5*lag);
  function follow(t){
    // Release the camera before the signal spirals up the database.
    const ride=1-ease(4.04,4.68,t);
    if(!ride)return;
    // The guide is already in the foreground while the bundle is falling.
    // Blend positional samples, never the lens back to a device centre.
    guide.set(0,0,0);
    const halfSpan=.29+.095*ease(1.9,4.3,t);
    let total=0;
    for(let i=-20;i<=20;i++){
      const weight=1+cos(i*PI/21);
      const at=t+.021+halfSpan*i/20;
      if(at<firstContact)conductor(bundle.guideLane,7.2-remaining(firstContact-at),probe);
      else if(!pulse(at,probe))continue;
      guide.addScaledVector(probe,weight);total+=weight;
    }
    if(!total)return;
    guide.multiplyScalar(1/total);
    aim.x=mix(aim.x,guide.x,ride);
    aim.y=mix(aim.y,guide.y,.87*ride*ease(.18,.69,t));
    aim.z=mix(aim.z,guide.z,ride*ease(.06,.69,t));
  }
  let w,h,margin,scale,headingValue;
  // A soft aspect constraint avoids a change of dolly speed when
  // the height of the viewport takes over from its width.
  function softMin(a,b,span){
    const blend=max(0,1-Math.abs(a-b)/span);
    return min(a,b)-.25*span*blend*blend;
  }
  function frame(t,offset){
    // Add back the actors' slow-motion interval on the camera rail.
    // Otherwise the camera brakes on entry and surges at the proxy.
    const wideShot=overview||DesignMotion.reduced.matches;
    const [,dx,dy,x,y,z,pitch,yaw,f,bank]=sample(t+offset,wideShot?rail:route);
    const head=wideShot?ease(7.12,8.54,t):0;
    const room=h-margin*head,portrait=w/(h-margin)<1.25;
    const final=portrait?ease(7.83,9.26,t):ease(8.07,10.86,t);
    const close=wideShot?1-ease(6.75,7.95,t):1;
    const fit=softMin(w/dx,room/dy,w/dx*.11);
    // Keep the signal and the rotor in the shot on ultrawide displays.
    const approach=ease(1.99,2.37,t)*(1-ease(3.04,3.54,t));
    const span=mix(w,min(w,h*1.78),approach);
    const city=mix(fit,-softMin(-fit,-span/(dx*1.53),w/dx*.09),close);
    const devices=portrait?min(w/135,room/186):min(w/238,room/105);
    scale=wideShot?mix(city,min(city,devices),final):city;
    if(!wideShot&&t>11.82){
      const zoom=ease(11.82,workspace.release,t);
      scale*=Math.pow(workspace.landingScale(w,h)/scale,zoom);
    }
    const base=min(w*1.62,h*1.38);
    const focus=mix(base,max(.65*span,base),close)*f,range=focus/scale;
    const a=yaw*deg,b=pitch*deg;
    aim.set(x,y,z);follow(t);
    const lift=ease(1.67,2.234,t)*(1-ease(2.32,3.11,t));
    aim.y+=lift*mix(.28,1.32,ease(.79,1.91,w/h))+
      .54*ease(.91,1.85,w/h)*ease(2.009,2.37,t)*(1-ease(2.63,3.49,t));
    camera.position.set(range*sin(a)*cos(b),range*sin(b),range*cos(a)*cos(b)).add(aim);
    camera.lookAt(aim);
    camera.rotateZ(bank*deg);
    camera.aspect=w/h;
    camera.fov=2*Math.atan(h*.5/focus)/deg;
    camera.far=max(360,range+280);
    camera.near=max(.025,range*.0011);
    camera.updateProjectionMatrix();
    const settle=portrait&&wideShot ? .028*room*final : 0;
    camera.projectionMatrix.elements[9]=(-margin*head+2*settle)/h;
    camera.updateMatrixWorld();
    const haze=air.material.uniforms;
    haze.origin.value.set(0,-camera.projectionMatrix.elements[9]);
    haze.stretch.value.set(w/min(w,room*1.69),h/room);
    haze.power.value=ease(.15,1.4,t)*(.68+.32*ease(4,8,t));
    state.clock.value=t;
    state.farFog.value=(range*3.5+2)*ease(.08,.59,t)+.001;
    state.detail.value=min(2.12,state.resolution.value.x/w)*mix(.99,mix(.76,.91,ease(2,6,scale)),ease(2.09,6.8,t));
    Object.assign(lens,{width:w,height:room,focus,portrait,half:scale*49});
    const fade=wideShot?ease(8.26,9.19,t):0;
    if(fade!==headingValue){intro.style.setProperty('--overview',fade);headingValue=fade}
  }
  const temp=V(),screen={};
  function project(p){
    temp.copy(p).project(camera);
    screen.x=(1+temp.x)*w*.5;screen.y=(1-temp.y)*h*.5;
    screen.visible=Math.abs(temp.z)<=1;
    return screen;
  }

  // A vertical riser, a tangent quarter turn toward the viewer and the
  // horizontal run to the matching pad. The arc is in the YZ plane.
  const radius=1.04,arc=radius*PI/2,end=7.2-1.45,begin=end-arc;
  function conductor(i,fraction,out){
    const theta=clamp((fraction-begin)/arc)*PI/2;
    const y=.016+max(0,begin-fraction)+radius*(1-sin(theta));
    const z=-4-radius*cos(theta)+max(0,fraction-end);
    const x=(i-5)*mix(.286,.45,ease(begin-1,7.2,fraction));
    return out.set(x,y,z);
  }
  function pin(i,u){
    const fraction=u*7.2-2.18*max(0,1-state.clock.value/.49);
    const {x,y,z}=conductor(i,fraction,temp);
    if(fraction<begin){
      // Extrapolate in screen space along the projected vertical. The
      // other end of the riser stays beyond the lens for every aspect.
      const {x:px,y:py}=project(temp.set(x,radius+.016,z));
      const k=(begin-fraction)/begin;
      const high=project(temp.set(x,radius+1.016,z));
      const dy=k*Math.max(4.32*scale,py+h*.26);
      high.x=px+(high.x-px)*dy/Math.max(1,py-high.y);
      high.y=py-dy;
      return high;
    }
    return project(temp.set(x,y,z));
  }
  const stamps=new Map();
  function glow(x,y,r,tone,strength){
    if(r<.43||strength<=0||x<-r||x>w+r||y<-r||y>h+r)return;
    let stamp=stamps.get(tone);
    if(!stamp){
      stamp=document.createElement('canvas');stamp.width=stamp.height=96;
      const g=stamp.getContext('2d'),fill=g.createRadialGradient(48,48,0,48,48,48);
      for(const [stop,alpha] of [[0,'ff'],[.074,'ce'],[.24,'6d'],[.48,'26'],[.8,'08'],[1,'00']])fill.addColorStop(stop,tone+alpha);
      g.fillStyle=fill;g.fillRect(0,0,96,96);stamps.set(tone,stamp);
    }
    c.globalAlpha=clamp(strength);c.drawImage(stamp,x-r,y-r,r*2,r*2);
  }
  function paintFlow(data,t,opacity){
    if(opacity<=.002)return;
    for(const cue of data.lights){
      const age=t-cue.at;
      if(!cue.level||age<-.08||age>.61)continue;
      const {x,y,visible}=project(cue.point);
      if(!visible)continue;
      const power=opacity*cue.level*ease(-.08,.026,age)*(1-ease(.03,.61,age));
      glow(x,y,scale*cue.r,cue.color,power*.54);
      if(!cue.reflection)glow(x,y,scale*cue.r*.11,'#eefaff',power*.52);
    }
    for(const wire of data.routes){
      const {start,seconds,repeat,size}=wire;
      const elapsed=t-start;if(elapsed<0)continue;
      const u=(elapsed%repeat)/seconds;
      if(u>=1)continue;
      // Only the first charge leaves the wire. Repeats stay on the rim.
      const pass=elapsed<seconds?wire.passLight:null;
      const flying=pass?.arc,at=flying||wire.at,color=pass?.color||wire.color;
      const appear=pass&&!pass.enter?1:ease(0,.063,u);
      const vanish=pass&&!pass.leave?1:1-ease(.92,1,u);
      const alpha=(data===stages[2].data ? .69 : 1)*appear*vanish*opacity;
      const cap=pass?min(3.43,max(1.65,min(w,h)*.0062)):3.43;
      const radius=min(cap,max(.71,scale*size)),point=temp;
      let a,b;
      for(let n=8;n>=0;n--){
        at(u-(flying ? .0065 : .028)*n,point);
        const {x,y,visible}=project(point);
        if(!visible){a=undefined;continue}
        if(a!==undefined){
          c.globalAlpha=alpha*(1-n/8)**1.6;c.strokeStyle=color;c.lineWidth=radius*(1-n/8)*.77;
          c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke();
        }
        a=x;b=y;
      }
      if(a===undefined)continue;
      if(flying)glow(a,b,radius*10,color,alpha*.74);
      glow(a,b,radius*5.7,color,alpha);
      glow(a,b,radius*1.32,'#efffff',alpha);
      c.globalAlpha=alpha;c.fillStyle='#fff';c.beginPath();c.arc(a,b,radius*.45,0,2*PI);c.fill();
    }
  }
  function paintPulse(t){
    const alpha=ease(0,.114,t)*(1-(overview?ease(6.99,relayArrival,t):ease(10.68,11.2,t)));
    if(!alpha)return;
    const radius=min(1.62,max(.87,min(w,h)/551));
    const trail=mix(mix(.085,.19,ease(2.45,4.38,t)),.04,actorPass(t));
    let x,y;
    const color='#53ffec';
    for(let i=14;i>=0;i--){
      const at=t-i*trail/14,lag=firstContact-at;
      let p;
      if(lag>0){
        // The end is still advancing as the pulse catches it. Stay on
        // the projected fibre and reach the pad at the first trace cue.
        p=cable.alongGuide(1-(remaining(lag)-2.18*max(0,1-t/.49))/7.2,screen);
      }else if(pulse(at,probe))p=project(probe);
      else continue;
      const power=1-i/14;
      if(x!==undefined){
        c.globalAlpha=alpha*power*power;
        c.strokeStyle=color;c.lineWidth=radius*(.46+2.17*power);
        c.beginPath();c.moveTo(x,y);c.lineTo(p.x,p.y);c.stroke();
      }
      x=p.x;y=p.y;
    }
    if(x===undefined)return;
    glow(x,y,46*radius,color,alpha*.77);
    glow(x,y,14*radius,color,alpha);
    glow(x,y,6.5*radius,'#eaffff',alpha);
    c.globalAlpha=alpha;c.fillStyle='#fff';c.beginPath();c.arc(x,y,2.05*radius,0,2*PI);c.fill();
  }
  const actorPass=t=>ease(4.91,5.29,t)*(1-ease(5.91,6.31,t));
  // Insert one continuous tracking pass, preserving the original clock
  // on either side. The ramps keep the dolly velocity continuous.
  function serviceTime(elapsed){
    const u=clamp((elapsed-6.46)/(extension+1.02)),r=.091;
    const ramp=x=>x*x/(2*r*(1-r));
    const offset=u<r?ramp(u):u>1-r?1-ramp(1-u):(u-r*.5)/(1-r);
    return elapsed-extension*offset;
  }
  function render(elapsed,width,height,ratio){
    // Share time between the two passes and the final orbit. Keep the
    // incoming dive and the automatic transition on the original cues.
    const travel=serviceTime(elapsed);
    const t=travel-1.36*(ease(.76,6.88,travel)-ease(10.52,finish-extension,travel));
    if(w!==width||h!==height){
      w=width;h=height;
      margin=intro.offsetHeight+.083*h;
      const limited=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4;
      const dpr=min(bundle.density(w,h),limited?1.55:2.25,Math.sqrt((limited?870000:1900000)/(w*h)));
      renderer.setDrawingBufferSize(w,h,dpr);
      state.resolution.value.set(surface.width,surface.height);
    }
    presented=true;prepare(t);frame(t,elapsed-travel);
    for(const s of stages)if(s.data?.root.visible)for(const move of s.data.moves)move(t,lens);
    if(display.data?.screen&&!paper){
      paper=workspace.mountDisplay(T,studio,DesignAssets.get('proof'),DesignAssets.get('plate'));
    }
    paper?.(display.data?.screen,t,lens,finish-extension);
    // Once inside the glass the only live layer is the vector drawing.
    if(display.data?.screen&&t>=workspace.release)return;
    renderer.clear();
    if(t>.05)renderer.render(scene,camera);
    c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);
    if(t<2.59){
      const age=bundle.spliceAt+t;
      cable.project(age,w,h,state.resolution.value,pin);
      renderer.render(cable.scene,cable.camera);
      cable.overlay(c,age,w,h);
    }
    c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
    for(const s of stages)if(s.data?.root.visible){
      const level=s.build===kit.buildBoard?1-ease(1.91,2.47,t):
        s.build===kit.buildCluster?1-ease(6.89,roofAt,t):s.data.etch.value;
      paintFlow(s.data,t,level);
    }
    paintPulse(t);
    // The same two contact colours survive the roof LOD change. Glints
    // are in the original service coordinates rather than in screen space.
    if(t>3.6){
      const level=ease(3.6,5.09,t);
      for(const [x,y,z,col] of roof){
        const p=project(temp.set(x,y,z));
        if(!p.visible)continue;
        const power=level*(.85+.15*sin(3*t+x));
        glow(p.x,p.y,scale*5,col,.11*power);
        glow(p.x,p.y,scale*1.15,col,.38*power);
      }
    }
    c.restore();
  }
  const roof=[[-7.9,.55,9.61,'#ff83d7'],[0,1.33,12.99,'#54f8ff'],[8.18,.97,9.44,'#dc86fc'],[-3.18,.4,3.65,'#55efff'],[3.18,.4,3.65,'#ff9cdf']];
  const from=new URLSearchParams(location.search).get('from');
  const cue=from==='agents'?6150:from==='integrations'?9850:from==='apps'?11900:from==='pen'?13300:0;
  DesignAssets.get('engineering')('architecture',finish*1000,()=>render,null,
    (finish-(overview?3:6))*1000,cue);
});
