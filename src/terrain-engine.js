// The grid is dense around the Watch dial and coarser outside the navigation
// area. The mesh is immutable. The map owns the short-lived GL surface.
let watchTerrainMesh;
let meshRows;
function* generateTerrainRows() {
  const length = 225, center = 112;
  const axis = new Float32Array(length);
  const vertices = new Float32Array(length * length * 3);
  const indices = new Uint16Array((length - 1) * (length - 1) * 6);
  for (let i = 0; i < length; i++) {
    const d = Math.abs(i - center);
    axis[i] = Math.sign(i - center) * (d / 60 + 0.0038 * Math.max(0, d - 84) ** 2);
  }
  function hash(x, z) {
    let n = Math.imul(x, 0x7feb352d) ^ Math.imul(z, 0x846ca68b);
    n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function noise(x, z) {
    const i = Math.floor(x), j = Math.floor(z);
    const a = x - i, b = z - j;
    const u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
    return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v)
      + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
  }
  // A meandering valley between two mountain chains. Warp the ridged noise
  // before sampling to avoid axis-aligned slopes and regular repeating tiles.
  function elevation(x, z) {
    const u = x * .84 + z * .54, v = z * .84 - x * .54;
    const bend = .52 * (noise(u * 1.25 + 18, v * .65 - 4) - .5);
    const river = Math.abs(v + .18 * Math.sin(3.8 * u + .25) + bend);
    const bank = Math.min(1, river * 1.94);
    let px = 1.92 * u + bend + 13.72, pz = 1.55 * v - 6.1 + .45 * noise(x * 2, z * 2);
    let mass = 0, amplitude = .57;
    for (let i = 0; i < 5; i++) {
      const ridge = 1 - Math.abs(2 * noise(px, pz) - 1);
      mass += ridge * ridge * amplitude;
      amplitude *= .49;
      const nx = 1.64 * px + 1.21 * pz;
      pz = 1.64 * pz - 1.21 * px + 7.2;
      px = nx + 3.4;
    }
    return Math.min(.48, (.085 + .40 * mass) * bank - .043
      + .062 * (noise(4.7 * x, 4.7 * z) - .5) + .018 * (noise(x * 19, z * 19) - .5));
  }
  let at = 0;
  for (let j = 0; j < length; j++) {
    for (let i = 0; i < length; i++) {
      const n = j * length + i;
      vertices[n * 3] = axis[i];
      vertices[n * 3 + 1] = elevation(axis[i], axis[j]);
      vertices[n * 3 + 2] = axis[j];
      if (i === length - 1 || j === length - 1) continue;
      indices[at++] = n;
      indices[at++] = n + length;
      indices[at++] = n + 1;
      indices[at++] = n + 1;
      indices[at++] = n + length;
      indices[at++] = n + length + 1;
    }
    if (j % 8 === 7) yield;
  }
  watchTerrainMesh = { vertices, indices, length, axis };
  meshRows = null;
}

// Preserve partial work when the user opens WATCH during idle preparation.
export function advanceTerrainMesh(budget) {
  if (watchTerrainMesh) return true;
  meshRows ||= generateTerrainRows();
  const end = performance.now() + budget;
  do {
    if (meshRows.next().done) return true;
  } while (performance.now() < end);
  return false;
}
function buildWatchTerrainMesh() {
  if (!watchTerrainMesh) advanceTerrainMesh(Infinity);
  return watchTerrainMesh;
}

// Interpolate the actual rendered triangle, including the flat water surface.
export function watchTerrainHeight(x, z) {
  const { vertices, length, axis } = buildWatchTerrainMesh();
  const lower = value => {
    let a = 0, b = length - 1;
    while (b - a > 1) {
      const mid = (a + b) >> 1;
      if (axis[mid] > value) b = mid;
      else a = mid;
    }
    return a;
  };
  const i = lower(x), j = lower(z), n = j * length + i;
  const u = (x - axis[i]) / (axis[i + 1] - axis[i]);
  const v = (z - axis[j]) / (axis[j + 1] - axis[j]);
  const y = k => Math.max(0, vertices[3 * k + 1]);
  return u + v <= 1
    ? y(n) * (1 - u - v) + y(n + 1) * u + y(n + length) * v
    : y(n + 1 + length) * (u + v - 1) + y(n + 1) * (1 - v) + y(n + length) * (1 - u);
}

