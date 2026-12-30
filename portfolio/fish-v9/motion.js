// Original choreography clock. The playback rate is applied in scene.js.
const duration=16.5, contactTime=6.5;
export function choreograph(T,model,fish,camera){
  const rad=Math.PI/180, V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion();
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  function ease(a,b,t){const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
  const mix=(x,y,w)=>x+(y-x)*w;
  const shoulder=V(.025,.019,.656);
  model.scene.position.sub(shoulder);
  const strike=t=>ease(6.175,6.39,t)*(1-ease(6.39,6.652,t));
  const charge=t=>ease(7.02,7.37,t);
  const exitTime=12.16;
  // Heading, elevation, roll, coast speed. The first S approach is retained.
  const approach=[
    [-.60,   88,   9,   1, 1.860],
    [0.00,   80,  10,  -4, 1.990],
    [ .90,   73,   9,  -3, 1.660],
    [1.40,   50,  15,  -9, 1.380],
    [2.17,  -16,  17, -13, 1.120],
    [2.64,  -40,   8,   1, 1.090],
    [3.15,  -23, -10,  13, 1.060],
    [3.98,   53, -19,   7, 1.060],
    [4.40,   48,  -4,  -6, 1.010],
    [4.93,   -3,  16, -13,  .910],
    [5.42,  -57,  20,  -8,  .840],

    [5.68, -73,  15,  -2, .52],
    [5.96, -79,   7,   3, .285],
    [6.13, -72,  -6,   8, .122],
    [6.22, -73, -19,  10, .092],
    [6.38, -83, -33,   4, .107],
    [6.50, -87, -34,  -1, .14],
    [6.68, -91, -23,  -6, .212],
    [6.88, -88,  -5,  -3, .27],
    [7.04, -81,   7,   0, .37],
    [7.28, -68,  21,   9, 1.98],
    [7.62, -94,   9,  -4, 2.12],
    [7.93,-106,  -8, -13, 2.31],
  ];
  // Two banked turns. First the fish sweeps toward the lens, then curls
  // in the opposite direction at a different depth and radius.
  const turns=[
    [8.16, -78,  12,  -4, 2.23],
    [8.57,   3,  43,  23, 2.18],
    [9.07,  92,   7,  12, 2.42],
    [9.66, 193, -44, -13, 2.03],
    [10.05,260, -12, -20, 2.03],
    [10.19,267,  -8,  -1, 2.27],
    [10.39,240, -20,  14, 2.32],
    [10.69,175, -49,  22, 2.45],
    [11.10, 96, -14,   5, 2.61],
    [11.53, 12,  28, -14, 2.48],
    [11.91,-58,  17, -26, 2.45],
  ];
  // One compact bank into the far plane and back toward the lens. The
  // changing course is integrated as velocity, not spun about a pivot.
  const dive=[
    [exitTime,-83,-12,-14,2.55],
    [12.43,-131,-14,-21,2.48],
    [12.80,-201, 27,-23,2.65],
    [13.16,-281, 14,  8,2.95],
    [13.50,-346,-14, 17,3.14],
    [13.81,-402,-44,  7,3.81],
    [14.11,-431,-67,  0,5.91],
    [14.43,-446,-82, -3,9.14],
    [14.94,-450,-89,  0,11.95],
    [15.80,-450,-90,  0,12.85],
    [16.50,-450,-90,  0,13.50]
  ];
  const course=[...approach,...turns,...dive];
  const cameraPath=[
    [-1.,-.58,-.19,1.60],[0,-.4,-.13,1.92],[1.20,-.17,-.06,2.58],
    [2.65,0,0,2.65],[4.15,0,-.03,3.12],[5.15,.10,0,3.88],
    [5.61,.12,.03,4.05],[6.1,.1,.04,4.05]
  ];
  // Cubic Hermite with a continuous velocity across non-uniform key times.
  function at(keys, t, k) {
    if (t <= keys[0][0]) return keys[0][k];
    if (t >= keys[keys.length - 1][0]) return keys[keys.length - 1][k];
    let i = 0;
    while (t > keys[i + 1][0]) ++i;
    const a = keys[Math.max(0, i - 1)], b = keys[i], c = keys[i + 1];
    const d = keys[Math.min(i + 2, keys.length - 1)];
    const dt = c[0] - b[0], u = (t - b[0]) / dt;
    const p = dt * (c[k] - a[k]) / (c[0] - a[0]);
    const q = dt * (d[k] - b[k]) / (d[0] - b[0]);
    const h = c[k] - b[k];
    return b[k] + u * (p + u * (3*h - 2*p - q + u * (p + q - 2*h)));
  }


  // The reference trajectory uses the same aim, speed and cadence, minus
  // the launch impulse. Record that displacement separately for the miss test.
  const hz=120,n=duration*hz,dt=1/hz;
  // Keep the last interpolation cell of the two turns exactly as in v6.
  // Its midpoint falls a fraction of a simulation tick beyond exitTime.
  const preDive=[...course.filter(k=>k[0]<=exitTime),[12.43,-102,-50,-3,3.03],[12.83,-126,-79,15,4.18]];
  const courseAt=(t,k)=>at(t<=exitTime+.5*dt?preDive:course,t,k);
  function courseAngle(t,k){
    return mix(courseAt(t,k),k===3?0:k===1?-450:-90,ease(14.75,15.35,t));
  }
  const travel=new Float64Array((n+1)*7);
  const vel=t=>courseAt(t,4)+3.08*strike(t);
  function beats(t){
    const calm=.345+.43*Math.tanh(.56*at(course,t,4));
    return mix(calm,1.18+.14*Math.tanh(vel(t)-1.9),charge(t))
      +.74*ease(6.05,6.28,t)*(1-ease(6.32,6.66,t));
  }
  for(let i=1;i<=n;i++){
    const t=(i-.5)*dt, yaw=courseAngle(t,1)*rad, pitch=courseAngle(t,2)*rad;
    const f=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
    for(let k=0;k<3;k++){
      travel[7*i+k]=travel[7*i-7+k]+dt*vel(t)*f[k];
      travel[7*i+k+4]=travel[7*i-7+k+4]+dt*3.08*strike(t)*f[k];
    }
    travel[7*i+3]=travel[7*i-4]+dt*beats(t);
  }
  function read(t,k){
    const s=clamp(t*hz,0,n),i=Math.min(n-1,Math.floor(s));
    return mix(travel[7*i+k],travel[7*i+k+7],s-i);
  }
  const cycles=t=>read(t,3)-read(contactTime,3)+.87;
  const offset=V();
  function center(t,out=V()){
    return out.set(read(t,0),read(t,1),read(t,2)).add(offset);
  }
  // Advection in the descending current is independent of propulsive
  // swimming, so the body wave and the two banks retain their momentum.
  function down(t){
    const s=Math.max(0,t-contactTime);
    return .96*(s+.49*Math.expm1(-s/.49))+.010*s*s;
  }
  function fishDrop(t){
    return down(t)+.72*ease(7.18,8.94,t)*(1-ease(9.38,10.54,t))
      -.068*ease(10.62,11.40,t)*(1-ease(11.40,12,t));
  }
  function lightDrop(t,j){
    if(t<=contactTime||j===1)return 0;
    if(j===0)return down(t)+.72*ease(6.5,9.05,t);
    return down(t)+.32*ease(6.50,7.86,t)*(1-ease(9.38,12,t));
  }
  const delta=t=>V(read(t,4),read(t,5),read(t,6));
  function sampleClip(name, include) {
    const clip = model.animations.find(a => a.name === name);
    if (!clip) throw new Error('Missing GLB animation ' + name);
    const channels = [];
    for (const track of clip.tracks) {
      const [nodeName, key] = track.name.split('.');
      if (!include(nodeName)) continue;
      const node = model.scene.getObjectByName(nodeName);
      if (!node?.[key]?.fromArray) throw new Error('Unresolved track ' + track.name);
      channels.push({ value: node[key], interpolant: track.createInterpolant() });
    }
    if (!channels.length) throw new Error('No channels in ' + name);
    return phase => {
      for (const part of channels) {
        part.value.fromArray(part.interpolant.evaluate(phase * clip.duration));
      }
    };
  }
  const swim = sampleClip('Swim', n => n !== 'Jaw');
  const bite = sampleClip('Bite', n => n === 'Jaw');

  const bone=name=>model.scene.getObjectByName(name);
  fish.updateMatrixWorld(true);
  const spine=['Body_01','Body_02','Body_03','Tail_01','Tail_02','Tail_03','Tail_04','Tail_05'].map((key,i)=>{
    const joint=bone(key),bind=joint.getWorldQuaternion(Q());
    const length=joint.children.find(b=>b.isBone&&/^Body_|^Tail_/.test(b.name))?.position.length()
       ??(i===7?Math.hypot(.05,.047,.282):0);
    if(length<.015)throw Error('Missing length for '+key);
    return {joint,bind,length,dir:V(0,1,0).applyQuaternion(bind),
      orient:Array(n+1),point:V(),velocity:V()};
  });
  // Place the fish's entire swim path using the bite pose once. The falling
  // spark has no socket, camera or future pose as an input.
  function poseHead(t){
    fish.rotation.set(-courseAngle(t,2)*rad,courseAngle(t,1)*rad,courseAngle(t,3)*rad,'YXZ');
    const c=cycles(t);
    swim(c-Math.floor(c));
    // Reuse the same Bite clip at the two profile views of the turns.
    // The second and third strikes close faster at the new cruising pace.
    const hit=t<10.5?9.05:12;
    const phase=.5+(t-hit)*(t<=hit?1.4:2.28);
    bite(phase>0&&phase<1 ? phase:clamp(t-6));
  }
  poseHead(contactTime);
  fish.updateMatrixWorld(true);
  const target=V(-.725,-.158,.22);
  const lip=bone('MouthSocket').getWorldPosition(V()).add(V(0,-.010,0).applyQuaternion(fish.quaternion));
  const travelToContact=center(contactTime);
  offset.copy(target).sub(lip).sub(travelToContact);
  // Match the pre-hunt framing of v2 without moving the camera during the launch.
  const oldAt=V(-.35,.13,.20);
  const last=[[5.42,-57,20,-8,.84],[5.93,-81,16,-1,.705],[6.50,-84,12,1,.410]];
  for(let t=5.42+.5*dt;t<6.5;t+=dt){
    const a=at(last,t,1)*rad,b=at(last,t,2)*rad;
    oldAt.addScaledVector(V(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)),-at(last,t,4)*dt);
  }
  const shift=center(5.42).sub(oldAt);
  // Fixed-step water drag. Each previous endpoint has a world-space velocity.
  // Predict, relax toward the passing wave and project onto a fixed-length link.
  // Only rotations are interpolated during playback, so seeking never resets
  // the simulation and cannot stretch any joint-to-joint distance.
  const delays=[.06,.135,.225,.38,.575,.77,.97,1.18];
  const amp=[3,6.3,10.4,15,20,24,27,29];
  const phase=[.08,.43,.88,1.45,2.24,3.16,4.08,5.05];
  const drag=[.004,.009,.016,.031,.056,.091,.139,.18];
  const axis=V(),next=V(),aim=V(),prediction=V(),anchor=V(),orient=Q(),prior=V();
  const rotation=new T.Euler(0,0,0,'YXZ');
  const plunge=Q().setFromEuler(new T.Euler(Math.PI/2,-Math.PI/2,0,'YXZ'));
  // The anticipatory tailbeat reads .09 s ahead. Retain the old cubic's
  // outer control point during the last swallow, through the eye response.
  for(let j=0;j<=n;j++){
    const t=j*dt,c=2*Math.PI*cycles(t);
    const turn=Math.abs(at(t<=exitTime?preDive:course,t+.09,1)-at(course,t-.09,1))/.18;
    const throttle=charge(t);
    const flex=(1+.18*throttle)*(1-.34*ease(48,183,turn));
    center(t,anchor);
    for(let i=0;i<spine.length;i++){
      const b=spine[i],f=i/7;
      // Retiming a wave abruptly at launch would snap the veil forward.
      // Vary the propagation delay over a full stroke, not with the impulse.
      const lag=delays[i]*(.972-.246*ease(6.82,8.15,t));
      const h=t-lag;
      const push=t-.058*i;
      const coil=18*ease(5.88,6.11,push)*(1-ease(6.11,6.30,push))
                -26*ease(6.12,6.31,push)*(1-ease(6.31,6.57,push));
      const kick=coil*(.25+.75*Math.sin(Math.PI*(i+1)/10));
      const wave=flex*amp[i]*(Math.sin(c-phase[i])+.055*Math.sin(2*c-phase[i]*1.47));
      const yaw=at(course,h,1)+wave+kick;
      const pitch=at(course,h,2)-(.45+2.7*f)*Math.sin(c-phase[i]-.86);
      const roll=at(course,h,3)*(1-.32*f)+3*f*Math.sin(c-phase[i]-.42);
      orient.setFromEuler(rotation.set(-pitch*rad,yaw*rad,roll*rad,'YXZ'));
      aim.copy(b.dir).applyQuaternion(orient);
      if(!j)axis.copy(aim);
      else{
        prediction.copy(b.point).addScaledVector(b.velocity,dt*Math.exp(-dt/(.032+.019*f)));
        axis.copy(prediction).sub(anchor).normalize().lerp(aim,1-Math.exp(-dt/drag[i])).normalize();
      }
      if(i){
        const bend=prior.angleTo(axis),limit=rad*(i<3?24:38);
        if(bend>.64*limit){
          const angle=limit*(.64+.36*Math.tanh((bend/limit-.64)/.36));
          axis.lerp(prior,1-angle/bend).normalize();
        }
      }
      prior.copy(axis);
      next.copy(anchor).addScaledVector(axis,b.length);
      if(j)b.velocity.subVectors(next,b.point).multiplyScalar(hz);
      b.point.copy(next);
      const world=Q().setFromUnitVectors(aim,axis).multiply(orient).multiply(b.bind);
      // The diving head turns first. Water drag damps the beat from the
      // pelvis to the most distant joint over the next half second.
      if(t>14.12)world.slerp(Q().copy(plunge).multiply(b.bind),ease(14.12+.40*f,14.97+.69*f,t));
      b.orient[j]=world;
      anchor.copy(next);
    }
  }
  // The camera observes the strike from a fixed world point. During the
  // circles it follows the slower centre of the course, not each tailbeat.
  const hold=V(-.079,.015,4.57);
  const firstLoop=center(7.98),secondLoop=center(10.18),outward=center(exitTime);
  const baseY=center(7.04).y;
  const circles=[
    [7.38,center(7.38).x+.40,baseY+.2,5.25],
    [7.95,firstLoop.x+.36,firstLoop.y+.12,5.87],
    [8.52,firstLoop.x-.10,firstLoop.y+.24,6.55],
    [9.15,firstLoop.x-.08,firstLoop.y+.35,6.73],
    [9.84,secondLoop.x+.16,secondLoop.y+.25,6.48],
    [10.48,secondLoop.x-.19,secondLoop.y-.15,6.18],
    [11.23,outward.x-.05,outward.y+.1,5.91],
    [11.91,outward.x+.37,outward.y+.17,5.80],
    [12.47,outward.x+.15,outward.y,5.89]
  ];
  // Pure historical camera positions are also used to project the light paths.
  function reference(t,aspect,p){
    if(t<5.9){
      p.set(at(cameraPath,t,1),at(cameraPath,t,2),at(cameraPath,t,3)).add(shift);
      p.lerp(hold,ease(5.1,5.90,t));
    }else if(t<6.75)p.copy(hold);
    else{
      const track=V(at(circles,t,1),at(circles,t,2),at(circles,t,3));
      const chase=center(t);chase.x+=.596;
      chase.y=baseY+.20;chase.z=5.43;
      chase.lerp(track,ease(7.4,8.14,t));
      p.copy(hold).lerp(chase,ease(6.75,7.43,t));
    }
    // Maintain room above the crest on shorter screens. Each camera hold
    // remains stationary throughout the takeoff and bite.
    p.y+=ease(.72,1.04,aspect)*(
      -.15*(1-ease(0,1.8,t))
      +.145*ease(4.8,5.9,t)*(1-ease(6.75,7.42,t))
      +.12*ease(8.55,9.19,t)*(1-ease(9.48,10.12,t)));
    // The incoming camera descends with the three lights, slowing as
    // the fish comes into view. A linear pre-roll keeps the opening wake.
    const entry=1.60;
    if(t<entry)p.y+=2.3*(t<0?1-2*t/entry:(1-t/entry)**2);
    return p;
  }
  const farSide=center(12.84),release=center(15.62);
  function cameraPosition(t,aspect,p){
    reference(t,aspect,p);
    if(t<=contactTime)return p;
    const tall=ease(.72,1.04,aspect);
    // Start at the exact first-bite horizon. The additional velocity of
    // the plunge grows continuously from zero without a second camera cut.
    const u=Math.max(0,t-13.52);
    p.y=hold.y+.145*tall-down(t)-2.35*(u+.49*Math.expm1(-u/.49));
    p.y-=.19*tall*ease(10.36,11.58,t);
    if(t>exitTime){
      p.x=mix(p.x,farSide.x+.60,ease(exitTime,12.73,t));
      p.x=mix(p.x,center(t-.19).x-.22,ease(12.95,13.65,t));
      p.x=mix(p.x,release.x,ease(14.26,15.58,t));
      p.x+=.22*ease(13.87,14.48,t)*(1-ease(14.91,15.79,t));
      p.z=mix(p.z,release.z+mix(4.69,6.43,ease(.48,1.08,aspect)),ease(13.48,14.94,t));
    }
    return p;
  }
  function frameCamera(t,aspect){
    cameraPosition(t,aspect,camera.position);
    camera.aspect=aspect;
    camera.fov=2*Math.atan(.235/Math.min(1.06,aspect))/rad;
    camera.near=.04;camera.far=55;
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  }
  const parent=Q(),angle=Q();
  function pose(time,aspect,skip=false){
    const t=clamp(time,0,duration),s=t*hz,i=Math.min(n-1,Math.floor(s));
    center(t,fish.position);if(skip)fish.position.sub(delta(t));
    if(t>contactTime)fish.position.y-=fishDrop(t);
    poseHead(t);
    parent.copy(fish.quaternion).multiply(bone('Root').quaternion);
    for(const b of spine){
       angle.copy(b.orient[i]).slerp(b.orient[i+1],s-i);
       b.joint.quaternion.copy(parent).invert().multiply(angle);
       parent.copy(angle);
    }
    fish.updateMatrixWorld(true);
    frameCamera(t,aspect);
    return cycles(t);
  }
  pose.delta=delta;pose.cameraPosition=cameraPosition;
  pose.lightDrop=lightDrop;pose.reference=reference;pose.center=center;
  pose.caudal=()=>spine.slice(3).map(b=>b.joint.getWorldPosition(V()).toArray())
    .concat([spine[7].joint.localToWorld(V(0,spine[7].length,0)).toArray()]);
  return pose;
}
