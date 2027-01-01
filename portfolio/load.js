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
    {id:'architecture',three:true,scripts:['engineering.js','paint.js','charges.js','proof.js','architecture.js']},
    {id:'kiosks',scripts:['engineering.js','kiosk-tablet.js','kiosk-headset.js','kiosks.js']},
    {id:'packaging',three:true,scripts:['drawing.js','paint.js','charges.js','proof.js','assortment.js','seal.js','scene.js'],images:['art/wrap.svg','art/reverse.svg']},
    {id:'media',scripts:['charges.js','media.js']}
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
  // The fish imports the same Three.js module as the packaging scene.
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
  let cover;
  async function load(index,priority){
    const {scripts,images=[],font,three}=steps[index];
    const files=scripts.map(url=>resource(url,priority,false));
    const pictures=images.map(url=>resource(url,priority,true));
    const scene=steps[index].id;
    if(scene==='architecture'||(scene==='expertise'&&priority==='high')){
      // Both scenes rasterise their lettering once, including on a cold deep link.
      files.push(document.fonts.load('800 152px Geologica','ГРАФИКА GRAPHICS').catch(()=>{}));
    }
    if(scene==='architecture'){
      files.push(import('./network-kit.js').then(kit=>define('network-kit',kit)));
      files.push(import('./workspace.js').then(kit=>define('workspace',kit)));
      files.push(import('./fish-v9/title.js').then(async bundle=>{
        const ink=await bundle.readInk();
        define('input-cable',()=>({bundle,ink}));
      }));
    }
    if(three&&!modules.has('three'))files.push(import('three').then(T=>define('three',T)));
    if(scene==='expertise'&&priority==='high')files.push(loadFish());
    if(font)files.push(loadNoteFont(font));
    await Promise.all([...files,...pictures]);
    const ready=await Promise.all(pictures);
    if(scene==='packaging')cover=ready[0];
    return ready;
  }
  function mount(index,images){
    const {factory,id}=steps[index];
    return get(factory||id)(images);
  }
  const overview=new URLSearchParams(location.search).get('view')==='overview';
  return {steps,load,mount,define,get,overview,get cover(){return cover}};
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
