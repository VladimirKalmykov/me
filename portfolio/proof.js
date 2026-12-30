// Coordinates are half the 3100 x 2427 print plate. Keep strokes in the
// same registration as uv() throughout the flat proof and the hand-off.
DesignAssets.define('proof',(canvas,trim)=>{
  const NS='http://www.w3.org/2000/svg';
  function add(parent,tag,attrs){
    const n=document.createElementNS(NS,tag);
    for(const [key,value] of Object.entries(attrs))n.setAttribute(key,value);
    parent.append(n);
    return n;
  }
  // Build and sample off-document. Measuring each newly attached SVG path
  // would otherwise force a synchronous layout per stroke.
  const root=add(document.createDocumentFragment(),'svg',{'aria-hidden':true,fill:'none',
    'stroke-linejoin':'round','stroke-linecap':'round',preserveAspectRatio:'none',class:'proof'});
  Object.assign(root.style,{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none',visibility:'hidden'});
  const mint='#76f8d3',ice='#c7ffee',blue='#74ccda',gold='#ffc883',dim='#488d93';
  const list=[];
  function line(d,start,span,w=1,c=mint,tip=false,transform='',scale=1){
    const parts=d.split(/(?=M)/);
    if(parts.length>1){
      parts.forEach((p,i)=>line(p,start+span*i/parts.length,span/parts.length,w,c,tip,transform,scale));
      return;
    }
    const attrs={d,stroke:c};
    if(transform)attrs.transform=transform;
    const path=add(root,'path',attrs),len=path.getTotalLength();
    path.style.visibility='hidden';
    const point=tip?add(root,'circle',{fill:tip===2?gold:ice,transform:transform||'',visibility:'hidden'}):null;
    list.push({path,len,start,span,w:w/scale,point,scale,progress:0});
  }
  function strokes(paths,time,step,span,w,c,tip=false){
    paths.forEach((path,i)=>line(path,time+i*step,span,w,c,tip));
  }
  // One pen per half of the cutting path. Folds meet at the four corners.
  const {l,r,t,b,x0,x1,y0,y1}=trim;
  line('M'+l+' '+y0+'H'+r+'V'+t+'H'+x1+'V'+b+'H'+r+'V'+y1,0,555,1.18,mint,true);
  line('M'+r+' '+y1+'H'+l+'V'+b+'H'+x0+'V'+t+'H'+l+'V'+y0,40,555,1.18,mint,true);
  for(const [x,y,dx,dy] of [[l,t,r-l,0],[r,t,0,b-t],[r,b,l-r,0],[l,b,0,t-b]]){
    const sx=x===l?-1:1,sy=y===t?-1:1;
    line('M'+x+' '+y+'l'+dx+' '+dy,254,392,.74,'#489d98',true);
    line('M'+(x+sx*10)+' '+y+'h'+sx*18,326,92,.82,ice);
    line('M'+x+' '+(y+sy*10)+'v'+sy*18,366,92,.82,ice);
  }
  const firstIllustration=list.length;
  // An orbital engraving in register with the foil on the printed plate.
  for(let i=0;i<32;i++){
    const g='translate(966 605) rotate('+(-66+i*3)+')';
    line('M-342 0a342 190 0 1 0 684 0a342 190 0 1 0-684 0',600+i*28,650,i%4?.67:1,
      i%4?blue:gold,i%8===0,g);
  }
  line('M816 605a150 150 0 1 0 300 0a150 150 0 1 0-300 0',1320,682,1,gold,2);
  line('M838 605a128 128 0 1 1 256 0a128 128 0 1 1-256 0',1520,701,.91,ice,true);
  // Single-line letters keep the signature legible on the smallest proof.
  const type={
    L:'M3 1V57H41',U:'M2 1V39C2 64 43 64 43 39V1',M:'M2 58V1L26 56L50 1V58',
    E:'M43 2H3V57H43M4 29H36',R:'M2 58V2H27C51 2 50 31 27 31H3M25 31L45 58',
    A:'M0 58L23 1L47 58M10 38H38',N:'M2 58V1L45 58V1',H:'M2 1V58M2 29H45M45 1V58'
  };
  function signature(x,y,s,start){
    const g='translate('+x+' '+y+') scale('+s+')';
    const sign='translate(59 0) scale(2.2)';
    const w=.92;
    const paths=['M98 35A49 49 0 1 0 88 82C44 110 6 74 18 38Q39 -12 98 35',
      'M27 70C5 21 70 -6 90 37C110 80 59 103 39 81Q81 91 81 51Q69 4 31 35Q21 44 27 70',
      'M65 32A23 23 0 1 0 72 68'];
    paths.forEach((d,i)=>line(d,start+53*i,253,w,mint,i===0,g+' '+sign,s*2.2));
    const letters='LUMERA';
    let dx=0;
    for(const [i,ch] of [...letters].entries()){
      line(type[ch],start+133+i*27,126,w,ice,false,g+' translate('+dx+' 239)',s);
      dx+=ch==='M'?65:ch==='L'?53:57;
    }
  }
  signature(257.5,261,.473,698);
  signature(65,275,.331,1100);
  signature(1372.5,275,.331,1220);
  {
    // Outlines from the approved display.svg, decomposed into pen strokes.
    const glyphs={
          "T": "M2 9H132L136 50H134C128 24 119 12 96 12H79V146C79 160 84 163 100 163V165H39V163C55 163 60 160 60 146V12H40C15 12 6 24 0 50H-2Z",
          "i": "M1 165V163Q13 163 13 151V80Q13 69 1 69V67Q19 66 29 60V151Q29 163 41 163V165ZM10 31A10 10 0 1 0 30 31A10 10 0 1 0 10 31Z",
          "m": "M0 165V163Q12 163 12 151V79Q12 68 0 68V66Q17 65 28 59V84C38 69 49 60 64 60C82 60 90 69 94 85C104 69 116 60 131 60C152 60 161 73 161 96V151Q161 163 173 163V165H133V163Q145 163 145 151V94C145 74 140 65 127 65C114 65 103 75 95 89V151Q95 163 107 163V165H67V163Q79 163 79 151V94C79 74 74 65 61 65C48 65 36 76 28 89V151Q28 163 40 163V165Z",
          "e": "M18 104C15 141 33 161 56 161Q76 161 90 140L92 141C82 159 68 168 48 168C21 168 0 147 0 115C0 82 20 60 49 60C76 60 92 78 92 104ZM18.5 101H76C76 76 65 62.4 49 62.4Q25 62.4 18.5 101Z",
          "l": "M0 165V163Q13 163 13 151V20Q13 9 0 9V7Q18 6 29 0V151Q29 163 42 163V165Z",
          "s": "M66 61V92H64C61 75 50 62.5 33 62.5C19 62.5 12 70 12 80C12 105 72 98 72 135C72 155 57 168 36 168C20 168 10 158 3 166H1V133H3C7 153 18 165 36 165C51 165 61 157 61 145C61 117 0 124 0 89C0 72 14 60 33 60C45 60 57 69 64 61Z",
          "G": "M150 3V56H148C140 23 119 4 87 4C44 4 23 39 23 85C23 132 47 165 87 165Q119 165 135 146V112C135 97 131 94 113 94V92H170V94C157 94 154 98 154 112V146C134 161 111 168 87 168C39 168 0 135 0 85C0 35 39 1 87 1C124 1 140 20 148 3Z",
          "o": "M0 114C0 82 24 60 53 60C84 60 106 83 106 114C106 145 83 168 53 168C24 168 0 146 0 114ZM18 114C18 143 30 165.4 53 165.4C76 165.4 88 143 88 114C88 85 76 62.6 53 62.6C30 62.6 18 85 18 114Z",
          "w": "M0 62H43V64C30 64 28 70 32 79L59 145L85 78C81 68 77 64 67 64V62H110V64C98 64 96 70 100 79L127 145L151 80C155 69 152 64 140 64V62H173V64C164 64 159 68 154 81L121 168H118L86.5 82L53 168H50L14 78C10 68 7 64 0 64Z"
    };
    for(const [text,x,y,sx,sy,offset,t0] of [
      ['Timeless',258,484,.4285,.5,[0,133,177,351,445,488,587,665],986],
      ['Glow',265,593,.515,.515,[0,173,216,313],1292]
    ]){
      for(const [i,ch] of [...text].entries()){
        const tr='translate('+x+' '+y+') scale('+sx+' '+sy+') translate('+offset[i]+' 0)';
        line(glyphs[ch],t0+i*44,287,.83,'#ffd391',false,tr,(sx+sy)/2);
      }
    }
  }
  // Secondary copy and the icons on the two narrow flaps.
  strokes(['M261 742H548','M262 757H448','M116 442V712','M117 817V862',
    'M82 890H155','M82 916H152','M69 940H167','M1375 828H1487','M1398 931H1469',
    'M1387 950H1473'],1402,35,181,.74,blue);
  for(let i=0;i<4;i++){
    const y=450+i*112;
    line('M1455 '+y+'a24 24 0 1 1-48 0a24 24 0 1 1 48 0',1350+i*96,226,.88,gold);
    if(i<3)line('M1389 '+(y+39)+'h86',1500+i*96,178,.7,blue);
  }
  strokes(['M1431 464Q1419 447 1431 437Q1444 447 1431 464Q1415 463 1415 446Q1428 447 1431 464Q1445 463 1448 446Q1432 452 1431 464',
    'M1415 560L1427 560L1437 553L1444 568L1435 573L1425 565L1425 573',
    'M1415 668Q1424 674 1432 668Q1440 664 1447 668M1415 677Q1424 683 1432 677Q1440 673 1447 677',
    'M1427 773Q1427 790 1414 790Q1427 790 1427 804Q1427 790 1442 790Q1427 790 1427 773'],1540,96,187,.86,mint);
  // Dash lengths are local to each path, including small counterforms.
  // A point follows the actual travelled distance, never a bounding rect.
  let lastScale=-1,lastW=0,lastH=0;
  function update(ms,alpha,viewW,viewH,depth){
    const visible=ms>0&&alpha>0;
    root.style.display=visible?'block':'none';
    if(!visible)return;
    root.style.visibility='visible';
    root.style.opacity=alpha;
    root.style.transform=depth?'translateX('+(-depth*17)+'%) scale('+(1-.58*depth)+')':'none';
    const units=viewW/canvas.clientWidth;
    if(lastW!==viewW||lastH!==viewH){
      lastW=viewW;lastH=viewH;
      root.setAttribute('viewBox',[(l+r-viewW)/2,(t+b-viewH)/2,viewW,viewH].join(' '));
    }
    for(const s of list){
      const {path,point,len,start,span}=s;
      if(units!==lastScale){
        const narrow=units>3.24;
        path.setAttribute('stroke-width',units*s.w*(narrow?.84:1));
        if(point)point.setAttribute('r',units*(narrow?1.23:1.65)/s.scale);
      }
      const u=Math.min(1,Math.max(0,(ms-start)/span));
      if(u===s.progress)continue;
      s.progress=u;
      const distance=len*u*(1+.39*(1-u)*(2*u-1));
      path.style.visibility=u?'visible':'hidden';
      path.setAttribute('stroke-dasharray',u===1?'none':distance+' '+(len+1));
      if(point){
        point.setAttribute('visibility',u&&u<1?'visible':'hidden');
        if(u&&u<1){
          const q=path.getPointAtLength(distance);
          point.setAttribute('cx',q.x);point.setAttribute('cy',q.y);
        }
      }
    }
    lastScale=units;
  }
  // Reuse the registered vector strokes on a physical lid. Sample once per
  // design, never rasterise the page or copy its DOM into the product row.
  const lid=[];
  update.prepareLid=async ()=>{
    let slice=performance.now();
    for(const {path,len,start,span,scale,w} of list.slice(firstIllustration)){
      if(performance.now()-slice>8){
        await new Promise(resolve=>requestAnimationFrame(resolve));
        slice=performance.now();
      }
      const matrix=path.transform.baseVal.consolidate()?.matrix;
      const samples=Math.max(2,Math.ceil(len*scale/7));
      const vertices=[];
      for(let i=0;i<=samples;i++){
        const p=path.getPointAtLength(len*i/samples);
        const q=matrix?p.matrixTransform(matrix):p;
        if(q.x<l-1||q.x>r+1||q.y<t-1||q.y>b+1)continue;
        vertices.push([(q.x-l)/(r-l)-.5,.5-(q.y-t)/(b-t)]);
      }
      if(vertices.length>1)lid.push({vertices,start,span,w,scale});
    }
    canvas.parentElement.append(root);
  };
  update.drawLid=(pen,width,height,z)=>{
    for(const stroke of lid){
      const {start,span,w,scale}=stroke;
      const vertices=stroke.vertices.map(([x,y])=>[x*width,y*height,z]);
      const at=93+(start-600)*.139;
      pen.path(vertices,at,at+Math.min(139,span*.21+42),w*scale>.94?0x9cffe5:0x58ccb7,
        Math.min(.89,Math.max(.49,w*scale*.77)));
    }
  };
  update.finish=Math.ceil(Math.max(...list.map(s=>s.start+s.span)));
  return update;
});
