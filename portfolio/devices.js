// The screens carry the same high-resolution vector mark as the site header.
function interfaceMap(T,kind,id,lang,aspect){
  const cvs=document.createElement('canvas'),w=cvs.width=aspect<1?224:512,h=cvs.height=Math.round(w/aspect);
  const c=cvs.getContext('2d',{willReadFrequently:true}),en=lang==='en';
  const ink='#091b29',paper='#c1e4f0',ice='#76dfd4',coral='#dfa2cc',iris='#9dafe4';
  const accent=[ice,coral,iris][id%3];
  const rect=(x,y,w,h,col,r=0)=>{c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
  const type=(label,x,y,size,col=paper,wt=450)=>{
    c.font=wt+' '+size+'px Geologica,sans-serif';c.fillStyle=col;c.fillText(label,x,y);
  };
  const dot=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill()};
  const line=(pts,color,weight)=>{c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.strokeStyle=color;c.lineWidth=weight;c.stroke()};
  function light(x,y,r,idx){
    c.save();c.translate(x,y);c.rotate(-.44+idx*.25);c.scale(r,r);
    const g=c.createRadialGradient(0,0,.06,0,0,1.42);
    g.addColorStop(0,accent+'2e');g.addColorStop(1,accent+'00');
    rect(-1.5,-1.5,3,3,g);
    for(let j=0;j<21;j++){
      const u=j*Math.PI/21;
      c.beginPath();c.ellipse(.29*Math.sin(u*2),0,.84+.12*Math.sin(u*6),.31+.16*Math.sin(u+idx),u*.68,0,Math.PI*2);
      c.strokeStyle=j%6===0?'#ffffffec':j<20?accent+'b8':iris+'cf';c.lineWidth=j%6===0?.022:.012;c.stroke();
    }
    c.restore();
  }
  const chart=(x,y,w,h)=>{
    for(let i=0;i<4;i++)rect(x,y+h*i/3,w,1.4,'#485484');
    const pts=Array.from({length:14},(_,i)=>[x+w*i/13,y+h*(.79-.047*i+.112*Math.sin(i*1.63+id))]);
    line(pts,ice,4);for(let i=1;i<14;i+=3)dot(...pts[i],4,paper);
    line(pts.map(([a,b],j)=>[a,b+h*.27*Math.sin(j*.77+.5)]),coral,3);
  };
  const wide=w>h;
  rect(0,0,w,h,ink);
  const pad=wide?24:16;
  const mark=document.querySelector('header .brand img');
  if(mark.naturalWidth)c.drawImage(mark,pad,6,72,45);
  else type('VK',pad,38,27,paper,560);
  for(let j=0;j<2;j++)rect(w-pad-21,23+7*j,21,2.7,paper);
  if(kind==='shop'){
    type(en?'Lighting':'Световые',pad,121,38);type(en?'objects':'объекты',pad,160,38);
    rect(pad,199,132,35,ice,18);type(en?'Explore':'Коллекция',pad+17,222,17,ink);
    light(w*.72,h*.47,w*.207,2);
    for(let i=0;i<5;i++)rect(pad+i*31,h-22,24,3,i===0?ice:'#444d77');
  }else if(kind==='stats'){
    type(en?'Overview':'Обзор',pad,85,26);
    rect(pad,104,w*.58,h-133,'#0d2639',12);chart(pad+10,128,w*.53,h-183);
    for(let i=0;i<5;i++){
      const y=113+i*(h-138)/5;
      dot(w*.69,y+7,7,[ice,iris,coral][i%3]);
      rect(w*.73,y,41+37*Math.abs(Math.cos(i)),5,paper);rect(w*.73,y+12,33+i*5,3,iris);
    }
  }else if(kind==='gallery'){
    type('Studio',pad,84,27);
    for(let j=0;j<4;j++){
      const x=pad+(w*.5-12)*(j%2),y=99+Math.floor(j/2)*(h-100)*.5;
      rect(x,y,w*.5-22,(h-125)*.5,['#15273e','#10283a','#0e2b39','#1e263e'][j],12);
      light(x+w*.20,y+(h-125)*.24,w*.143,j);
    }
  }else if(kind==='control'){
    type('Aura 03',pad,100,27);
    light(w*.5,199,82,3);
    for(let j=0;j<3;j++){
      const y=h-124+j*31;rect(pad,y,w-32,6,'#193949',4);rect(pad,y,121-j*28,6,accent,4);dot(pad+121-j*28,y+3,7,paper);
    }
  }else if(kind==='sales'){
    type(en?'Sales':'Продажи',pad,90,25);type('+24%',pad,152,47,ice);
    chart(pad,197,w-32,95);
    for(let i=0;i<8;i++){const v=54+22*Math.cos(i*1.75);rect(19+24*i,h-35-v,14,v,i===4?coral:iris,4)}
  }else{

    type(['Forma','Halo','Orbit'][id%3],pad,116,40,paper);
    light(w*.5,h*.52,w*.394,id);
    for(let i=0;i<4;i++)dot(pad+10+i*34,h-103,11,[iris,coral,ice,'#568de6'][i]);
    rect(pad,h-67,w-32,41,accent,22);
    type(en?'Collection':'Коллекция',pad+36,h-39,21,ink);
  }
  const map=new T.CanvasTexture(cvs);map.colorSpace=T.SRGBColorSpace;
  return map;
}

