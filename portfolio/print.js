// The whole print sequence shares the same camera. Units in the leaflet
// group are millimetres, the other objects are in stage coordinates.
function printObjects(T,scene,kit,images,timing){
  'use strict';
  const {art,texture,mesh,ease,words,path,circle,frame,mint,ice}=kit;
  const PI=Math.PI,green='#30cab0';
  function group(parent=scene){const g=new T.Group();parent.add(g);return g}
  function canvasMaterial(c,transparent=false){
    return new T.MeshBasicMaterial({map:texture(c),side:T.DoubleSide,transparent});
  }
  function panel(parent,w,h,mat,x,y,z){
    const obj=mesh(parent,new T.PlaneGeometry(w,h),mat);obj.position.set(x,y,z);return obj;
  }
  const mix=(a,b,t)=>a+(b-a)*t;
  function posterTitle(){
    const arc=(x,y,w,h,from,to)=>Array.from({length:33},(_,i)=>{
      const a=mix(from,to,i/32);return [x+Math.cos(a)*w,y+Math.sin(a)*h];
    });
    return [
      arc(110,240,58,72,-PI/2,1.5*PI),
      [[204,312],[204,170],...arc(256,210,47,40,-PI/2,PI/2),[204,250]],
      [[446,170],[343,170],[343,312],...arc(399,270,51,42,PI/2,-PI/2),[343,228]],
      [[491,170],[491,312],[595,170],[595,312]],
      [[633,170],[747,170]],[[690,170],[690,312]],
      [[728,312],[787,170],[847,312]],[[748,264],[827,264]]
    ];
  }
  function posterArt(){
    const c=art(900,1440,1.5);
    const bg=c.createRadialGradient(444,654,12,469,640,816);
    bg.addColorStop(0,'#176c72');bg.addColorStop(.52,'#113b47');bg.addColorStop(1,'#03121f');
    c.fillStyle=bg;c.fillRect(0,0,900,1440);
    for(let i=0;i<430;i++)circle(c,(187*i**2.39)%899,(i*103.22)%1410,i%15===2?2.4:1,'#d9fffd8a');
    words(c,'01   /   СВЕТОВЫЕ ФОРМЫ',53,79,21,mint,340);
    words(c,'МЕ   26',750,79,21,mint,400);
    path(c,'M53 111H847','#93fce18f',1.5);
    for(const stroke of posterTitle()){
      c.beginPath();for(const [x,y] of stroke)c.lineTo(x,y);
      c.lineWidth=7;c.strokeStyle=ice;c.stroke();
    }
    const glow=c.createRadialGradient(450,729,116,450,729,365);
    glow.addColorStop(0,'#ffa653');glow.addColorStop(.45,'#e07a35a0');glow.addColorStop(1,'#e8681200');
    c.fillStyle=glow;c.fillRect(50,330,800,830);
    const sun=c.createLinearGradient(412,519,516,939);
    sun.addColorStop(0,'#fff4cd');sun.addColorStop(.4,'#ffad54');sun.addColorStop(1,'#e2421c');
    circle(c,450,730,195,sun);
    c.save();
    c.translate(450,728);c.rotate(-.48);
    for(let i=0;i<78;i++){
      const f=i/77;
      c.beginPath();c.ellipse(0,0,508-89*f,95+188*f,.34*f-.15,.2,3.32);
      c.strokeStyle=i%5?'#99fcdcbb':ice;c.lineWidth=i%5?1.3:2.5;c.stroke();
    }
    c.beginPath();c.ellipse(0,0,561,320,.23,0,PI*2);c.strokeStyle='#abfce6aa';c.stroke();
    c.restore();
    for(let i=0;i<100;i++){
      const f=i/100;
      c.beginPath();c.moveTo(-30,909+460*f);
      c.bezierCurveTo(156,855+f*785,556,1400-612*f,940,782+600*f);
      c.lineWidth=i%6===0?2.8:1.8;c.strokeStyle=i%6===0?ice:'#46e6cbbf';c.stroke();
    }
    frame(c,52,1327,795,2,1,'#a6ffe4');
    words(c,'ФЕСТИВАЛЬ СВЕТА',54,1391,31,ice,340);
    words(c,'12  /  08',700,1391,31,mint,370);
    return c;
  }
  // The drawing and the dimensional witness lines share the trim corners.
  // Only the lettering, gaps and arrowheads are sized in screen pixels.
  function dimension(sheet,width,height){
    const ruler=group(sheet);
    ruler.position.set(0,height/2,0);
    const c=art(384,96,2);
    c.textAlign='center';
    words(c,'60 × 96 см',192,67,56,ice,285);
    const gap=c.measureText('60 × 96 см').width/112+.45;
    const label=panel(ruler,1,1,canvasMaterial(c,true),0,0,0);
    label.material.map.anisotropy=1;
    label.material.map.minFilter=T.LinearMipmapNearestFilter;
    const arms=[-1,1].map(sign=>{
      const end=group(ruler),bar=group(end);
      end.position.x=sign*width/2;
      const arrow=drafting(T,end),rule=drafting(T,bar);
      arrow.path([[0,.16,0],[0,1.7,0]],22,162,'#6db8af',.78);
      arrow.path([[-sign*.41,1.1,0],[0,1.25,0],[-sign*.41,1.40,0]],148,245,mint,.97);
      rule.path([[0,1.25,0],[-sign,1.25,0]],128,325,mint,.84);
      const mark=arrow.build(),stroke=rule.build();
      return (t,alpha,em)=>{
        end.scale.setScalar(em);
        bar.scale.x=Math.max(.42,width/(2*em)-gap);
        mark(t,alpha);stroke(t,alpha);
      };
    });
    return (t,em)=>{
      const alpha=1-ease(t,timing.construction-278,timing.construction);
      ruler.visible=alpha>0;
      if(!ruler.visible)return;
      label.scale.set(384/56*em,96/56*em,1);
      label.position.y=1.25*em;
      label.material.opacity=ease(t,125,315)*alpha;
      for(const arm of arms)arm(t,alpha,em);
    };
  }

  function poster(){
    const stage=group(),sheet=group(stage),width=315,height=504;
    const mount=printInterior(T,kit,stage,sheet,images[2],panel,canvasMaterial);
    const print=panel(sheet,width,height,canvasMaterial(posterArt(),true),0,0,0);
    const measure=dimension(sheet,width,height);
    const draft=group(sheet);
    const pen=drafting(T,draft);
    const point=(x,y)=>[(x-450)*width/900,(720-y)*height/1440,0];
    pen.rect(-width/2,height/2,width,height,0,0,274,mint,1.08);
    for(const x of [52,847]){
      pen.path([point(x,-15),point(x,1455)],86,455,0x3e7f80,.64);
      for(const y of [111,1327])pen.path([point(x-21,y),point(x+21,y)],132,255,ice,.82);
    }
    pen.path([point(182,730),point(718,730)],184,356,0x4b9993,.7);
    pen.path([point(450,477),point(450,982)],220,390,0x4b9993,.7);
    for(const d of [-1,1])pen.path([point(436,730-14*d),point(464,730+14*d)],313,384,ice,.85);
    pen.path([point(52,111),point(847,111)],136,292);
    pen.path([point(847,1327),point(52,1327)],160,342);
    pen.curve(80,f=>point(450+195*Math.sin(PI*2*f),730-195*Math.cos(PI*2*f)),221,532,0xffb56b,1.05);
    for(let j=0;j<27;j++){
      const t=j/26;
      pen.curve(58,f=>{
        const a=.2+3.12*f,turn=-.63+.34*t;
        const x=(508-89*t)*Math.cos(a),y=(95+188*t)*Math.sin(a);
        return point(450+Math.cos(turn)*x-Math.sin(turn)*y,728+Math.sin(turn)*x+Math.cos(turn)*y);
      },258+j*6,570+j*5,0x62ead1,.72);
    }
    for(let j=0;j<14;j++){
      const t=j/13;
      pen.curve(36,f=>{
        const q=1-f;
        return point(3*q*q*f*156+3*q*f*f*556+f*f*f*900,
          q**3*(909+460*t)+3*q*q*f*(855+785*t)+3*q*f*f*(1400-612*t)+f**3*(782+600*t));
      },354+j*9,607+j*6,0x54cbbb,.7);
    }
    posterTitle().forEach((stroke,i)=>pen.path(stroke.map(([x,y])=>point(x,y)),466+i*28,663+i*27,ice,1.09));
    const build=pen.build();
    return (ms,aspect)=>{
      const local=ms-timing.poster;
      const t=local*1058/timing.construction;
      stage.visible=local>0;
      if(!stage.visible)return;
      const {width:w,height:h}=kit.viewport;
      const unit=Math.max(660,855/aspect)/h;
      const font=Math.min(26,Math.max(14,h*.034));
      const room=h*(kit.viewport.stacked?.95:.865);
      const size=Math.min((room-2.14*font)/height,.78*w/width)*unit;
      mount(local-timing.construction,aspect,size,-font*1.07*unit);
      measure(local,font*unit/size);
      build(t,1-ease(t,852,1058));
      print.visible=t>852;
      print.material.opacity=ease(t,852,1058);
    };
  }

  function leaflet(){
    const stage=group(),sheet=group(stage),trace=group(stage);
    const pen=drafting(T,trace);
    pen.rect(-147,105,297,210,.2,0,308,mint,1.09);
    for(const x of [-50,50]){
      const delay=x<0?146:220;
      for(let j=0;j<18;j++){
        const y=101-11.6*j;
        pen.path([[x,y,.3],[x,y-7,.3]],delay+j*13,delay+10+j*13,mint,.85);
      }
      for(const s of [-1,1])pen.path([[x-4,s*102,.3],[x,s*97,.3],[x+4,s*102,.3]],delay,delay+80);
    }
    const panels=[[-147,-50],[-50,50],[50,150]];
    for(const [i,[lo,hi]] of panels.entries()){
      const y=-20.75,x0=lo+9.5,x1=hi-9.5,at=364+68*i;
      pen.path([[x0,y,.3],[x1,y,.3]],at,at+183,green,.78);
      for(const [x,d,ms] of [[x0,1,at],[x1,-1,at+158]]){
        pen.path([[x+4*d,y+2,.3],[x,y,.3],[x+4*d,y-2,.3]],ms,ms+54,mint,.84);
      }
    }
    const build=pen.build();
    // Reuse the same pen on the reverse. Mirror the sheet coordinates,
    // but keep the dimensions facing the viewer (100, 100, 97 mm).
    const dimensions=panels.map(([lo,hi])=>{
      const c=art(240,72);
      c.textAlign='center';
      words(c,(hi-lo)+' мм',120,53,47,ice,270);
      const mat=canvasMaterial(c,true);
      mat.depthWrite=false;
      return panel(stage,60,18,mat,-(lo+hi)/2,0,.3);
    });
    const [front,back]=images.slice(0,2).map(image=>new T.Texture(image));
    for(const t of [front,back]){t.anisotropy=4;t.needsUpdate=true}
    const blueprint={value:0};
    const drawing=art(1188,840,1);
    frame(drawing,1,1,1186,838,0,null,mint,2);
    for(const x of [388,788]){
      drawing.setLineDash([23,16]);
      path(drawing,'M'+x+' 6V834',mint,1.7);
      drawing.setLineDash([]);
      path(drawing,'M'+(x-14)+' 14L'+x+' 34L'+(x+14)+' 14M'+(x-14)+' 826L'+x+' 806L'+(x+14)+' 826',mint,1.7);
    }
    for(const [x,w] of [[0,97],[388,100],[788,100]]){
      const mid=x+2*w;
      drawing.textAlign='center';
      words(drawing,w+' мм',mid,437,47,ice,270);
      path(drawing,'M'+(x+38)+' 503H'+(x+4*w-38),green,2);
      for(const sign of [-1,1]){
        const end=mid+sign*(w*2-38);
        path(drawing,'M'+(end-sign*17)+' 494L'+end+' 503L'+(end-sign*17)+' 512',mint,1.7);
      }
    }
    const plan=texture(drawing);
    plan.colorSpace=T.NoColorSpace;
    // Panel boundaries measured in the two supplied 3408px files. Match
    // the inside from the opposite edge. Reference guides are never sampled.
    const outer=[0,1096,2229,3408],inner=[3408,2257,1052,0];
    const mm=[0,97,197,297];
    function panelStrip(i,sign,radius){
      const distances=sign?Array.from({length:23},(_,n)=>radius*PI*n/22).concat(mm[i+1]-mm[i]):[0,100];
      const g=new T.BufferGeometry(),idx=[],frontUV=[],backUV=[],draftUV=[];
      const points=new T.Float32BufferAttribute(new Float32Array(distances.length*6),3);
      const normals=new T.Float32BufferAttribute(new Float32Array(distances.length*6),3);
      distances.forEach((s,n)=>{
        const u=sign===-1?1-s/97:s/100;
        for(const y of [0,1]){
          frontUV.push(mix(outer[i],outer[i+1],u)/3408,y);
          backUV.push(mix(inner[i],inner[i+1],u)/3408,y);
          draftUV.push(mix(mm[i],mm[i+1],u)/297,y);
        }
        const k=n*2;
        if(n)idx.push(...(sign===-1?[k-2,k-1,k,k,k-1,k+1]:[k-2,k,k-1,k,k+1,k-1]));
      });
      g.setIndex(idx);g.setAttribute('position',points);g.setAttribute('normal',normals);
      g.setAttribute('uv',new T.Float32BufferAttribute(frontUV,2));
      g.setAttribute('inside',new T.Float32BufferAttribute(backUV,2));
      g.setAttribute('diagram',new T.Float32BufferAttribute(draftUV,2));
      const amount={value:0};
      const paper=new T.ShaderMaterial({
        side:T.DoubleSide,transparent:true,forceSinglePass:true,
        uniforms:{blueprint,front:{value:front},back:{value:back},plan:{value:plan},amount},
        vertexShader:`
          attribute vec2 inside,diagram;varying vec2 a,b,d;varying vec3 n;
          void main(){a=uv;b=inside;d=diagram;n=normalMatrix*normal;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
        `,
        fragmentShader:`
          uniform sampler2D front,back,plan;
          uniform float amount,blueprint;
          varying vec2 a,b,d;varying vec3 n;
          void main(){
            vec3 ink=gl_FrontFacing?texture2D(front,a).rgb:texture2D(back,b).rgb;
            float light=dot(normalize(n)*(gl_FrontFacing?1.:-1.),normalize(vec3(-.42,.42,1.)));
            vec3 color=ink*(.66+.35*max(0.,light))+.028*max(0.,light);
            float phase=amount*1.26-.13-.095*d.x+.085*(d.y-.5);
            float band=1.-smoothstep(.0,.025,abs(phase-.44));
            vec4 scheme=texture2D(plan,d);
            float develop=smoothstep(.0,.92,phase);
            gl_FragColor=vec4(mix(scheme.rgb,color,develop)+vec3(.15,.48,.39)*band,
              blueprint*mix(scheme.a,1.,develop));
          }`
      });
      mesh(sheet,g,paper).frustumCulled=false;
      return (turn,ink,leftArc=0,rightArc=0)=>{
        amount.value=ink;
        distances.forEach((s,n)=>{
          // The bend consumes equal lengths either side of the fold.
          const halfArc=radius*turn*PI*.5;
          const distance=s+halfArc*s/(i===0?97:100);
          const a=Math.min(turn*PI,distance/radius),rest=distance-radius*a;
          const x=sign?sign*(50-halfArc+radius*Math.sin(a)+rest*Math.cos(a)):
            mix(-50+leftArc,50-rightArc,s/100);
          const z=radius*(Math.cos(a)-1)-rest*Math.sin(a);
          for(let k=0;k<2;k++){
            points.setXYZ(n*2+k,x,k?105:-105,z);
            normals.setXYZ(n*2+k,sign*Math.sin(a),0,Math.cos(a));
          }
        });
        points.needsUpdate=normals.needsUpdate=true;
      };
    }
    const innerR=.21,outerR=.48;
    const left=panelStrip(0,-1,innerR),middle=panelStrip(1,0,1),right=panelStrip(2,1,outerR);
    const release=3050+890;
    return (t,aspect)=>{
      const exit=ease(t,timing.poster-260,timing.poster+260);
      stage.visible=t>0&&exit<1;
      if(!stage.visible)return;
      const opening=t-release;
      // Both flaps are flat after 1570 ms. Keep the full spread for 1230 ms.
      const redraw=opening-2800;
      const ink=ease(redraw,0,460);
      build(redraw>0?redraw*1.35:t,redraw>0?1-exit:1-ease(t,713,770));
      blueprint.value=ease(t,692,770)*(1-ink);
      sheet.visible=blueprint.value>0;
      dimensions.forEach((label,i)=>{
        label.material.opacity=ease(redraw,295+i*44,440+i*44)*(1-exit);
        label.visible=label.material.opacity>0;
      });

      // The narrow flap folds first. The two different bend radii leave
      // the outer cover clear of it. Release them in the opposite order.
      const openCover=ease(opening,0,860),openFlap=ease(opening,860,1570);
      const a=.05*ease(t,770,1470)+.95*ease(t,1380,1980)-openFlap;
      const b=ease(t,1980,2790)-openCover;
      const face=ease(t,2140,3050);
      left(a,ease(t,770,1220));
      middle(0,ease(t,840,1320),innerR*a*PI/2,outerR*b*PI/2);
      right(b,ease(t,950,1400));

      // Leave the reverse facing us after the half turn. Its UVs already
      // run right to left in sheet coordinates. Neither print is swapped.
      const lower=ease(t,3050,release+100);
      const flat=ease(opening,330,1690);
      const x=(-.115-.155*Math.sin(a*PI)-.08*Math.sin(b*PI))*(1-flat);
      const y=.06*(1-face)+.395*Math.sin(a*PI)-face*PI-.21*(face-lower);
      sheet.rotation.set(x,y,(.037-.104*face)*(1-flat),'ZXY');
      if(redraw>0)trace.rotation.set(0,0,0);
      else trace.rotation.copy(sheet.rotation);
      trace.scale.x=redraw>0?-1:1;
      const field=Math.max(660,855/aspect);
      const spread=Math.min(field*aspect*.775/297,field*.748/210);
      const cover=Math.min(3.85,field*.755/210);
      // Keep the open flap in frame as it passes closest to the lens.
      const focus=ease(t,2360,3180)-ease(opening,-270,450);
      const swing=ease(opening,-220,380)-ease(opening,480,1630);
      const clearance=1-.152*swing*ease(aspect,1.02,1.35);
      const zoom=ease(opening,1550,2800)-ease(redraw,0,860);
      const size=mix(spread,cover,focus)*clearance*(1+.037*zoom);
      stage.scale.setScalar(size*(1-exit*.42));
      stage.position.set(-41*a*(1-b)*Math.cos(face*PI)*size-520*exit,0,-920*exit);
    };
  }

  const fold=leaflet(),hang=poster();
  return (ms,aspect,first)=>{
    fold(first===0?ms:0,aspect);
    hang(ms,aspect);
  };
}
