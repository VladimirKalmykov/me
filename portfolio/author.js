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
  const rules=section.querySelectorAll('.rule');
  const {clock,reduced}=DesignMotion;
  let age=0;
  const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
  clock(section,(dt,depth)=>{
    age=reduced.matches?1120:age+dt;
    for(const {letter,i,row} of letters){
      const f=smooth((age-145-row*130-30*i)/475);
      letter.style.opacity=f;
      letter.style.transform='translateX('+((row?1:-1)*(1-f)*.25)+'em)';
    }
    rules.forEach((r,i)=>r.style.transform='scaleX('+(smooth((age-120*i)/645)*(1-depth))+')');
    return age<1120;
  },()=>{age=0});
});
