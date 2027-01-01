// World units: the PCB is 9.6 x 6.8. The three sockets on its front
// edge stay at these coordinates through the enclosure and service view.
const tau=Math.PI*2,navy='#101932',ink='#161438',glass='#1d2550',silver='#567baf';
// Each slit is also a cable endpoint. On a side face the bank runs
// along Z instead of X. A sloped bank follows the edge of its service.
const lanes=[-2,-1,0,1,2];
function bank(center,angle=0,pitch=.19){
  const [x,y,z]=center;
  const pin=i=>[x+pitch*i*Math.cos(angle),y,z+pitch*i*Math.sin(angle)];
  return {center,angle,pitch,pin};
}
const gates=[-3.18,0,3.18].map(x=>bank([x,0,3.67]));
function slit(b,[x,y,z],color,height=.109){
  b.link([x,y-height,z],[x,y+height,z],color,.9);
}

export function* buildBoard(a){
  const {part,root,draw,path,signal,light,moves,colors,sequence,ring,ease}=a;
  const [ice,pink,purple,mint]=colors;
  draw(root,b=>{
    b.at(.15,.76,.31);
    b.box(0,-.09,0,9.6,.17,6.8,'#0e1c34','#3ba1b8',.21);
    b.box(0,-.22,0,9.54,.09,6.74,ink,purple,.18);
    for(const x of [-4.47,4.47])for(const z of [-3.07,3.07]){
      b.drum(x,.006,z,.152,.018,navy,silver,20);
      b.loop(ring(x,.02,z,.09,16),ice,.85);
      b.link([x-.06,.022,z-.04],[x+.06,.022,z+.04],silver);
    }
    // Etched traces, solder lands and edge contacts.
    for(let i=0;i<46;i++){
      const x=(i-22.5)*.182;
      b.line([[x-.039,.017,3.31],[x-.039,.017,3.03],[x+.039,.017,3.03],[x+.039,.017,3.31]],silver,.77,.83);
      b.link([x-.04,.016,3.31],[x-.04,.016,3.04],ice,.77,.55);
    }
    for(const s of [-1,1])for(let i=0;i<6;i++){
      const x=s*(4.07+i*.085), z=-2.7+.085*i;
      b.line([[s*2.88,.012,z],[x-s*.24,.012,z],[x,.012,z+.24],[x,.012,2.37-i*.076],[x-s*.5,.012,2.87-i*.076],[s*2,.012,2.87-i*.076]],colors[(i+2)%3],.72,.35);
    }
    for(let i=0;i<11;i++){
      const x=(i-5)*.45;
      b.at(.18+.006*i,.19);
      b.link([x,.021,-2.72],[x,.021,-2.47],ice,.7,.64);
    }
  },undefined,{start:.21,cover:.22});
  yield;
  const chips=[
    [-3.5,-1.53,.83,.56],[-2.42,-1.44,.86,.48],[-1.52,-1.68,.53,.43],[-.75,-1.35,.65,.49],
    [-.29,-.44,.53,.36],[.17,-1.76,.54,.48],[.69,-.59,.77,.41],[1.45,-1.46,.68,.55],
    [2.38,-1.55,.63,.54],[3.45,-1.28,.96,.89],[3.36,.17,1.07,.83],
    [-3.59,-.53,.76,.48],[-1.3,-.31,.81,.98],[-.25,.51,1.26,.41],[-.25,1.11,1.26,.4],[-.25,1.71,1.26,.4],
    [-.64,2.52,.75,.5],[.73,2.5,1.09,.54],[3.32,1.55,1,.78],[2.68,2.41,.75,.37]];
  const colorsByPin=a.pinColors;
  const arrivals=chips.map((_,i)=>i<11?.73+.051*(i%4)+.07*Math.sin(i*3):1.13+(i-11)*.086);
  const wire=part();
  draw(wire,b=>{
    function trace(start,stop,color,t0,t1,offset=0,follow=false){
      const [x,z]=start,[u,v]=stop;
      const s=Math.sign(u-x),j=Math.abs(u-x),l=Math.min(j*.5,Math.abs(v-z)*.29);
      const y=.016,mid=z+(v-z)*(.38+offset);
      const points=j<.02?[[x,y,z],[u,y,v]]:[[x,y,z],[x,y,mid-l],[x+s*l,y,mid],[u-s*l,y,mid],[u,y,mid+l],[u,y,v]];
      path(points,color,t0,t1-t0,{pen:b,follow,weight:.93,bright:.73,repeat:1.13,size:.032,draw:t0-.06,length:t1-t0});
      b.loop(ring(u,.022,v,.056,12),color,.82);
    }
    for(let i=0;i<11;i++){
      const [x,z,w,d]=chips[i];
      trace([(i-5)*.45,-2.55],[x,z-d*.53],colorsByPin[i],.49+.016*(i%4),arrivals[i],(i%3)*.11,i===a.guideLane);
    }
    for(const [from,to] of [[0,11],[2,12],[4,13],[13,14],[14,15],[15,16],[15,17],[10,18],[18,19]]){
      const [x,z,,d]=chips[from],[u,v,,e]=chips[to];
      trace([x,z+d*.5],[u,v-e*.5],colors[to%3],arrivals[from]+.05,arrivals[to]);
    }
    // The first pulse crosses the input package and runs around the
    // machined outer rim. It returns to the centre along the edge bus.
    const entry=chips[a.guideLane],front=entry[1]-entry[3]*.53;
    const rim=sequence(41,j=>{
      const angle=-Math.PI*.5-.066-(Math.PI-.066)*j/40;
      return [-2.63+1.208*Math.cos(angle),.448,1.02+1.208*Math.sin(angle)];
    });
    // Take the charge over the package and up the curved lead to the rim.
    // From a grazing angle the blades would hide a trace on the PCB here.
    path([[entry[0],.016,front],[entry[0],.185,front],[entry[0],.185,-1.2]],
      ice,arrivals[a.guideLane],.87-arrivals[a.guideLane],{pen:b,follow:true,draw:.747,bright:.76});
    path([[entry[0],.185,-1.2],[-2.44,.22,-.89],[-2.51,.38,-.53],[-2.56,.438,-.23],rim[0]],
      mint,.87,.27,{pen:b,smooth:true,follow:true,draw:.81,bright:.84});
    path([...rim,[-2.63,.018,2.32]],mint,1.14,.59,{follow:true});
    path([[-2.63,.018,2.32],[-2.63,.018,2.49],[-2.15,.018,2.97],[-.31,.018,2.97],
      [0,.018,3.28],gates[1].center],mint,1.73,.59,
      {pen:b,follow:true,weight:.94,bright:.78,draw:1.37,length:.83});
    trace([1.45,-1.19],[1.73,-.69],pink,.89,1.27);
    for(const [from,x] of [[11,-3.23],[16,0],[19,3.23]]){
      const [u,v,,d]=chips[from];
      trace([u,v+d/2],[x,3.08],ice,arrivals[from],1.99);
    }
    b.at(.97,.6,.55);
    for(let i=0;i<14;i++){
      const x=-1.45+i*.188;
      b.line([[x,.012,2.97],[x,.012,2.78],[x+.13,.012,2.65],[x+.13,.012,1.93]],i%3?ice:pink,.66,.45);
    }
  });
  yield;
  for(let i=0;i<chips.length;i++){
    const [x,z,w,d]=chips[i],color=colors[(i+1)%3],on=arrivals[i];
    light([x,.16,z],color,on,.39,.72);
    draw(root,b=>{
      b.box(x,.086,z,w,.127,d,glass,color,.032);
      b.box(x,.16,z,w*.81,.035,d*.78,navy,silver,.025);
      const n=Math.floor(w/.11);
      for(let j=0;j<n;j++)for(const s of [-1,1]){
        const px=x+(j-(n-1)*.5)*w/(n+1);
        b.line([[px,.11,z+s*d*.48],[px,.104,z+s*(d*.5+.034)],[px,.03,z+s*(d*.5+.056)],[px,.024,z+s*(d*.5+.085)]],color,1.05,.84);
      }
      b.loop(ring(x-w*.28,.181,z-d*.2,.027,10),mint,.85);
      for(let j=0;j<3;j++)b.link([x-.14*w,.182,z+j*.12*d],[x+w*(j%2?.21:.31),.182,z+j*.12*d],silver,1);
    },signal(on,.3),{start:on-.48,duration:.53});
    if(i%7===6)yield;
  }
  const fx=-2.63,fz=1.02;
  const spin=part(root,fx,.32,fz);
  const hot=signal(1.14,.52);
  draw(root,b=>{
    b.drum(fx,.145,fz,1.25,.28,glass,ice,64);
    b.drum(fx,.295,fz,1.16,.026,'#040b1e',purple,64);
    for(let i=0;i<3;i++)b.loop(ring(fx,.4+i*.024,fz,1.12+i*.044,72),i===1?ice:purple,1);
    for(let j=0;j<64;j++){
      const u=j*tau/64;
      b.link([fx+1.2*Math.cos(u),.16,fz+1.2*Math.sin(u)],[fx+1.2*Math.cos(u),.43,fz+1.2*Math.sin(u)],ice,.77,.46);
    }
  },hot,{start:.37,duration:.72});
  draw(spin,b=>{
    for(let i=0;i<9;i++){
      const blade=(u,side)=>{
        const r=.21+.86*u,f=i*tau/9+u*.73+side*(.27+.18*Math.sin(Math.PI*u));
        return [Math.cos(f)*r,.064+.048*side+.07*u,Math.sin(f)*r];
      };
      for(let j=0;j<8;j++)b.quad(blade(j/8,0),blade(j/8,1),blade((j+1)/8,1),blade((j+1)/8,0),'#365c83');
      for(const k of [0,1])b.line(sequence(9,j=>blade(j/8,k)),k?ice:purple,.93,k?1:.73);
      for(let j=3;j<8;j++)b.link(blade(j/8,.07),blade((j+1)/8,.45),ice,.66,.47);
    }
    b.drum(0,.15,0,.27,.18,ink,mint,28);
    b.loop(ring(0,.245,0,.164,28),ice,1.35);
  },hot,{start:.76,duration:.58});
  moves.push(t=>{const d=Math.max(0,t-1.14);spin.rotation.y=-(d-.41*(1-Math.exp(-d/.41)))*5.9});
  light([fx,.57,fz],ice,1.14,1.22,.7);
  yield;
  draw(root,b=>{
    b.box(1.73,.1,.54,1.49,.17,2.42,glass,pink);
    for(let i=0;i<12;i++){
      const x=1.06+i*.121;
      b.box(x,.48,.54,.061,.64,2.29,'#523164',null);
      b.line([[x,.2,-.62],[x,.811,-.62],[x,.811,1.708],[x,.19,1.708]],i%3?pink:purple,.95);
      b.link([x+.03,.806,-.55],[x+.03,.806,1.62],purple,.76,.49);
      if(i===11)for(let k=0;k<20;k++)if(k%6!==3)b.link([x+.033,.31,1.48-k*.104],[x+.033,.67,1.32-k*.104],ice,.71,.59);
    }
    for(const [x,z] of [[-3.75,2.02],[-1.16,1.61],[-1.16,1.99],[3.5,2.42],[3.86,2.42],[-3.69,-2.33],[-3.28,-2.33],[2.98,-2.32],[3.39,-2.32]]){
      b.drum(x,.155,z,.139,.29,glass,purple,16);
      b.loop(ring(x,.31,z,.105,16),pink,1.2);
      b.link([x-.06,.32,z],[x+.06,.32,z],ice,1.15);
    }
  },signal(1.27,.58),{start:.44,duration:.72});
  light([1.7,.74,.62],pink,1.27,1.31,.62);
}


