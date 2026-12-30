// Narrow camera-facing strips. The halo is evaluated within each strip, with
// no render targets, blur pass, raster textures, or surface fill.
export const strokeVS=`
attribute vec3 direction;
attribute vec4 pen;
attribute vec3 tone;
attribute float energy;
attribute float strandWidth;
attribute float column;
uniform float uColumns;
uniform float uStream;
uniform float uTime;
uniform vec2 uPixels;
uniform float uWeight;
uniform float uExposure;
varying vec3 vInk;
varying vec3 vBrush;
void main(){
 vec4 p=projectionMatrix * modelViewMatrix * vec4(position,1.);
 vec4 q=projectionMatrix * modelViewMatrix * vec4(direction,0.);
 // Only after the live rays are fully vertical and both ends offscreen,
 // use a common clip-space precision for the identical two projections.
 if(strandWidth>0.&&uColumns>0.){
   p=vec4(column*uColumns,p.y/p.w,0.,1.);
   q=vec4(0.,1.,0.,0.);
 }
 vec2 d=(q.xy*p.w-p.xy*q.w)*uPixels;
 vec2 normal=vec2(-d.y,d.x)*inversesqrt(max(dot(d,d),.00000000001));
 float r=pen.z*uWeight;
 float envelope=max(4.,uWeight*9.);
 p.xy+=normal*(2.*pen.x*envelope/uPixels)*p.w;
 gl_Position=p;
 float phase=pen.w;
 float travel=cos(6.283185*(pen.y*.89-uTime+phase));
 float flash=pow(max(0.,travel),32.);
 float amount=.92+.08*sin(8.*pen.y+15.*phase-12.56637*uTime)+.24*flash;
 if(strandWidth>0.&&uStream>0.){
   r=mix(r,uWeight*strandWidth*mix(.12,1.,smoothstep(0.,.73,energy)),uStream);
   amount=mix(amount,1.,uStream);
 }
 vInk=tone*(energy*uExposure*amount);
 vBrush=vec3(pen.x*envelope,r,flash);
}
`;
export const strokeFS=`
varying vec3 vInk;
varying vec3 vBrush;
void main(){
 float d=abs(vBrush.x);
 float r=vBrush.y;
 // Integrate both sides of the tapered stroke over a small pixel footprint.
 // Even below one pixel it loses energy smoothly rather than blinking out.
 float aa=.78+.10*smoothstep(.4,1.1,r);
 float ink=smoothstep(-aa,aa,d+r)-smoothstep(-aa,aa,d-r);
 float soft=(exp(-1.75*d/(.68+r))*.27+exp(-d/(1.6+1.7*r))*.095)
            *smoothstep(.005,.29,r);
 gl_FragColor=vec4(vInk*(ink+.95*soft),1.);
}
`;
export const lightVS=`
attribute vec2 corner;
attribute vec3 sizeKind;
varying vec2 vP;
varying vec2 vStyle;
void main(){
 vec4 p=viewMatrix*vec4(position,1.);
 p.xy+=corner*sizeKind.x;
 gl_Position=projectionMatrix*p;
 vP=corner;
 vStyle=sizeKind.yz;
}
`;
export const lightFS=`
varying vec2 vP;
varying vec2 vStyle;
void main(){
 float r=length(vP);
 vec2 q=abs(vP);
 vec3 c=mix(vec3(.76,.49,1.),vec3(.28,.88,1.),smoothstep(.4,1.2,vStyle.y));
 float star=(exp(-94.*q.x-5.7*q.y)+exp(-94.*q.y-5.7*q.x));
 vec3 shine=vec3(1.,.95,1.)*(1.-smoothstep(.014,.053,r)+.43*star)
            +c*(exp(-7.6*r)+.26*exp(-3.6*r));
 gl_FragColor=vec4(shine*(1.-smoothstep(.67,1.,r))*vStyle.x,1.);
}
`;
