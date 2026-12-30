// The room, contact shadow, paper and wooden rails are separate planes.
// The print is still the original live sheet, viewed head-on throughout.
function printInterior(T,kit,room,sheet,photo,panel,canvasMaterial){
  const {art,ease,circle}=kit;
  const map=new T.Texture(photo);
  map.colorSpace=T.SRGBColorSpace;
  map.needsUpdate=true;
  const wall=panel(room,1,1,new T.MeshBasicMaterial({
    map,transparent:true,depthWrite:false
  }),0,0,-12);
  wall.renderOrder=-5;

  function layer(order){
    const c=art(480,680,2);
    const material=canvasMaterial(c,true);
    material.depthWrite=false;
    panel(sheet,480,680,material,0,0,order).renderOrder=order;
    c.translate(240,340);
    return [c,material];
  }
  // Low, warm light from the left. A broad cast shadow and a shorter
  // contact shadow settle behind the paper at slightly different rates.
  const [shadow,cast]=layer(-2);
  for(const [x,y,blur,color] of [[24,27,46,'#43200964'],[7,8,13,'#25140885']]){
    shadow.shadowColor=color;shadow.shadowBlur=blur;
    shadow.shadowOffsetX=x;shadow.shadowOffsetY=y;
    shadow.fillStyle='#2b190e';
    shadow.fillRect(-157,-251,314,502);
    for(const y of [-261,250])shadow.fillRect(-165,y,330,11);
  }
  const [c,hardware]=layer(1);
  c.lineWidth=1.5;c.strokeStyle='#473021';c.lineJoin='round';
  c.shadowColor='#54290673';c.shadowOffsetY=4;c.shadowOffsetX=2;c.shadowBlur=4;
  c.beginPath();c.moveTo(-128,-258);c.lineTo(0,-304);c.lineTo(128,-258);c.stroke();
  circle(c,0,-303,4,'#3e2517');
  c.shadowColor='transparent';
  circle(c,-.6,-304,2.9,'#bb8343');circle(c,-1.6,-305,1.1,'#ffe5ae');
  for(const y of [-262,250]){
    const wood=c.createLinearGradient(0,y,0,y+12);
    for(const [n,color] of [[0,'#d39a59'],[.14,'#935932'],[.74,'#6b361d'],[1,'#391e14']])
      wood.addColorStop(n,color);
    c.fillStyle=wood;c.fillRect(-165,y,330,12);
    c.lineWidth=.48;
    for(let j=0;j<12;j++){
      c.strokeStyle=j%2?'#411d1485':'#d09e5a6b';
      c.beginPath();c.moveTo(-165,y+j);
      c.bezierCurveTo(-86,y+j+2*Math.sin(j),43,y+j-1,165,y+j+.45);c.stroke();
    }
    for(const x of [-154,154]){
      circle(c,x,y+6,1.85,'#422011');circle(c,x-.4,y+5.5,1.26,'#ce9c61');
    }
  }
  return (age,aspect,scale,offset)=>{
    const {stacked}=kit.viewport;
    const mount=ease(age,0,1050);
    const field=Math.max(660,855/aspect);
    // Only the backdrop can lose a little floor. Keep the lamp, console
    // and the whole print within the free space, even on narrow screens.
    const available=field*(stacked?.958:.862);
    const side=Math.min(available*1.15,field*aspect*(stacked?.997:.785));
    const height=Math.min(available,side);
    const center=height/2-side*.385;
    const push=1+.075*(1-mount)+.023*ease(age,850,3042);
    wall.visible=age>0;
    if(wall.visible){
      wall.material.opacity=ease(age,0,735);
      map.repeat.y=height/side;map.offset.y=1-map.repeat.y;
      wall.scale.set(side*push,height*push,1);
      wall.position.y=center*(1-push);
    }
    const target=side*.555/504*push;
    sheet.scale.setScalar(scale+(target-scale)*mount);
    sheet.position.y=offset+(center-offset)*mount;
    hardware.opacity=ease(age,430,930);
    cast.opacity=ease(age,260,1050);
  };
}
