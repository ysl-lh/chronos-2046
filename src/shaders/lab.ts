export const domeFragment = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uBottom;
uniform vec3 uGlow;
uniform vec3 uGlowDir;
varying vec3 vWorld;
void main() {
  vec3 d = normalize(vWorld - cameraPosition);
  vec3 col = mix(uHorizon, uTop, pow(smoothstep(0.0, 0.65, d.y), 0.8));
  col = mix(col, uBottom, smoothstep(0.0, -0.25, d.y));
  float g = max(dot(d, normalize(uGlowDir)), 0.0);
  col += uGlow * (pow(g, 8.0) * 0.45 + pow(g, 2.0) * 0.12);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export const causticFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uTime;
varying vec3 vWorld;
float caustic(vec2 uv, float time) {
  vec2 p = mod(uv * 6.28318, 6.28318) - 250.0;
  vec2 i = p;
  float c = 1.0;
  for (int n = 0; n < 4; n++) {
    float t = time * (1.0 - 3.5 / float(n + 1));
    i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + t) / 0.005), p.y / (cos(i.y + t) / 0.005)));
  }
  c = 1.17 - pow(c / 4.0, 1.4);
  return pow(abs(c), 8.0);
}
void main() {
  float c = caustic(vWorld.xz * 0.11, uTime * 0.5);
  float fade = smoothstep(24.0, 4.0, length(vWorld.xz - vec2(0.0, -8.0)));
  float a = clamp(c, 0.0, 1.0) * fade * 0.8;
  gl_FragColor = vec4(uColor * a, a);
}
`;
