DesignAssets.define('author',()=>{
  const section=document.getElementById('author');
  const letters=[];
  section.querySelectorAll('#fullname span').forEach((word,row)=>{
    const text=word.textContent;
    word.replaceChildren();
    [...text].forEach((value,i)=>{
      const letter=document.createElement('b');
      letter.textContent=value;
      word.append(letter);
      letters.push({letter,i,row});
    });
  });
  const portrait=section.querySelector('.author-portrait');
  const lights=Array.from(portrait.querySelectorAll('.orbits:last-child path'),(path,i)=>{
    const light=document.createElementNS('http://www.w3.org/2000/svg','circle');
    light.setAttribute('r',i===0?4.6:3.4);
    path.parentNode.append(light);
    return {path,light,length:path.getTotalLength(),stop:[.29,.87,.13][i]};
  });
  const {clock,reduced}=DesignMotion;
  let age=0;
  const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
  clock(section,dt=>{
    // Keep the completed portrait on its layer while the page scrolls.
    if(age>=1120)return false;
    age=reduced.matches?1120:age+dt;
    for(const {letter,i,row} of letters){
      const f=smooth((age-145-row*130-30*i)/475);
      letter.style.opacity=f;
      letter.style.transform='translateX('+((row?1:-1)*(1-f)*.25)+'em)';
    }
    const progress=smooth((age-90)/970);
    portrait.style.setProperty('--trace',1-progress);
    for(const {path,light,length,stop} of lights){
      const point=path.getPointAtLength(length*progress*stop);
      light.setAttribute('cx',point.x);
      light.setAttribute('cy',point.y);
      light.style.opacity=smooth(progress*5);
    }
    return age<1120;
  },()=>{age=0});
});
