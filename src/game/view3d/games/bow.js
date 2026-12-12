/* The hunter's bow in the foreground of the archery, with his two hands: the left holds the bow out toward the aim, the
   right draws the string back to his cheek, bending the bow, when an arrow is ready. Also the arrows in flight.

   The bow faces along its +z (lookAt turns +z toward the aim); its limbs run along y; the string is behind, toward -z. */
import * as THREE from 'three';
import { lerp } from '../../engine/core.js';
import { bake, loft, paintedMesh } from '../shapes.js';
import { easeRate } from '../measure.js';
import { pointAtPixel } from './common.js';

const HALF_LENGTH = 0.58; // metres from the grip to each tip
const REST_BEND = 0.12; // how far back the tips stand at rest, in metres
const DRAWN_BEND = 0.24;
const REST_NOCK = -0.1; // where the middle of the string is, along z, in metres
const DRAWN_NOCK = -0.66;
const CANT = -0.22; // radians: the bow is held a little tipped, as a horseman holds it
const WOOD = '#8a5a2b';
const HORN = '#3a2618';

export class HuntersBow {
  // look: the hunter's entry of LOOK, for his hands and sleeves
  constructor(look) {
    this.look = look;
    this.root = new THREE.Group();
    this.drawn = 0; // 0 at rest, 1 fully drawn
    this.limbs = null;
    this.buildLimbs();
    this.string = this.makeString();
    this.root.add(this.string);
    this.nockedArrow = makeArrowModel(0.78, '#f2ead8');
    this.root.add(this.nockedArrow);
    this.root.add(this.makeBowHand());
    this.drawHand = this.makeDrawHand();
    this.root.add(this.drawHand);
  }

