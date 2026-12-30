// Coordinates of one filament, before the common camera projection.
DesignAssets.define('automation', {
  index:1, title:['Автоматизации','и ИИ'],
  point(t,v) {
    const {sin,cos,PI}=Math;
    const f=v-.5;
    const a = t + f * .6;
    const x = (t / PI - 1) * 350;
    const y = 135 * sin(1.32 * a + 1.55) + 170 * f * cos(a * 1.5) + 74 * sin(t * 2.1 + f * 3);
    const z = 100 * cos(a * 2) - f * 85;
    return [x,y,z];
  }
});
