DesignAssets.define('booklet',(scene,kit,images)=>{
  const timing={poster:7860,construction:1458};
  const objects=printObjects(kit.T,scene,kit,images,timing);
  let startPart=0;
  return {
    width:855,height:660,distance:1550,again:'Повторить',
    parts:[
      [0,6370,'Дизайн флаеров',
        'Флаер складывается втрое до обложки с золотой рыбкой, раскрывается обратной стороной и снова становится чертежом.'],
      [timing.poster,kit.duration,'Разработка плакатов',
        'Плакат «Орбита» размером 60 на 96 см на светлой стене над деревянным комодом.']
    ],
    startAt(index){startPart=index},
    pose(t,aspect){objects(t*kit.duration,aspect,startPart)}
  };
});
