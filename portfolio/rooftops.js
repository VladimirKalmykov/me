// Figures and service decks share the hidden-line pass with the circuit.
// All moving parts are local to the deck. Only the signal lives in world space.
const {cos,sin,PI}=Math,turn=2*PI;
const arc=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const oval=(x,y,z,w,h,n=24)=>arc(n,u=>[x+w*cos(turn*u),y+h*sin(turn*u),z]);
const navy='#0b1b2d',ice='#b0e3f9',steel='#619ec2';
const sides=[-1,1];
function loft(b,rows,n=14){
  const sections=rows.map(([x,y,z,w,d])=>Array.from({length:n},(_,i)=>{
    const u=i*turn/n;
    return [x+.91*w*cos(u),y,z+.91*d*sin(u)];
  }));
  b.rim(sections[0]);b.rim(sections.at(-1));
  for(let j=1;j<sections.length;j++)b.wall(sections[j-1],sections[j]);
}
function portrait(b,accent,variant){
  // Origin at the collar. The lenses, jaw and swept hair have distinct
  // front and side profiles so the head can turn through the shot.
  loft(b,[[0,.011,.052,.045,.044],[0,.063,.013,.088,.096],
    [0,.147,0,.101,.114],[0,.215,-.008,.095,.098],[0,.258,-.015,.057,.057]],20);
  const lens=[[.009,.141,.123],[.029,.15,.118],[.089,.146,.075],[.096,.137,.062],
    [.088,.106,.076],[.073,.095,.096],[.034,.095,.118],[.017,.104,.123]];
  for(const s of sides){
    const path=(points,color=ice,w=1.1,alpha=.97)=>b.line(points.map(([x,y,z])=>[x*s,y,z]),color,w,alpha);
    path([[0,.013,.109],[.036,.016,.102],[.078,.048,.056],[.092,.096,.023],[.102,.16,.018],[.095,.21,.031]],ice,1.34);
    path([[.101,.127,.014],[.112,.146,.003],[.119,.132,-.011],[.111,.083,.004],[.101,.078,.017]],accent,1.01);
    path([[.082,.102,.072],[.067,.083,.087],[.049,.079,.1]],steel,.78,.7);
    path([[.067,.061,.081],[.05,.047,.095],[.044,.036,.095]],steel,.7,.72);
    const glass=lens.map(([x,y,z])=>[x*s,y+(variant===1?(.048-x)*.09:0),z]);
    b.rim(glass);b.loop(glass,accent,1.72);
    path([[.021,.151,.125],[.045,.16,.114],[.079,.157,.091]],steel,.91,.84);
    path([[.018,.109,.129],[.035,.101,.123],[.076,.103,.096]],steel,.81,.9);
    path([[.087,.145,.081],[.1,.146,.054],[.109,.135,-.014]],ice,1.35);
    path([[.094,.135,.071],[.105,.135,.041],[.111,.128,.001]],accent,.75);
    for(let i=0;i<3;i++){
      const x=.028+i*.011;
      path([[x,.11,.131-.25*x],[x+.029,.139,.131-.38*(x+.024)]],ice,i?1:1.65,i ? .57:.92);
    }
    path([[.011,.105,.118],[.018,.081,.121],[.008,.077,.127]],ice,.82);
    path([[.004,.057,.124],[.031,.054,.113],[.023,.052,.118]],ice,.96);
    path([[.092,.145,.035],[.084,.186,.057],[.06,.197,.082]],accent,1.06);
    path([[.101,.103,-.016],[.094,.07,-.069],[.06,.042,-.083]],steel,1.04);
  }
  b.line([[-.013,.134,.126],[0,.138,.127],[.013,.134,.126]],ice,1.6);
  b.line([[-.004,.123,.128],[-.007,.092,.146],[.003,.081,.143],[.013,.08,.132]],ice,1.04);
  b.link([-.014,.041,.119],[.015,.041,.119],steel,.83);
  const style=variant===1?1.019:variant===2?1.04:1.068;
  b.line([[-.103,.14,.012],[-.107,.21,.014],[-.086,.233,.066],[-.097,.252,.082],[-.068,.251*style,.106],
    [-.015,.269*style,.128],[.038,.267*style,.113],[.078,.245*style,.074],[.103,.209,.028],[.103,.149,.017]],accent,1.58);
  b.line(arc(26,u=>[.1*cos(PI*u),.215+.057*sin(PI*u),-.02-.039*sin(PI*u)]),accent,1.29);
  for(let i=0;i<12;i++){
    const f=i/11,x=-.088+.175*f;
    const y=.186+.019*sin(PI*f)+.004*sin(f*turn*1.5);
    const z=.113-.034*(x/.09)**2;
    const bow=(variant===1 ? .012:variant===2?-.033:.029)*(1-.43*(x/.09)**2);
    b.line(arc(13,u=>[x*(1-.43*u)+bow*sin(PI*u),y+(style*.256-y)*sin(PI*u)-.026*u,z-(z+.122)*u**1.86]),
      i%3?steel:accent,i%3 ? .83:1.18,.87);
  }
  b.line(arc(20,u=>[u*.176-.088,.186+.019*sin(PI*u)+.004*sin(u*turn*1.5),.112-.034*((u-.5)*2)**2]),ice,1.11);
  for(const s of sides){
    b.line([[s*.107,.17,.037],[s*.102,.219,.046],[s*.079,.249,.01],[s*.044,.252,-.068],[s*.013,.22,-.092]],accent,1.21);
    b.line([[s*.103,.157,.02],[s*.106,.195,-.032],[s*.07,.225,-.093],[s*.04,.215,-.117],[s*.07,.138,-.103],[s*.084,.076,-.066]],steel,1.14);
    for(let j=0;j<3;j++){
      b.line([[s*.104,.157+j*.014,.017],[s*.104,.149+j*.014,-.042],[s*.086,.134+j*.013,-.086]],accent,.79,.68);
    }
    b.line([[s*.03,.016,.105],[s*.043,.005,.064],[s*.059,-.02,.062]],steel,.83);
  }
  for(let i=0;i<6;i++)b.link([-.054+.018*i,.016,.094],[-.047+.016*i,.023,.103],steel,.61,.59);
}
function suit(b,accent){
  for(const s of sides){
    const side=(points,col=ice,weight=1.12,alpha=.93)=>b.line(points.map(([x,y,z])=>[x*s,y,z]),col,weight,alpha);
    // Trouser break, centre crease and heel.
    const foot=s*.154,z=s*.086;
    loft(b,[[foot,.07,z,.074,.084],[s*.128,.52,z*.47,.077,.078],[s*.095,.95,0,.097,.098]]);
    side([[.187,.931,0],[.213,.55,z*.4],[.225,.099,z],[.214,.074,z+.057],[.097,.067,z+.087],[.075,.5,z*.5],[.012,.91,.025]],steel);
    side([[.124,.866,.103],[.128,.535,z*.45+.089],[.148,.464,z*.55+.087],[.139,.116,z+.09]],accent,.88);
    side([[.099,.096,z+.102],[.074,.04,z+.188],[.09,.023,z+.22],[.19,.018,z+.212],[.229,.036,z+.16],[.221,.106,z+.02]],ice);
    side([[.225,.083,z-.048],[.236,.013,z-.067],[.229,.01,z+.142],[.194,.009,z+.224]],steel,.8);
    side([[.107,.103,z+.095],[.149,.069,z+.129],[.207,.071,z+.114]],accent,.97);
    side([[.086,.497,z*.51+.058],[.134,.472,z*.54+.089],[.177,.491,z*.6+.061]],steel,.72);
  }
  loft(b,[[0,.858,0,.192,.111],[0,1.067,0,.163,.103],[0,1.35,0,.202,.113],[0,1.46,0,.225,.093],[0,1.524,0,.08,.082]]);
  loft(b,[[0,1.446,0,.077,.067],[0,1.626,0,.06,.064]]);
  for(const s of sides){
    const path=(points,col=ice,w=1.13,a=.9)=>b.line(points.map(([x,y,z])=>[x*s,y,z]),col,w,a);
    path([[.061,1.589,.023],[.067,1.527,.032],[.218,1.473,.01],[.185,1.225,.008],[.167,1.083,.004],[.206,.858,.026],[.052,.838,.114],[.006,.878,.12]],ice,1.44);
    path([[.073,1.527,.034],[.168,1.421,.077],[.118,1.405,.107],[.151,1.378,.1],[.01,1.141,.129],[.086,1.447,.109],[.07,1.521,.05]],accent,1.27);
    path([[0,1.467,.125],[.068,1.516,.086],[.076,1.406,.125],[.019,1.455,.13]],ice,1.2);
    path([[.055,.991,.114],[.164,1.008,.08],[.157,.981,.087],[.056,.973,.117]],steel,.94);
    path([[.219,1.439,.022],[.228,1.381,.031],[.217,1.287,.015],[.193,1.195,.019]],steel,.83);
    path([[.161,1.335,.085],[.129,1.238,.099],[.157,1.084,.081]],steel,.84,.84);
    path([[.231,1.46,-.008],[.07,1.526,-.062],[0,1.521,-.082]],steel,.89);
    for(let j=0;j<12;j++){
      const h=.014*j;
      path([[.091+h*.21,1.186-h,.101],[.11+h*.21,1.204-h,.096]],steel,.61,.68);
    }
    for(let j=0;j<5;j++){
      const h=.018*j;
      path([[.105-h*.7,1.39-h,.122],[.116-h*.7,1.374-h,.116]],accent,.73,.8);
    }
  }
  b.loop([[-.025,1.462,.135],[.025,1.462,.135],[.013,1.427,.139],[-.012,1.427,.139]],accent,1.3);
  b.loop([[-.009,1.426,.138],[-.029,1.254,.138],[0,1.184,.138],[.029,1.254,.138],[.009,1.426,.138]],accent,1.13);
  b.link([-.002,1.414,.14],[.006,1.23,.14],accent,1.98,.82);
  b.line([[-.014,1.179,.13],[-.02,1.022,.13],[.041,.847,.115]],ice,.94);
  for(const y of [1.115,1.054])b.loop(oval(0,y,.131,.008,.008,10),ice,.97);
  b.link([.105,1.343,.108],[.183,1.362,.064],ice,1.44);
}


