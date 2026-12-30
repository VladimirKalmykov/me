// Coordinates of one filament, before the common camera projection.
DesignAssets.define('start', {
  index:2, title:['Разработка','и интеграция'],
  point(t,v) {
    const {sin,cos,PI}=Math;
    const f=v-.5;
    const a = t + f * 1.1;
    const r = 269 + 64 * sin(2 * t + f * 4);
    const x = r * cos(a);
    const y = r * sin(a) * cos(f * 2.9);
    const z = r * sin(a) * sin(f * 2.9);
    return [x,y,z];
  }
});
