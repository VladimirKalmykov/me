// Coordinates of one filament, before the common camera projection.
DesignAssets.define('graphics', {
  index:0, title:['Графика','и дизайн'],
  point(t,v) {
    const {sin,cos,PI}=Math;
    const f=v-.5;
    const a = t + .16;
    const r = 217 + 96 * f * cos(3 * t + .6) + 14 * sin(v * PI);
    const q = 98 + 135 * f * sin(3 * t + .6) + 10 * cos(3 * t);
    const x = r * sin(2 * a) + q * sin(a);
    const y = -r * cos(2 * a) + q * cos(a);
    const z = 141 * sin(3 * a) + f * 125;
    return [x,y,z];
  }
});