// Orient a tapered sleeve between the shoulder, elbow and wrist. The local
// Y axis runs along the bone, so a bent elbow keeps its cuff in contact.
function sleeve(a,body,accent,fore,cue){
  const {draw,part,T}=a;
  const g=part(body),x=new T.Vector3(),y=x.clone(),z=x.clone(),basis=new T.Matrix4();
  const ref=new T.Vector3(0,0,1);
  const base=fore ? .061:.078,tip=fore ? .042:.058;
  draw(g,b=>{
    loft(b,[[0,-.07,0,base*.64,base*.64],[0,.12,0,base,base],[0,.91,0,tip,tip],[0,1,0,tip*.88,tip*.88]]);
    const round=(y,r)=>arc(16,u=>[r*cos(u*turn),y,r*sin(u*turn)]);
    for(const s of sides){
      b.line([[s*base*.6,-.053,.008],[s*base,.107,.008],[s*(tip+.007),.62,.012],[s*tip,.81,.013],[s*tip,.96,.011]],ice,1.1);
    }
    b.line([[0,0,base],[.012,.48,(tip+base)*.5],[-.006,.59,base*.93],[.005,.95,tip]],steel,.86);
    if(fore)b.line(arc(13,u=>[base*cos(u*PI),.067-.23*sin(u*PI),.036]),ice,1.02);
    else b.line(arc(13,u=>[tip*cos(u*PI),.948+.177*sin(u*PI),.032]),ice,1.04);
    b.loop(round(.931,tip*1.02),accent,1.13);
    b.loop(round(.115,base*1.03),steel,.84,.86);
    if(fore){
      b.loop(round(.054,base*.95),ice,1.04);
      for(let i=0;i<4;i++)b.link([-.031,.73+i*.038,.035],[-.016,.76+i*.038,.047],steel,.84);
    }
    if(fore)b.loop(round(.995,tip*.96),ice,1.25);
    else b.line([[-base,.091,.007],[-base*.85,-.03,.028],[0,-.088,base*.8],[base*.85,-.022,.025],[base,.09,.013]],ice,1.17);
  },undefined,cue);
  return (from,to)=>{
    g.position.copy(from);
    const length=y.subVectors(to,from).length();
    y.normalize();x.crossVectors(y,ref).normalize();z.crossVectors(x,y);
    g.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,z));
    g.scale.y=length;
  };
}

