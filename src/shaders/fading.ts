export const fadedSkyFragment = /* glsl */ `
uniform float uColor;
uniform float uErode;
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
  float az = atan(d.x, -d.z);
  vec3 sky = mix(vec3(0.91, 0.66, 0.5), vec3(0.31, 0.53, 0.7), smoothstep(-0.02, 0.25, y));
  sky = mix(sky, vec3(0.07, 0.2, 0.38), smoothstep(0.2, 0.7, y));
  float col = floor(az * 26.0);
  float erode = noise(vec2(col * 0.37, uTime * 0.05)) * 0.5 + 0.5;
  float top = (0.012 + hash(vec2(col, 3.0)) * 0.06) * (1.0 - smoothstep(erode - 0.4, erode, uErode * 1.2));
  float building = step(y, top) * step(0.0, y);
  vec2 win = vec2(az * 26.0 * 5.0, y * 320.0);
  float lit = step(0.62, hash(floor(win))) * step(0.3, fract(win.x)) * step(0.35, fract(win.y));
  vec3 city = vec3(0.13, 0.11, 0.13) + vec3(1.0, 0.72, 0.38) * lit * 0.7 * (1.0 - uErode);
  vec3 ground = mix(vec3(0.2, 0.15, 0.13), vec3(0.05, 0.045, 0.05), smoothstep(0.0, -0.3, y));
  vec3 c = mix(mix(sky, city, building), ground, smoothstep(0.004, -0.004, y));
  float dust = noise(vec2(az * 9.0, y * 18.0 - uTime * 0.15));
  c += vec3(0.6) * smoothstep(0.78, 0.95, dust) * uErode * 0.12;
  float g = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(g) * 0.7 + 0.015, c, uColor);
  c *= mix(1.0, 0.42, uErode);
  gl_FragColor = vec4(c, 1.0);
}
`;

export const shardFragment = /* glsl */ `
uniform sampler2D uMap;
uniform float uSat;
uniform float uBurn;
uniform float uAlpha;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
  vec4 tex = texture2D(uMap, vUv);
  float g = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
  vec3 col = mix(vec3(g), tex.rgb, uSat);
  float n = noise(vUv * 6.0) * 0.65 + noise(vUv * 21.0) * 0.35;
  float cut = uBurn * 1.05;
  if (n < cut) discard;
  float edge = smoothstep(cut + 0.08, cut, n) * step(0.001, uBurn);
  col = col * (0.85 + 0.15 * uSat) + vec3(0.7, 0.88, 1.0) * edge * 1.8;
  gl_FragColor = vec4(col, uAlpha);
}
`;
