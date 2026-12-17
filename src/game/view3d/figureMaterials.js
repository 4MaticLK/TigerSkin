/* The materials of one figure (a person or a beast): paint with the stepped light of shapes.js and the patterns of
   weaves.js, and the ink outline. Each figure has its own copies, so that it can fade or flash by itself: a figure that
   fades (Stage actors with fadeTo) dissolves in a fine dither of dropped pixels instead of popping out. The copies
   share their shader programs, so they cost little.

   The shader also hangs the skirts of coats and gowns, see DRAPE below. */
import * as THREE from 'three';
import { INK } from '../engine/core.js';
import { HIP, HIP_GAP, PERSON_BONES, THIGH } from './personBones.js';
import { LIGHT_STEPS } from './shapes.js';
import { WEAVE_SHADER } from './weaves.js';

const INK_WIDTH = 0.0016; // as in shapes.js: the outline is about this many radians of the view thick

/* ---------- cloth that hangs over the legs ----------
   A corner of a skirt hangs from the hips. When a leg moves out to where it hangs, the leg carries it along: a leg in
   front pushes the front of the skirt, a leg behind pushes its back, and the other sides go on hanging. That is worked
   out for every corner from the bones of the legs, so no knee comes through however the figure strides, kneels or sits.
   Cloth is heavy, so a shin that swings up behind lifts the hem only a little (HEM_LIFT); last of all the cloth is laid
   over any leg it still lies in.
   drape.x  1 for a skirt, 0 for everything that is simply carried by its bones
   drape.y  how far (metres) the cloth over one leg is pulled along beyond the middle: little for an open coat, more for
            a gown
   drape.z  the height of the floor, which the hem spreads out on; far below for riders */
const HEM_LIFT = 0.07; // metres
const boneNumber = name => Object.keys(PERSON_BONES).indexOf(name).toFixed(1);
const DRAPE_HEAD = `
#include <skinning_pars_vertex>
attribute vec3 drape;
mat4 drapeHips;
mat4 drapeSkirt;
mat4 drapeThighs[2];
mat4 drapeShins[2];
void readDrapeBones() {
  drapeHips = getBoneMatrix(${boneNumber('hips')});
  drapeSkirt = getBoneMatrix(${boneNumber('skirt')});
  drapeThighs[0] = getBoneMatrix(${boneNumber('hipL')});
  drapeThighs[1] = getBoneMatrix(${boneNumber('hipR')});
  drapeShins[0] = getBoneMatrix(${boneNumber('kneeL')});
  drapeShins[1] = getBoneMatrix(${boneNumber('kneeR')});
}
// move a point of the cloth outward until it lies on a limb of this thickness that runs from one joint to the next
vec3 liftOff(vec3 cloth, vec3 from, vec3 to, float thickness, vec3 outward) {
  vec3 line = to - from;
  float along = clamp(dot(cloth - from, line) / dot(line, line), 0.0, 1.0);
  vec3 gap = cloth - (from + line * along);
  float out1 = dot(gap, outward);
  vec3 beside = gap - outward * out1;
  float needed = sqrt(max(0.0, thickness * thickness - dot(beside, beside)));
  return cloth + outward * max(0.0, needed - out1) * step(0.001, needed);
}
vec3 hangCloth(vec3 rest) {
  vec4 place = vec4(rest, 1.0);
  float free = smoothstep(${(HIP + 0.07).toFixed(3)}, ${(HIP - 0.5).toFixed(3)}, rest.y);
  vec3 hanging = mix((drapeHips * place).xyz, (drapeSkirt * place).xyz, free);
  vec2 radial = normalize(vec2(rest.x + 0.01, rest.z));
  vec3 away = vec3(radial.x, 0.0, radial.y);
  vec3 outward = normalize(mat3(drapeHips) * away);
  float size = length(drapeHips[0].xyz);
  float follows = smoothstep(${(HIP + 0.06).toFixed(3)}, ${(HIP - 0.12).toFixed(3)}, rest.y);
  float belowKnee = smoothstep(0.08, -0.08, rest.y - ${(HIP - THIGH).toFixed(3)});
  vec3 pull = vec3(0.0);
  float total = 0.0;
  for (int leg = 0; leg < 2; leg++) {
    float side = leg == 0 ? -1.0 : 1.0;
    vec3 byThigh = (drapeThighs[leg] * place).xyz;
    vec3 byShin = (drapeShins[leg] * place).xyz;
    byShin.y = min(byShin.y, byThigh.y + ${HEM_LIFT.toFixed(3)} * size);
    vec3 carried = mix(byThigh, byShin, belowKnee);
    float near = smoothstep(-drape.y, 0.05, rest.z * side);
    float pushes = smoothstep(-0.01, 0.07, dot(carried - hanging, outward));
    float share = near * pushes;
    pull += share * (carried - hanging);
    total += share;
  }
  vec3 world = hanging + follows * pull / max(1.0, total);
  for (int leg = 0; leg < 2; leg++) {
    float side = leg == 0 ? -${HIP_GAP.toFixed(3)} : ${HIP_GAP.toFixed(3)};
    vec3 hip = (drapeThighs[leg] * vec4(0.0, ${HIP.toFixed(3)}, side, 1.0)).xyz;
    vec3 knee = (drapeThighs[leg] * vec4(0.0, ${(HIP - THIGH).toFixed(3)}, side, 1.0)).xyz;
    vec3 heel = (drapeShins[leg] * vec4(-0.02, 0.0, side, 1.0)).xyz;
    // the side of the limb the cloth lies on turns with the limb: it lies on top of a calf that swings up behind
    world = liftOff(world, mix(hip, knee, 0.3), knee, 0.1 * size, normalize(mat3(drapeThighs[leg]) * away));
    world = liftOff(world, knee, heel, 0.08 * size, normalize(mat3(drapeShins[leg]) * away));
  }
  vec3 local = (bindMatrixInverse * vec4(world, 1.0)).xyz;
  float sunk = max(0.0, drape.z - local.y);
  local.y += sunk;
  vec3 spread = mat3(bindMatrixInverse) * outward;
  return local + vec3(spread.x, 0.0, spread.z) * sunk * 0.45;
}
vec3 clothPlace;
vec3 clothNormal;
void hangWithNormal(vec3 rest, vec3 restNormal) {
  readDrapeBones();
  clothPlace = hangCloth(rest);
  vec3 side = normalize(cross(restNormal, vec3(0.013, 1.0, 0.007)));
  vec3 down = cross(restNormal, side);
  vec3 toSide = hangCloth(rest + side * 0.012) - clothPlace;
  vec3 toDown = hangCloth(rest + down * 0.012) - clothPlace;
  vec3 turned = cross(toSide, toDown);
  clothNormal = dot(turned, turned) > 1e-14 ? normalize(turned) : restNormal;
}`;
const DRAPE_PLACE = `
#include <skinbase_vertex>
#ifdef USE_SKINNING
  if (drape.x > 0.5) hangWithNormal(position, normal);
#endif`;