// One of the three travelling lights takes a free arc in front of the
// glasses. Keep both the conductor and the camera rail on their old paths.
const glanceStart=5.502,glanceEnd=5.71,magenta='#ff83d7';
const crossing=(glanceStart+glanceEnd)/2-.009;
function flyBy(T,points,start,span){
  const {x,y,z}=landingSite;
  const local=(u,h,d)=>new T.Vector3(x+u,y+h,z+d);
  const before=crossing-start,after=span-before;
  const mid=local(0,1.619,1.07);
  const tangent=new T.Vector3(5.9,.27,.04);
  const entry=new T.CubicBezierCurve3(new T.Vector3(...points[0]),
    local(-1.95,1.52,.93),mid.clone().addScaledVector(tangent,-before/3),mid);
  const exit=new T.CubicBezierCurve3(mid,mid.clone().addScaledVector(tangent,after/3),
    local(1.91,1.54,1.38),new T.Vector3(...points.at(-1)));
  return (u,out)=>{
    const dt=Math.max(0,u)*span-before;
    return dt<0?entry.getPoint(1+dt/before,out):exit.getPoint(dt/after,out);
  };
}

// A short reflection on each lens, in the rotating head's local frame.
function reflectCharge(a,head){
  for(const side of sides){
    const peak=crossing+.009+side*.012;
    const cue={at:peak-.026,point:new a.T.Vector3(),r:.057,color:magenta,level:0,reflection:true};
    a.lights.push(cue);
    a.moves.push(t=>{
      const u=(t-peak)/.025;
      cue.level=Math.abs(u)<1?1.52*(1-u*u)**2:0;
      if(!cue.level)return;
      const x=side*.049+u*.023;
      head.localToWorld(cue.point.set(x,.124+u*.002,.136-.47*Math.abs(x)));
    });
  }
}

