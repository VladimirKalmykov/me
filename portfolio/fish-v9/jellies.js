// Bell coordinates are measured in radii, upwards from the rim. All paths
// are built once into the deep part of the canyon mesh. The vertex shader
// contracts each bell and carries the pulse out along its trailing threads.
export function addJellies(vertex,quad){
  const {cos,sin,PI}=Math;
  const ice=[172,253,255],cyan=[69,224,255],blue=[108,164,255];
  const lilac=[183,139,255],rose=[255,160,223];
  function jelly(x,y,depth,radius,light,accent){
    function point(u,v,colour,alpha,kind,s,t){
      return vertex(x,y,depth,colour,light*alpha,kind,s,t,[u,v,radius]);
    }
    function glow(u,v,w,h,colour,alpha){
      const corner=(s,t)=>point(u+w*s,v+h*t,colour,alpha,6,s,t);
      quad(corner(-1,-1),corner(-1,1),corner(1,1),corner(1,-1));
    }
    function stroke(n,colour,power,weight,path){
      const pts=Array.from({length:n+1},(_,i)=>path(i/n));
      let prev;
      for(let i=0;i<=n;i++){
        const [u,v,fade=1]=pts[i],a=pts[Math.max(i-1,0)],b=pts[Math.min(n,i+1)];
        const dx=b[0]-a[0],dy=b[1]-a[1],k=.115/Math.max(.001,Math.hypot(dx,dy));
        const side=s=>point(u-dy*k*s,v+dx*k*s,colour,power*fade,5,s,weight);
        const l=side(-1),r=side(1);
        if(i)quad(prev,prev+1,r,l);
        prev=l;
      }
    }

    // A dim halo, inner light and far lip visible through the bell.
    glow(0,.25,2.14,1.82,cyan,.19);
    glow(0,.30,1.19,.76,cyan,.18);
    glow(0,.31,.95,.64,accent,.26);
    glow(0,.12,.71,.29,ice,.42);
    const scallop=a=>.056*sin(6*a)**2;
    stroke(48,blue,.55,.73,t=>[-cos(PI*t),.18*sin(PI*t)-scallop(PI*t)]);

    // Long filaments spring from different points of the rim. The shorter
    // paired folds weave around one another under the luminous centre.
    for(let i=-3;i<=3;i++){
      const side=i/3,phase=2.4*i+depth;
      const length=3.85+.61*sin(phase)-.85*Math.abs(side);
      stroke(38,[cyan,blue,accent,ice,cyan,lilac,cyan][i+3],.94,.86,t=>[
        .78*side*(1-.53*t)+(.24*t+.065)*sin(7.2*t+phase)+.13*t*cos(10*t+phase),
        .03-length*t,(1-t**2.1)*(.86+.14*cos(10*t+phase))]);
    }
    for(const side of [-1,1])for(const fold of [-1,1]){
      stroke(37,fold<0?ice:accent,.86,.86,t=>{
        const a=11*t+1.4*side+depth;
        return [side*(.2+.1*sin(a))+.084*fold*sin(1.7*a),.19-(2.07+.24*side)*t,
                (1-t*t)*(.74+.26*fold*cos(a))];
      });
    }

    // Curved ribs and underside, with beads of light at the lobes.
    for(let i=-3;i<=3;i++){
      const a=i*.41;
      stroke(18,i%2?accent:ice,.54,.73,t=>[
        sin(a)*sin(1.61*t),.86*cos(1.57*t)-.18*cos(a)*t,.24+.76*sin(PI*t)]);
    }
    stroke(46,cyan,1,1.08,t=>[-cos(PI*t),.89*sin(PI*t)**.84]);
    stroke(27,ice,.93,.96,t=>[-.92*cos(PI*(.09+.65*t)),.81*sin(PI*(.09+.65*t))**.84,sin(PI*t)]);
    for(let i=-1;i<=1;i++){
      stroke(16,ice,.76,.78,t=>[.18*i+.13*cos(2*PI*t+.4*i),.07+(.37-.08*i*i)*sin(PI*t),sin(PI*t)]);
    }
    stroke(46,accent,.84,.82,t=>[-.97*cos(PI*t),.085-.19*sin(PI*t)]);
    stroke(60,ice,.96,.94,t=>[-cos(PI*t),-.18*sin(PI*t)-scallop(PI*t)]);
    for(let i=0;i<7;i++){
      const a=i*PI/6;
      glow(-cos(a),-.18*sin(a),.21,.19,cyan,.48);
      glow(-cos(a),-.18*sin(a),.047,.047,ice,.96);
    }
  }
  jelly(.678,-.738,3.85,.03,.76,lilac);
  jelly(.74,-1.10,2.55,.058,.94,rose);
  jelly(.31,-1.16,1.54,.074,1,lilac);
}

export const jellyVertex=`
  vec2 p=wind.xy;
  float phase=3.95*clockSec+2.7*position.z;
  float pulse=sin(phase);
  float trail=max(0.,-p.y);
  float bell=smoothstep(-.89,.05,p.y);
  p.x*=1.-.085*pulse*bell;
  p.y*=1.+.12*pulse*bell;
  p.x+=trail*(.105*sin(1.85*trail-.74*phase)+.066*sin(.51*phase));
  float lean=(.5-position.x)*1.14+.094*sin(.48*phase);
  p=mat2(cos(lean),sin(lean),-sin(lean),cos(lean))*p;
  p.y+=.14*sin(phase-.92);
  // The caudal rays occupy more of the aperture on portrait screens.
  xy.x+=(1.-smoothstep(.61,1.24,aspect))*(position.x<.5?-.06:.128);
  xy.y-=.19*(1.-smoothstep(.48,1.08,aspect));
  xy+=wind.z*p*min(vec2(1.,aspect),vec2(1./aspect,1.));
  shimmer=(.90+.10*pulse)*smoothstep(9.22,9.55,clockSec);
`;

export const jellyFragment=`
  if(vDetail.x>5.5){
    float r=dot(vDetail.yz,vDetail.yz);
    a*=exp(-3.9*r)*(1.-smoothstep(.55,1.,r));
  }else{
    float d=abs(vDetail.y);
    float px=clamp(length(vec2(dFdx(vDetail.y),dFdy(vDetail.y))),.014,.94);
    float w=(.064+.405*px)*vDetail.z;
    float line=smoothstep(-.61*px,.61*px,d+w)-smoothstep(-.61*px,.61*px,d-w);
    a*=line+.24*exp(-4.*d);
  }
  a*=shimmer;
`;
