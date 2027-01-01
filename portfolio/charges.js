// Three sources, in the colours of the signature. Render in CSS pixels
// so their cores stay sharp as the world below changes scale.
DesignAssets.define('charges',host=>{
  function add(parent,tag,attrs){
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
    parent.append(el);
    return el;
  }
  const svg=add(host,'svg',{class:'charges','aria-hidden':true});
  const defs=add(svg,'defs',{});
  const key=host.closest('.scene').id;
  const colors=Sources.palette();
  function tip(parent,i){
    const core=add(parent,'g',{stroke:'none'});
    add(core,'circle',{r:23,fill:'url(#'+key+'-bloom-'+i+')'});
    add(core,'circle',{r:4.5,fill:colors[i]});
    add(core,'circle',{r:2.5,fill:'#ffffff'});
    return core;
  }
  const sparks=colors.map((color,i)=>{
    const id=key+'-bloom-'+i;
    const glow=add(defs,'radialGradient',{id});
    for(const [offset,opacity] of [[0,1],[.13,.9],[.28,.46],[.55,.16],[1,0]]){
      add(glow,'stop',{offset,'stop-color':color,'stop-opacity':opacity});
    }
    const group=add(svg,'g',{'stroke-linecap':'round','stroke-linejoin':'round'});
    const stem=add(group,'line',{stroke:color,'stroke-width':.9,opacity:0});
    const tails=[.18,.45,.94].map((opacity,j)=>add(group,'path',{
      stroke:color,opacity,'stroke-width':[.84,1.33,2.1][j]}));
    return {group,stem,tails,core:tip(group,i),recent:[]};
  });
  let previous=-1;
  function draw(ms,points,scale=1){
    svg.style.display=points?'block':'none';
    const reset=!points||ms<previous||ms-previous>170;
    previous=ms;
    sparks.forEach(({group,core,tails,stem,recent},i)=>{
      if(reset)recent.length=0;
      if(!points)return;
      const {x,y,alpha=1,pin}=points[i];
      group.setAttribute('opacity',alpha);
      core.setAttribute('transform','translate('+x+' '+y+') scale('+scale+')');
      stem.setAttribute('opacity',pin?.64:0);
      if(pin){
        stem.setAttribute('x1',pin.x);stem.setAttribute('y1',pin.y);
        stem.setAttribute('x2',x);stem.setAttribute('y2',y);
      }
      if(recent.at(-1)?.ms===ms)recent.pop();
      recent.push({ms,x,y});
      while(ms-recent[0].ms>126)recent.shift();
      tails.forEach((path,j)=>{
        const band=recent.filter(p=>ms-p.ms<=[126,82,43][j]);
        path.setAttribute('d','M'+band.map(p=>p.x.toFixed(1)+' '+p.y.toFixed(1)).join('L'));
      });
    });
  }
  // Extra pen tips can share the same glow without another animation loop.
  draw.tip=tip;
  draw(0,null);
  return draw;
});
