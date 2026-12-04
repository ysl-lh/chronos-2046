export const aiVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const aiFragment = /* glsl */ `
uniform float uTime;
uniform float uAwake;
uniform float uAspect;
uniform float uHover;
uniform float uPull;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ring(float r, float at, float w) { return smoothstep(w, 0.0, abs(r - at)); }

void main() {
  vec2 uv = vUv;
  float t = uTime;
  vec2 p = (uv - vec2(0.5, 0.56)) * vec2(uAspect, 1.0);
  float r = length(p);
  float tw = uPull * uPull * 7.0 * exp(-r * 3.0);
  p = mat2(cos(tw), -sin(tw), sin(tw), cos(tw)) * p;
  float a = atan(p.y, p.x) / 6.28318 + 0.5;
  vec3 blue = vec3(0.25, 0.68, 1.0);
  vec3 gold = vec3(1.0, 0.78, 0.38);

  vec3 col = mix(vec3(0.004, 0.012, 0.04), vec3(0.02, 0.06, 0.16), uv.y);
  vec2 g = fract(uv * vec2(46.0, 26.0)) - 0.5;
  col += vec3(0.04, 0.1, 0.22) * smoothstep(0.1, 0.0, length(g));

  float spin = t * (0.18 + uAwake * 0.8);
  col += blue * ring(r, 0.30, 0.005) * step(0.35, fract(a * 12.0 + spin)) * (0.9 + uAwake);
  col += gold * ring(r, 0.355, 0.007) * step(0.62, fract(a * 5.0 - spin * 1.5)) * (0.6 + uAwake);
  col += blue * ring(r, 0.22, 0.003) * 0.7;
  col += blue * step(0.9, fract(a * 72.0)) * step(0.4, r) * step(r, 0.425) * 0.6;
  col += gold * ring(r, 0.47, 0.002) * step(0.5, fract(a * 2.0 + t * 0.05)) * 0.4;

  float pulse = 0.5 + 0.5 * sin(t * (2.0 + uAwake * 5.0));
  col += blue * exp(-r * r * (70.0 - uAwake * 30.0)) * (1.1 + pulse * 0.5 + uAwake * 1.4);
  col += vec3(1.0) * exp(-r * r * 1100.0) * (0.9 + uAwake);

  float wave = 0.12 + sin(uv.x * 46.0 + t * 5.0) * sin(uv.x * 6.0 - t) * 0.025 * (0.35 + uAwake * 1.2);
  col += blue * ring(uv.y, wave, 0.005) * step(0.2, uv.x) * step(uv.x, 0.8);

  float side = min(uv.x, 1.0 - uv.x);
  vec2 cell = floor(vec2(side * 44.0, uv.y * 30.0));
  float bars = step(side, 0.12) * step(0.22, uv.y) * step(uv.y, 0.88) * step(0.25, fract(uv.y * 30.0));
  bars *= step(0.5, hash(cell + floor(t * (1.5 + uAwake * 7.0))));
  col += blue * bars * 0.35;

  float arms = smoothstep(0.55, 1.0, sin(a * 6.28318 * 4.0 + r * 38.0 - t * 14.0));
  col += mix(blue, vec3(1.0), 0.35) * arms * exp(-r * 3.5) * uPull * 1.6;
  col += mix(blue, vec3(1.0), 0.6) * exp(-r * r * (90.0 - uPull * 80.0)) * uPull * 3.5;
  col += vec3(0.08, 0.2, 0.45) * uAwake * step(0.96, hash(vec2(floor(t * 14.0), 1.0)));
  col *= 0.9 + 0.1 * sin(uv.y * 600.0 + t * 6.0);
  float edge = smoothstep(0.0, 0.05, uv.x) * smoothstep(1.0, 0.95, uv.x) * smoothstep(0.0, 0.07, uv.y) * smoothstep(1.0, 0.93, uv.y);
  col = col * (0.75 + 0.25 * edge) * (1.0 + uHover * 0.35);
  col = mix(col, vec3(0.85, 0.95, 1.0), smoothstep(0.8, 1.0, uPull) * exp(-r * r * 3.0));
  gl_FragColor = vec4(col, 1.0);
}
`;
