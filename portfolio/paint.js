// Reveal the actual print through a moving brush. All geometry is in the
// same half-pixel plate coordinates as the pen paths, even on the glass.
DesignAssets.define('paint',(()=>{
  // Hand the wet canvas from the display to the flat proof in the same
  // frame. Each scene owns a viewport, but the ink only needs one buffer.
  let brush;
  return ()=>{
    const layer=document.createElement('div');
    layer.className='print-ink';
    layer.setAttribute('aria-hidden','true');
    brush??=createBrush();
    const draw=brush.bind(null,layer);
    draw.layer=layer;
    return draw;
  };
  function createBrush(){
    const paint=document.createElement('canvas');
    const ctx=paint.getContext('2d'),width=1550,height=1213.5;
    const {l,r,t,b,x0,x1,y0,y1}=DesignAssets.get('plate').trim;
    const sheet=new Path2D();
    sheet.rect(l,y0,r-l,y1-y0);
    sheet.rect(x0,t,x1-x0,b-t);
    // A compact, uneven fan of bristles. Reuse one tip for every dab. The
    // leading edge follows the tangent, so the texture turns with a curl.
    const nib=document.createElement('canvas');
    nib.width=108;nib.height=192;
    const tip=nib.getContext('2d');
    for(let y=0;y<192;y++){
      const q=(y-96)/96;
      const grain=Math.sin(y*1.724+Math.cos(9*y))*.5+.5;
      const length=69-29*q*q+8*Math.sin(y*.26)+22*grain;
      tip.globalAlpha=(1-q**8)*(.42+.58*grain);
      tip.fillRect(0,y,length,1);
    }
    const runs=[];
    function brush(start,span,size,d,clip){
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('d',d);
      const len=path.getTotalLength();
      const count=Math.ceil(len/Math.max(2,size*.046));
      runs.push({start,span,size,clip,path,len,count,drawn:0});
    }
    const hair=new Path2D('M885 251C848 230 807 259 770 309C706 388 719 424 697 499C683 549 666 619 723 648C770 675 716 704 736 758Q749 823 935 874L930 683L894 596C832 610 784 498 779 420Q760 355 838 328C893 332 982 416 1011 400L1008 474L1030 549L1084 527Q1096 434 1052 359C1016 287 953 220 885 251Z');
    const face=new Path2D('M837 326C766 345 770 384 794 465Q794 504 816 525C837 547 844 598 861 601C893 610 948 587 975 555Q998 530 1007 475C1063 447 1044 356 1011 402C967 426 931 348 837 326Z');
    const figure=new Path2D('M723 645C622 639 615 715 609 781L605 856C601 921 571 927 553 1014H1338C1333 931 1280 849 1271 803Q1304 731 1265 661L1280 604C1294 576 1229 575 1210 547Q1195 526 1147 533C1111 520 1084 530 1030 548L1010 460L875 578L740 609Z');

    // First paint trails the outline of the hair. Cross-strokes on the face
    // start while the loose ends and the mask are still being sketched.
    brush(740,727,81,'M869 263C714 336 788 461 708 585Q693 627 749 653C799 672 652 758 892 852',hair);
    brush(791,475,89,'M875 275Q965 212 1034 361Q1088 451 1054 544',hair);
    brush(919,439,90,'M1050 387Q904 248 820 306C713 395 836 498 732 614',hair);
    brush(1102,540,131,'M776 403C772 586 888 550 804 705Q744 781 933 841',hair);
    brush(1215,225,83,'M995 394Q901 312 820 326',hair);
    brush(1170,311,97,'M792 410Q887 282 1011 448',face);
    brush(1323,286,100,'M1011 442Q910 397 775 485',face);
    brush(1460,260,107,'M783 484Q876 522 988 480',face);
    brush(1562,282,109,'M985 524Q902 605 830 555',face);
    brush(1580,213,91,'M816 528Q830 610 958 567',face);
    brush(1510,339,171,'M702 657Q620 780 681 1039',figure);
    brush(1618,427,157,'M1002 462Q974 668 820 751L694 1029',figure);
    brush(1650,348,170,'M1054 579Q1172 538 1234 678L1081 877',figure);
    brush(1746,382,158,'M1230 605L924 824Q814 899 793 1020',figure);
    brush(1846,358,190,'M1282 668L949 1026L1264 887',figure);

    // Sweep wet colour out across the printed lettering and the four flaps.
    // The last overlapping passes cover the trim, including the cut corners.
    for(let j=0;j<8;j++){
      const x=800-122*j,y=800+122*j;
      brush(1770+j*49,278,222,'M'+(x+118)+' -84L'+(x-146)+' 1290',sheet);
      if(j)brush(1760+j*49,300,222,'M'+(y-146)+' 1290L'+(y+118)+' -84',sheet);
    }
    let last=-1,maskScale=1;
    function present(layer,ms,alpha,x,y,w,h,transform){
      const image=DesignAssets.cover;
      if(ms<runs[0].start||!alpha||!image){
        layer.style.display='none';
        if(last>=0&&paint.parentNode===layer){
          paint.width=paint.height=1;last=-1;
        }
        return;
      }
      if(paint.parentNode!==layer)layer.append(paint);
      if(last<0){
        maskScale=matchMedia('(max-width: 700px)').matches?.72:1;
        paint.width=Math.round(width*maskScale);paint.height=Math.round(height*maskScale);
      }
      layer.style.display='block';
      layer.style.transform=transform;
      layer.style.opacity=alpha;
      Object.assign(paint.style,{left:-100*x/w+'%',top:-100*y/h+'%',
        width:100*width/w+'%',height:100*height/h+'%'});
      if(ms===last)return;
      ctx.setTransform(paint.width/width,0,0,paint.height/height,0,0);
      if(ms<last||last<0){
        ctx.clearRect(0,0,width,height);
        for(const run of runs)run.drawn=0;
      }
      last=ms;
      let changed=false;
      for(const run of runs){
        if(run.start>ms||run.drawn>run.count)continue;
        const {path,len,count,size,clip}=run;
        const stop=Math.floor(Math.min(1,(ms-run.start)/run.span)*count);
        if(stop<run.drawn)continue;
        ctx.save();ctx.clip(clip);
        for(;run.drawn<=stop;run.drawn++){
          const u=run.drawn/count,at=u*len;
          const a=path.getPointAtLength(Math.max(0,at-1)),p=path.getPointAtLength(Math.min(at+1,len));
          const r=size*(.82+.18*Math.sin(Math.PI*u));
          ctx.save();ctx.translate(p.x,p.y);
          ctx.rotate(Math.atan2(p.y-a.y,p.x-a.x));
          ctx.drawImage(nib,-r*.21,-r*.5,r*.48,r);ctx.restore();
        }
        ctx.restore();changed=true;
      }
      if(changed){
        // The opaque artwork preserves the accumulated alpha, so there is
        // no second full-size mask, pixel readback, or replay of old strokes.
        ctx.globalCompositeOperation='source-in';
        ctx.drawImage(image,0,0,width,height);
        ctx.globalCompositeOperation='source-over';
      }
    }
    return present;
  }
})());