export function* buildCase({root,draw,mark,colors}){
  const [c,p,v,m]=colors;
  // The case is drawn in place as the lens crosses the board.
  draw(root,b=>{
    const rim=y=>[[-4.68,y,-3.54],[4.68,y,-3.54],[4.94,y,-3.28],[4.94,y,3.28],[4.68,y,3.54],[-4.68,y,3.54],[-4.94,y,3.28],[-4.94,y,-3.28]];
    const base=rim(-.49),lid=rim(1.2);
    b.wall(base,lid,ink);b.rim(lid,ink);
    b.loop(base,c,.97,.73);
    b.at(1.48,.79);
    b.loop(lid,m,1.09);
    b.at(1.65,.83,.55);
    for(const i of [0,2,4,6])b.link(base[i],lid[i],c,.93,.94);
    b.line([[-4.94,1.03,2.81],[-4.94,1.03,3.28],[-4.68,1.03,3.54],[4.68,1.03,3.54],[4.94,1.03,3.28],[4.94,1.03,-3.17]],c,.86,.87);
    for(const s of [-1,1]){
      for(let i=0;i<37;i++){
        const x=s*(4.58-i*.118);
        if(i%12<8)b.link([x,.51,3.55],[x+s*.073,.86,3.55],c,.75,.71);
        if(i%9>1)b.link([s*4.95,-.22,3.12-i*.162],[s*4.95,.77,2.72-i*.162],c,.79,.72);
      }
      b.link([s*4.94,-.38,3.12],[s*4.94,1.61,3.12],c,.73,.53);
      b.link([s*5.25,1.202,3.54],[s*3.51,1.202,3.54],m,.71,.49);
    }
  },undefined,{start:1.37,duration:.76,cover:2.65});
  yield;
  draw(root,b=>{
    for(const port of gates){
      const [x,y,z]=port.center;
      b.at(1.89,.49,.42);
      b.box(x,y,z-.09,1.51,.42,.15,ink,c,.08);
      b.link([x-.5,y,z],[x+.5,y,z],m,.98);
      b.at(1.94,.17,.27);
      for(const lane of lanes)slit(b,port.pin(lane),v,.136);
    }
    for(let s of [-1,1]){
      b.line([[s*3.21,1.22,2.91],[s*4.28,1.22,2.91],[s*4.28,1.22,1.85]],c,.73,.69);
      for(let k=0;k<12;k++)b.link([s*(4.28-.12*k),1.22,-2.89],[s*(4.28-.12*k),1.22,-2.89+(k%4?.13:.31)],c,.76,.65);
    }
  },undefined,{start:1.89,duration:.49});
  mark(root,{ru:'ТОЧКА ВХОДА',en:'ENTRY POINT',color:m,
    x:0,y:1.23,z:2.47,width:4.85,enter:2.18,leave:3.17});
}

