// Guest display in the tablet's own 508 x 317.5 coordinate system.
// The screen and the object above it both follow the kiosk scene clock.
DesignAssets.define('guestDisplay',c=>{
  'use strict';
  const {sin,cos,PI,min,max}=Math;
  const mint='#75f5dc',paper='#eefbf8',gold='#ffce81',navy='#092235';
  const ease=x=>{const v=min(1,max(0,x));return v*v*(3-2*v)};
  function grad(x,y,X,Y,...colors){
    const g=c.createLinearGradient(x,y,X,Y);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function paint(fill,line,w){
    if(fill){c.fillStyle=fill;c.fill()}
    if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke()}
  }
  function oval(x,y,rx,ry,fill,line,w=1.5){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,PI*2);paint(fill,line,w);
  }
  function rect(x,y,width,height,r,fill,line,w=1.5){
    c.beginPath();c.roundRect(x,y,width,height,r);paint(fill,line,w);
  }
  function path(d,fill,line,w=1.5){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke(p)}
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    oval(x,y,r,r,g);
  }
  function tap(x,y,t){
    const u=ease(t/.32);
    if(u===0||u===1)return;
    c.save();c.globalAlpha*=1-u;
    oval(x,y,10+u*38,10+u*38,'#dffbf640',paper,2.7);
    oval(x,y,8,8,paper,navy,1);c.restore();
  }
  function leaf(x,y,a,k){
    c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);
    path('M0 0 Q-37 -21 4 -64 Q28 -33 0 0',grad(-16,-16,17,-46,'#1b7167','#6dc6a1','#c0e8ae'));
    path('M0 0 Q-3 -31 2 -54',null,'#075c5c9c',1.7);c.restore();
  }
  function card(index,x,angle,depth){
    c.save();c.translate(x,-depth*10);c.rotate(angle);
    c.scale(1+depth*.13,1+depth*.13);
    rect(-64,-74,134,159,12,'#00122160');
    rect(-66,-78,132,156,12,
      grad(-66,-60,56,78,...[['#fef3db','#e6b59b'],['#c8f6e8','#75b9bf'],['#ffe6d9','#dc98a4']][index]),paper,2);
    oval(0,47,48,7,'#6d454829');
    if(index===0){
      leaf(8,35,.56,1.4);leaf(-9,37,-.82,1.07);
      rect(-26,-29,52,73,10,grad(-26,0,26,0,'#8a4921','#f6ae51','#b65f30','#653322'));
      rect(-16,-48,32,20,3,grad(-16,0,16,0,'#9e6e3c','#ffedc5','#8f572a'));
      rect(-8,-62,16,17,7,'#614034');
      rect(-26,-12,52,39,1,'#fff2d9');leaf(0,18,.2,.37);
    }else if(index===1){
      for(let j=0;j<9;j++){
        c.save();c.rotate(j*PI*2/9);
        path('M0 0 Q-32 -22 0 -58 Q29 -26 0 0',grad(0,-58,0,0,'#fffdf4','#ffdfcf','#ed9d7d'),'#fffbee',1);
        c.restore();
      }
      oval(0,0,15,15,'#dc9250','#fff4bd',4);
    }else{
      leaf(-27,33,-.4,1.28);leaf(-24,27,.2,1.03);
      for(let i=0;i<3;i++){
        const w=40-7*i,y=30-26*i;
        oval(4+i*4,y,w,15,grad(0,y-14,0,y+16,'#adb5b8','#596675','#182938'));
        oval(i*4-6,y-7,w*.52,3,'#ffffff56');
      }
    }
    c.restore();
  }
  function catalog(t){
    // The foreground page rolls aside and the next page comes to the front.
    const turn=ease((t-.34)/.5);
    const cards=[-1,0,1,2].map(n=>({n,x:n-turn,z:max(0,1-Math.abs(n-turn))}));
    for(const {n,x,z} of cards.sort((a,b)=>a.z-b.z)){
      c.save();c.globalAlpha*=min(1,2-Math.abs(x));
      card((n+3)%3,x*127,x*.195,z);
      c.restore();
    }
    tap(139-163*turn,21,t-.3);
  }
  function master(t){
    const press=sin(PI*ease((t-.13)/.17));
    const ring=ease((t-.21)/.49);
    oval(0,75,133,16,'#031525aa');
    rect(-118,51,236,25,11,grad(0,51,0,76,'#bbc9c9','#24394e','#0b1726','#65838e'),paper,1);
    rect(-107,46,214,10,4,grad(-97,0,97,0,'#ab6329','#ffeaa9','#985632','#ffcf80'));
    c.save();c.rotate(.053*sin(35*t)*sin(PI*ring));
    const metal=grad(-85,0,92,0,'#ab5c29','#ffba56','#fff2bc','#efb563','#97542e','#ffd078');
    rect(-6,-69+press*15,12,29,3,metal);
    rect(-24,-77+press*15,48,14,7,metal,'#fff1c7');
    const dome='M-96 38 C-94 -84 94 -84 96 38 Z';
    path(dome,metal,'#ffdc97',2);
    path(dome,grad(0,-52,0,46,'#fffbedc4','#ffc24800','#7b300b69'));
    path('M-67 2 Q-52 -32 -14 -38',null,'#fffbe1a0',6);
    rect(-106,29,212,14,7,metal,'#ffdf9d');
    c.restore();
    c.save();c.globalAlpha*=sin(PI*ring);
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);c.translate(19*ring,0);
      path('M96 -55 Q118 -40 119 -17 M108 -77 Q141 -55 143 -18',null,gold,5);
      c.restore();
    }
    c.restore();tap(3,-68+press*15,t-.16);
  }
  function tea(t){
    const china=grad(-89,-12,93,0,'#82b6bd','#e6fcf7','#ffffff','#bfd6dd','#688ca3');
    oval(0,72,144,19,'#051a2cb8');
    oval(0,59,137,23,china,'#f7fff9',2);
    oval(0,58,105,14,'#bed8db','#f5e4b4',2);
    oval(0,57,71,11,'#25485d86');
    path('M74 -12 C152 -43 134 40 61 37',null,'#9bbcc3',17);
    path('M74 -15 C150 -42 132 35 61 34',null,'#f4fffa',10);
    path('M-93 -21 Q-89 64 0 63 Q89 64 93 -21Z',china,paper,2);
    oval(0,-20,93,22,'#fffbeb',gold,2);
    oval(0,-17,84,16,grad(0,-34,0,-1,'#72371b','#bd5b18','#ffa438'));
    oval(-17,-18,43,8,null,'#ffda8c8c',1.8);
    leaf(-81,54,-1.38,.97);leaf(-80,54,-.78,.8);
    for(let i=-1;i<=1;i++){
      const x=i*29,wave=sin(t*7+i*1.7)*18;
      c.save();c.translate(x,-32+sin(t*5+i)*4);
      path('M0 0 C'+(wave-12)+' -26 '+(wave+16)+' -33 0 -73',null,grad(0,0,0,-73,'#f8fffa55','#fffce8','#fffce800'),4);
      c.restore();
    }
    tap(68,29,t-.2);
  }
  function video(t){
    const play=ease((t-.18)/.15);
    c.save();
    rect(-155,-88,310,174,14,grad(0,-88,0,79,'#265288','#ffad92','#ffdb97','#386079'),paper,2);
    c.clip();
    oval(78-18*t,-32,31,31,'#fff7b6');
    for(let i=0;i<3;i++){
      c.save();c.translate(-t*(21+i*27),i*22);
      path('M-160 44 L-160 -19 L-127 -9 L-85 -48 L-43 -20 L-11 -30 L42 5 L94 2 L142 -21 L205 8 L250 -14 V94 H-160 Z',
        ['#616397','#214b64','#092d44'][i]);c.restore();
    }
    rect(-135,64,270,4,2,'#ffffff66');rect(-135,64,8+238*t,4,2,mint);
    oval(-127+238*t,66,6,6,paper);
    c.translate(0,-6);oval(0,0,44,44,'#061c30aa',paper,2);
    c.save();c.globalAlpha*=1-play;path('M-11 -23 L24 0 L-11 23 Z',paper);c.restore();
    c.globalAlpha*=play;for(const x of [-14,5])rect(x,-19,9,38,3,paper);
    c.restore();tap(6,0,t-.14);
  }
  function music(t){
    for(let i=-29;i<=29;i++){
      const h=4+(11+31*sin(i*.24+t*7)**2)*(.63+.37*sin(t*22-i*1.3));
      rect(i*7.6-1.8,32-h,3.6,2*h,2,Math.abs(i)>16?mint:'#65c2eb');
    }
    tap(163,37,t-.035);
  }
  const pages=[
    [2.1,'Каталог',catalog,'#187372'],
    [3.22,'Вызвать мастера',master,'#66432d'],
    [4.05,'Заказать чай',tea,'#1b645a'],
    [4.88,'Посмотреть видео',video,'#393e75'],
    [5.73,'Послушать музыку',music,'#19507a']
  ];
  return seconds=>{
    c.save();
    c.beginPath();c.roundRect(-254,-158.75,508,317.5,12);c.clip();
    c.fillStyle='#071c2b';c.fillRect(-254,-159,508,318);
    let current=0;
    for(let i=1;i<pages.length;i++)current+=ease((seconds-pages[i][0])/.145);
    for(let i=Math.floor(current);i<=Math.ceil(current);i++){
      const [start,title,illustrate,color]=pages[i],x=(i-current)*508;
      c.save();c.translate(x,0);
      c.beginPath();c.rect(-254,-159,508,318);c.clip();
      glow(0,-42,302,color);
      c.save();c.translate(0,-39);illustrate(seconds-start);c.restore();
      c.fillStyle=paper;c.textAlign='center';c.textBaseline='middle';
      c.font='380 43px Geologica,sans-serif';
      c.fillText(title,0,i===4?96:91,466);
      c.restore();
    }
    for(let i=0;i<pages.length;i++)oval(22*(i-2),134,3,3,'#a6e7ee66');
    rect((current-2)*22-8,131,16,6,3,mint);
    c.restore();
  };
});