function agent(a,deck,role,x,z,angle,accent,start){
  const {part,draw,moves,T,ease}=a;
  const lead=role===0,body=part(deck,x,0,z),head=part(body,0,1.554,.006);
  body.rotation.y=angle;
  const cue={start,duration:.139,scatter:.57,cover:start+.038};
  draw(body,b=>suit(b,accent),undefined,cue);
  draw(head,b=>portrait(b,accent,role),undefined,{...cue,start:start+.02});
  const V=(...p)=>new T.Vector3(...p);
  const wrist=part(body),elbow=V(),target=V(),shoulder=V(-.213,lead?1.444:1.412,0);
  const upper=sleeve(a,body,accent,false,cue),fore=sleeve(a,body,accent,true,cue);
  const second=V(.213,1.415,0);
  const otherElbow=lead?V(.259,1.14,.052):V(.315,1.131,.151);
  const otherHand=lead?V(.184,.96,.201):V(.198,1.162,.396);
  sleeve(a,body,accent,false,cue)(second,otherElbow);
  sleeve(a,body,accent,true,cue)(otherElbow,otherHand);
  draw(body,b=>{
    const end=points=>points.map(([x,y,z])=>[otherHand.x+x,otherHand.y+y,otherHand.z+z]);
    const grip=lead?[[-.03,0,.005],[-.079,-.033,.006],[-.066,-.08,.033],[.004,-.065,.035],[.032,0,.016]]:
      [[-.022,.013,0],[-.073,.012,.032],[-.067,.016,.065],[.022,.011,.071],[.026,-.012,.009]];
    b.line(end(grip),ice,1.21);
    for(let i=0;i<4;i++){
      const x=i*.017;
      b.line(end(lead?[[-.057+x,-.045,.039],[-.066+x,-.084,.027],[-.092+x,-.082,.008]]:
        [[-.049+x,-.012,.041],[-.052+x,.002,.076],[-.043+x,.047,.085]]),ice,.87);
    }
  },undefined,cue);
  if(lead){
    draw(head,b=>{
      for(const r of [.016,.024])b.line(arc(20,u=>[-.119,.119+r*sin(u*turn),.009+r*cos(u*turn)]),accent,1.32);
      b.line([[-.113,.102,.014],[-.108,.063,.061],[-.069,.05,.104],[-.054,.05,.102]],accent,1.05);
    },a.signal(5.62,.078),cue);
    // Hand rests just outside the left temple. Two fingers meet the
    // receiver, the others curl into the palm.
    draw(wrist,b=>{
      b.line([[-.023,0,.003],[-.024,.078,.001],[-.021,.107,.006],[.005,.11,.052],[.033,.066,.071],[.026,.015,.029]],ice,1.27);
      for(let i=0;i<4;i++){
        const z=.013+i*.016,y=i<2 ? .159:.089;
        b.line([[-.019,.074,z],[-.016,i<2 ? .116:.079,z+.003],[.004,y,z-.017],[.016,y-.001,z-.018],[.011,y-.014,z-.017]],ice,i?1:1.35);
      }
      b.line([[.015,.021,.049],[.013,.064,.087],[.039,.082,.073],[.044,.067,.069],[.034,.055,.074]],ice,1.06);
    },undefined,cue);
    moves.push(t=>{
      const touch=ease(5.412,5.558,t)*(1-ease(5.702,5.812,t));
      const look=ease(glanceStart,glanceEnd,t);
      head.rotation.set(.14-.095*touch+.065*ease(5.689,5.784,t),-.56+1.21*look,.037*touch,'YXZ');
      target.set(-.138-.084*(1-touch),-.026-.226*(1-touch),.071+.065*(1-touch));
      wrist.position.copy(target.applyQuaternion(head.quaternion).add(head.position));
      wrist.quaternion.copy(head.quaternion);wrist.rotateX(-.29-.13*touch);
      elbow.set(-.339+.047*touch,1.181+.047*touch,.218-.061*touch);
      upper(shoulder,elbow);fore(elbow,wrist.position);
    });
    reflectCharge(a,head);
  }else{
    const tablet=part(body,0,1.293,.466);
    tablet.rotation.x=.469;
    draw(tablet,b=>{
      const edge=(w,h,z)=>[[-w,-h,z],[w,-h,z],[w,h,z],[-w,h,z]];
      b.rim(edge(.228,.134,-.104));
      b.loop(edge(.233,.138,0),accent,1.46);b.loop(edge(.212,.117,.009),ice,.92,.89);
      b.loop(edge(.232,.137,-.012),steel,.78);
      for(let j=0;j<5;j++){
        b.link([-.186,.071-.035*j,0],[-.07-.018*(j%3),.071-.035*j,0],j===1?accent:ice,1.3);
        const x=-.004+j*.042;
        b.link([x,-.072,.002],[x,.021+.04*sin(j*3.9+role),.002],accent,2.04);
      }
      b.line([[-.024,-.056,.01],[.018,-.029,.01],[.083,-.04,.01],[.138,.065,.01],[.184,.09,.01]],ice,1.15);
      b.link([-.036,-.092,.011],[.175,-.092,.011],steel,1);
      b.loop(oval(-.161,.05,.017,.023,.023,16),accent,1);
    },a.signal(start+.19,.076),cue);
    const cursor=part(tablet);
    draw(cursor,b=>{
      for(const r of [.008,.017])b.line(oval(0,0,.018,r,r,12),accent,1.22);
    },undefined,cue);
    draw(wrist,b=>{
      b.line([[-.03,.012,0],[.018,.031,.044],[.091,.028,.055],[.111,.019,.079],[.093,.008,.087],[.047,.008,.067],[.012,-.019,.059],[-.02,-.019,.026]],ice,1.05);
      for(let i=0;i<3;i++)b.link([.005,-.009*i,.042],[.047,-.011*i,.067],steel,1.04);
    },undefined,cue);
    moves.push(t=>{
      const phi=turn*((t-5.42)*4.06+role*.32),pan=.098*sin(phi*.49);
      head.rotation.set(.39+.06*sin(phi),pan,.04*cos(phi),'YXZ');
      const y=.059*cos(phi),tap=.022*(1+sin(phi));
      cursor.position.set(pan-.01,y+.008,.01);
      tablet.rotation.x=.46+.036*sin(phi*.5);
      wrist.position.set(-.115+pan,1.293+y,.386+y*.508-tap);
      elbow.set(-.305,1.149+y*.31,.146);
      upper(shoulder,elbow);fore(elbow,wrist.position);
    });
  }
}


