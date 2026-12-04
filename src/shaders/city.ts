export const worldVertex = /* glsl */ `
varying vec3 vWorld;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const skyFragment = /* glsl */ `
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uSun;
uniform vec3 uSunDir;
uniform float uTime;
varying vec3 vWorld;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
  vec3 d = normalize(vWorld - cameraPosition);
  float y = d.y;
  vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.14, y));
  col = mix(col, uZenith, smoothstep(0.1, 0.55, y));
  col = mix(col, uHorizon * 0.92, smoothstep(0.0, -0.08, y));
  float s = max(dot(d, uSunDir), 0.0);
  col += uSun * (pow(s, 6.0) * 0.35 + pow(s, 60.0) * 0.6);
  col = mix(col, vec3(1.0, 0.97, 0.9) * 2.4, smoothstep(0.9985, 0.9995, s));
  vec2 c = vec2(atan(d.x, -d.z) * 3.0 + uTime * 0.004, y * 14.0);
  float cloud = noise(c * vec2(1.0, 2.5)) * 0.65 + noise(c * vec2(2.3, 6.0)) * 0.35;
  cloud = smoothstep(0.55, 0.85, cloud) * smoothstep(0.02, 0.1, y) * smoothstep(0.38, 0.16, y);
  vec3 lit = mix(vec3(1.0, 0.72, 0.62), vec3(1.0, 0.9, 0.75), pow(s, 3.0));
  col = mix(col, lit, cloud * 0.55);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export const waterFragment = /* glsl */ `
uniform vec3 uDeep;
uniform vec3 uSky;
uniform vec3 uSun;
uniform vec3 uSunDir;
uniform vec3 uFog;
uniform float uFogNear;
uniform float uFogFar;
uniform float uTime;
varying vec3 vWorld;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main() {
  vec3 v = normalize(cameraPosition - vWorld);
  vec2 p = vWorld.xz;
  float t = uTime;
  float nx = sin(p.x * 1.3 + t * 1.1) * 0.6 + sin(p.x * 3.7 - p.y * 2.1 + t * 1.9) * 0.4;
  float nz = sin(p.y * 1.7 - t * 0.9) * 0.6 + sin(p.y * 4.3 + p.x * 1.6 - t * 1.4) * 0.4;
  vec3 n = normalize(vec3(nx * 0.07, 1.0, nz * 0.07));
  float fres = pow(1.0 - max(dot(v, n), 0.0), 4.0);
  vec3 col = mix(uDeep, mix(uSky, uFog, fres), 0.12 + fres * 0.5);
  vec3 r = reflect(-v, n);
  float s = max(dot(r, uSunDir), 0.0);
  float glint = step(0.82, hash(floor(p * 3.0) + floor(t * 2.0)));
  col += uSun * (pow(s, 18.0) * 0.5 + pow(s, 300.0) * glint * 4.0);
  float d = length(cameraPosition - vWorld);
  col = mix(col, uFog, smoothstep(uFogNear, uFogFar, d));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export const flowFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uTime;
uniform float uAxis;
uniform float uRepeat;
varying vec2 vUv;
void main() {
  float a = mix(vUv.y, vUv.x, uAxis) * uRepeat - uTime;
  float dash = smoothstep(0.35, 0.5, fract(a)) * smoothstep(0.85, 0.6, fract(a));
  vec3 col = uColor * (0.35 + dash * 0.9);
  gl_FragColor = vec4(col, 0.3 + dash * 0.45);
}
`;

export const holoFragment = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uTint;
uniform float uTime;
uniform float uReveal;
uniform float uFocus;
varying vec2 vUv;
void main() {
  vec4 tex = texture2D(uMap, vUv);
  float front = uReveal * 1.08 - (1.0 - vUv.y);
  float shown = smoothstep(0.0, 0.03, front);
  float edge = smoothstep(0.04, 0.0, abs(front)) * step(uReveal, 0.999);
  float scan = 0.88 + 0.12 * sin(vUv.y * 380.0 - uTime * 5.0);
  float flicker = 0.95 + 0.05 * sin(uTime * 31.0) * sin(uTime * 7.0);
  vec3 col = tex.rgb * scan * flicker * (0.9 + uFocus * 0.35) + uTint * edge;
  float alpha = clamp(tex.a * shown * (0.85 + uFocus * 0.15) + edge * 0.7, 0.0, 1.0);
  gl_FragColor = vec4(col, alpha);
}
`;

export const hazeVertex = /* glsl */ `
varying vec3 vWorld;
varying vec3 vLocal;
void main() {
  vec4 p = vec4(position, 1.0);
#ifdef USE_INSTANCING
  p = instanceMatrix * p;
#endif
  vec4 w = modelMatrix * p;
  vWorld = w.xyz;
  vLocal = position;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const hazeFragment = /* glsl */ `
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uLight;
varying vec3 vWorld;
varying vec3 vLocal;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 d = normalize(vWorld - cameraPosition);
  vec3 sky = mix(uHorizon, uMid, smoothstep(0.0, 0.14, d.y));
  vec3 col = mix(sky * 0.78, sky, smoothstep(-0.5, 0.5, vLocal.y) * 0.35);
  vec2 cell = floor(vec2(vWorld.x + vWorld.z, vWorld.y) * vec2(1.2, 1.6));
  float lit = step(0.9, hash(cell)) * smoothstep(0.5, 0.2, vLocal.y);
  col += uLight * lit * 0.35;
  col = mix(col, sky, smoothstep(0.35, 0.5, vLocal.y) * 0.4);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
