// A small indexed surface model. Units are half the height of the headset.
// The kiosk owns the clock. The model needs no textures, audio or render loop.
DesignAssets.define('kioskHeadset',()=>{
  'use strict';
  const {PI,cos,sin,abs,pow,sign,hypot}=Math, tau=2*PI;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true});
  if(!gl)return outline;

  // Parametric patches share normals along the longitude seam.
  const vertices=[],indices=[];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  function patch(n,m,material,point,loop=true){
    const start=vertices.length/9,points=[];
    const ix=(u,v)=>v*(n+1)+u;
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)points.push(point(i/n,j/m));
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const pos=ix(i,j);
      const [a,b,c]=sub(points[ix(i<n?i+1:loop?1:n,j)],points[ix(i?i-1:loop?n-1:0,j)]);
      const [d,e,f]=sub(points[ix(i,Math.min(m,j+1))],points[ix(i,Math.max(0,j-1))]);
      const x=b*f-c*e,y=c*d-a*f,z=a*e-b*d,l=hypot(x,y,z)||1;
      vertices.push(...points[pos],x/l,y/l,z/l,i/n,j/m,material);
      if(i<n&&j<m){
        const k=start+pos;
        indices.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2);
      }
    }
  }
  // Two padded rails wrap a saddle of knit fabric. They meet at metal sliders.
  function band(u,v,offset){
    const a=(v-.5)*2.91, w=cos(a);
    const r=.82+offset;
    return [r*sin(a),.205+r*w-.084*w*(1-u*u),u*(.02+.276*w**.8)];
  }
  patch(26,62,3,(u,v)=>band(u*2-1,v,0),false);
  const soft=x=>sign(x)*pow(abs(x),.76);
  for(const side of [-1,1]){
    patch(14,60,1,(u,v)=>{
      const p=band(side,v,.039*cos(u*tau));
      p[2]+=.039*sin(u*tau);return p;
    });
    // Both earcups have a slight toe-in, so the pad follows the head.
    const cup=(x,y,z)=>[side*(.715+x+y*.145+z*.057),-.434+y-.145*x+.06*z,z-.06*y-.057*x];
    function shell(profile,mat,n=64){
      patch(n,profile.length-1,mat,(u,v)=>{
        const [x,r]=profile[Math.round(v*(profile.length-1))];
        return cup(x,r*.54*soft(cos(tau*u)),r*.438*soft(sin(tau*u)));
      });
    }
    // Spun aluminium, fine seam, acoustic lining and rounded textile cushion.
    shell([[.27,.001],[.267,.24],[.258,.46],[.244,.66],[.222,.81],[.196,.9],
      [.164,.956],[.132,.987],[.095,1],[.016,1],[.002,.989]],0);
    shell([[.003,.991],[-.01,.991],[-.015,.978]],5);
    shell([[-.013,.98],[-.023,.986],[-.042,.97],[-.046,.88]],1);
    shell([[-.05,.81],[-.048,.001]],4);
    shell([[-.04,.85],[-.052,.919],[-.075,.955],[-.125,.977],[-.17,.965],
      [-.212,.918],[-.238,.86],[-.252,.803],[-.257,.74],[-.25,.675],
      [-.215,.596],[-.166,.55],[-.119,.54],[-.078,.573],[-.044,.643]],2);
    // Telescopic stems, ferrules, vents, and one knurled crown.
    function stem(bottom,top,r,mat){
      patch(24,1,mat,(u,v)=>[side*(.828-.015*v+r*cos(u*tau)),bottom+v*(top-bottom),r*sin(u*tau)]);
    }
    stem(.044,.34,.035,1);stem(.245,.344,.066,0);stem(.07,.125,.061,5);
    for(const end of [-1,1]){
      patch(22,8,5,(u,v)=>cup(.186+.017*cos(tau*u)*sin(PI*v),end*.492+.018*sin(tau*u)*sin(PI*v),.09*cos(PI*v)));
    }
    if(side>0){
      patch(38,4,1,(u,v)=>{
        const r=[.06,.069,.069,.062,.001][Math.round(v*4)];
        return cup(.102+r*cos(u*tau),.469+.067*v,.236+r*sin(u*tau));
      });
      patch(32,2,1,(u,v)=>cup(.096+.032*cos(u*tau)*(v===1?.02:1),.49+v*.047,-.208+.088*sin(u*tau)*(v===1?.02:1)));
    }
  }
  const program=gl.createProgram();
  function shader(type,src){
    const s=gl.createShader(type);
    gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(program,s);
    gl.deleteShader(s);
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec3 position,normal,finish;
    uniform vec3 angles;
    varying vec3 n,p,surface;
    varying float occlusion;
    vec3 rotate(vec3 v){
      vec3 c=cos(angles), s=sin(angles);
      v.xz=mat2(c.y,-s.y,s.y,c.y)*v.xz;
      v.yz=mat2(c.x,s.x,-s.x,c.x)*v.yz;
      v.xy=mat2(c.z,s.z,-s.z,c.z)*v.xy;
      return v;
    }
    void main(){
      surface=finish;
      n=rotate(normal);
      p=rotate(position);
      occlusion=.68+.32*smoothstep(.36,.95,abs(position.x)+max(0.,position.y));
      gl_Position=vec4(p.xy*4.12,-p.z,5.15-p.z);
    }`);
  shader(gl.FRAGMENT_SHADER,`
    precision highp float;
    varying vec3 n,p,surface;
    varying float occlusion;
    void main(){
      vec3 V=normalize(vec3(0.,0.,5.15)-p), N=normalize(n);
      if(dot(N,V)<0.)N=-N;
      vec3 R=reflect(-V,N);
      float m=surface.z, edge=pow(1.-max(0.,dot(V,N)),3.);
      float key=dot(N,normalize(vec3(-.55,.83,.7)));
      vec3 base=mix(vec3(.40,.52,.64),vec3(1.,.985,.94),.51+.49*key);
      float stripe=exp(-38.*pow(abs(R.y-.27*R.x-.51),2.));
      float softbox=exp(-5.*pow(abs(R.x+.46),2.));
      vec3 col=base;
      if(m<.5){
        col=base*.88+vec3(.16,.13,.10)*stripe+.075*softbox;
        col+=.1*vec3(.28,.78,1.)*max(0.,-R.y);
      }else if(m<1.5){
        float light=.54+.26*cos(8.*R.y)+.25*sin(7.*R.x)+.66*stripe;
        col=vec3(.84,.95,1.)*light;
      }else if(m<4.5){
        vec2 freq=m<2.5?vec2(198.,39.):vec2(40.,174.);
        vec2 weave=sin(surface.xy*freq*6.283185);
        float thread=weave.x*weave.y;
        if(m<2.5){
          col=base*vec3(.93,.96,1.)*(.96-.4*smoothstep(.65,.88,surface.y))+.065*thread;
        }else if(m<3.5){
          col=base*(.92+.16*thread)-.08*weave.x;
        }else{
          col=vec3(.105,.163,.215)+.05*thread;
        }
      }else col=vec3(.065,.095,.127);
      col=col*occlusion+edge*vec3(.34,.54,.59);
      gl_FragColor=vec4(col,1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return outline;
  gl.useProgram(program);
  for(const [target,data] of [[gl.ARRAY_BUFFER,new Float32Array(vertices)],[gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices)]]){
    gl.bindBuffer(target,gl.createBuffer());gl.bufferData(target,data,gl.STATIC_DRAW);
  }
  ['position','normal','finish'].forEach((name,i)=>{
    const a=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12);
  });
  gl.enable(gl.DEPTH_TEST);
  const angles=gl.getUniformLocation(program,'angles'),count=indices.length;
  indices.length=vertices.length=0;
  function turn(t){
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(angles,.22+.12*sin(t*PI),-1.08+1.89*t,.115-.28*t);
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
  }
  turn(0);
  return (c,t,size)=>{
    if(gl.isContextLost())return outline(c,t,size);
    turn(t);
    c.drawImage(canvas,-size/2,-size/2,size,size);
  };

  // Keep the silhouette legible when the browser disables WebGL.
  function outline(c,t,size){
    const angle=-1.08+1.89*t;
    c.save();c.scale(size/250,size/250);
    c.strokeStyle='#cedbe5';c.lineWidth=9;
    c.beginPath();c.ellipse(0,-12,82*cos(angle),88,0,PI,tau);c.stroke();
    for(const side of [-1,1]){
      c.save();c.translate(side*74*cos(angle),37-side*10*sin(angle));
      c.rotate(side*.15);const w=44+42*abs(sin(angle));
      c.beginPath();c.roundRect(-w/2,-55,w,110,24);
      c.fillStyle='#a2bfce';c.fill();c.stroke();c.restore();
    }
    c.restore();
  }
});
