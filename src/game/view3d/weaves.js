/* Patterns painted on cloth, fur, mail, hair and steel by the figures' own shader (figureMaterials.js), so that they
   stay sharp in a close-up and cost no pictures and no extra shapes. Each corner of a shape says where it lies on the
   cloth (u around, v down, in metres unless the table says otherwise) and which pattern is drawn there. */

// the number that stands for each pattern in the shader
export const WEAVES = {
  plain: 0,
  rosettes: 1, // a panther's skin: broken dark rings around a warm middle
  mail: 2, // rows of small iron rings
  quilt: 3, // a padded coat: stitched lozenges
  wraps: 4, // wound cloth: v counts the turns, 1 for each
  brocade: 5, // small flowers woven in a second colour
  strands: 6, // hair and fur, combed along v
  stripes: 7, // bands across v, 5 cm apart
  watered: 8, // the ripples of watered steel
  ermine: 9, // white winter fur with the small black tips of the tails sewn in rows
  plait: 10, // a braid of hair: u across it from its middle, v along it
  lamellar: 11, // small steel plates laced in overlapping rows: v counts down the rows
};

/* GLSL: the colour of the cloth at a point. base is its own colour, mark the colour of the pattern. Far away, where a
   pattern is finer than a pixel, each one fades into its average, so it never flickers. */