// A single logarithmic distance drives the relief, horizon and orbital camera.
// All spatial transforms use the same radius in terrain units.
export const WATCH_ORBIT_END = 840;
const WATCH_RADIUS = 3.5;
function orbitEase(start, end, v) {
  const t = Math.max(0, Math.min(1, (v - start)/(end - start)));
  return t*t*(3-2*t);
}

let watchAlbedo;
export function preloadWatchPlanet() {
  if (!watchAlbedo && typeof Image === "function") {
    watchAlbedo = new Image();
    watchAlbedo.decoding = "async";
    watchAlbedo.src = "/endfield-theme/assets/img/watch_planet.webp";
    watchAlbedo.decode?.().catch(() => {});
  }
  return watchAlbedo;
}

export function watchOrbitView(v) {
  const t = Math.max(0, Math.min(1, (v.distance - 100)/(WATCH_ORBIT_END-100)));
  const lift = orbitEase(0, .63, t);
  const spin = orbitEase(.51, .98, t);
  const zoom = Math.exp(-v.distance * .00165);
  const r = WATCH_RADIUS * .84 * zoom;
  return {
    ...v, t, zoom, r, tilt:v.tilt + (Math.PI/2-v.tilt)*lift,
    rise:v.rise*(1-lift), bend:orbitEase(.03,.64,t),
    focusX:v.focusX*(1-lift), focusZ:v.focusZ*(1-lift),
    lon:v.longitude*spin, lat:v.latitude*spin,
    cover:orbitEase(.18,.73,t), signals:1-orbitEase(.25,.55,t),
  };
}

// Watch uses an orthographic camera. The relief grid wraps onto the near
// hemisphere by inverse stereographic projection before it meets the atlas.
export function projectWatchTerrain(x, z, view) {
  const { yaw, tilt, zoom, rise, focusX, focusZ, bend = 0 } = view;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const dx = x - focusX, dz = z - focusZ;
  const h = (watchTerrainHeight(x,z) - .09)*rise;
  const k = 1/(1+bend*(dx*dx+dz*dz)/(4*WATCH_RADIUS*WATCH_RADIUS));
  return [.5 + .42*zoom*k*(dx*c - dz*s),
    .5 + .42*zoom*((dx*s+dz*c)*k*Math.sin(tilt) - h*Math.cos(tilt))];
}

export function projectWatchGlobe(x, z, v) {
  const c = Math.cos(v.yaw), s = Math.sin(v.yaw);
  const inv = 1 / (1 + (x*x+z*z)/(4*WATCH_RADIUS*WATCH_RADIUS));
  const a = (x*c-z*s)*inv/WATCH_RADIUS, b = -(x*s+z*c)*inv/WATCH_RADIUS;
  const d = 2*inv - 1;
  const u = a*Math.cos(v.lon)+d*Math.sin(v.lon);
  const w = d*Math.cos(v.lon)-a*Math.sin(v.lon);
  const y = b*Math.cos(v.lat)-w*Math.sin(v.lat);
  return [.5+.5*v.r*u, .5-.5*v.r*y, w*Math.cos(v.lat)+b*Math.sin(v.lat)];
}

const WATCH_TERRAIN_VERTEX = `#version 300 es
layout(location=0) in vec3 vertex;
uniform vec4 angle;
uniform vec4 camera;
uniform vec4 orbit;
uniform bool sky;
out vec3 world;
out vec3 surface;
out vec2 dial;
void main() {
  if(sky) {
    dial = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2)*2.-1.;
    gl_Position = vec4(dial,.999,1.);
    return;
  }
  world = vertex;
  surface = vec3(vertex.x, (max(vertex.y,0.)-.09)*camera.w, vertex.z);
  vec2 delta = vertex.xz - camera.xy;
  float k = 1./(1.+orbit.y*dot(delta,delta)/49.);
  vec2 rot = vec2(dot(delta,vec2(angle.x,-angle.y)),dot(delta,angle.yx))*k;
  dial = vec2(rot.x, surface.y*angle.z - rot.y*angle.w)*(.84*camera.z);
  float depth = rot.y*angle.z + (surface.y + 7.*(k-1.))*angle.w;
  gl_Position = vec4(dial, -.115*depth, 1.);
}`;