const landingSite={x:14.95,z:10.55,y:.51};
export function* buildAgents(a){
  const {root,part,draw,mark,ring,colors,path}=a;
  const [c,p,v,m]=colors;
  const {x,y,z}=landingSite,r=2.55;
  const deck=part(root,x,y,z);
  const rim=(angle,h=y+.02)=>[x+r*sin(angle),h,z+r*cos(angle)];
  const input=[8.18+2.244*cos(.2),1.74,12.88+2.244*sin(.2)];
  const sector=arc(72,u=>rim(-1.17+u*2.28));
  const socket=sector.at(-1);
  const cable=[[input,[11.19,1.54,12.14],[12.27,.81,11.48],sector[0]],sector,
    [socket,[17.89,.42,10.039],[17.65,-.51,8.43],[16.28,-2.14,7.79],[15.08,-4.3,7]]];
  proxy(a,cable[2]);
  const pass=[5.1,5.35,5.845,6.09];
  draw(root,b=>{
    for(let i=0;i<3;i++){
      for(const lane of [0,-1,1]){
        const pts=cable[i].map(([a,h,d],j)=>{
          const phase=j/(cable[i].length-1);
          const spread=.11+.24*sin(phase*PI);
          return [a+lane*spread*sin(phase*turn),h+lane*(i===1?0.102:spread*cos(phase*turn)),d];
        });
        const start=pass[i]+lane*.009,span=pass[i+1]-pass[i];
        // Keep one uninterrupted light through both cable joints. Only the
        // middle leg departs from the etched conductor on the upper lane.
        const passLight=lane===1?{color:magenta,enter:i===0,leave:i===2,
          arc:i===1?flyBy(a.T,pts,start,span):null}:null;
        path(pts,lane<0?v:lane>0?c:m,start,span,{follow:!lane,smooth:i!==1,pen:b,
          passLight,
          weight:lane ? .81:1.18,bright:lane ? .72:.99,draw:start,length:span,repeat:1.74,size:lane ? .05:.098});
      }
    }
  });
  draw(deck,b=>{
    b.drum(0,-.48,0,r,.93,navy,c,72);
    for(const size of [2.33,2.18,1.69])b.ticks(ring(0,0,0,size,98),size===2.18?m:v,.89,.83);
    for(const h of [-.15,-.78,-1.06])b.loop(ring(0,h,0,r-.02,84),h===-.15?m:c,.91,.8);
    for(let i=0;i<84;i++){
      if(i%14>=8)continue;
      const phi=turn*i/84;
      b.link([r*cos(phi),-.58,r*sin(phi)],[r*cos(phi),-.31,r*sin(phi)],steel,.9);
    }
    for(let j=0;j<5;j++){
      const h=-1.26-j*.27;
      b.line(arc(50,u=>[(2.49-j*.18)*cos(turn*u),h,(2.49-j*.18)*sin(turn*u)]),j%2?v:c,.77,.75);
    }
  },a.signal(5.37,.22),{start:5.165,duration:.316,cover:5.304});
  mark(deck,{ru:'ИИ-АГЕНТЫ',en:'AI AGENTS',x:0,y:.044,z:0,radius:2.16,width:3.67,
    color:m,yaw:-.44,enter:5.157,leave:5.702});
}
// Free the detailed figures as soon as the tracking shot clears the deck.
// The outgoing conductor stays alive until the distant relay is reached.
export function* buildCast(a){
  const {root,part,colors,light}=a,{x,y,z}=landingSite;
  const [c,,v,m]=colors,deck=part(root,x,y,z);
  light([x-.13,y+.026,z+.53],m,5.442,2.38,.37);
  light([x-.14,y+1.67,z+.53],m,5.564,.117,1.31);
  agent(a,deck,0,0,.53,0,m,5.311);
  yield;
  agent(a,deck,1,-1.21,-.41,.36,c,5.274);
  yield;
  agent(a,deck,2,1.214,-.47,-.45,v,5.357);
}


