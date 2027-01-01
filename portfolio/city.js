// A suspended exchange inside an open manifold. All strokes are authored
// in the service plane's coordinates. Nothing is extruded during playback.
const tau=2*Math.PI,{cos,sin}=Math;
const ink='#0b2031';
function arc(n,f){return Array.from({length:n+1},(_,i)=>f(i/n))}
function circle(r,y,from=0,len=1,z=5){
  return arc(Math.ceil(112*len),u=>[r*cos(tau*(from+len*u)),y,z+r*sin(tau*(from+len*u))]);
}
export function* buildTower({root,draw,colors,path,ring}){
  const [c,p,v,m]=colors;
  draw(root,b=>{
    // Chassis and three gapped mounting rings. Short sections are hatched.
    b.box(0,-.94,5.56,25,.39,20.5,ink,c,1.3);
    for(const k of [-1,1])for(let j=0;j<13;j++){
      const x=k*(4.1+.46*j);
      b.link([x,-.73,14.14],[x+.34,-.73,14.86],c,.7,.6);
    }
    b.at(4.94,1.52,.35);
    for(const [y,r,col] of [[-2,15.44,m],[-3.74,14.9,c],[-11.8,11.21,v]]){
      b.drum(0,y,5,r,.48,ink,col,72);
      b.ticks(ring(0,y+.29,5,r-.56,140),c,.87,.78);
      for(let j=0;j<3;j++)b.line(circle(r+.22,y,j/3+.04,.186),m,1.33,.87);
    }
    for(let i=0;i<24;i++){
      const a=tau*i/24;
      if(i%6<3)b.link([13.54*cos(a),-4,5+13.54*sin(a)],[9.86*cos(a),-11.5,5+9.86*sin(a)],i%3?c:v,.84,.64);
    }
  },undefined,{start:4.74,duration:1.31,cover:5.23});
  yield;
  draw(root,b=>{
    // Signal comb from the carrier down to the lower resonator.
    for(let i=0;i<3;i++)for(let k=-1;k<=1;k++){
      const theta=tau*(i/3+.06)+.044*k;
      const strand=arc(40,u=>{
        const a=theta+u*1.45,r=8.37-3.41*sin(u*Math.PI);
        return [r*cos(a),-12.16-u*12.2,5+r*sin(a)];
      });
      path(strand,k?c:m,6.03+i*.16+k*.08,1.17,{pen:b,repeat:2.06,bright:k?.55:1,weight:.94,size:.29});
    }
  });
}