const WATCH_TERRAIN_FRAGMENT = `#version 300 es
precision highp float;
in vec3 world;
in vec3 surface;
in vec2 dial;
uniform float sweep;
out vec4 pixel;

uniform bool sky;
uniform vec4 angle;
uniform vec4 orbit; // projected radius, curvature, atlas opacity, distance fraction
uniform vec4 spin;
uniform sampler2D globe;
uniform float texel;

float star(vec2 dir) {
  vec2 st = dir*61.;
  vec2 cell = floor(st);
  vec3 p = fract(cell.xyx*vec3(.1031,.1030,.0973));
  p += dot(p,p.yzx+33.33);
  vec2 h = fract((p.xx+p.yz)*p.zy);
  float energy = smoothstep(.915,1.,h.y);
  vec2 offset = fract(st)-(.2+.6*h);
  return energy*(1.-smoothstep(.012,.132,length(offset)));
}

vec3 space(vec2 q) {
  float r = orbit.x, len = length(q);
  vec2 xy = q/r;
  float z = sqrt(max(0.,1.-dot(xy,xy)));
  vec3 n = vec3(xy,z);
  float sun = dot(n,vec3(-.772,.575,.274));
  float day = smoothstep(-.14,.55,sun);
  float rim = 1.-z;
  vec3 col = vec3(.018,.036,.061) + vec3(.038,.050,.066)*(1.-len);
  col += star(q)*vec3(.76,.88,1.);
  float air = max(0.,len-r)/r;
  col += (vec3(.035,.087,.14) + day*vec3(.08,.28,.41))*
    (.66*exp(-air*66.)+.28*exp(-air*13.));

  // Inverse of the locator rotation. Use explicit LOD at the date line:
  // a discontinuity from U=1 to U=0 must not blur a strip of the planet.
  float y = n.y*spin.z + n.z*spin.w;
  float zz = n.z*spin.z - n.y*spin.w;
  float x = n.x*spin.x - zz*spin.y;
  vec3 p = vec3(x*angle.x-y*angle.y, y*angle.x+x*angle.y, n.x*spin.y+zz*spin.x);
  vec2 uv = vec2(atan(p.x,p.z)*.159154943+.5, .5-asin(clamp(p.y,-1.,1.))*.318309886);
  float lod = max(0.,log2(325.95*texel/(r*max(.14,z)))-.36);
  vec3 alb = textureLod(globe,uv,lod).rgb;
  vec3 lit = alb*(vec3(.066,.099,.149) + vec3(1.08,1.025,.94)*pow(max(0.,sun),.58));
  // Terrain-locked lights on the night side. Use the existing albedo mip
  // for the cloud highlights, without another texture pass or an idle loop.
  vec2 cell = floor(uv*vec2(1024.,512.));
  vec3 seed = fract(cell.xyx*vec3(.1031,.1030,.0973));
  seed += dot(seed,seed.yzx+33.33);
  float city = smoothstep(.955,1.,fract((seed.x+seed.y)*seed.z));
  float land = smoothstep(.18,.46,alb.g)*(1.-smoothstep(.56,.8,alb.b));
  lit += vec3(.93,.63,.26)*city*land*(1.-day)*smoothstep(.6,.93,z);
  lit += vec3(.06,.075,.09)*smoothstep(.62,.93,alb.g)*day;
  lit += vec3(.025,.057,.094)*day;
  lit += vec3(.17,.38,.59)*pow(rim,2.4)*(.23+day);
  lit += vec3(.42,.66,.82)*pow(rim,9.)*(.22+day);
  col = mix(col,lit,1.-smoothstep(r-texel,r+texel,len));

  // Inclined survey orbit: the far half passes behind the globe.
  vec2 a = vec2(.912*q.x+.410*q.y,-.410*q.x+.912*q.y)/r;
  vec2 e = a / vec2(1.23,.395);
  float nearSide = 1.-smoothstep(-.016,.016,a.y);
  float visible = max(nearSide,smoothstep(r-texel,r+texel,len));
  float width = texel/r*length(e/vec2(1.23,.395));
  float path = (1.-smoothstep(width*.15,width*1.1,abs(length(e)-1.)))*visible;
  float orbitAlpha = smoothstep(.76,.97,orbit.w);
  col = mix(col,vec3(.96,.90,.65),path*orbitAlpha*(.34+.28*nearSide));
  float sat = length(a-vec2(.855,-.284));
  col += vec3(1.,.85,.28)*orbitAlpha*(.72*exp(-sat*40.)+1.-smoothstep(.012,.025,sat));
  return col;
}

float line(float f, float width) {
  float stepSize = max(fwidth(f), .0001);
  float d = abs(fract(f+.5)-.5) / stepSize;
  return (1. - smoothstep(max(width-.5,0.),width+.5,d)) * (1. - smoothstep(.35,.8,stepSize));
}

void main() {
  if (sky) { pixel = vec4(space(dial),1.); return; }
  vec3 n = normalize(cross(dFdx(surface), dFdy(surface)));
  if(n.y < 0.) n = -n;
  float light = max(dot(n,vec3(-.655,.551,-.516)),0.);
  float h = world.y;
  vec3 rock = mix(vec3(.095,.145,.19),vec3(.48,.55,.57),smoothstep(.01,.41,h));
  rock *= .56 + light*.8;
  rock += vec3(.13,.12,.09) * smoothstep(.22,.43,h)*light;
  float fine = line(h*40., .48), major = line(h*10., .72);
  float contour = max(.28*fine,.46*major) * smoothstep(.004,.014,h);
  rock = mix(rock,vec3(.88,.91,.86),contour);
  vec3 water = mix(vec3(.035,.085,.12),vec3(.09,.22,.25),smoothstep(-.035,.002,h));
  vec3 col = mix(water,rock,smoothstep(-.001,.003,h));
  col += vec3(.24,.34,.32)*line(h,.8)*(1.-smoothstep(.003,.018,abs(h)));
  vec2 grid = world.xz*4.;
  float gx = line(grid.x,.45), gz = line(grid.y,.45);
  vec2 dist = abs(fract(grid+.5)-.5)/max(fwidth(grid),vec2(.0001));
  float tick = max(gx*(1.-smoothstep(2.,4.,dist.y)),gz*(1.-smoothstep(2.,4.,dist.x)));
  col = mix(col,vec3(.87,.92,.92),.09*max(gx,gz)+.30*tick);
  float edge = dot(dial,dial);
  col *= 1. - .41*smoothstep(.55,1.,edge);
  float band = dial.y - mix(1.04,-1.24,sweep);
  float scan = .72*(1.-smoothstep(.001,.009,abs(band))) + .22*(1.-smoothstep(.0,.18,band))*step(0.,band);
  col += vec3(1.,.85,.27)*scan;
  // The survey contracts towards its origin, revealing the surrounding
  // coast first. Keep either surface legible when a wheel stops halfway.
  float blend = smoothstep(0.,1.,orbit.z*1.82+.82*smoothstep(.0,.87,edge)-.82);
  pixel = vec4(col,1.-blend);
}`;