// A small relay under the outer edge. Each filter is cut by the same
// outgoing fibre; its orientation follows the tangent of the connection.
function proxy(a,route){
  const {root,draw,mark,colors,light,T}=a;
  const [c,p,v,m]=colors;
  const wire=new T.CatmullRomCurve3(route.map(q=>new T.Vector3(...q)));
  draw(root,b=>{
    for(let j=0;j<3;j++){
      const q=.39+j*.153,at=5.845+q*.245;
      const point=wire.getPointAt(q);
      const side=new T.Vector3(0,0,1).cross(wire.getTangentAt(q)).normalize();
      const axis=new T.Vector3().crossVectors(side,wire.getTangentAt(q)).normalize();
      const local=(x,z)=>point.clone().addScaledVector(side,x).addScaledVector(axis,z).toArray();
      const col=[c,v,m][j];
      b.at(at-.193,.151,.3);
      const outline=h=>[[-1,-.74],[-.74,-1],[1,-1],[1,.72],[.72,1],[-1,1]].map(([x,z])=>local(x*h,z*h*.81));
      b.loop(outline(1.19),col,1.33);
      b.loop(outline(1.063),c,.74);
      b.ticks(arc(40,u=>local(.48*cos(u*turn),.48*sin(u*turn))),col,.99);
      for(let i=0;i<9;i++)b.link(local(-.91+i*.073,.658),local(-.83+i*.073,.566),ice,.89);
      light(point.toArray(),col,at,.85,.83);
      const lip=local(1.19,.52);
      b.line([lip,[17.87,-2.146-j*.117,8.13],[20.87,-2.146-j*.117,7.35],
        [21.14,-2.146-j*.117,7.02]],col,.96,.76);
    }
  });
  mark(root,{ru:'ПРОКСИ',en:'PROXIES',color:v,x:19.328,y:-2.078,z:7.78,
    width:3.15,yaw:.25,enter:5.736,leave:6.349});
}