export function* buildCity({root,draw,colors,path,ring,light}){
  const [c,p,v,m]=colors;
  // Split orbital indexing plate, not a solid plinth.
  draw(root,b=>{
    for(const [r,y,col] of [[9,-24,m],[15,-25,c],[26,-26,v],[35,-26.9,c],[42,-27.9,m]]){
      for(let i=0;i<3;i++){
        b.at(5.42+i*.23+r*.018,1.19);
        b.line(circle(r,y,i/3,.293),col,.95,.86);
        b.line(circle(r-.56,y-.63,i/3+.038,.226),c,.7,.54);
      }
      b.ticks(circle(r+1,y),c,.69,.58);
    }
    b.at(6.01,1.69,.65);
    for(let i=0;i<116;i++){
      const a=tau*i/116;
      if(i%29<6)continue;
      const r=i%4?39.8:38.42;
      b.link([r*cos(a),-27,5+r*sin(a)],[41.58*cos(a),-27,5+41.58*sin(a)],i%4?c:m,.71,.68);
    }
    for(let j=0;j<12;j++){
      const a=j*tau/12;
      b.link([18*cos(a),-26,5+18*sin(a)],[48*cos(a),-26,5+48*sin(a)],c,.72,.38);
    }
  });
  yield;
  // Offset leaves of the optical backplane. Each is one continuous ribbon
  // whose tangent and normal twist in space between the terminals.
  function sheet(u,k,i){
    const sign=i?-1:1,a=u*Math.PI;
    const x=sign*(-38+75*u-5*sin(2*a)+k*(1.2*sin(a)+.28));
    const y=-22+(i?40:53)*sin(a)**1.48+sign*7*sin(2*a)+k*1.25*cos(a+.17);
    const z=6-22*sin(a)+sign*11*cos(a)+k*(1.34*sin(2*a)-.59);
    return [x,y,z];
  }
  for(let i=0;i<2;i++){
    const begin=5.5+.39*i;
    draw(root,b=>{
      for(let j=-3;j<=3;j++){
        const col=j===-3?m:j===3?p:i?v:c;
        const pts=arc(92,u=>sheet(u,j,i));
        const start=begin+.067*(j+3);
        path(pts,col,start,1.93,{pen:b,repeat:3.26,bright:Math.abs(j)===3?.97:.53,weight:j===-3?1.18:.84,size:j===-3?.47:.2});
      }
      b.at(begin+.64,1.79,.84);
      for(let n=1;n<64;n++){
        if(n%16>6)continue;
        const u=n/64;
        b.link(sheet(u,-3,i),sheet(u+.009,n%4===0?3:-1,i),i?v:c,.78,.69);
      }
    });
    yield;
  }
  // Four individual relay cages. The negative space between their rings
  // keeps the central receiver visible in a small portrait projection.
  const anchors=[[-30,1,-11,6.37,1], [28,5,-8,6.09,0,true],[-23,16,-15,6.81,0],[25,16,-13,6.86,2]];
  for(const [x,z,y,at,j,main] of anchors){
    const r=z>10?4.8:6.1;
    draw(root,b=>{
      const col=colors[j];
      for(const k of [0,1,2]){
        const h=y+2.09*k;
        b.line(circle(r-k*.39,h,.07*k,.91,z).map(([u,q,l])=>[x+u,q,l]),k===2?col:c,.9,k===2?1:.61);
        if(!k)b.ticks(ring(x,h-.79,z,r+.61,54),c,.78,.66);
      }
      for(let n=0;n<8;n++){
        const a=n*tau/8;
        b.link([x+r*cos(a),y,z+r*sin(a)],[x+(r-.8)*cos(a),y+4.19,z+(r-.8)*sin(a)],c,.76,.67);
      }
      for(let n=0;n<3;n++)b.link([x+n*.66,y-9,z],[x+n*.66,y+7,z],col,.8,.78);
      b.loop(ring(x,y+4.3,z,2.14,28),m,1);
      for(let l=-1;l<=1;l++){
        const follow=main&&!l;
        const pts=[[follow?15.08:Math.sign(x)*9,-4.3,7],[x*.55,-4,7+l*1.7],[x*.72,1+l*1.3,z-5],[x,y+4.46,z]];
        path(pts,l?c:col,at+l*.093,.96,{smooth:true,follow,pen:b,repeat:2.19,size:l?.16:.41,weight:.93,bright:l?.54:1});
      }
    },undefined,{start:at-.47,duration:1.25,scatter:.52});
    light([x,y+4.4,z],colors[j],at+.96,4);
    yield;
  }
  draw(root,b=>{
    // Open front meridian, interrupted by calibration ticks and small terminals.
    for(let j=-1;j<=1;j++){
      const pts=arc(89,u=>{
        const k=.33+u*2.49,r=40+j*1.46;
        return [r*cos(k),-5.4-13*sin(k)+7.2*cos(k)+j*.7,5+r*.58*sin(k)];
      });
      path(pts,j?c:m,6.66+j*.15,1.62,{pen:b,repeat:2.6,size:j?.24:.42,weight:j?.77:1.05,bright:j?.7:1});
    }
    for(let j=0;j<8;j++){
      const a=tau*j/8;
      const x=39*cos(a),z=5+39*sin(a);
      b.at(6.42+j*.087,.94,.3);
      b.loop(ring(x,-26,z,1.6,20),m,.85);
      b.link([x,-26,z],[x,-20,z],c,1);
    }
  });
}

// At long range a terminal is only a few pixels across. Retain the
// gateway silhouette, roof plan and fibre routes without the screen maps.
export function* buildRoof({draw,root,colors,ring}){
  draw(root,b=>{
    b.box(0,-.92,5.56,25,.59,20.5,ink,colors[0],1.3);
    b.box(0,.32,0,9.88,1.8,7.07,ink,colors[0],.32);
    for(let i=-1;i<=1;i++){
      b.link([3*i-1,.42,3.59],[3*i+1,.42,3.59],colors[i+1],2.17);
    }
    for(let i=-1;i<=1;i++){
      b.link([1.1*i-.54,1.26,.66],[1.1*i+.51,1.26,-1.39],colors[i+1],1.54);
      b.line([[3.18*i,0,3.53],[7.98*i,0,5.3],[7.98*i,0,11.1]],colors[i+1],1.16);
    }
    b.box(0,.48,10,6.36,2,5.98,ink,colors[0],.49);
    b.box(8.18,.35,7,6.3,1.62,4.8,ink,colors[2],.59);
    b.link([-2,.86,13.1],[2,.86,13.1],colors[0],1.84);
    b.link([6.58,.74,9.54],[9.78,.74,9.54],colors[1],1.98);
    const triangle=y=>[[-11.72,y,9.66],[-8.18,y,3.88],[-4.64,y,9.66]];
    b.wall(triangle(-.6),triangle(.65),ink);b.rim(triangle(.66),ink);b.loop(triangle(.67),colors[1]);
    b.loop([[0,1.55,7.93],[1.37,1.55,9.4],[0,1.55,10.81],[-1.37,1.55,9.4]],colors[0],1.65);
    for(let j of [-1,1]){
      const x=8.18*j;
      b.drum(x,.4,12.86,2.27,1.86,ink,j===1?colors[1]:colors[0],20);
      b.loop(ring(x,1.36,12.86,1.51,16),j===1?colors[1]:colors[0],1.25);
      b.line([[j*3.18,.82,9.91],[j*4.47,.62,10.64],[j*5.94,.63,12.86]],colors[0],1.26);
    }
  });
}
