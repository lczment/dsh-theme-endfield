// Bake a seamless atlas once. All noise is sampled in planet space, including
// the cyclones, so neither the longitude seam nor the poles split a storm.
export const WATCH_PLANET_BAKE = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 pixel;

vec4 hash4(vec4 p) {
  p = fract(p * .1031);
  p *= p + 33.33;
  return fract(p * (p + p));
}
float terrainNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  vec4 id = vec4(dot(i, vec3(1.,57.,113.))) + vec4(0.,1.,57.,58.);
  vec4 v = mix(hash4(id), hash4(id+113.), f.z);
  return mix(mix(v.x,v.y,f.x), mix(v.z,v.w,f.x), f.y);
}
vec3 octave(vec3 p) {
  return mat3(.8,.36,-.48, -.6,.48,-.64, 0.,.8,.6)*p*2.06 + vec3(3.47,-7.1,4.19);
}
vec3 vortex(vec3 p, vec3 pole, float twist) {
  vec3 axis = normalize(pole);
  float d = dot(axis,p);
  float a = twist*exp(-28.*(1.-d));
  return p*cos(a) + cross(axis,p)*sin(a) + axis*d*(1.-cos(a));
}
void main() {
  float lon = (uv.x-.5)*6.283185307, lat = (uv.y-.5)*3.141592654;
  vec3 p = vec3(sin(lon)*cos(lat), sin(lat), cos(lon)*cos(lat));
  vec3 drift = vec3(terrainNoise(p*3.7+4.),terrainNoise(p*3.9-7.),terrainNoise(p*4.1+14.))-.5;
  vec3 q = (p+.145*drift)*2.1 + vec3(2.3,-5.1,9.7);
  float land = 0., mountain = 0., weight = .59;
  for (int i=0; i<7; ++i) {
    float a = terrainNoise(q);
    land += (a-.5)*weight;
    float ridge = 1.-abs(2.*a-1.);
    if (i>=2) mountain += ridge*ridge*(i<5 ? .245 : .13);
    q = octave(q);
    weight *= .56;
  }
  float home = exp(-8.*dot(p.xy,p.xy))*smoothstep(.6,.96,p.z);
  float cap = smoothstep(.78,.98,abs(p.y)+drift.x*.15);
  land = mix(land, .093 + .13*(mountain-.36), home) + .105*cap;
  float inland = smoothstep(-.012,.085,land);
  float relief = mountain * (.50+.50*inland);
  vec2 slope = vec2(dFdx(relief),dFdy(relief))*4.4;
  float shade = dot(normalize(vec3(-slope,1.)),vec3(-.58,.56,.59));
  vec3 shelf = mix(vec3(.026,.083,.134),vec3(.085,.39,.425),exp(-abs(land)*28.));
  vec3 rock = mix(vec3(.205,.234,.245),vec3(.52,.45,.33),smoothstep(.04,.34,drift.y+land*.6));
  rock += vec3(.30,.32,.34)*relief;
  rock = mix(rock,vec3(.86,.885,.87),smoothstep(.47,.77,relief+.28*cap));
  rock *= .79 + .37*shade;
  rock += vec3(.19,.16,.095)*(1.-smoothstep(0.,.026,abs(land)));
  vec3 albedo = mix(shelf,rock,smoothstep(-.008,.006,land));
  albedo = mix(albedo,vec3(.81,.86,.90)*(.89+.16*shade),cap);

  vec3 sky = vortex(p,vec3(-.50,.32,.81),4.9);
  sky = vortex(sky,vec3(.62,-.44,.67),-4.3);
  float jet = .48*sin(5.*sky.y)+.15*sin(13.*sky.y);
  sky.xz = mat2(cos(jet),sin(jet),-sin(jet),cos(jet))*sky.xz;
  q = (sky+.052*drift)*vec3(4.8,11.5,4.8) + vec3(7.9,4.4,-3.12);
  float cloud = 0.;
  weight = .51;
  for (int i=0; i<6; ++i) {
    cloud += weight*terrainNoise(q);
    q = octave(q);
    weight *= .54;
  }
  float cover = smoothstep(.494,.769,cloud-.095*home);
  float detail = terrainNoise(p*230.+drift*3.);
  float ripple = terrainNoise(p*490.-drift*4.);
  albedo *= 1. + (detail+ripple-1.)*.28*inland;
  cover = clamp(cover*(.82+.18*detail)+.11*(ripple-.5)*cover,0.,1.);
  vec3 clouds = vec3(.93,.964,.98)*(.86+.14*detail);
  pixel = vec4(mix(albedo, clouds, cover),1.);
}`;

