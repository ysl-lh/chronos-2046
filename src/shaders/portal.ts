export const portalVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const portalFragment = /* glsl */ `
uniform float uTime;
uniform float uOpen;
uniform float uSpeed;
uniform vec3 uGold;
uniform vec3 uBlue;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float k = 0.5;
  for (int i = 0; i < 4; i++) {
    v += noise(p) * k;
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    k *= 0.5;
  }
  return v;
}
mat2 rot(float a) { float c = cos(a); float s = sin(a); return mat2(c, -s, s, c); }

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  if (r > 1.0) discard;
  float t = uTime * uSpeed;
  float twist = 2.4 / (r + 0.2) - t * 1.3;
  vec2 q = rot(twist) * p;
  float n = fbm(q * 2.6 + vec2(0.0, t * 0.25));
  float m = fbm(rot(twist * 0.55 + 1.7) * p * 5.5 - vec2(t * 0.4, 0.0));
  float a = atan(p.y, p.x);
  float arms = smoothstep(0.15, 1.0, 0.5 + 0.5 * sin(a * 5.0 + twist * 2.2 + n * 3.5));
  float threads = pow(abs(sin(a * 7.0 + twist * 3.0 + m * 2.2)), 16.0) * smoothstep(0.08, 0.5, r);
  float ring = exp(-pow((r - 0.93) / 0.028, 2.0));
  float rim = exp(-pow((r - 0.9) / 0.13, 2.0));
  float core = exp(-r * r * (10.0 - 6.0 * uOpen));
  float lit = 0.35 + 0.65 * uOpen;

  vec3 col = mix(vec3(0.015, 0.03, 0.1), uBlue * 0.9, n);
  col = mix(col, uGold * 1.1, arms * lit * smoothstep(0.04, 0.55, r));
  col += mix(uBlue, vec3(1.0, 0.86, 0.6), m) * threads * (1.1 + uOpen);
  col += uGold * ring * 2.6 + uBlue * rim * 0.45 * (0.6 + 0.4 * sin(a * 3.0 - t * 2.0));
  col += mix(vec3(0.55, 0.82, 1.0), vec3(1.0, 0.95, 0.84), uOpen) * core * (1.1 + 1.9 * uOpen);
  float edge = smoothstep(1.0, 0.9, r);
  float alpha = clamp(0.3 + n * 0.45 + arms * 0.35 * lit + threads + ring + core, 0.0, 1.0) * edge;
  gl_FragColor = vec4(col * edge, alpha);
}
`;

export const haloFragment = /* glsl */ `
uniform float uTime;
uniform float uOpen;
uniform vec3 uGold;
uniform vec3 uBlue;
varying vec2 vUv;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float a = atan(p.y, p.x);
  float glow = exp(-r * r * 4.5) * (0.35 + 0.4 * uOpen);
  float rays = pow(0.5 + 0.5 * sin(a * 12.0 + uTime * 0.3), 6.0) * 0.5 + pow(0.5 + 0.5 * sin(a * 7.0 - uTime * 0.21), 8.0) * 0.5;
  float shafts = rays * smoothstep(1.0, 0.45, r) * smoothstep(0.42, 0.55, r) * (0.18 + 0.3 * uOpen);
  vec3 col = mix(uBlue, uGold, smoothstep(0.7, 0.3, r)) * (glow + shafts) * smoothstep(1.0, 0.8, r);
  gl_FragColor = vec4(col, 1.0);
}
`;

export const vortexVertex = /* glsl */ `
attribute vec4 aSeed;
uniform float uTime;
uniform float uOpen;
uniform float uRadius;
uniform float uPx;
varying float vAlpha;
varying float vTone;
void main() {
  float life = fract(uTime * (0.045 + aSeed.z * 0.07) + aSeed.y);
  float fall = pow(life, 1.4);
  float r = uRadius * mix(2.4 - aSeed.w * 0.5, 0.12, fall);
  float ang = aSeed.x + fall * (5.0 + aSeed.z * 4.0) + uTime * 0.15;
  vec3 p = vec3(cos(ang) * r, sin(ang) * r, (aSeed.w - 0.5) * 0.9 * (1.0 - fall) - fall * uRadius * 0.35);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float size = uRadius * (0.012 + aSeed.w * 0.02) * (0.8 + 0.6 * uOpen) * (1.0 + fall);
  gl_PointSize = max(1.0, uPx * projectionMatrix[1][1] * size / -mv.z);
  vAlpha = smoothstep(0.0, 0.15, life) * smoothstep(1.0, 0.8, life) * (0.55 + 0.45 * sin(uTime * 4.0 + aSeed.y * 60.0));
  vTone = fract(aSeed.z * 7.0 + fall * 0.5);
}
`;

export const vortexFragment = /* glsl */ `
uniform vec3 uGold;
uniform vec3 uBlue;
varying float vAlpha;
varying float vTone;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = (smoothstep(0.5, 0.0, d) * 0.6 + smoothstep(0.18, 0.0, d)) * vAlpha;
  vec3 col = mix(uBlue, uGold * 1.3, step(0.45, vTone));
  gl_FragColor = vec4(col * a, a);
}
`;

export const holoVertex = /* glsl */ `
varying vec3 vNormal;
varying vec3 vView;
varying float vY;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vY = wp.y;
  vNormal = normalize(normalMatrix * normal);
  vView = normalize(-(modelViewMatrix * vec4(position, 1.0)).xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const holoFragment = /* glsl */ `
uniform float uTime;
uniform vec3 uColor;
uniform float uOpacity;
varying vec3 vNormal;
varying vec3 vView;
varying float vY;
void main() {
  float fres = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.0);
  float scan = 0.55 + 0.45 * sin(vY * 40.0 - uTime * 3.0);
  gl_FragColor = vec4(uColor * (0.4 + fres * 1.6), (fres * 0.9 + 0.08) * scan * uOpacity);
}
`;