// The pad is on the service lid. Keep the aircraft airborne through
// the close pass. The final approach and the pad lights share a contact cue.
function landing({draw,root,part,ring,light,moves,colors,ease,signal}){
  const [c,p,v,m]=colors,Y=1.223,Z=-.56;
  const touchdown=3.01;
  draw(root,b=>{
    const hub=ring(0,Y,Z,1.64,72);
    b.loop(hub,c,1.27);b.ticks(ring(0,Y,Z,1.795,80),v,.95,.87);
    b.loop(ring(0,Y,Z,1.09,52),m,1.21);
    for(const s of sides){
      b.link([s*.385,Y,Z-.69],[s*.385,Y,Z+.69],c,2.4);
      for(let j=0;j<7;j++){
        const x=s*(2.15+.18*j);
        b.link([x,Y,Z-.69],[x+s*.13,Y,Z+.69],c,.86,.68);
      }
    }
    b.link([-.38,Y,Z],[.38,Y,Z],c,2.22);
    for(const s of sides)for(let i=0;i<6;i++){
      const x=s*3.75,z=-2.56+i*.85;
      b.loop(ring(x,Y,z,.075,10),m,1.28);
      for(let j=0;j<4;j++)light([x,Y,z],m,touchdown-.99+.043*i+j*.33,.27,1.54);
    }
    for(let i=0;i<12;i++){
      const point=hub[6*i];
      b.loop(ring(point[0],Y,point[2],.036,8),i%3?m:p,1.21);
      light(point,i%3?m:p,touchdown-.024+.011*i,.22,1.35);
    }
  },signal(touchdown,.44),{start:1.805,duration:.433,scatter:.55});
  const ripple=part(root,0,Y+.006,Z);
  draw(ripple,b=>b.loop(ring(0,0,0,1,64),m,1.21),undefined,{start:touchdown-.024,duration:.024});
  const fade={value:1};
  ripple.children[0].material.uniforms.etch=fade;
  const craft=part(root),rotor=part(craft,0,.9,0),tail=part(craft,-1.64,.67,.066);
  const cue={start:1.876,duration:.273,scatter:.37,cover:2.05};
  draw(craft,b=>{
    // A stepped canopy, skid tubes and a tapered tail boom.
    const sections=[[-.68,.51,.09,.103],[-.38,.474,.241,.197],[.13,.452,.287,.246],
      [.434,.418,.219,.224],[.659,.389,.112,.151],[.73,.387,.047,.064]];
    const ribs=sections.map(([x,y,h,w])=>arc(18,u=>[x,y+h*sin(turn*u),w*cos(turn*u)]));
    for(let i=1;i<ribs.length;i++)b.wall(ribs[i-1],ribs[i]);
    for(const i of [1,2,3,4])b.loop(ribs[i],i===2?m:ice,1.11);
    for(const j of [1,5,9,13,16])b.line(ribs.map(r=>r[j]),j===1?m:c,1.18);
    for(const s of sides){
      b.line([[-.68,.51,s*.086],[-1.66,.68,s*.043],[-1.53,.62,s*.044],[-.57,.414,s*.128]],c,1.09);
      b.line([[-.56,.036,s*.23],[.437,.036,s*.23],[.574,.077,s*.23]],ice,1.59);
      for(const x of [-.3,.29])b.link([x,.26,s*.14],[x,.038,s*.23],c,1.23);
      b.line([[-.36,.412,s*.213],[.012,.41,s*.261],[.015,.674,s*.182],[-.285,.658,s*.153],[-.36,.412,s*.213]],m,1.02);
      b.line([[-.18,.309,s*.223],[.187,.304,s*.209],[.371,.325,s*.215]],ice,.97);
      b.link([-.25,.382,s*.239],[-.126,.382,s*.247],ice,1.16);
      for(let j=0;j<5;j++)b.link([-.302+j*.045,.717,s*.147],[-.237+j*.045,.78,s*.121],steel,.88);
      b.line([[.154,.443,s*.251],[.465,.424,s*.23],[.61,.414,s*.184]],m,1.42);
      b.line([[-.473,.662,s*.063],[-.219,.817,s*.101],[.071,.817,s*.098],[.196,.706,s*.09]],c,1.09);
    }
    b.line([[-1.414,.661,0],[-1.682,.965,0],[-1.764,.937,0],[-1.692,.598,0],[-1.48,.497,0]],m,1.29);
    b.link([0,.723,0],[0,.894,0],ice,2);
    b.loop(ring(0,.896,0,.082,14),m,1.5);
  },undefined,cue);
  draw(rotor,b=>{
    for(let k=0;k<3;k++){
      const angle=k*turn/3;
      b.link([0,0,0],[1.336*cos(angle),0,1.336*sin(angle)],ice,1.29);
      for(let i=0;i<4;i++)b.line(arc(11,u=>[(1.33-i*.064)*cos(angle-.8*u),0,(1.33-i*.064)*sin(angle-.8*u)]),c,.81,.68-i*.11);
    }
  },undefined,cue);
  draw(tail,b=>{
    b.line(oval(0,0,0,.217,.217),c,.81);
    b.link([-.219,0,0],[.219,0,0],m,1.17);
    b.link([0,-.219,0],[0,.219,0],c,1.02);
  },undefined,cue);
  moves.push(t=>{
    // Lose forward speed first, then settle vertically onto the skids.
    const drift=1-ease(2.037,touchdown-.063,t);
    const drop=1-ease(2.395,touchdown,t);
    craft.position.set(-2.61*drift,Y-.036+1.17*drop,Z+.87*drift);
    craft.rotation.set(0,-.31-.47*drift,.098*drift);
    rotor.rotation.y=-18*t;tail.rotation.z=-25*t;
    const wave=ease(touchdown,touchdown+.231,t);
    ripple.visible=wave>0&&wave<1;
    ripple.scale.setScalar(.38+1.6*wave);
    fade.value=1-wave;
  });
}

