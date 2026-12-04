export const tunnelVertex = /* glsl */ `
varying vec3 vP;
void main() {
  vP = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const tunnelFragment = /* glsl */ `
uniform float uTime;
uniform float uTravel;
uniform float uRush;
uniform float uLength;
varying vec3 vP;

#define TAU 6.28318

float hash(float n) { return fract(sin(n) * 43758.5453); }
float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y);
  float b = mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y);
  return mix(a, b, f.z);
}

void main() {
  float d = clamp((uLength * 0.5 - vP.y) / uLength, 0.0, 1.0);
  float a = atan(vP.z, vP.x) / TAU + 0.5;
  float s = d * uLength + uTravel;
  float tw = a + d * 1.4 + uTime * 0.02;
  float A = tw * TAU;

  vec3 blue = vec3(0.2, 0.62, 1.0);
  vec3 gold = vec3(1.0, 0.74, 0.32);
  vec3 violet = vec3(0.42, 0.18, 0.85);
  float near = 0.25 + 0.75 * smoothstep(0.03, 0.22, d);
  vec3 col = mix(vec3(0.01, 0.015, 0.05), vec3(0.06, 0.03, 0.14), d);

  vec3 np = vec3(cos(A) * 1.7, sin(A) * 1.7, s * 0.08);
  float neb = noise3(np) * 0.6 + noise3(np * 2.2 + vec3(0.0, 0.0, uTime * 0.15)) * 0.4;
  float wisp = noise3(np * 4.5 - vec3(0.0, 0.0, uTime * 0.3));
  col += mix(violet, blue, wisp) * smoothstep(0.42, 0.9, neb) * 0.65 * near;
  col += gold * smoothstep(0.72, 0.95, neb * wisp * 1.6) * 0.5 * near;

  float lane = mod(floor(tw * 28.0), 28.0);
  float dash = smoothstep(0.35, 0.95, sin(s * (0.35 + hash(lane) * 0.4) + hash(lane + 7.0) * TAU));
  float thin = smoothstep(0.86, 1.0, sin(tw * TAU * 28.0));
  col += blue * thin * dash * (1.2 + uRush * 2.4) * near;

  float swirl = sin(tw * TAU * 6.0 - s * 0.18 + sin(s * 0.07 + a * TAU * 3.0) * 1.8);
  col += gold * smoothstep(0.9, 1.0, swirl) * (0.9 + uRush) * near * near;
  col += blue * smoothstep(0.55, 1.0, sin(tw * TAU * 3.0 + s * 0.05)) * 0.12;

  float ring = smoothstep(0.965, 1.0, sin(s * 0.42));
  col += mix(blue, gold, step(0.5, hash(floor(s * 0.42 / TAU)))) * ring * 0.9 * (1.0 - d);

  vec2 cell = vec2(tw * 120.0, s * 2.0);
  vec2 id = vec2(mod(floor(cell.x), 120.0), floor(cell.y));
  float spark = step(0.992, hash(id.x + id.y * 13.1)) * smoothstep(0.45, 0.1, length(fract(cell) - 0.5));
  col += mix(blue, gold, hash(id.y)) * spark * 1.8 * near;

  col = mix(col, vec3(1.0, 0.9, 0.7) * 1.6, pow(d, 3.2));
  col *= smoothstep(0.0, 0.06, d) * 0.85 + 0.15;
  gl_FragColor = vec4(col, 1.0);
}
`;