  // the two limbs, a recurve: bent back along their length, the tips turned forward again
  buildLimbs() {
    if (this.limbs) {
      this.root.remove(this.limbs);
      this.limbs.geometry.dispose();
    }
    const bend = REST_BEND + (DRAWN_BEND - REST_BEND) * this.drawn;
    const rings = [];
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const along = (i / steps) * 2 - 1; // -1 the lower tip, 1 the upper
      const reach = Math.abs(along);
      const back = -bend * reach * reach + Math.max(0, reach - 0.85) * 0.35;
      const thick = reach > 0.95 ? 0.006 : reach < 0.12 ? 0.028 : lerp(0.021, 0.013, reach);
      const color = reach > 0.88 || reach < 0.1 ? HORN : WOOD;
      rings.push([back, along * HALF_LENGTH * (1 - this.drawn * 0.04), thick, thick * 1.2, color]);
    }
    // a loft runs in the x-y plane; the bow bends in z, so it is turned a quarter round
    const geometry = bake([{ shape: loft(rings, 6), turn: [0, -Math.PI / 2, 0] }]);
    this.limbs = paintedMesh(geometry);
    this.limbs.castShadow = false;
    this.root.add(this.limbs);
    this.tipBack = -bend + 0.15 * 0.35;
    this.tipHeight = HALF_LENGTH * (1 - this.drawn * 0.04);
  }

  makeString() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    return new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: '#efe2c4' }));
  }

  // the left hand round the grip, and the forearm coming in from below the picture
  makeBowHand() {
    const { skin, cloth, trim } = this.look;
    const arm = loft(
      [
        [0, 0, 0.05, 0.05, skin],
        [-0.08, -0.02, 0.055, 0.05, trim],
        [-0.14, -0.04, 0.07, 0.065, trim],
        [-0.2, -0.06, 0.075, 0.07, cloth],
        [-2.6, -1.1, 0.15, 0.14, cloth],
      ],
      8,
    );
    return paintedMesh(
      bake([
        { shape: new THREE.SphereGeometry(0.055, 10, 8), color: skin, size: [1, 1.25, 1] },
        // the forearm runs back toward the eye, to the left and down, out of the picture
        { shape: arm, turn: [0, -1.98, 0] },
      ]),
    );
  }

  makeDrawHand() {
    const { skin, cloth, trim } = this.look;
    const arm = loft(
      [
        [0, 0, 0.045, 0.045, skin],
        [-0.07, 0, 0.05, 0.05, trim],
        [-0.13, 0, 0.065, 0.06, cloth],
        [-2.4, -0.7, 0.14, 0.13, cloth],
      ],
      8,
    );
    return paintedMesh(
      bake([
        { shape: new THREE.SphereGeometry(0.05, 10, 8), color: skin },
        // back to the right shoulder, beside the eye
        { shape: arm, turn: [0, -1.04, 0] },
      ]),
    );
  }

  /* Hold the bow at a screen pixel, `depth` metres in front of the eye, and turn it toward the aim: the point seen at
     the aim's pixel, aimDepth metres away. */
  aimAt(camera, bowPixel, aimPixel, aimDepth, depth) {
    this.root.position.copy(pointAtPixel(camera, bowPixel.x, bowPixel.y, depth));
    this.root.lookAt(pointAtPixel(camera, aimPixel.x, aimPixel.y, aimDepth));
    this.root.rotateZ(CANT);
  }

  // draw the string back, or let it go; dt in seconds
  draw(isDrawn, dt) {
    const wanted = isDrawn ? 1 : 0;
    const before = this.drawn;
    // the string comes back steadily, and leaps forward when loosed
    this.drawn += (wanted - this.drawn) * easeRate(isDrawn ? 7 : 30, dt);
    if (Math.abs(this.drawn - before) > 0.004) this.buildLimbs();
    const nock = REST_NOCK + (DRAWN_NOCK - REST_NOCK) * this.drawn;
    const positions = this.string.geometry.attributes.position;
    positions.setXYZ(0, 0, this.tipHeight, this.tipBack);
    positions.setXYZ(1, 0, 0, nock);
    positions.setXYZ(2, 0, -this.tipHeight, this.tipBack);
    positions.needsUpdate = true;
    this.string.geometry.computeBoundingSphere();
    this.drawHand.position.set(0, 0, nock - 0.03);
    this.nockedArrow.visible = this.drawn > 0.5;
    this.nockedArrow.position.set(0.035, 0, nock);
  }

  // an arrow in flight, with a thin trail behind it; userData.trailFrom(point) stretches the trail back to a point
  makeFlyingArrow(isYours) {
    const arrow = makeArrowModel(1.1, isYours ? '#f2ead8' : '#8a9ab8');
    const trail = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
      new THREE.LineBasicMaterial({ color: '#fff4dc', transparent: true, opacity: 0.45 }),
    );
    trail.frustumCulled = false;
    arrow.add(trail);
    arrow.userData.trailFrom = point => {
      arrow.updateMatrixWorld(true);
      const local = arrow.worldToLocal(point.clone());
      const positions = trail.geometry.attributes.position;
      positions.setXYZ(0, 0, 0, 0);
      positions.setXYZ(1, local.x, local.y, local.z);
      positions.needsUpdate = true;
    };
    return arrow;
  }
}

// an arrow `length` metres long along +z, its tail at the origin: a shaft, an iron head and feathers
function makeArrowModel(length, feathers) {
  const parts = [
    {
      shape: new THREE.CylinderGeometry(0.007, 0.007, length, 5),
      color: '#5a3e26',
      at: [0, 0, length / 2],
      turn: [Math.PI / 2, 0, 0],
    },
    {
      shape: new THREE.ConeGeometry(0.02, 0.07, 5),
      color: '#c0c4c8',
      at: [0, 0, length + 0.03],
      turn: [Math.PI / 2, 0, 0],
    },
  ];
  for (let i = 0; i < 3; i++) {
    const around = (i / 3) * Math.PI * 2;
    parts.push({
      shape: new THREE.BoxGeometry(0.002, 0.035, 0.12),
      color: feathers,
      at: [Math.cos(around) * 0.018, Math.sin(around) * 0.018, 0.08],
      turn: [0, 0, around + Math.PI / 2],
    });
  }
  const model = paintedMesh(bake(parts));
  model.castShadow = false;
  const holder = new THREE.Group();
  holder.add(model);
  return holder;
}
