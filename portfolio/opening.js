// Local adaptation of ../styleguide/sculpture.js for the landing page.
// The projection, palette, geometry, bloom and pose interpolation are shared
// with the approved samples. Only entry, titles and playback are local.
// A bundle of light filaments in a common 1000 x 800 projection.
// Full detail at rest, shared geometry for the surface and its moving lights.
DesignAssets.define('opening',() => {
  const canvas = document.getElementById('form');
  const overlay = document.getElementById('sparks');
  const ink = canvas.getContext('2d');
  const glow = overlay.getContext('2d');
  const { sin, cos, PI, pow } = Math;
  const turn = 2 * PI;
  const section=document.getElementById('start');
  const heading=document.getElementById('service');
  const toggle=section.querySelector('.light-control');
  const forward=section.querySelector('.jump');
  const forms=[];
  function register(id){
    const form=DesignAssets.get(id);
    forms[form.index]=form;
    return form.index;
  }
  let shape = 2;
  let paths = [];
  const lights = Array.from({length: 10}, (_, i) => ({
    position: (i*.382 + .044) % 1,
    speed: (1 + i%3*.15) / 22600
  }));

  function project(t, v, shapeIndex = shape) {
    const [x,y,z]=forms[shapeIndex].point(t,v);
    const tilt = .32, roll = shapeIndex === 1 ? -.29 : -.54;
    const yy = cos(tilt) * y + sin(tilt) * z;
    const depth = -sin(tilt) * y + cos(tilt) * z;
    const scale = 1 + depth / 1800;
    return [
      (shapeIndex === 0 ? 462 : 500) + (x * cos(roll) - yy * sin(roll)) * scale * 1.1,
      394 + (x * sin(roll) + yy * cos(roll)) * scale * .94,
      depth
    ];
  }

  function track(v, count) {
    return Array.from({ length: count + 1 }, (_, i) => project(i * turn / count, v));
  }

  function line(context, points, start, end, color, width) {
    context.beginPath();
    context.moveTo(points[start][0], points[start][1]);
    for (let i = start + 1; i <= end; i++) context.lineTo(points[i][0], points[i][1]);
    context.strokeStyle = color;
    context.lineWidth = width;
    context.stroke();
  }

  function star(context, x, y, size, warm) {
    const rgb = warm ? '255,152,73' : '85,255,226';
    const halo = context.createRadialGradient(x,y,0,x,y,size * 10);
    halo.addColorStop(0, 'rgba(' + rgb + ',.95)');
    halo.addColorStop(.13, 'rgba(' + rgb + ',.48)');
    halo.addColorStop(.35, 'rgba(' + rgb + ',.12)');
    halo.addColorStop(1, 'rgba(' + rgb + ',0)');
    context.fillStyle = halo;
    context.fillRect(x-size*10,y-size*10,size*20,size*20);
    context.fillStyle = warm ? '#ffe9cc' : '#dcfff9';
    context.beginPath();
    context.arc(x, y, size, 0, turn);
    context.fill();
  }

  function construction(portion=1) {
    ink.save();
    ink.translate(500,400);
    ink.rotate(-.48);
    for (const [r, h, dash] of [[467,237,[]],[475,246,[1,6]],[399,300,[3,7]]]) {
      ink.beginPath();
      ink.setLineDash(dash);
      ink.ellipse(0,0,r,h,0,0,turn*portion);
      ink.strokeStyle = '#92bed257';
      ink.lineWidth = .85;
      ink.stroke();
    }
    ink.setLineDash([]);
    for (let i = 0; i < 200*portion; i++) {
      const t = i / 200 * turn;
      const length = i % 10 === 0 ? 11 : 4;
      ink.beginPath();
      ink.moveTo(467 * cos(t),237 * sin(t));
      ink.lineTo((467 - length) * cos(t),(237 - length) * sin(t));
      ink.strokeStyle = '#9bcfd491'; ink.stroke();
    }
    const base = getComputedStyle(canvas).getPropertyValue('--base').trim();
    for (const t of [.18, 1.79, 3.29, 4.8]) {
      if(t>turn*portion)break;
      const x = 467 * cos(t), y = 237 * sin(t);
      ink.fillStyle = base; ink.strokeStyle = '#c4eded';
      ink.beginPath(); ink.arc(x,y,5,0,turn); ink.fill(); ink.stroke();
      ink.fillStyle = '#c4eded'; ink.fillRect(x-1.5,y-1.5,3,3);
    }
    ink.restore();
  }

  const backdrop = document.createElement('canvas');
  const blur = document.createElement('canvas');
  blur.width = 500; blur.height = 400;
  const buffer = blur.getContext('2d');
  const diffuse = document.createElement('canvas');
  diffuse.width = 250; diffuse.height = 200;
  const haze = diffuse.getContext('2d');
  let seed, dotted;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  const stars=document.createElement('canvas');
  function draw(backdropOnly=false) {
    const size = Math.min(2400, Math.max(960, Math.round(canvas.clientWidth * Math.max(1.5, devicePixelRatio))));
    for (const ctx of [ink,glow]) {
      ctx.canvas.width = size;
      ctx.canvas.height = Math.round(size * .8);
      ctx.scale(size / 1000, size / 1000);
    }

    seed = 9;
    for (let i = 0; i < 2300; i++) {
      const a = random() * turn;
      const d = Math.sqrt(random());
      const x = 500 + 475 * d * cos(a);
      const y = 400 + 390 * d * sin(a);
      const r = .45 + random() ** 5 * 1.6;
      ink.fillStyle = 'rgba(168,216,233,' + random() * (1 - d * .9) * .83 + ')';
      ink.fillRect(x,y,r,r);
    }
    if(stars.width!==size){
      stars.width=size;
      stars.height=canvas.height;
      stars.getContext('2d').drawImage(canvas,0,0);
    }
    construction();
    dustSeed = seed;
    if (backdrop.width !== size) {
      backdrop.width = size;
      backdrop.height = canvas.height;
      backdrop.getContext('2d').drawImage(canvas,0,0);
    }
    const count = 640;
    if(backdropOnly){
      if(!paths.length){
        paths=rails.slice(0,10).map(v=>track(v,count));
        dotted=rails.slice(10).map(v=>track(v,count));
      }
      return;
    }
    const fibers = 100;
    const mesh = Array.from({length: fibers + 1}, (_, i) => track(i / fibers, count));
    const sections = [];
    for (let i = 0; i < count; i += 8) sections.push(i);
    const middle = mesh[fibers / 2];
    sections.sort((a,b) => middle[a][2] - middle[b][2]);
    ink.globalCompositeOperation = 'lighter';
    for (const i of sections) {
      const t = turn * (i+4) / count;
      for (let j = 0; j <= fibers; j++) {
        const curve = mesh[j];
        const u = j / fibers;
        const front = Math.max(.05, Math.min(1,(curve[i][2] + 195) / 350));
        const shine = .25 + .75 * pow(cos(2.7*t + u*2.1), 6);
        const light = .13 + .58 * front + .31 * shine;
        const mix = .5 + .5 * sin(t*2 + u*3 + .4);
        const opacity = light * (.45 + .35 * cos(j * 2.42) + (j%9===0 ? .32 : 0));
        const rgb = [32 + 87*shine, 115 + 125*mix, 245 - 42*mix];
        const color = 'rgba(' + rgb.join(',') + ',' + opacity + ')';
        line(ink, curve, i, i+8, color, j%9===0 ? 1.4 : .85);
      }
    }

    paths = rails.slice(0,10).map(v => track(v, count));
    dotted = rails.slice(10).map(v => track(v, count));
    drawRails(count);
    bloom(false);
    signals();
  }

  function drawRails(count) {
    paths.forEach((p,i) => {
      const warm = i === 1 || i === 8;
      line(ink, p, 0, count, warm ? '#ff9e5da6' : '#8ce7f56c', warm ? 1.25 : .85);
      if (warm) {
        ink.setLineDash([1.5,8]);
        line(ink,dotted[i===1?0:1],0,count,'#ffbf8480',1.5);
        ink.setLineDash([]);
      }
      for (let n = 0; n < 95; n++) {
        const [x,y] = p[Math.floor(random()*count)];
        const r = .55 + random() ** 4 * 1.8;
        ink.fillStyle = warm ? '#ffb47788' : '#86ebf490';
        ink.fillRect(x + 3 * random(),y + 3 * random(),r,r);
      }
    });
    ink.globalCompositeOperation = 'source-over';
  }

  // Add diffuse light without blurring the fine lines. Limit the filter to
  // a small offscreen buffer while moving, even on high-density phones.
  function bloom(moving) {
    buffer.clearRect(0,0,500,400);
    buffer.drawImage(canvas,0,0,500,400);
    ink.save();
    ink.globalCompositeOperation = 'lighter';
    ink.globalAlpha = .6;
    if (moving) {
      haze.clearRect(0,0,250,200);
      haze.filter = 'blur(3.85px)';
      haze.drawImage(blur,0,0,250,200);
      ink.drawImage(diffuse,0,0,1000,800);
    } else {
      ink.filter = 'blur(' + (canvas.width / 65) + 'px)';
      ink.drawImage(blur,0,0,1000,800);
    }
    ink.restore();
  }

  // A wave has two open ends. Reflect the light at its tip instead of
  // teleporting it across the canvas. Closed filaments simply wrap around.
  function moveLights(delta) {
    for (const light of lights) {
      light.position += delta*light.speed;
      if (light.position > 1 || light.position < 0) {
        if (pose[1] > .001) {
          light.position = light.position > 1 ? 2-light.position : -light.position;
          light.speed *= -1;
        } else {
          light.position -= Math.floor(light.position);
        }
      }
    }
  }

  function signals() {
    glow.clearRect(0,0,1000,800);
    glow.globalCompositeOperation = 'lighter';
    paths.forEach((curve, i) => {
      const warm = i === 1 || i === 8;
      const pos = lights[i].position * (curve.length - 1);
      const k = Math.min(curve.length-2, Math.floor(pos));
      const direction = Math.sign(lights[i].speed);
      const [x,y] = curve[k];
      const dx = curve[k+1][0] - x, dy = curve[k+1][1] - y;
      for (let l = 1; l < 21; l++) {
        const segment = k-l*direction;
        if (segment < 0 || segment >= curve.length-1) break;
        glow.globalAlpha = .94 - l * .044;
        line(glow,curve,segment,segment+1,warm ? '#ffac59' : '#83ffec',2.1 - l*.068);
      }
      glow.globalAlpha = 1;
      star(glow, x + dx * (pos-k), y + dy * (pos-k), warm ? 4.1 : 2.5, warm);
    });
  }

  // One set of coordinates per filament. Sample the identical parameter (t,v)
  // in all three poses, including the two dotted rails and all ten light tracks.
  const samples = 160;
  const rails = [-.21,-.09,.02,.16,.38,.62,.78,.96,1.08,1.18,-.11,1.1];
  const poses = [];
  const pose = [0,0,1];
  const velocity = [0,0,0];
  let transition = null;
  let movingMesh;
  let dustSeed;

  function sampleMesh(form) {
    const mesh = [];
    for (let j = 0; j <= 100 + rails.length; j++) {
      const count = j <= 100 ? samples : 640;
      const v = j <= 100 ? j/100 : rails[j-101];
      const row = new Float32Array(3*(count+1));
      for (let i = 0; i <= count; i++) row.set(project(i*turn/count, v, form),i*3);
      mesh.push(row);
    }
    return mesh;
  }

  function prepare() {
    // Cache only poses already visited. Unloaded poses have zero weight.
    if(!poses[shape])poses[shape]=sampleMesh(shape);
    if(!movingMesh)movingMesh=poses[shape].map(row=>new Float32Array(row.length));
  }

  // A bend in depth plus an outward arc keeps the bundle open as the two
  // ends of the wave join. All three corrections vanish at the vertices.
  function deform() {
    const [a,b,c] = pose;
    const [knot=poses[shape],wavePose=poses[shape],orbitPose=poses[shape]]=poses;
    const wave = 4*a*b, orbit = 4*a*c, loop = 4*b*c;
    const width = 1 + .55*wave + .16*orbit + .18*loop;
    const height = 1 + .34*wave + .23*orbit + .55*loop;
    const bend = .35*wave - .23*orbit + .42*loop;
    for (let j = 0; j < movingMesh.length; j++) {
      const p = knot[j], q = wavePose[j], r = orbitPose[j], row = movingMesh[j];
      for (let k = 0; k < row.length; k += 3) {
        const x = a*p[k] + b*q[k] + c*r[k] - 500;
        const y = a*p[k+1] + b*q[k+1] + c*r[k+1] - 400;
        const z = a*p[k+2] + b*q[k+2] + c*r[k+2];
        row[k] = 500 + width*x + z*bend*.45;
        row[k+1] = 400 + height*y + z*bend;
        row[k+2] = z - y*bend;
      }
    }
  }

  // Keep the fine strokes and the same depth-dependent colour during travel.
  // Batch neighbouring segments and reuse their tints instead of parsing a
  // fresh colour for each of the 8080 segments of the resting pose each frame.
  const span = 10;
  const pigment = [];
  function pigments() {
    for (let j = 0; j <= 100; j++) {
      for (let i = 0; i < samples; i += span) {
        const t = turn * (i+span/2) / samples;
        const shine = .25 + .75 * pow(cos(2.7*t + j*.021), 6);
        const mix = .5 + .5 * sin(t*2 + j*.03 + .4);
        pigment.push({
          rgb: 'rgb(' + [32 + 87*shine, 115 + 125*mix, 245 - 42*mix].join(',') + ')',
          base: .13 + .31*shine,
          alpha: .45 + .35*cos(j*2.42) + (j%9 === 0 ? .32 : 0)
        });
      }
    }
  }

  function drawMotion(reveal=1) {
    deform();
    ink.clearRect(0,0,1000,801);
    if(reveal<1){
      ink.globalAlpha=reveal;
      ink.drawImage(stars,0,0,1000,800);
      ink.globalAlpha=1;
      construction(Math.min(1,reveal*1.38));
    }else ink.drawImage(backdrop,0,0,1000,800);
    ink.globalCompositeOperation = 'lighter';
    let index = 0;
    for (let j = 0; j <= 100; j++) {
      const row = movingMesh[j];
      const length=Math.min(samples,Math.max(0,Math.ceil(samples*(reveal*1.32-.32*j/100))));
      ink.lineWidth = j%9 === 0 ? 1.4 : .85;
      for (let k = 0; k < samples*3; k += span*3) {
        const color = pigment[index++];
        if(k>=length*3)continue;
        const depth = row[k+3*(span/2)+2];
        const front = Math.max(.05,Math.min(1,(depth+195)/350));
        ink.strokeStyle = color.rgb;
        ink.globalAlpha = Math.min(1,color.alpha*(color.base + .58*front));
        ink.beginPath();
        ink.moveTo(row[k],row[k+1]);
        for (let p = k+3; p <= Math.min(length*3,k+3*span); p += 3) ink.lineTo(row[p], row[p+1]);
        ink.stroke();
      }
    }
    ink.globalAlpha = 1;
    for (let j = 0; j < rails.length; j++) {
      const row = movingMesh[j+101];
      const curve = j < 10 ? paths[j] : dotted[j-10];
      for (let i = 0; i < curve.length; i++) {
        curve[i][0] = row[i*3];
        curve[i][1] = row[i*3+1];
      }
    }
    seed = dustSeed;
    if(reveal<1){
      glow.clearRect(0,0,1000,800);
      paths.forEach((curve,i)=>{
        const n=Math.min(640,Math.floor(640*(reveal*1.3-.3*i/9)));
        if(n<1)return;
        const warm=i===1||i===8;
        line(ink,curve,0,n,warm?'#ff9e5da6':'#8ce7f56c',1.2);
        star(glow,curve[n][0],curve[n][1],warm?3:2,warm);
      });
      ink.globalCompositeOperation='source-over';
    }else{
      drawRails(640);
      signals();
    }
    bloom(true);
  }

  const {reduced}=DesignMotion;
  const readingTime=1618;
  let stopped=false,frozen=false,dirty=true,entry=0,shown=-1,reading=-1;
  let opacity=1,shift=0;
  function title(i,alpha=1,offset=0){
    if(shown!==i){
      const line=document.createElement('span');
      line.textContent=forms[i].title[1];
      heading.replaceChildren(document.createTextNode(forms[i].title[0]+' '),line);
      heading.classList.toggle('long',i===1);
      shown=i;
    }
    opacity=alpha;
    shift=offset;
    heading.style.opacity=alpha;
    heading.style.transform='translateX('+offset+'px)';
  }
  function pointToNext(){
    const next=DesignMotion.nextId;
    forward.setAttribute('href','#'+next);
  }
  function updateToggle(){
    toggle.hidden=reduced.matches;
    toggle.textContent=stopped?'Продолжить показ':'Приостановить показ';
  }

  function settle() {
    transition = null;
    title(shape);
    canvas.removeAttribute('data-morphing');
    pose.forEach((_, i) => { pose[i] = Number(i === shape); });
    velocity.fill(0);
    if(entry<840)drawMotion(entry/840);
    else draw();
  }

  function choose(id) {
    const next=register(id);
    if(next===shape)return;
    // Manual navigation may still finish a chosen shape while autoplay is paused.
    frozen=false;
    reading=-1;
    shape=next;
    pointToNext();
    if(reduced.matches){entry=840;return settle()}
    // The first pose may have been displayed with reduced motion.
    for(let i=0;i<pose.length;i++)if(pose[i]&&!poses[i])poses[i]=sampleMesh(i);
    prepare();
    // Carry the current tangent through a new choice. Bound its extrapolation
    // so all three weights remain non-negative, even on a quick reversal.
    let lead = 120;
    velocity.forEach((v,i) => { if (v < 0) lead = Math.min(lead, -pose[i]/v); });
    transition = {
      start: pose.slice(), speed: velocity.slice(), lead,
      duration: 425 + 775*Math.sqrt(Math.max(0,1-pose[next])), elapsed: 0, title:shown, opacity, shift
    };
    canvas.dataset.morphing = 'true';
    invalidate();
  }

  // Geometry and heading share this clock. Entry and sparks use real time.
  const morphRate = 1.5;
  function advance(delta) {
    const job = transition;
    job.elapsed += delta * morphRate;
    if (job.elapsed >= job.duration) return settle();
    const t = job.elapsed/job.duration;
    const progress = t*t*(3-2*t);
    // A reversal before the text changes restores that same heading in place.
    if(job.title===shape){
      title(shape,job.opacity+(1-job.opacity)*progress,job.shift*(1-progress));
    }else if(t<.45){
      const k=Math.min(1,(.45-t)*2.5);
      const alpha=k*k*(3-2*k);
      title(job.title,job.opacity*alpha,(job.shift+26)*alpha-26);
    }else{
      const k=Math.min(1,(t-.45)*2.5);
      title(shape,k*k*(3-2*k),(1-k)*26);
    }
    const rate = 6*t*(1-t)/job.duration;
    const decay = job.lead > 0 ? Math.exp(-job.elapsed/job.lead) : 0;
    for (let i = 0; i < 3; i++) {
      const from = job.start[i] + job.speed[i]*job.lead*(1-decay);
      const distance = Number(i === shape) - from;
      pose[i] = from + progress*distance;
      velocity[i] = rate*distance + (1-progress)*job.speed[i]*decay;
    }
    drawMotion(entry/840);
  }

  function reset(id){
    shape=register(id);
    frozen=false;
    entry=0;reading=-1;transition=null;
    canvas.removeAttribute('data-morphing');
    pose.forEach((_,i)=>{pose[i]=Number(i===shape)});
    velocity.fill(0);
    lights.forEach((s,i)=>{s.position=(i*.382+.044)%1;s.speed=Math.abs(s.speed)});
    pointToNext();
    title(shape);
    dirty=true;
  }
  function render(dt,depth){
    canvas.parentElement.style.setProperty('--retreat',String(1-.42*depth));
    if(dirty){
      dirty=false;
      if(reduced.matches){entry=840;settle()}
      else if(entry<840||transition){prepare();draw(true);drawMotion(entry/840)}
      else draw();
    }
    if(reduced.matches||frozen)return false;
    // An early gesture changes the filament paths while the tips keep drawing.
    const tracing=entry<840;
    if(tracing)entry=Math.min(840,entry+dt);
    else if(!stopped)moveLights(dt);
    if(transition)advance(dt);
    else if(tracing){
      if(entry===840)settle();
      else drawMotion(entry/840);
    }else if(!stopped){
      signals();
      // Start counting on the first settled frame, after the drawing
      // or morph. The shared clock excludes hidden and loading time.
      if(!section.inert&&reading<readingTime){
        reading=reading<0?0:reading+dt;
        if(reading>=readingTime)DesignMotion.finished(section);
      }
    }
    return !stopped||entry<840||Boolean(transition);
  }
  toggle.onclick=()=>{
    DesignMotion.cancelAutomatic();
    frozen=stopped=!stopped;
    if(reading>=readingTime)reading=0;
    updateToggle();
    invalidate();
  };
  pigments();
  updateToggle();
  const invalidate=DesignMotion.clock(section,render,reset,choose);
  reduced.addEventListener('change',()=>{dirty=true;reading=0;updateToggle();invalidate()});
  window.addEventListener('resize',()=>{dirty=true;invalidate()});
});
