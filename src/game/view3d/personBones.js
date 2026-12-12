/* The skeleton of a person: the measures of the body and the bones it bends on. A person faces along +x with the
   right side toward +z, stands at the origin and is about 1.76 m tall. Everything a person is dressed in is baked onto
   these bones (rig.js), so it is placed in these same metres. */
export const HIP = 0.92; // height of the hip joints above the ground
export const THIGH = 0.43; // lengths of the limbs
export const SHIN = 0.42;
export const UPPER_ARM = 0.28;
export const FOREARM = 0.26;
export const SHOULDER = 0.48; // the shoulder joints, above the hips
export const SHOULDER_GAP = 0.19; // from the middle of the body to each shoulder joint
export const HIP_GAP = 0.085; // from the middle of the body to each hip joint
export const NECK = 0.59; // the joint the head turns on, above the hips
export const SOLE = 0.075; // from the ankle down to the sole of the boot
export const HAND = 0.03; // from the wrist to the middle of the hand
export const SIDES = [-1, 1]; // left (-z), right (+z)
export const sideName = side => (side < 0 ? 'L' : 'R');

/* The middle of the head, where the face is built around: the head bone plus this. */
export const FACE = [0.015, 0.125, 0];
export const EYES = [0.088, 0.0195, 0]; // the lash line of the eyes, from the middle of the head

// { name: [parent, x, y, z] }, each bone measured from its parent
export const PERSON_BONES = {
  hips: [null, 0, 0, 0],
  chest: ['hips', 0, HIP, 0],
  head: ['chest', 0.004, NECK, 0],
  jaw: ['head', FACE[0], FACE[1] - 0.035, 0], // the chin and lower lip drop on it while talking
  eyes: ['head', FACE[0] + EYES[0], FACE[1] + EYES[1], 0], // at the lash line: squeezed flat toward it to blink
  irises: ['eyes', 0, 0, 0], // the eyes glance to the side on it
  browL: ['head', FACE[0] + 0.09, FACE[1] + 0.04, -0.034],
  browR: ['head', FACE[0] + 0.09, FACE[1] + 0.04, 0.034],
  shoulderL: ['chest', 0, SHOULDER, -SHOULDER_GAP],
  elbowL: ['shoulderL', 0, -UPPER_ARM, 0],
  palmL: ['elbowL', 0, -FOREARM - HAND, 0],
  shoulderR: ['chest', 0, SHOULDER, SHOULDER_GAP],
  elbowR: ['shoulderR', 0, -UPPER_ARM, 0],
  palmR: ['elbowR', 0, -FOREARM - HAND, 0],
  bladeR: ['palmR', 0, 0, 0], // the drawn blade turns in the hand on this
  hipL: ['hips', 0, HIP, -HIP_GAP],
  kneeL: ['hipL', 0, -THIGH, 0],
  hipR: ['hips', 0, HIP, HIP_GAP],
  kneeR: ['hipR', 0, -THIGH, 0],
  footL: ['kneeL', 0, -SHIN, 0],
  footR: ['kneeR', 0, -SHIN, 0],
  skirt: ['hips', 0, HIP + 0.06, 0], // the hanging skirt swings a little on this
  // a cape, a long veil or long hair hangs from the shoulders on these three, one below the other
  cape1: ['chest', -0.1, SHOULDER + 0.02, 0],
  cape2: ['cape1', -0.02, -0.32, 0],
  cape3: ['cape2', -0.02, -0.32, 0],
};

// where each bone is when nothing is turned: the sum of its own place and its parents'
function bindPlaces(table) {
  const places = {};
  for (const [name, [parentName, x, y, z]] of Object.entries(table)) {
    const parent = parentName ? places[parentName] : [0, 0, 0];
    places[name] = [parent[0] + x, parent[1] + y, parent[2] + z];
  }
  return places;
}

export const BIND = bindPlaces(PERSON_BONES); // where each bone is in the bind pose
export const FACE_CENTRE = [BIND.head[0] + FACE[0], BIND.head[1] + FACE[1], BIND.head[2] + FACE[2]];

// parts placed around a point: each part's `at` is moved by it
export function placedAt(parts, [x, y, z]) {
  return parts.map(part => {
    const [atX, atY, atZ] = part.at || [0, 0, 0];
    return { ...part, at: [atX + x, atY + y, atZ + z] };
  });
}
