// Both the pen display and the folded carton use the same UV cuts.
DesignAssets.define('plate',(()=>{
  const W=375, H=263, D=55, R=1.3;

  // The front and all four flaps share a single uncut texture. IDML
  // coordinates are in points, measured from the front page's upper left.
  const page = { w:1434.61417, h:1123.08661, x:187.66604, y:193.76053, wLid:1062.96713, hLid:745.48682 };
  function uv(x,y) {
    return [(page.x+(x/W+.5)*page.wLid)/page.w,1-(page.y+(.5-y/H)*page.hLid)/page.h];
  }
  const px=mm=>uv(mm,0)[0]*1550,py=mm=>(1-uv(0,mm)[1])*1213.5;
  const trim={l:px(-W/2),r:px(W/2),t:py(H/2),b:py(-H/2),
    x0:px(-W/2-D),x1:px(W/2+D),y0:py(H/2+D),y1:py(-H/2-D)};
  const flatHeight=aspect=>Math.max((H+2*D)/.815,(W+2*D)/(.873*aspect));
  const units=height=>height*(trim.b-trim.t)/H;
  return {W,H,D,R,uv,trim,flatHeight,units,entry:1880};
})());

// Coordinates are half the 3100 x 2427 print plate. Keep strokes in the
// same registration as uv() throughout the flat proof and the hand-off.
DesignAssets.define('proof',(canvas)=>{
  const {trim}=DesignAssets.get('plate');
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
  function line(d,start,span,w=1,c=mint,transform='',scale=1){
    const parts=d.split(/(?=M)/);
    if(parts.length>1){
      parts.forEach((p,i)=>line(p,start+span*i/parts.length,span/parts.length,w,c,transform,scale));
      return;
    }
    const attrs={d,stroke:c};
    if(transform)attrs.transform=transform;
    const path=add(root,'path',attrs),len=path.getTotalLength();
    path.style.visibility='hidden';
    list.push({path,len,start,span,w:w/scale,scale,progress:0});
  }
  function strokes(paths,time,step,span,w,c){
    paths.forEach((path,i)=>line(path,time+i*step,span,w,c));
  }
  // One pen per half of the cutting path. Folds meet at the four corners.
  const {l,r,t,b,x0,x1,y0,y1}=trim;
  line('M'+l+' '+y0+'H'+r+'V'+t+'H'+x1+'V'+b+'H'+r+'V'+y1,0,555,1.18,mint);
  line('M'+r+' '+y1+'H'+l+'V'+b+'H'+x0+'V'+t+'H'+l+'V'+y0,40,555,1.18,mint);
  for(const [x,y,dx,dy] of [[l,t,r-l,0],[r,t,0,b-t],[r,b,l-r,0],[l,b,0,t-b]]){
    const sx=x===l?-1:1,sy=y===t?-1:1;
    line('M'+x+' '+y+'l'+dx+' '+dy,254,392,.74,'#489d98');
    line('M'+(x+sx*10)+' '+y+'h'+sx*18,326,92,.82,ice);
    line('M'+x+' '+(y+sy*10)+'v'+sy*18,366,92,.82,ice);
  }
  const firstIllustration=list.length;
  // Decorative foil stops at the silhouette rather than crossing the skin.
  line('M974 41C740 170 501 485 618 721',602,756,1.18,gold);
  line('M983 41C748 170 508 485 619 711',667,759,.62,'#b58a5c');
  line('M492 1014Q521 902 609 783',912,346,1.12,gold);
  line('M486 1014Q516 902 609 775',938,358,.67,'#b58a5c');
  line('M1266 658Q1311 717 1350 751',1482,305,.91,gold);
  // The first two charges split at the crown. The third takes the hairline.
  const lock=list.length;
  line('M885 251C848 230 807 259 770 309C706 388 719 424 697 499C683 549 666 619 723 648C770 675 716 704 736 758Q749 823 935 874',639,812,1.15,ice);
  line('M883 251C953 220 1016 287 1052 359C1073 399 1104 430 1080 478Q1073 502 1083 532',684,556,1.17,ice);
  const fringe=list.length;
  line('M892 245Q855 264 838 328C746 345 753 399 783 506C800 577 868 602 836 652C819 694 724 700 758 778',738,737,.94,mint);
  line('M840 327C885 339 920 354 966 393Q983 421 1014 402C1039 343 1074 438 1011 469L1006 474',760,476,1.04,mint);
  strokes([
    'M837 271C722 335 758 411 729 507C717 549 662 619 747 652',
    'M793 304C715 395 803 477 725 565C682 615 757 648 768 656',
    'M808 315C728 404 855 506 745 587Q688 637 798 671',
    'M772 506C766 556 715 568 710 617',
    'M776 592C777 652 870 620 758 696C692 740 757 813 821 824',
    'M836 332Q898 235 992 309C1031 341 1064 390 1076 414',
    'M859 315C930 258 1028 359 1054 370',
    'M865 328C925 316 997 401 1042 375',
    'M1047 397C1083 445 1039 473 1054 539',
    'M900 599C985 735 806 799 935 841',
    'M868 606C923 681 834 681 797 740Q747 815 924 862',
    'M844 602C899 675 807 680 782 717Q754 746 764 769',
    'M898 638C911 736 796 701 811 830',
    'M849 752C844 821 885 833 932 853'
  ],830,42,416,.74,'#51baa9');
  line('M726 647C622 639 615 715 609 781L605 856C601 921 571 927 553 1014',940,481,1.09,ice);
  line('M606 860C621 885 728 923 750 1014M738 980Q746 817 738 799',1166,371,1,mint);
  strokes(['M583 936C609 955 689 950 737 996','M567 978C612 1005 689 950 747 1014',
    'M783 818Q779 862 740 910','M772 851Q833 886 878 939',
    'M1105 909Q1091 968 1067 1014M1086 919L1008 1014',
    'M1268 802Q1345 938 1338 1014M1270 836Q1279 948 1313 982L1338 1014',
    'M1268 958L1306 1014M1191 960L1179 1014'
  ],1296,58,292,.86,blue);
  const face=list.length;
  line('M837 327C766 347 773 377 779 420C781 436 795 450 794 465Q794 504 816 525C837 547 844 598 861 600C893 607 928 592 974 560C999 541 996 511 1006 473',966,674,1.2,ice);
  strokes([
    'M844 417C866 402 893 397 923 404Q879 402 849 417',
    'M816 430Q792 414 778 419Q786 424 796 425',
    'M916 432Q896 446 864 441Q872 461 906 440',
    'M788 451Q807 452 821 447Q804 465 794 459',
    'M870 434Q885 426 906 429M802 443Q808 440 818 444',
    'M877 443Q881 453 889 443M799 452Q800 461 807 451'
  ],1120,51,212,1.02,ice);
  line('M818 439C832 460 821 491 820 501C818 511 837 517 842 510Q847 504 857 505M857 510Q870 507 870 499',1270,286,.98,mint);
  line('M830 538C842 534 850 539 856 537Q884 534 902 529Q891 553 854 559C841 561 837 548 830 538M830 538C851 547 879 538 902 529',1421,300,.99,ice);
  line('M876 458Q886 461 897 453M919 500Q953 482 973 440M841 561Q853 566 864 564',1490,305,.72,dim);
  line('M1019 410Q1036 375 1040 418Q1041 441 1022 446Q1034 425 1015 419M1011 469L1031 547M899 601Q915 628 931 689',1322,366,.88,mint);
  // Negative spaces at the fingertips are intentional breaks in the rim.
  line('M887 937Q943 893 934 840L926 783Q941 755 944 721L1008 644Q1018 634 1011 652Q1027 635 1021 663Q1016 680 974 717L962 756',1250,526,1.13,ice);
  line('M963 757Q974 724 1017 692C1039 673 1019 711 998 728Q983 769 995 822C1018 887 958 906 941 1014M887 937L909 1014M886 937L783 1014',1380,509,1.08,ice);
  line('M1187 838Q1235 793 1252 755Q1249 715 1262 719Q1254 701 1262 686L1266 668Q1299 720 1274 777Q1232 852 1247 879C1267 922 1274 978 1271 1014M1181 868Q1197 952 1198 1014',1415,548,1.12,ice);
  strokes(['M996 665L1011 651L1003 664L1015 655M1007 705L1022 692L1009 707',
    'M959 745Q982 717 1007 697M1009 716Q1028 779 1017 789',
    'M1264 683Q1275 709 1262 719Q1283 746 1267 762',
    'M1237 789Q1248 754 1251 748M987 783Q979 808 988 829'
  ],1620,54,216,.75,blue);
  const rim=list.length;
  line('M1013 641L1018 607C991 594 1019 550 1027 549C1091 546 1071 509 1151 537C1222 511 1233 567 1268 579Q1284 581 1280 608C1282 628 1268 618 1265 658L1265 672',1340,502,1.13,ice);
  line('M1254 713Q1248 752 1237 759C1182 837 1018 775 1013 737L1011 720',1430,394,1.05,mint);
  line('M1030 768Q1009 789 1035 818L1069 837Q1076 843 1043 837C1038 852 1072 912 1110 909Q1156 910 1186 846L1161 844Q1153 840 1185 838Q1235 824 1214 781',1502,472,1.14,ice);
  strokes(['M1040 612C1091 606 1111 615 1120 640C1084 647 1058 644 1040 612Z',
    'M1150 644C1168 613 1212 630 1236 626Q1205 665 1150 644Z',
    'M1109 680Q1117 683 1121 695M1135 695Q1138 686 1150 684',
    'M1086 715L1167 720Q1122 751 1086 715Z'
  ],1580,83,214,1.19,gold);
  strokes(['M1016 630Q1020 545 1161 541Q1250 550 1267 631',
    'M1018 636Q1024 568 1147 544M1174 616Q1262 561 1277 620',
    'M1031 612C1039 696 1192 692 1209 762',
    'M1034 624C1055 682 1179 711 1202 769',
    'M1171 652Q1219 666 1225 717Q1210 793 1053 764',
    'M1185 657Q1286 710 1166 752Q1124 769 1049 751',
    'M1039 786Q1094 876 1206 796M1053 853Q1110 910 1178 852',
    'M1127 638Q1111 689 1131 697M1029 560L1020 587M1271 591V610'
  ],1598,42,286,.73,'#59b2ad');
  // Single-line letters keep the signature legible on the smallest proof.
  const type={
    L:'M3 1V57H41',U:'M2 1V39C2 64 43 64 43 39V1',M:'M2 58V1L26 56L50 1V58',
    E:'M43 2H3V57H43M4 29H36',R:'M2 58V2H27C51 2 50 31 27 31H3M25 31L45 58',
    A:'M0 58L23 1L47 58M10 38H38',N:'M2 58V1L45 58V1',H:'M2 1V58M2 29H45M45 1V58'
  };
  function signature(x,y,s,start,device=false){
    const g='translate('+x+' '+y+') scale('+s+')';
    const sign=device?'':'translate(59 0) scale(2.2)';
    const s1=device?s:s*2.2;
    const w=s<.3?.68:.92;
    const paths=[
      'M98 35A49 49 0 1 0 88 82C44 110 6 74 18 38Q39 -12 98 35',
      'M27 70C5 21 70 -6 90 37C110 80 59 103 39 81Q81 91 81 51Q69 4 31 35Q21 44 27 70',
      'M65 32A23 23 0 1 0 72 68'];
    paths.forEach((d,i)=>line(d,start+53*i,253,w,mint,g+' '+sign,s1));
    const letters='LUMERA';
    let dx=0;
    for(const [i,ch] of [...letters].entries()){
      const transform=device?'translate(116 10) scale(.67 .8)':'translate(0 239)';
      line(type[ch],start+133+i*27,126,w,ice,g+' '+transform+' translate('+dx+' 0)',s*(device?.75:1));
      dx+=ch==='M'?65:ch==='L'?53:57;
    }
  }
  signature(257.5,261,.473,698);
  signature(65,275,.331,1100);
  signature(1372.5,275,.331,1220);
  {
    // The two miniature signatures inherit exactly the printed orientation.
    for(const [x,y,angle,s] of [[1102,557,6.6,.26],[1081,796,7,.224]]){
      const at=list.length;
      signature(x,y,s,1724,true);
      for(const {path} of list.slice(at))path.setAttribute('transform','rotate('+angle+' '+x+' '+y+') '+path.getAttribute('transform'));
    }
  }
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
        line(glyphs[ch],t0+i*44,287,.83,'#ffd391',tr,(sx+sy)/2);
      }
    }
  }
  // Secondary copy and the icons on the two narrow flaps.
  strokes(['M261 742H548','M262 757H548','M262 784H547','M264 897H448',
    'M264 925H448','M264 951H448','M1173 287H1267','M1173 312H1258',
    'M1173 337H1299','M1173 380H1232','M116 442V712','M117 817V862',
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
  const pigment=DesignAssets.get('paint')();
  const lights=DesignAssets.get('charges')(canvas.parentElement);
  const strokeAt=u=>u*(1+.39*(1-u)*(2*u-1));
  function point(index,ms){
    const s=list[index];
    const u=Math.max(0,Math.min(1,(ms-s.start)/s.span));
    return s.path.getPointAtLength(strokeAt(u)*s.len);
  }
  // Curved flights between non-contiguous marks. The final positions
  // become the three initial conditions for the folding box.
  function flight(i,ms){
    const first=[lock,lock+1,fringe][i],second=[rim+2,rim,face][i];
    const a=list[first],b=list[second];
    const lift=i===2?900:a.start+a.span;
    const end=b.start+b.span;
    const arc=(from,to,u,bow)=>{
      const p=DesignMotion.ease(u),f=4*u*(1-u);
      return {x:from.x+(to.x-from.x)*p+bow*f,y:from.y+(to.y-from.y)*p-46*f};
    };
    if(ms<a.start){
      const u=DesignMotion.ease(ms,310+32*i,a.start);
      return arc({x:857+i*33,y:1040},point(first,a.start),u,[-236,241,-45][i]);
    }
    if(ms<=lift)return point(first,ms);
    if(ms<b.start)return arc(point(first,lift),point(second,b.start),(ms-lift)/(b.start-lift),[17,37,-8][i]);
    if(ms<=end)return point(second,ms);
    const targets=[{x:1426,y:671},{x:934,y:114},{x:346,y:481}];
    return arc(point(second,end),targets[i],Math.min(1,(ms-end)/(update.finish+130-end)),[62,-46,-36][i]);
  }
  let plane;
  // Dash lengths are local to each path, including small counterforms.
  // A point follows the actual travelled distance, never a bounding rect.
  let lastScale=-1,lastW=0,lastH=0,lastX,lastY;
  function update(ms,alpha,viewW,viewH,depth,cx=(l+r)/2,cy=(t+b)/2,weight=1){
    const transform=depth?'translateX('+(-depth*17)+'%) scale('+(1-.58*depth)+')':'none';
    pigment(ms,alpha,cx-viewW/2,cy-viewH/2,viewW,viewH,transform);
    const visible=ms>0&&alpha>0;
    root.style.display=visible?'block':'none';
    if(!visible)return;
    root.style.visibility='';
    root.style.opacity=alpha;
    root.style.transform=transform;
    const units=viewW/canvas.clientWidth*weight;
    if(lastW!==viewW||lastH!==viewH||lastX!==cx||lastY!==cy){
      const host=canvas.parentElement;
      plane={cx,cy,w:host.clientWidth,h:host.clientHeight};
      lastW=viewW;lastH=viewH;lastX=cx;lastY=cy;
      root.setAttribute('viewBox',[cx-viewW/2,cy-viewH/2,viewW,viewH].join(' '));
    }
    for(const s of list){
      const {path,len,start,span}=s;
      if(units!==lastScale){
        const narrow=units>3.24;
        path.setAttribute('stroke-width',units*s.w*(narrow?.84:1));
      }
      const u=Math.min(1,Math.max(0,(ms-start)/span));
      if(u===s.progress)continue;
      s.progress=u;
      const distance=len*strokeAt(u);
      path.style.visibility=u?'':'hidden';
      path.setAttribute('stroke-dasharray',u===1?'none':distance+' '+(len+1));
    }
    lastScale=units;
  }
  // Reuse the registered vector strokes on a physical lid. Sample once per
  // design, never rasterise the page or copy its DOM into the product row.
  update.attach=()=>canvas.parentElement.append(root,pigment.layer);
  update.lights=lights;
  update.points=ms=>{
    if(ms<310||!plane)return null;
    const {cx,cy,w,h}=plane;
    return [0,1,2].map(i=>{
      const p=flight(i,ms);
      return {x:w*(.5+(p.x-cx)/lastW),y:h*(.5+(p.y-cy)/lastH),
        alpha:DesignMotion.ease(ms,310+i*32,412+i*32)};
    });
  };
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
    update.attach();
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