export async function createWatchTerrain(canvas, signal) {
  const nextFrame = () => new Promise(resolve => {
    const done = () => {
      signal.removeEventListener("abort", done);
      cancelAnimationFrame(id);
      resolve();
    };
    const id = requestAnimationFrame(done);
    signal.addEventListener("abort", done, {once:true});
  });
  let gl;
  try {
    gl = canvas.getContext("webgl2", {
      antialias: false, alpha: false, depth: true, stencil: false,
      powerPreference: "low-power", preserveDrawingBuffer: false,
    });
  } catch { return null; }
  if (!gl || gl.isContextLost()) return null;
  const program = gl.createProgram();
  const vao = gl.createVertexArray();
  const vertexBuffer = gl.createBuffer();
  const indexBuffer = gl.createBuffer();
  const texture = gl.createTexture();
  const atlas = preloadWatchPlanet();
  function upload() {
    if (disposed || !atlas?.naturalWidth || gl.isContextLost()) return;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    atlas?.removeEventListener("load", upload);
    gl.deleteTexture(texture);
    gl.useProgram(null);
    gl.bindVertexArray(null);
    gl.deleteVertexArray(vao);
    gl.deleteBuffer(vertexBuffer);
    gl.deleteBuffer(indexBuffer);
    gl.deleteProgram(program);
    if (!gl.isContextLost()) gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  try {
    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    attach(gl.VERTEX_SHADER, WATCH_TERRAIN_VERTEX);
    attach(gl.FRAGMENT_SHADER, WATCH_TERRAIN_FRAGMENT);
    gl.linkProgram(program);
    gl.flush();
    // LINK_STATUS can synchronously wait on the driver. Poll completion
    // across frames instead, including when an idle build becomes visible.
    do {
      await nextFrame();
      if (signal.aborted || gl.isContextLost()) { dispose(); return null; }
    } while (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR));
    const { vertices, indices } = buildWatchTerrainMesh();
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      dispose();
      return null;
    }
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([76,109,132,255]));
    await nextFrame();
    if (signal.aborted || gl.isContextLost()) { dispose(); return null; }
    if (atlas?.complete) upload();
    else atlas?.addEventListener("load", upload, { once:true });
    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(program);
    const camera = gl.getUniformLocation(program, "camera");
    const angle = gl.getUniformLocation(program, "angle");
    const sweep = gl.getUniformLocation(program, "sweep");
    const sky = gl.getUniformLocation(program, "sky");
    const orbit = gl.getUniformLocation(program, "orbit");
    const spin = gl.getUniformLocation(program, "spin");
    const texel = gl.getUniformLocation(program, "texel");
    // Warm both pipelines before the first wheel event, including the
    // transparent survey pass. Avoid compiling a new blend state mid-pull.
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0,0,1,1);
    gl.uniform1i(sky,1);
    gl.uniform1f(texel, .005);
    gl.uniform4f(orbit, .8, 0, 1, 1);
    gl.uniform4f(spin, 1, 0, 1, 0);
    gl.uniform4f(angle, 1, 0, 0, 1);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.uniform1i(sky,0);
    gl.enable(gl.BLEND);
    gl.drawElements(gl.TRIANGLES,3,gl.UNSIGNED_SHORT,0);
    gl.disable(gl.BLEND);
    gl.disable(gl.SCISSOR_TEST);
    function draw({ yaw, tilt, zoom, rise, focusX, focusZ, scan, t=0, bend=0, cover=0, r=1, lon=0, lat=0 }) {
      if (disposed) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(camera, focusX, focusZ, zoom, rise);
      gl.uniform4f(angle, Math.cos(yaw), Math.sin(yaw), Math.cos(tilt), Math.sin(tilt));
      gl.uniform1f(sweep, scan);
      gl.uniform4f(orbit, r, bend, cover, t);
      if (cover > 0) {
        gl.uniform1i(sky,1);
        gl.uniform1f(texel,2/canvas.width);
        gl.uniform4f(spin,Math.cos(lon),Math.sin(lon),Math.cos(lat),Math.sin(lat));
        gl.drawArrays(gl.TRIANGLES,0,3);
      }
      if (cover < 1) {
        gl.uniform1i(sky,0);
        if (cover > 0) gl.enable(gl.BLEND);
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
        if (cover > 0) gl.disable(gl.BLEND);
      }
    }
    return { draw, project: projectWatchTerrain, dispose, lost: () => gl.isContextLost() };
  } catch {
    dispose();
    return null;
  }
}