// The fly-through and the overview share the cases and the studio's UI.
export function terminal(a,g,kind,app,id,entry){
  const {colors,T,lang,draw,moves,ease}=a;
  const [c,,v]=colors,color=colors[id%3],shell='#0b2431';
  const phone=kind==='phone',laptop=kind==='laptop',tablet=kind==='tablet';
  const h=phone?1.99:tablet?1.29:.61;
  const cue={start:entry,duration:.84,cover:entry+.4,scatter:.41};
  draw(g,b=>{
    // One pen finds the silhouette first. The base, keys and hatches
    // follow the completed edge instead of starting as isolated ticks.
    b.at(entry,.49);
    const r=.034,y=h*.5;
    b.loop([[-.5+r,-y,.03],[.5-r,-y,.03],[.5,-y+r,.03],[.5,y-r,.03],
      [.5-r,y,.03],[-.5+r,y,.03],[-.5,y-r,.03],[-.5,-y+r,.03]],color,1.02);
    b.at(entry+.34,.44,.39);
    b.box(0,0,0,1,h,.058,shell,null,.039);
    b.line([[-.49,-y,-.03],[.47,-y,-.03],[.5,-y+r,-.03],[.5,y-r,-.03]],c,.83,.64);
    if(laptop){
      b.box(0,-.323,.275,1.06,.032,.635,shell,v,.033);
      b.box(0,-.304,.471,.34,.008,.15,shell,c);
      for(let j=0;j<4;j++)for(let i=0;i<12;i++){
        const x=i*.076-.44;
        b.link([x,-.303,.10+j*.063],[x+.057,-.303,.10+j*.063],i%3?c:v,.81);
      }
    }else if(!phone&&!tablet){
      b.box(0,-.388,0,.121,.17,.089,shell,v);
      b.box(0,-.482,0,.44,.029,.22,shell,c);
    }else{
      b.box(-.51,.24,0,.021,.172,.04,shell,v);
      b.link([-.136,.5*h-.039,.036],[.136,.5*h-.039,.036],c,1.67);
    }
    if(!phone)for(let j=0;j<12;j++)b.link([-.42+.019*j,-.5*h,.031],[-.414+.019*j,-.474*h,.031],c,.61,.62);
  },undefined,cue);
  const sh=h-(phone?.139:.07),sw=phone?.91:.941;
  const mat=new T.MeshBasicMaterial({map:interfaceMap(T,app,id,lang,sw/sh),transparent:true,depthWrite:false});
  a.upload(mat.map);
  const panel=new T.Mesh(new T.PlaneGeometry(sw,sh),mat);panel.position.z=.033;panel.renderOrder=1;g.add(panel);
  moves.push(t=>{mat.opacity=.94*ease(entry+.48,entry+.99,t);panel.visible=mat.opacity>0});
}

