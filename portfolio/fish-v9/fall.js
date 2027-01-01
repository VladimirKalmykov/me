// One additive batch for all three falling lights. Head positions and the
// history of each wake live in world space. Only the width is set in CSS px.
export function createFall(T,scene,pose,tempo){
  const colours=[[255,159,226],[172,133,255],[82,234,255]];
  const steps=56,per=2*(steps+1)+4;
  const geo=new T.BufferGeometry(),indices=[];
  const pos=new T.BufferAttribute(new Float32Array(3*per*3),3);
  const brush=new T.BufferAttribute(new Float32Array(3*per*4),4);
  const rgb=new T.BufferAttribute(new Float32Array(3*per*3),3);
  const quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
  for(let j=0;j<3;j++){
    const base=j*per;
    for(let k=base;k<base+per;k++)rgb.setXYZ(k,...colours[j].map(x=>x/255));
    for(let i=0;i<=steps;i++){
      const n=base+2*i;
      brush.setXYZW(n,-1,i/steps,0,0);
      brush.setXYZW(n+1,1,i/steps,0,0);
      if(i)quad(n-2,n-1,n+1,n);
    }
    const h=base+per-4;
    for(let i=0;i<4;i++)brush.setXYZW(h+i,i%2?1:-1,i<2?-1:1,1,0);
    quad(h,h+1,h+3,h+2);
  }
  geo.setIndex(indices);
  geo.setAttribute('position',pos);geo.setAttribute('ink',rgb);geo.setAttribute('brush',brush);
  const uniforms={px:{value:1}};
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,
    depthTest:false,depthWrite:false,
    vertexShader:`
      attribute vec4 brush;
      attribute vec3 ink;
      varying vec3 vInk;
      varying vec4 vBrush;
      void main(){
        gl_Position=vec4(position.xy,0.,1.);
        vBrush=vec4(brush.xyz,position.z); vInk=ink;
      }`,
    fragmentShader:`
      varying vec3 vInk;
      varying vec4 vBrush;
      uniform float px;
      void main(){
        vec3 c;
        if(vBrush.z>.5){
          float r=length(vBrush.xy);
          float halo=.79*(1.-smoothstep(.09,.34,r))+.29*(1.-smoothstep(.34,1.,r));
          float hot=1.-smoothstep(1.85-.64*px,1.85+.64*px,24.*r);
          c=mix(vInk*halo,vec3(.965,.99,1.),hot);
        }else{
          float d=8.*abs(vBrush.x),age=vBrush.y;
          float w=.62*(1.-.60*age*age);
          float core=smoothstep(-.69*px,.69*px,d+w)-smoothstep(-.69*px,.69*px,d-w);
          float fade=(1.-smoothstep(.21,1.,age))*(1.-.29*age);
          vec3 tint=mix(vec3(.96,.985,1.),vInk,smoothstep(0.,.11,age));
          c=tint*fade*(core+.17*exp(-d*d*.24)+.058*exp(-d*d*.024)*(1.-smoothstep(5.,8.,d)));
        }
        gl_FragColor=vec4(c*vBrush.w,1.);
      }`
  });
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(geo,mat);
  mesh.frustumCulled=false;mesh.renderOrder=1;scene.add(mesh);
  const p=new T.Vector3(),head=new T.Vector3(),eye=new T.Vector3();
  const xy=new Float32Array(2*(steps+1));
  function fade(a,b,t){const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x)}
  // A one-off camera blocking pass maps guides at 390x844 onto different
  // depth planes. Between knots the flight is a free cubic curve in XYZ.
  // All paths continue THROUGH their crossing, even in the no-strike test.
  const times=[9.05/tempo,6.5/tempo,12/tempo];
  const crossing=[
    [-2.349827562290381,1.2074133641981089,1.3137418922846071],
    [-.725,-.158,.22],
    [-2.78177074571333,-.15529200085156686,.4663593389573072]
  ];
  // Each row is [elapsed time, framing x, framing y, world z].
  const guides=[
   [
    [-.92,179,-1175,-2.42],[-.32,154,-256,-2.06],[0,186,242,-1.88],
    [.20,227,450,-1.59],[.42,292,540,-1.72],[.74,343,519,-2.21],
    [1.12,354,398,-2.78],[1.54,320,314,-2.91],[1.97,243,243,-2.49],
    [2.29,142,243,-2.17],[2.47,96,268,-1.66],
    [2.70,59,331,-.54],[2.94,32,476,-.01],[3.20,116,608,.48],
    [3.55,289,617,.62],[3.90,361,528,.38],[4.22,361,335,-.24],
    [4.55,268,211,-.78],[4.90,123,258,-1.06],
    [5.20,41,392,-.64],[5.39,48,509,.08],[5.59,149,583,.82],
    [5.79,268,511,1.35],[5.91,288,415,1.51],
    [9.05/1.5],[6.20,119,232,1.04],[6.54,-41,170,.41]
   ],[
    [-.92,323,-1085,-3.45],[-.31,226,-212,-3.32],[0,265,188,-3.22],
    [.18,289,337,-3.00],[.43,343,433,-2.92],[.60,354,416,-2.81],[.77,331,356,-2.66],
    [1.16,242,259,-2.31],[1.51,141,230,-1.98],[1.84,83,266,-1.94],
    [2.11,65,321,-2.04],[2.32,42,369,-1.61],
    [2.58,33,465,-.48],[2.78,113,607,.04],[3.04,279,612,.29],
    [3.25,358,467,.24],[3.48,316,322,-.39],[3.78,189,219,-.8],
    [4.05,75,273,-.34],[4.20,45,364,.04],
    [6.5/1.5],[4.49,139,552,.46],[4.86,290,725,.63]
   ],[
    [-.92,32,-1127,-2.20],[-.33,118,-238,-1.91],[0,108,286,-1.49],
    [.19,120,472,-1.34],[.39,152,565,-1.62],[.63,192,621,-1.97],
    [1.02,255,632,-2.24],[1.40,311,579,-1.58],[1.84,335,502,-1.23],
    [2.14,357,396,-1.20],[2.39,330,289,-1.33],[2.57,305,263,-1.43],
    [2.76,260,282,-1.54],[3.03,134,304,-1.45],[3.2,54,355,-1.26],
    [3.43,37,486,-.41],[3.81,130,617,.63],[4.15,249,574,.84],
    [4.49,354,423,.48],[4.88,307,277,-.17],
    [5.32,158,233,-.85],[5.72,36,337,-.74],
    [6.10,58,534,.44],[6.48,218,593,1.08],[6.87,355,513,.7],
    [7.20,333,333,-.29],[7.53,179,274,-.84],[7.79,75,362,-.19],
    [12/1.5],[8.23,278,519,.79],[8.50,439,721,.88]
   ]
  ];
  let aspect=0,paths;
  function calibrate(ratio){
    aspect=ratio;
    const frame=Math.min(1.06,ratio),wide=fade(.61,1.14,ratio);
    paths=guides.map((rows,j)=>{
      const knots=rows.map(row=>{
        if(row.length===1)return [times[j],...crossing[j]];
        const [s,x,y,z]=row;
        // The final two off-course guides determine the tangent of the
        // incoming cyan light. Keep their original world framing even
        // though the actual dive now follows the fish much sooner.
        if(j===2&&s===8.23)eye.set(-2.608918816587266,-.12048154630288295,5.889708198842444);
        else if(j===2&&s===8.50)eye.set(-3.206713231815313,-.6191661667424398,6.039680963019199);
        else pose.reference(s*1.5,aspect,eye);
        const scale=.47*(eye.z-z)/390;
        // Leave room for the orbit above and below the fins in landscape.
        const oldY=422-y, orbital=oldY*(1-.29*wide);
        const vertical=orbital+Math.max(oldY-232,0)*(.462/frame-1+.29*wide);
        const entry=s<=0?(422-y)*.462/frame:vertical;
        return [s*1.5/tempo,eye.x+scale*(x-195)*(1+.35*wide),eye.y+scale*entry,z];
      });
      // Nonuniform Catmull-Rom tangents are shared by adjacent spans.
      return knots.map((key,i)=>{
        const a=knots[Math.max(0,i-1)],b=knots[Math.min(knots.length-1,i+1)];
        const tangent=[1,2,3].map(k=>(b[k]-a[k])/(b[0]-a[0]));
        return {time:key[0],v:key.slice(1),tangent};
      });
    });
  }
  function path(j,t,out){
    orbit(j,t,out);
    if(t*tempo>6.5)out.y-=pose.lightDrop(t*tempo,j);
    return out;
  }
  function orbit(j,t,out){
    const keys=paths[j],end=keys.at(-1);
    if(t<=keys[0].time||t>=end.time){
      const a=t<=keys[0].time?keys[0]:end;
      return out.fromArray(a.v).addScaledVector(pad.fromArray(a.tangent),t-a.time);
    }
    let i=0;
    while(keys[i+1].time<t)i++;
    const a=keys[i],b=keys[i+1],span=b.time-a.time,u=(t-a.time)/span;
    const q=u*u*(3-2*u),r=u*(1-u)*(1-u)*span,s=u*u*(u-1)*span;
    for(let k=0;k<3;k++)out.setComponent(k,a.v[k]+q*(b.v[k]-a.v[k])+r*a.tangent[k]+s*b.tangent[k]);
    return out;
  }
  const pad=new T.Vector3();
  // Extend the first projected tangent backwards into the portfolio aperture.
  // Negative times belong to the pen, positive times to the original v9 flight.
  function project(j,s,projection){
    path(j,s,p);
    pose.cameraPosition(s*tempo,aspect,eye);
    const inv=1/(eye.z-p.z);
    return [(p.x-eye.x)*projection[0]*inv,(p.y-eye.y)*projection[5]*inv];
  }
  const joins=[];
  function align(camera){
    calibrate(camera.aspect);
    const proj=camera.projectionMatrix.elements;
    for(let j=0;j<3;j++){
      const at=project(j,0,proj),next=project(j,.0001,proj);
      joins[j]={at,velocity:[(next[0]-at[0])*1e4,(next[1]-at[1])*1e4]};
    }
  }
  function history(j,t,camera,entry){
    // Every strip samples the same continuous path as its luminous head.
    const projection=camera.projectionMatrix.elements;
    for(let i=0;i<=steps;i++){
      const s=t-i/120;
      if(s<0&&entry){
        entry(j,s,t,joins[j],xy,2*i);
      }else{
        path(j,s,p);
        pose.cameraPosition(s*tempo,aspect,eye);
        const inv=1/(eye.z-p.z);
        xy[2*i]=(p.x-eye.x)*projection[0]*inv;
        xy[2*i+1]=(p.y-eye.y)*projection[5]*inv;
      }
    }
  }
  function render(t,camera,canvas,swallow,forward,entry,width,height,sinceRelease=1){
    if(aspect!==camera.aspect)align(camera);
    mesh.visible=sinceRelease>=0&&t<12/tempo+.32;
    if(!mesh.visible)return;
    const s=Math.max(.83,Math.min(1.5,height/590,width/820));
    const dx=2*s/width,dy=2*s/height;
    uniforms.px.value=height/(canvas.height*s);
    for(let j=0;j<3;j++){
      const base=j*per,hit=times[j],age=Math.max(0,t-hit);
      const close=(j===1?.30:.145)/tempo;
      const k=fade(0,close,age),power=(1-k)*(.56+.44*fade(0,.08,sinceRelease));
      history(j,t-age,camera,entry);
      if(age>0)head.copy(swallow).addScaledVector(forward,-.095*k);
      else path(j,Math.max(0,t),head);
      const depth=fade(-1.36,.91,head.z);
      if(t<0)head.set(xy[0],xy[1],0);
      else head.project(camera);
      // The trail ends at the instant of capture. Its remnants disperse at
      // those original screen points while the core moves into the mouth.
      const tail=(.83+.18*depth)*(1-fade(.006,.247,age));
      for(let i=0;i<=steps;i++){
        const h=2*i,a=h===0?h:h-2,b=i===steps?h:h+2;
        const tx=(xy[b]-xy[a])/dx,ty=(xy[b+1]-xy[a+1])/dy;
        const scale=8/Math.max(.0001,Math.hypot(tx,ty));
        const x=-ty*scale*dx,y=tx*scale*dy;
        const light=tail*fade(-.042,0,sinceRelease-i/120);
        pos.setXYZ(base+h,xy[h]-x,xy[h+1]-y,light);
        pos.setXYZ(base+h+1,xy[h]+x,xy[h+1]+y,light);
      }
      const r=24*(.82+.23*depth)*(1-.38*fade(hit-.10,hit,t));
      for(let i=0;i<4;i++)pos.setXYZ(base+per-4+i,
        head.x+(i%2?1:-1)*r*dx,head.y+(i<2?-1:1)*r*dy,power);
    }
    pos.needsUpdate=true;
  }
  return render;
}
