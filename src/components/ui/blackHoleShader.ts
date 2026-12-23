export const BLACK_HOLE_VERTEX = /* glsl */ `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// Schwarzschild-style light bending (event horizon radius = 1) with a thin accretion disk.
export const BLACK_HOLE_FRAGMENT = /* glsl */ `
precision highp float;

uniform vec2 uResolution;
uniform float uTime;
uniform float uFlare;
uniform vec3 uCamPos;
uniform mat3 uCamBasis;

const float DISK_IN = 2.6;
const float DISK_OUT = 9.5;
const vec3 DIM = vec3(0.30, 0.38, 0.62);
const vec3 MID = vec3(0.72, 0.82, 1.0);
const vec3 HOT = vec3(1.0, 1.0, 1.0);

float hash3(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x),
        mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x),
        mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}

float fbm(vec3 p) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 4; i++) {
    s += a * noise3(p);
    p = p * 2.03 + 7.1;
    a *= 0.5;
  }
  return s;
}

// Gas streaks sheared by differential rotation; "phase" keeps the winding bounded.
float diskGas(float r, float ang, float phase) {
  float a = ang + phase * 9.0 / pow(r, 1.5);
  return fbm(vec3(cos(a) * 2.2, sin(a) * 2.2, r * 1.7));
}

vec3 diskColor(vec3 c, vec3 v, out float alpha) {
  float r = length(c.xz);
  float ang = atan(c.z, c.x);
  float cycle = uTime * 0.11;
  float p1 = fract(cycle);
  float p2 = fract(cycle + 0.5);
  float gas = mix(diskGas(r, ang, p1), diskGas(r, ang, p2 + 3.7), abs(p1 * 2.0 - 1.0));
  gas = smoothstep(0.22, 0.85, gas);

  float edge = smoothstep(DISK_IN, DISK_IN + 0.5, r) * (1.0 - smoothstep(DISK_OUT * 0.55, DISK_OUT, r));
  float heat = pow(DISK_IN / r, 2.4);

  vec3 tangent = normalize(vec3(-c.z, 0.0, c.x));
  float doppler = pow(1.0 + 0.62 * dot(tangent, -normalize(v)), 3.0);

  // Blackbody-like ramp: the approaching side is hotter and whiter.
  float temp = heat * doppler;
  vec3 col = mix(DIM, MID, smoothstep(0.03, 0.4, temp));
  col = mix(col, HOT, smoothstep(0.4, 1.8, temp));

  // Click flare: a bright ring travelling outwards through the disk.
  float front = DISK_IN + uFlare * (DISK_OUT - DISK_IN);
  float flare = exp(-pow((r - front) * 1.6, 2.0)) * (1.0 - uFlare) * step(0.0001, uFlare);
  alpha = edge * (0.25 + 0.75 * gas);
  return col * heat * doppler * (0.75 + 1.5 * gas) * 2.0 + HOT * flare * (0.6 + gas) * 3.0;
}

vec3 background(vec3 d) {
  vec3 q = d * 150.0;
  vec3 cell = floor(q);
  float seed = hash3(cell);
  float dist = length(fract(q) - 0.5);
  float star = smoothstep(0.994, 1.0, seed) * smoothstep(0.32, 0.0, dist);
  vec3 tint = mix(vec3(1.0, 0.94, 0.86), vec3(0.72, 0.84, 1.0), hash3(cell + 9.0));
  vec3 col = tint * star * 1.6;

  float dust = fbm(d * 2.4 + 3.0);
  col += vec3(0.02, 0.026, 0.045) * smoothstep(0.42, 0.85, dust);
  return col;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / min(uResolution.y, uResolution.x * 0.75);
  vec3 p = uCamPos;
  vec3 v = normalize(uCamBasis * vec3(uv, 1.55));

  vec3 h = cross(p, v);
  float h2 = dot(h, h);
  vec3 col = vec3(0.0);
  float glow = 0.0;
  float trans = 1.0;
  bool captured = false;

  for (int i = 0; i < STEPS; i++) {
    float r2 = dot(p, p);
    float r = sqrt(r2);
    if (r < 1.0) { captured = true; break; }
    if (r > 34.0 && dot(p, v) > 0.0) break;

    float dt = clamp(0.11 * (r - 0.8), 0.035, 1.6);
    v += -1.5 * h2 * p / (r2 * r2 * r) * dt;
    vec3 pn = p + v * dt;

    if (p.y * pn.y < 0.0) {
      vec3 c = mix(p, pn, p.y / (p.y - pn.y));
      float rc = length(c.xz);
      if (rc > DISK_IN && rc < DISK_OUT) {
        float a;
        vec3 dc = diskColor(c, v, a);
        col += trans * dc * a;
        trans *= 1.0 - a;
      }
    }

    // Photon ring glow.
    glow += trans * 0.0016 * dt / (0.015 + (r - 1.5) * (r - 1.5));
    p = pn;
    if (trans < 0.02) break;
  }

  if (!captured) col += trans * background(normalize(v)) + MID * glow * (1.0 + 5.0 * uFlare * (1.0 - uFlare));

  col = 1.0 - exp(-col * 1.15);
  col = pow(col, vec3(0.4545));
  gl_FragColor = vec4(col, 1.0);
}
`;
