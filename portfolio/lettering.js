// One accessible text node. The scene clock also drives the left-to-right reveal.
function printLettering(label){
  const measure=document.createElement('canvas').getContext('2d');
  measure.font='400 100px Caveat';
  function fit(){
    const text=label.textContent;
    const ems=measure.measureText(text).width/100+.035*text.length;
    // Keep room for handwritten overhangs. The reserved line box never moves.
    label.style.setProperty('--fit',96/Math.max(1,ems)+'cqi');
  }
  new MutationObserver(fit).observe(label,{childList:true,subtree:true,characterData:true});
  fit();

  let active=-1,last=-1,complete=false;
  return (part,ms,still)=>{
    // Keep the pen's sampling rate independent of the 3D renderer.
    if(active===part && ms>=last && (complete||(!still && ms<510 && ms-last<22)))return;
    active=part;last=ms;complete=still||ms>=510;
    if(complete){
      label.style.maskImage='none';
      return;
    }
    const t=ms/510;
    const edge=104*(t-.022*Math.sin(4*Math.PI*t))-2;
    label.style.maskImage='linear-gradient(103deg, #000 '+(edge-2)+'%, transparent '+(edge+2)+'%)';
  };
}