// Gates branch at different heights. A spark runs through each completed
// branch as the camera arrives over the corner of the logic block.
function logic({root,draw,colors,path,light}){
  const [c,p,v,m]=colors;
  const junctions=[
    [0,1.76,8.12],[1.39,2.03,8.97],[-1.39,1.9,8.97],[0,2.21,9.89],
    [-1.39,2.14,10.99],[1.39,1.95,10.99],[0,1.72,11.96]
  ];
  draw(root,b=>{
    junctions.forEach(([x,y,z],j)=>{
      const t=3.05+.097*j,col=[m,v,c,p,c,v,m][j];
      b.at(t,.288,.29);
      const panel=([dx,dz])=>[x+dx,y,z+dz];
      const edge=[[0,-.51],[.64,0],[0,.51],[-.64,0]].map(panel);
      b.loop(edge,col,1.3);
      b.loop(edge.map(([a,h,d])=>[a,h-.121,d]),c,.88,.79);
      for(const [a,h,d] of edge)b.link([a,h,d],[a,h-.12,d],col,.88);
      b.link([x,1.49,z],[x,y-.12,z],steel,.87);
      for(let i=0;i<4;i++){
        b.link([x-.35+.123*i,y,z-.043],[x-.11+.123*i,y,z+.146],col,1.16);
      }
      light([x,y,z],col,t+.143,.481,.93);
    });
    for(const side of sides){
      const nodes=[0,side>0?1:2,3,side>0?5:4,6];
      const trace=nodes.map(j=>junctions[j]);
      path(trace,side>0?v:m,3.143,.603,{pen:b,draw:3.065,length:.522,weight:.94,repeat:.946,size:.045});
    }
  });
}
function dataStack({root,part,draw,colors,ring,moves,light}){
  const [c,p,v,m]=colors;
  const x=8.18,z=12.88;
  for(let j=0;j<4;j++){
    const y=1.93+j*.182,h=part(root,x,y,z),r=1.421-.156*j,t=4.329+.082*j;
    const tone=[p,v,c,m][j];
    draw(h,b=>{
      for(let k=0;k<3;k++){
        const arcPath=(rad,height)=>arc(21,u=>{
          const a=(k+.83*u)*turn/3;
          return [rad*cos(a),height,rad*sin(a)];
        });
        b.line([...arcPath(r,0),...arcPath(r-.362,0).reverse(),[r*cos(turn*k/3),0,r*sin(turn*k/3)]],tone,1.03);
        b.line(arcPath(r,-.045),tone,.77,.75);
        for(let i=0;i<4;i++){
          const a=k*turn/3+.073*i;
          b.link([(r-.14)*cos(a),0,(r-.14)*sin(a)],[r*cos(a),0,r*sin(a)],ice,.83);
        }
      }
      b.ticks(ring(0,.008,0,r-.228,50),c,.74,.73);
    },undefined,{start:t,duration:.34,scatter:.3});
    light([x,y,z],tone,t+.121,.68,.64);
    moves.push(time=>{h.rotation.y=(j%2?-1:1)*(.69*j+1.22*(time-t))});
  }
}
function splitter({root,draw,path,colors,light}){
  const [c,p,v,m]=colors;
  draw(root,b=>{
    for(let i=-2;i<=2;i++){
      const x=8.18+i*.849,col=[c,v,p,m,c][i+2],t=4.62+.084*i;
      const strand=[[8.18,1.089,5.1],[8.18,1.74,5.58],[x,2.021,6.57],[x,1.09,7.85]];
      path(strand,col,t,.39,{smooth:true,pen:b,repeat:.63,size:.055,weight:.92,bright:.89});
      light(strand.at(-1),col,t+.39,.44,.85);
    }
  });
}
export function* buildRooftops(a){
  landing(a);yield;
  logic(a);yield;
  splitter(a);yield;
  dataStack(a);
}