export function* buildDevices(a){
  const {part,draw,root,colors,moves}=a;
  const [c,p,v]=colors;
  // Local XY is the lens plane. Dimensions remain proportional on rotation.
  const devices=[
    ['monitor','shop'],['laptop','stats'],['tablet','gallery'],['visor'],
    ['phone','product'],['phone','gallery'],['phone','sales'],['phone','control'],['phone','product'],['phone','product']
  ];
  for(let id=0;id<devices.length;id++){
    const [kind,app]=devices[id];
    const phone=kind==='phone',laptop=kind==='laptop',tablet=kind==='tablet',visor=kind==='visor';
    const g=part(root);
    const shell='#0b2431';
    const entry=9.13+id*.138;
    const cue={start:entry,duration:.84,cover:entry+.4,scatter:.41};
    if(visor){
      // Sculpt the bridge and band of a wraparound visor.
      draw(g,b=>{
        b.at(entry,.6);
        const contour=(z,f)=>Array.from({length:60},(_,i)=>{
          const a=i*Math.PI/30,x=.48*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.57;
          const y=.217*Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.7+(Math.sin(a)<0?.109*Math.exp(-x*x*43):0);
          return [x*f,y*f,z-.77*x*x];
        });
        const front=contour(.13,1),rear=contour(-.068,1.015),inset=contour(.14,.88);
        b.wall(rear,front,shell);b.loop(front,c,1.05);b.at(entry+.16,.58,.39);b.loop(rear,v,.91);b.rim(inset,'#1d2f5d');b.loop(inset,p);
        for(const k of [-1,1]){
          const u=k*.223;
          b.loop(a.wheel(u,.024,.146,.101,24),v,1.24);
          b.line([[k*.303,.067,.156],[k*.234,.131,.156],[k*.157,.121,.156]],c,1.8);
        }
        for(let i=0;i<3;i++)b.line(a.sequence(25,j=>[.45*Math.cos(j*Math.PI/24),.09+i*.035+.075*Math.sin(j*Math.PI/24),-.145-.52*Math.sin(j*Math.PI/24)]),i===1?p:c,1.13);
      },undefined,cue);
    }else{
      terminal(a,g,kind,app,id,entry);
    }
    moves.push((t,lens)=>{
      const {width:w,height:H,focus,half,portrait}=lens;
      g.visible=t>entry;if(!g.visible)return;
      let x,y,width,turn;
      if(portrait){
        const unit=Math.min(w,H*.723);
        const top=Math.min(H*.393,unit*.608);
        const bottom=Math.min(H*.368,unit*.618);
        const row=[[-.303,-top,.308],[.035,-top,.31],[.332,-top,.193],[0,bottom,.259]];
        if(phone){
          const i=id-4,s=i<3?-1:1;
          row[id]=[s*(.20+.107*(i%3)),bottom,.088];
        }
        const [px,py,size]=row[id];x=px*unit;y=py;width=size*unit;
        turn=-px*.65;
      }else{
        const span=Math.min(w*.46,H*1.38);
        const space=span-half,unit=Math.min(span-Math.min(w/238,H/105)*49,H*.58);
        const side=id===0||id===2||id>=4&&id<7?-1:1;
        const i=(id-4)%3,slot=phone?i-1:0;
        x=side*(half+space*.504+slot*unit*.265);
        y=H*(id<2?-.307:phone?.039:.35);
        width=Math.min(unit*(phone?.178:tablet?.36:visor?.674:.81),H*(phone?.13:tablet?.18:visor?.422:.376));
        turn=-side*.31;
      }
      const depth=62;
      const factor=depth/focus;
      g.position.set(x*factor,-y*factor,-depth);
      g.rotation.order='YXZ';g.rotation.y=turn;
      g.rotation.x=(laptop?.36:visor?.41:.064)+.021*Math.sin(t*1.54+id);
      g.scale.setScalar(width*factor);
    });
    yield;
  }
}
