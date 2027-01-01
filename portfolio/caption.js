// Shared by the upright service names and the distant underwater lettering.
export function captionInk(text,color,finish='hatched'){
  // Rasterise once before the flight, using the same metrics for both finishes.
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d',{willReadFrequently:true});
  const font='800 152px Geologica,sans-serif',pad=8;
  c.font=font;c.letterSpacing='5px';
  const metrics=c.measureText(text);
  const baseline=pad+Math.ceil(metrics.actualBoundingBoxAscent);
  canvas.width=2*pad+Math.ceil(metrics.width);
  canvas.height=baseline+Math.ceil(metrics.actualBoundingBoxDescent)+pad;
  c.font=font;c.letterSpacing='5px';
  const label={canvas,baseline,advance:metrics.width};
  if(finish==='solid'){
    c.fillStyle=color;
    c.fillText(text,pad,baseline);
    return label;
  }
  const body=c.createLinearGradient(0,pad,0,baseline);
  body.addColorStop(0,color+'63');body.addColorStop(1,color+'2c');
  c.fillStyle=body;c.fillText(text,pad,baseline);
  // Hatch inside the glyphs once, preserving their translucent ink.
  c.globalCompositeOperation='source-atop';
  c.lineWidth=1.4;c.strokeStyle='#d8fbff';c.beginPath();
  for(let u=-canvas.height;u<canvas.width;u+=7){
    c.moveTo(u,canvas.height);c.lineTo(u+canvas.height,0);
  }
  c.stroke();
  c.globalCompositeOperation='source-over';
  c.lineJoin='round';c.strokeStyle=color;c.lineWidth=2.05;
  c.strokeText(text,pad,baseline);
  return label;
}
