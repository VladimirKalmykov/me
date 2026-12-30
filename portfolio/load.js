// Plain deferred scripts keep the site portable under /me/. Each scene
// registers a factory. Fetching it never creates a renderer or starts a clock.
const DesignAssets=(()=>{
  'use strict';
  const handwriting='fonts/caveat.ttf';
  const base=new URL('.',document.currentScript.src);
  const steps=[
    ...['start','graphics','automation'].map(id=>({
      id,section:'start',scripts:['opening.js',id+'.js'],factory:'opening'
    })),
    {id:'author',scripts:['author.js']},
    {id:'expertise',font:handwriting,scripts:['engineering.js','currents.js','inscription.js','expertise.js']},
    {id:'architecture',scripts:['engineering.js','architecture.js']},
    {id:'kiosks',scripts:['engineering.js','kiosk-tablet.js','kiosk-headset.js','kiosks.js']},
    {id:'packaging',three:true,scripts:['drawing.js','proof.js','assortment.js','seal.js','scene.js'],images:['art/wrap.svg','art/reverse.svg']},
    {id:'booklet',three:true,scripts:['drawing.js','skeletons.js','print-show.js','print.js','interior.js','lettering.js'],
      font:handwriting,images:['art/flyer-front.svg','art/flyer-back.svg','art/studio-wall.webp'],duration:12360},
    {id:'media',scripts:['engineering.js','currents.js','media.js']}
  ];
  const modules=new Map(),resources=new Map();
  const define=(key,value)=>modules.set(key,value);
  function get(key){
    if(!modules.has(key))throw new Error('Missing scene '+key);
    return modules.get(key);
  }
  function resource(url,priority,image){
    const cached=resources.get(url);
    if(cached){
      if(priority==='high')cached.node.fetchPriority='high';
      return cached.ready;
    }
    const node=image?new Image():document.createElement('script');
    node.fetchPriority=priority;
    const ready=new Promise((resolve,reject)=>{
      const fail=()=>reject(new Error('Could not load '+url));
      node.onerror=fail;
      node.onload=()=>{
        if(image && node.decode)node.decode().then(()=>resolve(node),fail);
        else resolve(node);
      };
      node.src=new URL(url,base).href;
      if(!image){node.async=true;document.head.append(node)}
    }).catch(error=>{
      resources.delete(url);
      node.remove();
      throw error;
    }).finally(()=>{node.onload=node.onerror=null});
    resources.set(url,{node,ready});
    return ready;
  }
  // The model is fetched only when the chapter is next or requested.
  // The fish imports the same Three.js module as the print studios.
  let dive;
  function loadFish(){
    return dive??=import('./fish-v9/scene.js')
      .then(module=>module.prepareFish())
      .then(factory=>define('fish-v9',factory))
      .catch(error=>{dive=null;throw error});
  }
  let noteFont;
  function loadNoteFont(url){
    // A hidden scene must not start a font request on the landing screen.
    return noteFont??=new FontFace('Caveat','url('+new URL(url,base).href+')',{weight:'400'}).load()
      .then(face=>document.fonts.add(face))
      .catch(error=>{noteFont=null;throw error});
  }
  async function load(index,priority){
    const {scripts,images=[],duration,font,three}=steps[index];
    const files=scripts.map(url=>resource(url,priority,false));
    const pictures=images.map(url=>resource(url,priority,true));
    if(three&&!modules.has('three'))files.push(import('three').then(T=>define('three',T)));
    if(steps[index].id==='expertise'&&priority==='high')files.push(loadFish());
    if(font)files.push(loadNoteFont(font));
    if(duration)files.push(document.fonts.ready);
    await Promise.all([...files,...pictures]);
    return Promise.all(pictures);
  }
  function mount(index,images){
    const {factory,id,duration}=steps[index];
    if(duration)return get('studio')(id,duration,get(id),images);
    return get(factory||id)(images);
  }
  return {steps,load,mount,define,get};
})();

// The status bars animate only in CSS while the screen is visible.
function makeWaitingScreen(main,retry){
  const root=main.querySelector('.waiting');
  const status=root.querySelector('[role=status]');
  const btn=root.querySelector('button');
  const pulse=root.querySelector('.pulse');
  for(let i=0;i<19;i++){
    const bar=document.createElement('i');
    bar.style.setProperty('--delay',(-1220+i*47)+'ms');
    bar.style.setProperty('--level',String(.18+.78*Math.sin(i*.29)**4));
    pulse.append(bar);
  }
  function busy(){
    root.removeAttribute('data-error');
    btn.hidden=true;
    status.textContent='Загрузка';
  }
  btn.addEventListener('click',retry);
  return {
    visible:()=>root.hasAttribute('data-visible'),
    show(){
      root.inert=false;
      root.removeAttribute('aria-hidden');
      root.setAttribute('data-visible','');
      busy();
    },
    busy,
    error(){
      status.textContent='Не удалось загрузить';
      root.setAttribute('data-error','');
      btn.hidden=false;
    },
    hide(){
      root.removeAttribute('data-visible');
      root.setAttribute('aria-hidden','true');
      root.inert=true;
    }
  };
}
