/* The skeleton and the measures of a great cat, in metres, standing at ease and facing +x. Its shape is in cats.js and
   its movements in beastFigure.js. */

export const BACK = 0.8; // height of the middle of the body
export const SIDES = [-1, 1]; // left and right; the right forepaw is the one that strikes
export const LEG_GAP = 0.135; // from the middle to a leg

// the joints of a leg as it stands: [forward, up] from the ground under the middle of the body
export const FORELEG = { shoulder: [0.4, 0.74], elbow: [0.33, 0.42], paw: [0.4, 0.08] };
export const HINDLEG = {
  hip: [-0.45, 0.76],
  knee: [-0.34, 0.45],
  hock: [-0.6, 0.27],
  paw: [-0.53, 0.06],
};
export const HEAD_AT = [0.8, 1.05];
const PELVIS = [-0.42, 0.82];
const SPINE = [-0.08, 0.8];
const CHEST = [0.26, 0.82];
const NECK = [0.5, 0.92];
export const CAT_JOINTS = { pelvis: PELVIS, spine: SPINE, chest: CHEST, neck: NECK };
export const TAIL_JOINTS = [
  [-0.66, 0.88],
  [-0.84, 0.8],
  [-1.0, 0.62],
  [-1.13, 0.44],
  [-1.28, 0.34],
];

const from = (parent, [x, y], side = 0) => [x - parent[0], y - parent[1], side * LEG_GAP];

// name: [parent, x, y, z], as makeBones in rig.js takes it. The pelvis is measured from the middle of the body.
export const CAT_BONES = {
  pelvis: [null, PELVIS[0], PELVIS[1] - BACK, 0],
  spine: ['pelvis', ...from(PELVIS, SPINE)],
  chest: ['spine', ...from(SPINE, CHEST)],
  neck: ['chest', ...from(CHEST, NECK)],
  head: ['neck', ...from(NECK, HEAD_AT)],
  jaw: ['head', 0.04, -0.045, 0],
  eyes: ['head', 0.105, 0.035, 0],
};
TAIL_JOINTS.slice(0, 4).forEach((joint, i) => {
  const parentName = i ? `tail${i - 1}` : 'pelvis';
  const parentAt = i ? TAIL_JOINTS[i - 1] : PELVIS;
  CAT_BONES[`tail${i}`] = [parentName, ...from(parentAt, joint)];
});
for (const side of SIDES) {
  const name = side < 0 ? 'L' : 'R';
  const { shoulder, elbow, paw } = FORELEG;
  CAT_BONES[`shoulder${name}`] = ['chest', ...from(CHEST, shoulder, side)];
  CAT_BONES[`elbow${name}`] = [`shoulder${name}`, ...from(shoulder, elbow)];
  CAT_BONES[`paw${name}`] = [`elbow${name}`, ...from(elbow, paw)];
  const { hip, knee, hock, paw: hindPaw } = HINDLEG;
  CAT_BONES[`hip${name}`] = ['pelvis', ...from(PELVIS, hip, side)];
  CAT_BONES[`knee${name}`] = [`hip${name}`, ...from(hip, knee)];
  CAT_BONES[`hock${name}`] = [`knee${name}`, ...from(knee, hock)];
  CAT_BONES[`hindPaw${name}`] = [`hock${name}`, ...from(hock, hindPaw)];
}
export const CAT_BONE_NAMES = Object.keys(CAT_BONES);