function addDrape(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <skinning_pars_vertex>', DRAPE_HEAD)
    .replace('#include <skinbase_vertex>', DRAPE_PLACE)
    .replace(
      '#include <skinnormal_vertex>',
      `#include <skinnormal_vertex>
      if (drape.x > 0.5) objectNormal = clothNormal;`,
    )
    .replace(
      '#include <skinning_vertex>',
      `#include <skinning_vertex>
      if (drape.x > 0.5) transformed = clothPlace;`,
    );
}

/* ---------- fading ---------- */
// a 4 by 4 ordered dither: a pixel is dropped when the figure's fade is below its threshold
const DITHER = `
uniform float fade;
float ditherThreshold(vec2 pixel) {
  ivec2 cell = ivec2(mod(pixel, 4.0));
  int index = cell.x + cell.y * 4;
  float table[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
  return (table[index] + 0.5) / 16.0;
}
void main() {
  if (fade < 0.999 && fade < ditherThreshold(gl_FragCoord.xy)) discard;`;

function addDither(shader, fade) {
  shader.uniforms.fade = fade;
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', DITHER);
}

/* ---------- paint ---------- */
function addWeaves(shader, flash) {
  shader.uniforms.flash = flash;
  shader.vertexShader = shader.vertexShader.replace(
    'void main() {',
    `attribute vec3 weave;
      attribute vec3 mark;
      attribute vec4 border;
      varying vec3 vWeave;
      varying vec3 vMark;
      varying vec4 vBorder;
      void main() {
        vWeave = weave;
        vMark = mark;
        vBorder = border;`,
  );
  shader.fragmentShader = shader.fragmentShader
    .replace(
      'uniform float fade;',
      `uniform float fade;
      uniform float flash;
      varying vec3 vWeave;
      varying vec3 vMark;
      varying vec4 vBorder;
      ${WEAVE_SHADER}`,
    )
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      diffuseColor.rgb = weaveColor(diffuseColor.rgb, vMark, vWeave);
      diffuseColor.rgb = addBorder(diffuseColor.rgb, vBorder);`,
    )
    .replace(
      '#include <opaque_fragment>',
      `outgoingLight = mix(outgoingLight, vec3(1.0, 0.95, 0.85), flash);
      #include <opaque_fragment>`,
    );
}

const INK_SWELL = `
  float inkDistance = distance(cameraPosition, (modelMatrix * vec4(position, 1.0)).xyz);
  float inkWidth = min(inkDistance, 30.0) * ${INK_WIDTH};
  vec3 transformed = position + normalize(normal) * inkWidth;`;

/* { paint, ink, setFade(alpha), setFlash(strength) }. alpha is 0 (gone) to 1 (fully there); strength 0 to 1 whitens
   the figure when it is struck. */
export function makeFigureMaterials() {
  const fade = { value: 1 };
  const flash = { value: 0 };
  const paint = new THREE.MeshToonMaterial({
    vertexColors: true,
    gradientMap: LIGHT_STEPS,
    side: THREE.DoubleSide, // capes and skirts are seen from inside too
  });
  paint.onBeforeCompile = shader => {
    addDrape(shader);
    addDither(shader, fade);
    addWeaves(shader, flash);
  };
  const ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  ink.onBeforeCompile = shader => {
    addDrape(shader);
    addDither(shader, fade);
    shader.vertexShader = shader.vertexShader
      .replace('#include <begin_vertex>', INK_SWELL)
      .replace('transformed = clothPlace', 'transformed = clothPlace + clothNormal * inkWidth');
  };
  return {
    paint,
    ink,
    setFade: alpha => {
      fade.value = THREE.MathUtils.clamp(alpha, 0, 1);
    },
    setFlash: strength => {
      flash.value = THREE.MathUtils.clamp(strength, 0, 1);
    },
  };
}

// throws the shadow of a figure, its skirts hung like those that are seen; one for all figures
export const shadowMaterial = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
shadowMaterial.onBeforeCompile = addDrape;

export function disposeMaterials(materials) {
  materials.paint.dispose();
  materials.ink.dispose();
}