export function* buildCluster(a){
  const {part,root,draw,path,signal,light,colors,mark,sequence,ring,ease}=a;
  const [c,p,v,m]=colors;
  draw(root,b=>{
    // Only a few broken construction lines on the working plane.
    for(let i=-5;i<=5;i++){
      b.link([2.39*i,-.72,-4.29],[2.39*i,-.72,15.76],c,.64,.24);
      b.link([-12.6,-.72,5.76+i*1.96],[12.6,-.72,5.76+i*1.96],c,.64,.24);
    }
    for(const [x,z] of [[0,0],[0,10],[-8.18,7.1],[8.18,7.1],[-8.18,12.86],[8.18,12.86]]){
      const r=x?3.18:4.63;
      b.ticks(ring(x,-.71,z,r,94),c,.81,.55);
      for(let i=0;i<4;i++){
        const k=i*tau/4;
        b.link([x+(r-.17)*Math.cos(k),-.71,z+(r-.17)*Math.sin(k)],[x+(r+.24)*Math.cos(k),-.71,z+(r+.24)*Math.sin(k)],m,.98);
      }
    }
  },undefined,{start:2.9,duration:1.71,scatter:.49});
  // The centre fibre carries the tracking shot. Its neighbours turn
  // once around it and unwind into the original lane order at the far bank.
  const side=Math.PI/2;
  const top=bank([0,1.52,7.18]);
  const left=bank([-3.54,.2,10.04],side,.47),right=bank([3.54,.2,10.04],-side,.47);
  const entryAngle=2.55;
  const onDisk=(x,y,z,r,theta)=>bank([x+r*Math.cos(theta),y,z+r*Math.sin(theta)],
    Math.atan2(Math.cos(theta),-Math.sin(theta)));
  const database=onDisk(8.18,.57,12.88,2.244,entryAngle);
  const wires=[
    // banks, Bézier handles, departure, arrival, colour, handedness, tracked
    [gates[0],bank([-6.68,.52,6.24],1.02),[-3.36,-.32,5.68],[-4.95,2.62,4.39],2.16,3.12,p,-1],
    [gates[1],top,[-.27,2.97,5.38],[.87,1.86,5.54],2.32,3.24,m,1,true],
    [gates[2],bank([7.89,.61,4.64]),[3.44,2.84,5.28],[6.04,2.13,3.03],2.35,3.39,v,-1],
    [bank([-9.76,-.43,9.68]),onDisk(-8.18,-.08,12.86,2.4,-2),[-9.91,-.26,10.12],[-9.35,.16,10.23],3.26,4.04,v,1],
    [bank([9.43,-.43,9.44]),onDisk(8.18,1.54,12.88,2.244,-1.02),[10.67,-.33,9.97],[9.77,1.67,10.29],3.43,4.19,p,-1],
    [left,onDisk(-8.18,-.09,12.86,2.4,.53),[-5.18,1.58,10.72],[-4.47,.58,13.21],3.35,4.18,c,-1],
    [right,database,[5.45,1.95,10.13],[4.34,.31,14.08],3.86,4.55,m,1,true]];
  draw(root,b=>{
    for(const [from,to,control,bend,t0,t1,col,hand,main] of wires){
      const start=from.center,end=to.center;
      const cross=Math.atan2(start[0]-end[0],end[2]-start[2]);
      const short=Math.abs(end[2]-start[2])<1.7;
      for(const i of lanes){
        const src=from.pin(i),dst=to.pin(i);
        const count=i?80:52;
        const pts=sequence(count+1,j=>{
          if(j===0)return src;
          if(j===count)return dst;
          const f=j/count,k=1-f;
          const q=d=>k**3*start[d]+3*k*k*f*control[d]+3*k*f*f*bend[d]+f**3*end[d];
          if(!i)return [q(0),q(1),q(2)];
          // The ribbon rolls across the flight, then flattens onto the
          // receiving face. Vary the phase to keep the loops slightly apart.
          const u=ease(0,1,f),flare=Math.sin(Math.PI*f)**2;
          const angle=(from.angle+(to.angle-from.angle)*u)*(1-flare)+cross*flare;
          const turn=hand*(tau*(f+(.33+.67*f*f)*(u-f))+.1*i*flare);
          const radius=i*(from.pitch+(to.pitch-from.pitch)*u+flare*(short?.018:.124));
          const offset=radius*Math.cos(turn);
          return [q(0)+offset*Math.cos(angle),q(1)+radius*Math.sin(turn),q(2)+offset*Math.sin(angle)];
        });
        const follow=main&&i===0;
        const delay=main?i*.032:(i+2)*.032;
        const tone=i===0?col:[c,p,v,m][(i+3)%4];
        path(pts,tone,t0+delay,t1-t0,{pen:b,follow,weight:i?.84:1.26,bright:i?.65:.99,
          draw:t0+delay,length:t1-t0,repeat:1.74,size:i?.035:.089});
        if(!gates.includes(from)){
          b.at(t0+delay-.16,.14);
          slit(b,src,tone);
        }
        b.at(t1+delay-.16,.14);
        if(to===top){
          const [x,y,z]=dst;
          b.link([x,y,z-.09],[x,y,z+.29],tone,.94);
        }else slit(b,dst,tone);
        light(src,tone,t0+delay,.19,.74);
        if(main)light(dst,tone,t1+delay,.16,.63);
      }
    }
    // Pass across the top diamond of Core Logic, over the connector
    // and up the near side of the database, following its cylindrical wall.
    path([top.center,[0,1.52,8.02],[1.38,1.52,9.4],[2.72,1.52,9.4],
      [3.24,1.52,9.92],[3.24,.61,10.04],[3.54,.36,10.04],right.center],m,3.24,.62,
      {pen:b,follow:true,weight:.91,bright:.82,draw:3.19,length:.63});
    const spiral=sequence(49,j=>{
      const u=j/48,theta=entryAngle-(entryAngle-.2)*u;
      return [8.18+2.244*Math.cos(theta),.57+1.17*u,12.88+2.244*Math.sin(theta)];
    });
    spiral[0]=database.center;
    path(spiral,m,4.55,.55,{pen:b,follow:true,weight:1,bright:.88,draw:4.5,length:.56});
  });
  yield;
  const specs=[
    ['Data Analysis',-8.18,7.03,p,3.12],['Core Logic',0,10.04,c,3.24],
    ['Balancer',8.18,7.03,v,3.39],['AI',-8.18,12.86,c,4.04],['Database',8.18,12.88,p,4.55]
  ];
  for(const [text,x,z,color,on] of specs){
    const g=part(root,x,-.58,z);
    const hot=signal(on,.72);
    light([x,1.4,z],color,on,1.93,.73);
    draw(g,b=>{
      if(text==='Data Analysis'){
        const ring=y=>[[-3.54,y,2.63],[0,y,-3.16],[3.54,y,2.63]];
        b.wall(ring(0),ring(1.23),glass);b.rim(ring(1.23),glass);
        for(let i=0;i<4;i++)b.loop(ring(i*.405),p,1.01);
        for(let i=0;i<5;i++)b.box((i-2)*.45,1.29,.49-i*.16,.28,.085,.63+i*.28,glass,p);
      }else if(text==='Core Logic'){
        for(let i=0;i<4;i++)b.box(0,.32+i*.5,0,6.66-i*.16,.44,6.18-i*.12,glass,i===3?c:v,.49);
        for(let i=-5;i<=5;i++)for(let s of [-1,1])b.box(3.26*s,.67,.47*i,.54,.55,.21,navy,c);
        for(const s of [-1,1])for(let j=0;j<7;j++){
          b.link([s*(2.53-j*.19),.98,3.05],[s*(2.5-j*.19),1.25,3.05],c,.71,.81);
        }
        for(let k=0;k<3;k++){
          const r=1.38-.39*k;
          b.loop([[0,2.09,-.64-r],[r,2.09,-.64],[0,2.09,-.64+r],[-r,2.09,-.64]],k===1?p:c,1.15);
        }
        // Short ticks echo the front hatch on the gateway at macro scale.
        b.at(3.19,.55,.61);
        for(const s of [-1,1])for(let i=0;i<16;i++){
          if(i%8===0)continue;
          const x=s*(1.62+i*.082);
          b.link([x,2.09,-2.33],[x,2.09,-2.33+(i%4?.13:.28)],c,.77,.67);
          b.link([x,2.09,2.38],[x,2.09,2.38-(i%4?.11:.19)],v,.77,.7);
        }
      }else if(text==='Balancer'){
        for(let i=0;i<2;i++)b.box(0,.46+i*.8,0,6.24,.75,4.79,glass,i?v:c,.82);
        for(const k of [-1,1]){
          const q=-.52+.38*k;
          b.line([[-1.67*k,1.66,q],[1.67*k,1.66,q],[1.04*k,1.66,q-.47*k]],k===1?c:p,1.31);
        }
      }else if(text==='Database'){
        for(let j=0;j<3;j++){
          b.drum(0,.37+j*.78,0,2.22,.71,glass,j===2?p:v);
          for(let k=0;k<4;k++)b.link([.27*k-.4,.33+j*.78,2.23],[.27*k-.27,.33+j*.78,2.23],m,1.25);
        }
        for(let k=0;k<16;k++){
          const phi=1.86+.047*k;
          if(k%5!==2)b.link([2.23*Math.cos(phi),.16,2.23*Math.sin(phi)],[2.23*Math.cos(phi),.57,2.23*Math.sin(phi)],c,.76,.8);
        }
        b.loop(ring(0,2.31,0,1.9),p,.9);
      }else{
        b.drum(0,.32,0,2.37,.61,glass,c);
        for(let j=0;j<7;j++){
          const u=j*tau/7;
          b.line(sequence(26,i=>{
            const r=1.02+i*.045,k=u+i*.052;
            return [r*Math.cos(k),.72+.54*Math.sin(i*.125),r*Math.sin(k)];
          }),j%2?v:c,1.17);
        }
        b.drum(0,1.065,0,1.06,.49,'#071424',v,38);
      }
    },hot,{start:on-.42,duration:.76,scatter:.41});
    if(text==='Core Logic')mark(g,{ru:'БИЗНЕС-ЛОГИКА',en:'BUSINESS LOGIC',color:c,
      x:3.016,y:2.075,z:0,width:5.15,yaw:Math.PI/2,enter:3.37,leave:5.05});
    if(text==='Balancer')mark(g,{ru:'БАЛАНСИРОВЩИКИ',en:'LOAD BALANCERS',color:v,
      x:.1,y:1.68,z:2.05,width:4.98,enter:4.62,leave:5.48});
    if(text==='Database')mark(g,{ru:'БАЗЫ ДАННЫХ',en:'DATABASES',color:p,
      x:0,y:2.371,z:0,width:4.25,radius:1.88,yaw:.06,enter:4.26,leave:5.28});

    yield;
  }
}
