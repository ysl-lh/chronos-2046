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

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  if (r > 1.0) discard;
  float a = atan(p.y, p.x);
  float t = uTime * uSpeed;
  float swirl = a + 3.0 / (r + 0.25) - t * 1.4;
  // Noise sampled on the unit circle: continuous across the atan seam at ±π.
  vec2 dir = vec2(cos(swirl), sin(swirl));
  float n = noise(dir * 2.6 + vec2(r * 6.0 - t * 2.0, r * 3.0));
  float bands = 0.5 + 0.5 * sin(swirl * 6.0 + n * 4.0);
  float ring = smoothstep(0.86, 0.97, r) * (1.0 - smoothstep(0.97, 1.0, r));
  float core = 1.0 - smoothstep(0.0, 0.55 + 0.25 * uOpen, r);
  vec3 col = mix(uBlue, uGold, bands * (0.35 + 0.65 * uOpen));
  col *= 0.35 + n * 0.9;
  col += uGold * ring * 2.2;
  col += mix(uBlue, vec3(1.0, 0.95, 0.8), uOpen) * core * (0.6 + 1.4 * uOpen);
  float alpha = clamp(0.25 + bands * 0.55 + ring + core * 0.9, 0.0, 1.0) * smoothstep(1.0, 0.92, r);
  gl_FragColor = vec4(col, alpha);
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
