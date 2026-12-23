// Shared shader pieces: noise and the hexagon grid.
export const HEX_R = 0.62;
export const HEX_SX = Math.sqrt(3) * HEX_R; // pas de la grille en x
export const HEX_SZ = 3 * HEX_R; // et en z (deux rangées)

export const HEX_GLSL = /* glsl */ `
  const vec2 HS = vec2(${HEX_SX.toFixed(6)}, ${HEX_SZ.toFixed(6)});
  const float HAP = ${((Math.sqrt(3) / 2) * HEX_R).toFixed(6)};
  // xy : position dans la tuile, zw : centre de la tuile
  vec4 hexCell(vec2 p){
    vec2 a = mod(p, HS) - HS * .5;
    vec2 b = mod(p - HS * .5, HS) - HS * .5;
    vec2 g = dot(a, a) < dot(b, b) ? a : b;
    return vec4(g, p - g);
  }
  float hexEdge(vec2 g){ g = abs(g); return HAP - max(g.x, dot(g, vec2(.5, .8660254))); }
`;

export const NOISE_GLSL = /* glsl */ `
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
`;
