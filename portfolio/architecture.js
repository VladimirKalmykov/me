// The network is drawn in two projections. Node coordinates, wire tangents
// and cable junctions change together on portrait screens. Times are seconds.
DesignAssets.define('architecture',(_images,preview)=>{
  'use strict';
  // Only propagation is accelerated. Each link retains its native outbound
  // and inbound transit times, and each fan-out its own dispatch stagger.
  const speed=3,lead=1.04;
  const pullStart=1.2,pullDuration=1.08,mapAt=1.99;
  // Reach the same frame of the network drawing on landing. The packet
  // clock then runs at its normal rate, just as it does before the pull.
  const advance=lead+mapAt-(pullStart+pullDuration);
  const routes=[
    // from, to, desktop handles, portrait handles, out, in, optional stagger
    ['user','bff', [102,35,-58,32], [80,-60,-45,2], .58,.59],
    ['bff','gate', [-24,-118,-65,86], [43,-1,-34,-26], .56,.48],
    ['gate','hub', [99,2,-93,0], [-61,13,50,-12], .55,.50],
    ['hub','info', [79,0,-98,12], [-69,12,7,-44], .63,.74],
    ['hub','media', [83,10,-71,-15], [-91,11,-56,-46], .64,.66,.08],
    ['hub','jobs', [148,1,-105,0], [65,15,-8,-62], .60,.62,.19],
    ['info','db', [69,9,-88,-12], [88,16,80,-47], .66,.88],
    ['media','store', [134,-65,-152,148], [89,14,55,-51], .89,.96],
    ['jobs','proxy', [76,-20,-77,12], [57,22,35,-51], .50,.37],
    ['proxy','agent', [44,-2,-81,21], [-91,6,41,-38], .54,.35],
    ['agent','cloud', [109,28,-103,-5], [65,-16,-30,-47], .55,.52],
    ['agent','gpu', [114,-10,-128,2], [-68,-22,37,-59], .56,.52,.09]
  ];
  // Traverse the tree in both directions. A reply cannot leave a junction
  // before the slowest of its branches has delivered its own result.
  const flow={user:{arrive:3.55}};
  for(const [from,to,,,outbound,inbound,delay=0] of routes){
    const send=flow[from].arrive+delay;
    flow[to]={send,arrive:send+outbound/speed,inbound:inbound/speed};
  }
  flow.cloud.back=flow.cloud.arrive+.49;
  flow.gpu.back=flow.gpu.arrive+.48;
  flow.db.back=flow.db.arrive+1.06; // four writes, spaced by .29 s
  flow.store.back=flow.store.arrive+.90;
  for(const [from,to] of routes.slice().reverse()){
    const node=flow[to],parent=flow[from];
    node.received=node.back+node.inbound;
    parent.back=Math.max(parent.back||0,node.received);
  }
  const firstReply=Math.min(flow.db.back,flow.store.back,flow.cloud.back,flow.gpu.back);
  const resultAt=flow.user.back;
  const duration=Math.round(1000*(lead-advance+resultAt+.58+.86)); // reveal the result, then let it read
  return DesignAssets.get('engineering')('architecture',duration,canvas=>{
    const c=canvas.getContext('2d');
    const {cos,sin,PI,hypot,min,max}=Math,TAU=PI*2;
    const sketch=DesignAssets.get('window-sketch')();
    const [rose,violet,cyan]=sketch.colors;
    const white='#e8f6ff',blue='#8279bd';
    const intro=canvas.closest('.layout')?.querySelector('.intro');
    let sheet,overview,lastHeading,closeZoom,pointSize;
    const clamp=x=>max(0,min(x,1));
    const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
    const ramp=(a,b)=>smooth((time-a)/(b-a));
    const alpha=(col,f)=>col+Math.round(255*clamp(f)).toString(16).padStart(2,'0');
    const lerp=(a,b,t)=>a+(b-a)*t;
    let time,portrait,scale,pen,labelSize,width,height,nodes,wires,birth,sequence,power;
    // Desktop x/y, phone x/y, relative size, construction time, label offset,
    // caption. Outgoing and returning packets share
    // the very same paths as the ink that traced the network at the start.
    const sites={
      user:[123,232,78,78,1,.05,134,'Браузер'],
      bff:[315,312,235,50,1,.27,65,'BFF'],
      gate:[370,124,327,85,1,.49,78,'Gateway'],
      hub:[523,236,214,149,1,.74,68,'Балансировщик'],
      info:[693,86,57,245,1,1.02,60,'Сервис данных'],
      media:[693,243,187,245,1,1.17,60,'Медиа'],
      jobs:[693,401,319,245,1,1.31,60,'Задачи'],
      db:[894,84,58,351,1,1.32,68,'База данных'],
      store:[1080,88,183,351,1,1.49,68,'S3'],
      proxy:[839,388,320,346,1,1.56,57,'Прокси'],
      agent:[957,309,193,470,1,1.81,85,'ИИ-агенты'],
      cloud:[1175,230,318,486,1,2.02,74,'Облачные GPU'],
      gpu:[1175,404,62,486,1,2.14,74,'Локальные GPU']
    };
    function plot(n,f){
      const points=[];
      for(let i=0;i<=n;i++)points.push(f(i/n));
      return points;
    }
    function wire([from,to,[x1,y1,x2,y2],[u1,v1,u2,v2]]){
      const {send,arrive,back,received}=flow[to];
      const a=nodes[from],b=nodes[to];
      const dx=width/(portrait?380:1280),dy=height/(portrait?570:510);
      const p=a.x+dx*(portrait?u1:x1),q=a.y+dy*(portrait?v1:y1);
      const r=b.x+dx*(portrait?u2:x2),s=b.y+dy*(portrait?v2:y2);
      const curve=plot(90,t=>{
        const h=1-t;
        return [a.x*h**3+3*p*t*h*h+3*r*t*t*h+b.x*t**3,
          a.y*h**3+3*q*t*h*h+3*s*t*t*h+b.y*t**3];
      });
      // Arc length rather than the Bezier parameter controls packet speed.
      let total=0;
      const distances=curve.map(([x,y],i)=>i?(total+=hypot(x-curve[i-1][0],y-curve[i-1][1])):0);
      let j=1;
      const center=plot(72,t=>{
        while(j<90&&distances[j]<total*t)j++;
        const u=(total*t-distances[j-1])/(distances[j]-distances[j-1]);
        return curve[j].map((x,i)=>lerp(curve[j-1][i],x,u));
      });
      // Keep the luminous head between ports instead of losing it behind a device.
      const radius={user:103,bff:32,gate:34,hub:44,proxy:26,agent:43,cloud:52,gpu:52};
      const inset=(key)=>Math.min(29,Math.round(72*scale*(radius[key]||37)/total));
      const startIndex=inset(from),endIndex=72-inset(to);
      const lanes=[-2,-1,0,1,2].map(k=>center.map(([x,y],i)=>{
        const [X,Y]=center[min(72,i+1)],[U,V]=center[max(0,i-1)];
        const angle=Math.atan2(Y-V,X-U);
        const d=k*(portrait?1.68:2.7)*min(1.5,labelSize/15)*(1+.48*cos(i*.114+k*.42));
        return [x-d*sin(angle),y+d*cos(angle)];
      }));
      return {startIndex,endIndex,lanes,send,arrive,back,received,start:a.start+.22};
    }
    function layout(w,h){
      width=w;height=h;portrait=w/h<1.55;
      const sx=w/(portrait?380:1280),sy=h/(portrait?570:510);
      scale=portrait?min(.58*sx,.57*sy):min(sx,sy*1.07);
      labelSize=portrait?max(10.6,min(17,12.4*sx,14*sy)):max(10.2,min(22,16*sx,18*sy));
      nodes={};
      for(const [id,[x,y,u,v,size,start,foot,title]] of Object.entries(sites)){
        nodes[id]={x:(portrait?u:x)*sx,y:(portrait?v:y)*sy,
          size:size*scale,start,foot,title,flow:flow[id]};
      }
      wires=routes.map(wire);
    }
    function light(x,y,r,color,intensity){
      if(intensity<=0)return;
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,alpha(color,intensity));
      g.addColorStop(.47,alpha(color,intensity*.38));
      g.addColorStop(1,alpha(color,0));
      c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
    }
    function dot(x,y,r,color){
      c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();
    }
    function spark(x,y,r,color){
      light(x,y,r*6,color,.52);
      dot(x,y,r*1.4,color);
      dot(x,y,r*.73,white);
    }
    function stroke(pts,color,weight=1,t=1,fill){
      if(t<=0)return;
      c.beginPath();
      c.moveTo(...pts[0]);
      const n=pts.length-1,end=min(t,1)*n,i=Math.floor(end);
      for(let j=1;j<=i;j++)c.lineTo(...pts[j]);
      let x,y;
      if(i<n){
        x=lerp(pts[i][0],pts[i+1][0],end-i);
        y=lerp(pts[i][1],pts[i+1][1],end-i);
        c.lineTo(x,y);
      }
      if(t>=1&&fill){c.fillStyle=fill;c.fill()}
      c.strokeStyle=color;
      c.lineWidth=weight*pen;
      c.stroke();
      if(i<n&&weight>=.85)dot(x,y,1.42*pen,white);
    }
    function path(points,color=violet,weight=1,fill){
      const t=(time-birth-.013*(sequence++%19))/.38;
      stroke(points,color,weight,t,fill);
    }
    const ellipse=(x,y,w,h,a=0,b=TAU)=>plot(48,t=>[x+w*cos(a+t*b),y+h*sin(a+t*b)]);
    const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]];
    const diamond=(x,y,r)=>[[x-r,y],[x,y-.43*r],[x+r,y],[x,y+.43*r],[x-r,y]];
    function glaze(top,bottom,a=-50,b=60){
      const g=c.createLinearGradient(-24,a,27,b);
      g.addColorStop(0,top);g.addColorStop(1,bottom);return g;
    }
    function substrate(y,r){
      light(0,y,r*1.6,cyan,(.09+.22*power)*ramp(birth,birth+.62));
      c.setLineDash([1,5*pen]);
      path(ellipse(0,y,r*1.12,r*.39),blue,.78);
      c.setLineDash([]);
      path(ellipse(0,y,r,r*.34),alpha(violet,.61),.85,'#17163973');
      path(ellipse(0,y,r,r*.34,.32+time*.32,1.72),cyan,1.15);
      if(time>birth+.68){
        const a=.32+time*.32;
        spark(cos(a)*r,y+sin(a)*r*.34,1.3+power,cyan);
      }
    }
    function slab(y,r,h,side='#241b4b'){
      const l=r*.43;
      path([[-r,y],[0,y+l],[r,y],[r,y+h],[0,y+h+l],[-r,y+h],[-r,y]],'#897dcc',1,glaze(side,'#0c0e24',y,y+h+l+8));
      path([[0,y+l],[r,y],[r,y+h],[0,y+h+l],[0,y+l]],blue,.85,side);
      path(diamond(0,y,r),violet,1.14,glaze('#4c367a','#151631',y-l,y+l));
      path([[-r,y],[0,y+l],[r,y]],cyan,.87);
    }
    // The opening silhouette has three independent pens. Their endpoints
    // meet on the same rounded frame used by the small browser on the map.
    const corner=(x,y,a)=>ellipse(x,y,8,8,a,PI/2);
    const outline=[
      [sketch.anchors[0],[103,69],...corner(95,69,0),sketch.anchors[2]],
      [sketch.anchors[1],[-103,-73],...corner(-95,-73,PI),[95,-81],...corner(95,-73,-PI/2),sketch.anchors[0]],
      [sketch.anchors[2],[-95,77],...corner(-95,69,PI/2),sketch.anchors[1]]
    ];
    function lengths(pts){
      const d=[0];
      for(let i=1;i<pts.length;i++)d.push(d[i-1]+hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
      return d;
    }
    const rules=outline.map(lengths);
    function engrave(index,p){
      const line=outline[index],dist=rules[index],col=sketch.colors[index];
      if(p>=1){stroke(line,col,1.48);return}
      const end=dist.at(-1)*p;
      let i=1;
      while(dist[i]<end)i++;
      const u=(end-dist[i-1])/(dist[i]-dist[i-1]);
      const [x,y]=line[i].map((v,k)=>lerp(line[i-1][k],v,u));
      const path=line.slice(0,i);
      path.push([x,y]);
      stroke(path,alpha(col,.1),5.8);
      stroke(path,col,1.45);
      stroke(path,alpha(white,.64),.52);
      sketch.tip(c,x,y,index,pen);
    }
    function screen(){
      const tilt=smooth(overview/.79);
      const click=ramp(3.14,3.44)-ramp(3.49,3.69),result=ramp(resultAt,resultAt+.58);
      const fill=ramp(-.29,.21);
      c.save();
      c.globalAlpha*=tilt;
      substrate(82,106);
      c.restore();
      c.save();
      c.transform(1,.155*tilt,0,1,0,2-11*tilt);
      // Tangents and radius marks recede as the drawing acquires depth.
      if(tilt<1){
        c.save();
        c.globalAlpha*=1-tilt;
        c.setLineDash([3*pen,4*pen]);
        for(const x of [-103,103])stroke([[x,-120],[x,100]],alpha(violet,.55),.78,ramp(-1,-.38));
        for(const y of [-81,-60,77])stroke([[-168,y],[168,y]],alpha(cyan,.45),.72,ramp(-1,-.38));
        c.setLineDash([]);
        for(const x of [-95,95])for(const y of [-73,69]){
          const show=ramp(-.75,-.36),s=x<0?-1:1;
          stroke(ellipse(x,y,8,8),alpha(rose,.36),.73,show);
          stroke([[x,y],[x+s*18,y]],alpha(white,.46),.75,show);
          dot(x+s*18,y,1.75*pen*show,rose);
        }
        c.restore();
      }
      if(fill){
        c.save();c.globalAlpha*=fill;
        if(tilt)stroke([[-99,-78],[-94,-84],[103,-84],[109,-79],[109,71],[102,76]],alpha(violet,tilt),1,1,alpha('#3f317e',tilt));
        c.beginPath();c.roundRect(-103,-81,206,158,8);
        c.fillStyle=glaze('#202245','#090f23',-86,81);c.fill();
        c.restore();
      }
      for(let i=0;i<3;i++){
        const u=clamp((time+lead)/(lead-.32+i*.05));
        engrave(i,lerp(u,smooth(u),.62));
      }
      function line(pts,color,weight,at,duration=.38,bg){
        stroke(pts,color,weight,ramp(at,at+duration),bg);
      }
      line([[-103,-60],[103,-60]],cyan,1.04,-.89,.61);
      for(let i=0;i<3;i++){
        const col=sketch.colors[i];
        line(ellipse(-91+i*9,-70,2.3,2.3),col,.92,-.83+i*.066,.23,alpha(col,.52));
      }
      line(rect(-49,-74,113,7),blue,.83,-.67);
      line([[-76,-59],[-76,77]],violet,.82,-.62);
      for(let i=0;i<4;i++)line(rect(-94,-47+i*22,10,10),i===0?rose:blue,1,-.51+i*.08,.28);
      line(rect(-64,-47,154,73),blue,1,-.55,.52,'#090f20');
      for(let i=0;i<2;i++)line([[-63,46+8*i],[-23-9*i,46+8*i]],violet,1,-.27+i*.06);
      line(rect(-5+click,37+click,95-2*click,28-2*click),cyan,1,-.29,.42,click?white:cyan);
      if(time>-.04){
        c.save();
        c.fillStyle='#0c1226';c.font='460 14px Geologica,sans-serif';c.textAlign='center';
        c.globalAlpha*=ramp(.13,.32);
        c.fillText(result>.45?'Готово':time<3.5?'Создать':'В работе',42,56);
        c.restore();
        c.save();
        c.translate(13,-10);
        for(let k=0;k<15;k++){
          const u=k/14;
          const curve=plot(72,p=>{
            const x=p*2-1,phase=x*4.5+u*3.6+time*.85;
            const h=cos(x*PI*.5);
            const a=p*TAU,b=u*TAU+time*.72;
            const rx=(40+15*cos(3*a+b))*cos(a),ry=(24+7*cos(3*a+b))*sin(a);
            const y=h*(sin(phase)*10+cos(2*phase)*2)+(u-.5)*7;
            return [lerp(x*70,rx,result),lerp(y,ry,result)];
          });
          const col=k<5?cyan:k<10?violet:rose;
          const p=ramp(-.04+k*.015,.45+k*.015);
          stroke(curve,alpha(col,.54+power*.27+result*.18),.88,p);
          if(p>0&&p<1&&k%5===0)sketch.tip(c,...curve[Math.floor(72*p)],2-k/5,.72*pen);
        }
        c.restore();
        const x=25+42*(1-ramp(2.61,3.36))+12*ramp(3.78,4.32);
        const y=46-64*(1-ramp(2.61,3.36))+14*ramp(3.78,4.32);
        if(time>2.6){
          c.save();c.translate(x,y);c.scale(1-click*.15,1-click*.15);
          stroke([[0,0],[6,22],[10,16],[16,24],[20,21],[14,13],[22,12],[0,0]],'#101233',1.55,1,white);
          c.restore();
        }
        if(click>0)stroke(ellipse(x,y,24*click,24*click),rose,1.25);
      }
      c.restore();
    }

    function facade(){
      substrate(35,59);
      slab(8,45,12);
      for(let k=0;k<3;k++){
        const d=k*13-13;
        c.save();c.transform(1,.38,0,1,d,-d*.48-18);
        path(rect(-27,-30,54,56),sketch.colors[k],1.25,glaze('#473065','#0b1024',-20,28));
        path([[-27,-17],[27,-17]],blue,.95);
        path([[-18,-23],[-7,-23]],cyan,1.45);
        path([[-8,-6],[-15,1],[-8,9]],cyan,1.6);
        path([[8,-6],[15,1],[8,9]],cyan,1.6);
        path([[3,-10],[-3,13]],violet,1.1);
        c.restore();
      }
    }
    function gate(){
      substrate(40,59);
      slab(28,50,8);
      for(let k=2;k>=0;k--){
        c.save(); c.transform(.72,-.38,0,1,(k-1)*15,(k-1)*6-9);
        const arc=ellipse(0,-18,32,31,PI,PI);
        path([[-32,42],...arc,[32,42]],violet,1.2,'#302158ce');
        path([[-25,42],...ellipse(0,-18,25,24,PI,PI),[25,42]],cyan,1.45,'#100e28b2');
        for(let i=0;i<4;i++)path([[-22,31-i*14],[22,31-i*14]],alpha(cyan,.22+.55*power),.8);
        c.restore();
      }
      if(power)light(0,-7,55,cyan,power*.55);
    }
    function hub(){
      substrate(32,66);
      slab(16,51,10);
      for(const r of [40,29,18]){
        path(ellipse(0,-4,r,r*.43),violet,1.1,'#201b41');
        path(ellipse(0,-4,r,r*.43,time*1.4+r*.25,1.7),cyan,1.7);
      }
      path([[0,-6],[0,-40]],cyan,1.4);
      for(let i=0;i<3;i++){
        const a=time*.53+i*TAU/3;
        const x=cos(a)*37,y=sin(a)*17-39;
        path([[0,-40],[x,y]],violet,1.56);
        path(ellipse(x,y,6,6),sketch.colors[i],1.15,'#603675');
        if(time>birth+.68)dot(x,y,2.5,white);
      }
      path(ellipse(0,-40,9,9),cyan,1,'#325788');
      if(power)light(0,-40,43,cyan,power*.75);
    }
    function rack(id){
      const trim=id==='info'?rose:id==='media'?cyan:violet;
      substrate(26,51);
      for(let k=0;k<3;k++){
        const y=6-k*19;
        slab(y,40,14);
        for(let i=0;i<6;i++)path([[8+5*i,y+17-2.15*i],[8+5*i,y+23-2.15*i]],'#9274bf',.8);
        path([[-34,y+9],[-17,y+16.3]],trim,1.77);
        if(time>birth+.72)dot(-8,y+20,2.3,cos(time*5+k)>.35?rose:cyan);
      }
      path(diamond(0,-32,23),cyan,1.2);
      path(diamond(0,-32,12),rose,1);
      if(power)light(0,-19,50,cyan,.47*power);
    }
    function database(){
      substrate(32,62);
      for(let k=0;k<3;k++){
        const y=6-23*k;
        path([[-43,y],[-43,y+16],...ellipse(0,y+16,43,15,PI,-PI),[43,y],[-43,y]],violet,1.08,glaze('#48326b','#0e0d24',y,y+31));
        path(ellipse(0,y,43,15),violet,1.12,glaze('#584584','#252456',y-12,y+12));
        path(ellipse(0,y,43,15,.31,2.5),sketch.colors[k],1.14);
      }
      path(ellipse(0,-40,28,9),cyan,1.1);
      c.save();c.transform(1,-.13,0,1,4,-9);
      path(rect(-13,0,72,43),violet,1.14,'#12112e');
      for(const x of [3,27])path([[x,0],[x,43]],blue,.78);
      for(let i=0;i<4;i++){
        path([[-13,i*10],[59,i*10]],blue,.79);
        const written=flow.db.arrive+i*.29,hot=time>=written;
        path([[-8,i*10+5],[-4,i*10+5]],hot?cyan:blue,2);
        path([[8,i*10+5],[18-i%2*4,i*10+5]],violet,1.5);
        path([[32,i*10+5],[42+(hot?11:0),i*10+5]],hot?cyan:blue,1.7);
        if(hot)light(40,i*10+5,18,cyan,.47*(1-ramp(written+.2,written+.6)));
      }
      c.restore();
    }
    function objects(){
      substrate(33,61);
      slab(13,49,14);
      for(let i=0;i<3;i++){
        const x=23*(i-1),y=-16-(i===1?18:0)-power*(4+5*sin(time*7+i));
        c.save();c.translate(x,y);slab(0,18,20);c.restore();
        path([[x-9,y],[x,y+4],[x+9,y]],cyan,.95);
        if(power)light(x,y,25,cyan,power*.4);
      }
      path([[0,44],[0,24],[-51,1],[-51,-34],[0,-56],[51,-34],[51,1],[0,24]],violet,1.05);
      path([[-51,-34],[0,-12],[51,-34]],cyan,1.05);
      path([[0,-12],[0,24]],violet,.82);
    }
    function relay(){
      substrate(28,44);
      slab(9,35,13);
      for(let i=0;i<2;i++){
        const s=i?1:-1,d=(2+4*power)*s;
        c.save();c.translate(d,-22);c.scale(s,s);
        path([[-21,-8],[22,-8],[12,-18],[22,-8],[12,2]],i?cyan:violet,2.6);
        c.restore();
      }
    }
    function brain(){
      substrate(47,65);
      c.save();c.translate(0,-15);
      const r=49+4*power;
      light(0,0,r*1.5,cyan,.3*ramp(birth,birth+.55));
      // The agent core is a rotating loom of projected, tilted meridians.
      for(let k=0;k<23;k++){
        const phase=k/23*TAU+time*.64;
        const points=plot(60,u=>{
          const a=u*TAU,b=phase+.86*sin(a*2+time*.65);
          const x=r*cos(a)*cos(b),y=r*sin(a)*.89,z=r*cos(a)*sin(b);
          return [.89*x-.45*y+.23*z,.45*x+.89*y+.28*z];
        });
        path(points,alpha(sketch.colors[k%3],.53+.24*sin(phase)),.79);
        if(time>birth+.66&&k%6===0)spark(...points[Math.floor((time*.36+k*.31)%1*60)],1.77+power,white);
      }
      for(let i=0;i<3;i++){
        c.save();c.rotate(i*PI/3+.21);
        path(ellipse(0,0,69,21),alpha(violet,.63),.85);
        const a=time*1.12+2*i;
        if(time>birth+.68)spark(cos(a)*69,sin(a)*21,2.36,i?cyan:rose);
        c.restore();
      }
      c.restore();
    }
    function gpu(id){
      const spin=flow[id].arrive-.24;
      substrate(33,76);
      for(let i=1;i>=0;i--){
        c.save();c.transform(1,-.17,0,1,-i*8+4,-i*32+9);
        path([[-55,-25],[-63,-32],[48,-32],[55,-25],[55,23],[-55,23],[-55,-25]],violet,1,'#362959');
        for(let j=0;j<14;j++)path([[-50+7*j,-31],[-44+7*j,-25]],blue,.9);
        path(rect(-55,-25,110,48),violet,1.13,glaze('#422e65','#0e0e29',-25,27));
        path([[-40,26],[26,26]],rose,1.6);
        for(const x of [-28,28]){
          path(ellipse(x,-1,20,20),cyan,1);
          path(ellipse(x,-1,16,16),blue,.9);
          for(let j=0;j<8;j++){
            const a=TAU*j/8+time*1.1+9*ramp(spin,spin+.94);
            path(plot(8,t=>[x+(5+11*t)*cos(a+t*.69),-1+(5+11*t)*sin(a+t*.69)]),power>.4?white:violet,1.3);
          }
          path(ellipse(x,-1,4,4),cyan,.9,'#265078');
          if(power)light(x,-1,28,cyan,power*.53);
        }
        c.restore();
      }
    }
    const renderers={user:screen,bff:facade,gate,hub,info:rack,media:rack,jobs:rack,db:database,store:objects,proxy:relay,agent:brain,cloud:gpu,gpu};
    function activity({flow:node}){
      const {arrive,back}=node;
      const pulse=(a,b)=>ramp(a-.16,a+.02)*(1-ramp(b,b+.22));
      if(node===flow.user)return pulse(3.28,3.95)+pulse(back,back+1.55);
      if(node===flow.agent||node===flow.gpu||node===flow.cloud||node===flow.db||node===flow.store){
        return pulse(arrive,back);
      }
      return max(pulse(arrive,arrive+(node===flow.hub ? .19 : .07)),pulse(back,back+.08));
    }
    function device(id,magnification){
      const site=nodes[id];
      birth=site.start;
      if(id!=='user'&&time<=birth)return;
      c.save();
      if(id!=='user')c.globalAlpha*=ramp(.3,.72);
      sequence=0;
      power=activity(site);
      const rise=id==='user'?1:ramp(birth,birth+.65);
      c.translate(site.x,site.y+(1-rise)*22*site.size);
      c.scale(site.size,site.size);
      pen=min(2,.6+.4/site.size)/magnification;
      if(id==='user'){
        pen=lerp(pointSize/site.size/magnification,pen,overview);
      }
      if(power>0){
        const r=id==='user'?106:id==='gpu'||id==='cloud'?76:id==='agent'?66:53;
        const color=time<firstReply?rose:cyan;
        const y=id==='user'?82:id==='agent'?47:32;
        stroke(ellipse(0,y,r,r*.34),alpha(color,.85*power),1.4);
        stroke(ellipse(0,y,r*1.12,r*.38,time*3.2,2.3),alpha(color,.92*power),1.7);
        light(0,y,r,color,.23*power);
      }
      renderers[id](id);
      c.restore();
    }
    function caption(site){
      const appear=ramp(site.start+.46,site.start+.78)*smooth((overview-.5)*2);
      if(appear<=0)return;
      const hot=activity(site);
      const x=site.x,y=site.y+site.foot*site.size+labelSize*.46;
      c.save();
      c.globalAlpha*=appear;
      c.font=(hot>.38?'440 ':'330 ')+labelSize+'px Geologica, sans-serif';
      c.textAlign='center';c.textBaseline='middle';
      c.lineWidth=labelSize*.39;c.strokeStyle='#080e1af2';
      c.strokeText(site.title,x,y);
      c.fillStyle=hot>.38?(time<firstReply?rose:cyan):'#dadbf0';
      c.fillText(site.title,x,y);
      c.restore();
    }
    function link({startIndex,endIndex,lanes,start,send,arrive,back,received}){
      if(time<start)return;
      const t=(time-start)/.62;
      for(let i=0;i<5;i++){
        const col=i===0?rose:i===4?cyan:violet;
        stroke(lanes[i],alpha(col,i===2?.88:.39),i===2?1.14:.7,t-i*.042);
      }
      if(t<1)return;
      function packet(at,to,reverse){
        const u=(time-at)/(to-at);
        if(u<0||u>1)return;
        const color=reverse?cyan:rose;
        const lane=lanes[2];
        const index=reverse?72-lerp(endIndex,startIndex,u):lerp(startIndex,endIndex,u);
        const intensity=Math.sin(PI*u)**.44;
        const band=alpha(color,intensity*.7);
        for(const n of [0,2,4])stroke(lanes[n],band,n===2?1.95:.92);
        const i=min(71,Math.floor(index)),k=reverse?72-i:i,d=reverse?-1:1;
        const [x,y]=lane[k].map((val,j)=>lerp(val,lane[k+d][j],index-i));
        const tail=[[x,y]];
        for(let j=0;j<17&&j<=i;j++)tail.push(lane[k-j*d]);
        const last=tail.at(-1);
        const glow=c.createLinearGradient(x,y,...last);
        glow.addColorStop(0,color);glow.addColorStop(1,color+'00');
        stroke(tail,glow,2.75);
        spark(x,y,(3.4+1.1*intensity)*pen,color);
        stroke(ellipse(x,y,(7+u*4)*pen,(7+u*4)*pen),band,1.1);
        for(const l of [0,4])if(i>5)dot(...lanes[l][k-5*d],1.5*pen,color);
      }
      packet(send,arrive,false);packet(back,received,true);
    }
    function grid(){
      const t=smooth(overview);
      if(!t)return;
      c.save();
      c.translate(width*.48,height*.54);
      const r=hypot(width,height)*.55;
      const g=c.createRadialGradient(0,0,0,0,0,r);
      g.addColorStop(0,alpha(violet,.22));g.addColorStop(1,alpha(cyan,0));
      const gap=max(17,32*scale);
      c.strokeStyle=g;c.lineWidth=.72;
      c.beginPath();
      for(const dir of [-1,1]){
        for(let i=-24;i<=24;i++){
          const l=width*.62*clamp(t*1.24-Math.abs(i)/25);
          c.moveTo(-l,i*gap-dir*l*.43);c.lineTo(l,i*gap+dir*l*.43);
        }
      }
      c.stroke();
      c.restore();
      // Lose the construction lines at the page edge, keep all device ink crisp.
      c.save();
      c.globalCompositeOperation='destination-in';
      for(const [x,y] of [[width,0],[0,height]]){
        const edge=c.createLinearGradient(0,0,x,y);
        edge.addColorStop(0,'#0000');edge.addColorStop(.18,'#000');
        edge.addColorStop(.82,'#000');edge.addColorStop(1,'#0000');
        c.fillStyle=edge;c.fillRect(0,0,width,height);
      }
      c.restore();
    }
    // Gather the existing conductors into a five-strand bundle and carry
    // their light back towards the editor at the start of the next drawing.
    function gather(progress){
      pen=min(1.25,max(.78,scale));
      for(const [i,wire] of wires.entries()){
        const built=clamp((time-wire.start)/.62);
        if(!built)continue;
        const bend=smooth(progress*1.2-i*.012);
        const end=lerp(.98,.16,smooth(progress));
        const path=wire.lanes[2].map(([x,y],k)=>{
          const u=k/72;
          const v=lerp(.13,end,u);
          const h=portrait?.19:.32;
          return [lerp(x,width*v,bend),lerp(y,height*(h+.24*u+.08*sin(u*TAU+i%5*.51)),bend)];
        });
        stroke(path,alpha(i%2?violet:cyan,.72*bend),1.22,built);
        if(built===1&&progress<.83&&bend>0)spark(...path[Math.round(72*(1-bend))],2*pen*smooth(bend*6),cyan);
      }
    }
    return (seconds,w,h,dpr,still,departure)=>{
      const u=clamp((seconds-pullStart)/pullDuration);
      // A shallow takeoff with a steeper final sweep, no braking at the map.
      overview=.68*u**3+.32*u**10;
      time=seconds-lead+advance*smooth(u);
      if(w!==width||h!==sheet){
        sheet=h;
        closeZoom=sketch.zoom(h);
        pointSize=max(.83,min(1.5,h/590,document.documentElement.clientWidth/820));
        const margin=intro?intro.offsetHeight+parseFloat(getComputedStyle(intro.parentNode).rowGap):0;
        layout(w,max(1,h-margin));
      }
      // Let the top row clear the title before bringing the copy in.
      const heading=ramp(mapAt,mapAt+.32);
      if(intro&&heading!==lastHeading){
        intro.style.setProperty('--overview',heading);
        lastHeading=heading;
      }
      c.setTransform(dpr,0,0,dpr,0,0);
      c.clearRect(0,0,w,h);
      c.lineCap=c.lineJoin='round';
      pen=min(1.32,max(.82,scale));
      if(time>-.98)light(w*.5,h*.5,h*.65,violet,.071*ramp(-.98,.25));
      c.save();
      c.translate(0,h-height);
      grid();
      c.restore();
      // Anchor the lens to the very same window at both scales. Move
      // its centre into place as the drawing plane opens around it.
      const origin=nodes.user;
      const magnification=(closeZoom/origin.size)**(1-overview);
      c.save();
      c.translate(lerp(w*.5,origin.x,overview),lerp(h*.5,h-height+origin.y,overview));
      c.scale(magnification,magnification);
      c.translate(-origin.x,-origin.y);
      c.globalAlpha=1-smooth(departure*1.5);
      pen/=magnification;
      if(time>.29)wires.forEach(link);
      for(const id in nodes)device(id,magnification);
      if(overview>.5)for(const id in nodes)caption(nodes[id]);
      c.restore();
      if(departure>0){
        c.save();
        c.translate(0,h-height);
        gather(departure);
        c.restore();
      }
    };
  },preview&&[.42,1.22,2.6,5.96,8.22]);
});