export const WEAVE_SHADER = `
float weaveHash(vec2 cell) {
  return fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
}
// 1 where value is below the edge, softened over about a pixel
float inside(float value, float edge) {
  float soft = max(fwidth(value), 1e-5);
  return 1.0 - smoothstep(edge - soft, edge + soft, value);
}
vec3 rosettes(vec3 base, vec3 mark, vec2 place) {
  vec2 grid = place / vec2(0.066, 0.058);
  grid.x += 0.5 * mod(floor(grid.y), 2.0);
  vec2 cell = floor(grid);
  float chance = weaveHash(cell);
  vec2 off = fract(grid) - 0.5 - 0.22 * (vec2(chance, weaveHash(cell + 7.1)) - 0.5);
  float angle = atan(off.y, off.x) + chance * 6.28;
  float radius = length(off * vec2(1.0, 0.92)) * (1.0 + 0.1 * sin(angle * 2.0));
  float size = 0.24 + 0.08 * weaveHash(cell + 3.3);
  float ring = inside(abs(radius - size), 0.085) * smoothstep(-0.92, -0.7, sin(angle * 3.0));
  vec3 color = mix(base, mix(base, mark, 0.3), inside(radius, size));
  color = mix(color, mark, ring);
  float blur = clamp(fwidth(grid.y) * 2.2 - 0.6, 0.0, 1.0);
  return mix(color, mix(base, mark, 0.34), blur);
}
vec3 mailRings(vec3 base, vec3 mark, vec2 place) {
  vec2 grid = place / vec2(0.019, 0.013);
  grid.x += 0.5 * mod(floor(grid.y), 2.0);
  vec2 off = fract(grid) - vec2(0.5, 0.1);
  float ring = inside(abs(length(off * vec2(1.0, 0.75)) - 0.42), 0.12);
  float blur = clamp(fwidth(grid.y) * 1.6 - 0.5, 0.0, 1.0);
  vec3 color = mix(mix(base, mark, 0.75), base * 1.12, ring);
  return mix(color, mix(base, mark, 0.35), blur);
}
vec3 quiltSeams(vec3 base, vec3 mark, vec2 place) {
  vec2 slant = vec2(place.x + place.y * 0.8, place.x - place.y * 0.8) / 0.075;
  vec2 fromSeam = abs(fract(slant) - 0.5);
  float nearest = 0.5 - max(fromSeam.x, fromSeam.y);
  float dash = step(0.35, fract((place.x + place.y * 3.0) / 0.014));
  vec3 color = mix(base, mix(base, mark, 0.4), 1.0 - smoothstep(0.0, 0.16, nearest));
  return mix(color, mark, inside(nearest, 0.035) * dash);
}
vec3 wraps(vec3 base, vec3 mark, vec2 place) {
  float turn = fract(place.y);
  float shade = smoothstep(0.55, 1.0, turn) * 0.55;
  vec3 color = mix(base, mark, shade);
  float fold = fract(place.y * 3.0 + sin(place.x * 5.0) * 0.4);
  color = mix(color, mark, inside(abs(fold - 0.5), 0.05) * 0.35);
  return mix(color, mark * 0.6, inside(min(turn, 1.0 - turn), 0.05));
}
vec3 brocade(vec3 base, vec3 mark, vec2 place) {
  vec2 grid = place / vec2(0.105, 0.095);
  grid.x += 0.5 * mod(floor(grid.y), 2.0);
  vec2 off = (fract(grid) - 0.5) * vec2(1.0, 0.95);
  float angle = atan(off.y, off.x);
  float radius = length(off);
  float petals = 0.15 + 0.05 * cos(angle * 6.0);
  float flower = inside(radius, petals) * (1.0 - inside(radius, 0.045));
  float dot1 = inside(length(abs(off) - vec2(0.36, 0.36)), 0.035);
  float blur = clamp(fwidth(grid.y) * 3.0 - 0.5, 0.0, 1.0);
  return mix(base, mark, max(flower, dot1) * 0.75 * (1.0 - blur) + blur * 0.06);
}
vec3 strands(vec3 base, vec3 mark, vec2 place) {
  float wave = place.x * 420.0 + sin(place.y * 22.0 + place.x * 60.0) * 1.6;
  float line = sin(wave) * 0.5 + sin(wave * 2.3 + 1.7) * 0.5;
  float blur = clamp(fwidth(wave) * 0.5 - 0.4, 0.0, 1.0);
  return mix(base, mark, smoothstep(0.15, 0.75, line) * 0.65 * (1.0 - blur) + blur * 0.15);
}
vec3 stripes(vec3 base, vec3 mark, vec2 place) {
  float across = fract(place.y / 0.05);
  return mix(base, mark, inside(abs(across - 0.5), 0.14) * 0.85);
}
vec3 watered(vec3 base, vec3 mark, vec2 place) {
  float wave = place.y * 190.0 + sin(place.x * 300.0 + place.y * 40.0) * 1.3;
  return mix(base, mark, smoothstep(0.1, 0.8, sin(wave)) * 0.6);
}
/* Each tail tip hangs from its row: a round end below, thinning upward into a stroke. They sit about 9 cm apart across and
   11 cm down, every other row moved half a step, and a little out of line, as they are sewn by hand. v grows upward. */
vec3 ermine(vec3 base, vec3 mark, vec2 place) {
  vec2 grid = place / vec2(0.09, 0.11);
  grid.x += 0.5 * mod(floor(grid.y), 2.0);
  vec2 cell = floor(grid);
  vec2 off = fract(grid) - 0.5 - 0.14 * (vec2(weaveHash(cell), weaveHash(cell + 4.7)) - 0.5);
  float end = inside(length((off - vec2(0.0, -0.1)) * vec2(1.0, 0.8)), 0.1);
  float stroke = inside(abs(off.x), mix(0.055, 0.012, clamp((off.y + 0.1) / 0.3, 0.0, 1.0)));
  stroke *= step(-0.1, off.y) * step(off.y, 0.2);
  float tip = max(end, stroke);
  float blur = clamp(fwidth(grid.y) * 2.5 - 0.5, 0.0, 1.0);
  return mix(mix(base, mark, tip), mix(base, mark, 0.06), blur);
}
/* A braid of three strands: from the front, lobes that lean in toward the middle from each side in turn, 2.4 cm apart,
   each lit along its middle (mark) with a dark seam between two. */
vec3 plait(vec3 base, vec3 mark, vec2 place) {
  float side = step(0.0, place.x);
  float along = place.y / 0.024 + side * 0.5 + abs(place.x) / 0.03;
  float lobe = sin(fract(along) * 3.1416);
  float seam = inside(min(fract(along), 1.0 - fract(along)), 0.1);
  vec3 color = mix(base, mark, 0.6 * lobe * lobe);
  color = mix(color, base * 0.45, max(seam, inside(abs(place.x), 0.0012)));
  float blur = clamp(fwidth(along) * 2.0 - 0.5, 0.0, 1.0);
  return mix(color, mix(base, mark, 0.25), blur);
}
/* Plates 2.4 cm wide and 5.5 cm tall, each row moved half a plate and lying over the top of the row below: lit at the
   top, darker toward the bottom edge, with dark seams between them and two holes of lacing (mark) in each. */
vec3 lamellar(vec3 base, vec3 mark, vec2 place) {
  vec2 grid = place / vec2(0.024, 0.055);
  grid.x += 0.5 * mod(floor(grid.y), 2.0);
  vec2 off = fract(grid);
  vec3 color = mix(base * 1.18, base * 0.72, smoothstep(0.1, 1.0, off.y));
  float seam = inside(min(off.x, 1.0 - off.x), 0.07);
  color = mix(color, base * 0.35, max(seam, inside(1.0 - off.y, 0.07)));
  vec2 hole = vec2(abs(off.x - 0.5) * 2.6, (off.y - 0.3) * 3.2);
  float lace = inside(length(hole - vec2(0.0, 0.0)), 0.16) + inside(length(hole - vec2(0.0, 1.3)), 0.14);
  color = mix(color, mark, clamp(lace, 0.0, 1.0));
  float blur = clamp(fwidth(grid.y) * 2.0 - 0.5, 0.0, 1.0);
  return mix(color, mix(base * 0.9, mark, 0.15), blur);
}
vec3 weaveColor(vec3 base, vec3 mark, vec3 weave) {
  int kind = int(weave.z + 0.5);
  vec3 color = base;
  if (kind == 1) color = rosettes(base, mark, weave.xy);
  else if (kind == 2) color = mailRings(base, mark, weave.xy);
  else if (kind == 3) color = quiltSeams(base, mark, weave.xy);
  else if (kind == 4) color = wraps(base, mark, weave.xy);
  else if (kind == 5) color = brocade(base, mark, weave.xy);
  else if (kind == 6) color = strands(base, mark, weave.xy);
  else if (kind == 7) color = stripes(base, mark, weave.xy);
  else if (kind == 8) color = watered(base, mark, weave.xy);
  else if (kind == 9) color = ermine(base, mark, weave.xy);
  else if (kind == 10) color = plait(base, mark, weave.xy);
  else if (kind == 11) color = lamellar(base, mark, weave.xy);
  return color;
}
// the bordered edge of a coat or a veil: border.w is the distance from the edge, 1 at the width of the border
vec3 addBorder(vec3 color, vec4 border) {
  float band = inside(border.w, 1.0);
  color = mix(color, border.rgb, band);
  color = mix(color, border.rgb * 0.45, inside(abs(border.w - 0.62), 0.05) * band);
  return mix(color, border.rgb * 0.25, inside(abs(border.w - 1.0), 0.06));
}
`;
