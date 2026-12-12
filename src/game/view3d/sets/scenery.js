/* Pieces that belong to one scene and not to a place (SCENERY in index.js): the reeds in front of the actors, the boat
   that brings Nestan ashore, and the curtain at her door. A maker gets the StageSet and the Stage. */
import * as THREE from 'three';
import { clamp, lerp } from '../../engine/core.js';
import { bake, clothMaterial, mixColor, paintVertices, paintedMesh } from '../shapes.js';
import { ball, box, post } from './parts.js';
import { REED_COLORS, makeReedBed } from './plants.js';
import { makeNestanBoat } from './ships.js';

/* A low fringe of reeds between the camera and the actors, short enough that it only crosses their feet. The bed is
   thin, for the camera may stand as near as three metres. */
function frontReeds(set, stage) {
  const colors = stage.bgKey === 'reedsLate' ? REED_COLORS.autumn : REED_COLORS.summer;
  const bed = new THREE.Group();
  bed.add(
    makeReedBed(
      set.time,
      colors,
      { left: -9, right: 9, back: 0.9, front: 1.7 },
      { count: 60, seed: 21, size: 0.3 },
    ),
  );
  // taller ones at the sides, which frame the picture
  for (const side of [-1, 1]) {
    const inner = side * 7;
    const outer = side * 13;
    const area = {
      left: Math.min(inner, outer),
      right: Math.max(inner, outer),
      back: -3,
      front: 3,
    };
    bed.add(makeReedBed(set.time, colors, area, { count: 70, seed: 23 + side, size: 0.8 }));
  }
  return bed;
}

const BOAT_FAR = [10, -0.8, -75]; // metres: where Nestan's boat is first seen
const BOAT_BEACHED = [5.4, -0.5, -5.6];
const BOAT_PACE = 0.72; // share of the way that is left, covered in a second

/* Nestan's boat coming in over the sea. The scene sets stage.boatTo (0 far out, 1 on the beach); stage.boatK follows it,
   as it does in the painted version. */
function nestanBoat(set, stage) {
  const boat = makeNestanBoat();
  const way = new THREE.Group();
  way.add(boat);
  way.userData.update = (time, dt) => {
    const goal = stage.boatTo || 0;
    stage.boatK = lerp(stage.boatK || 0, goal, 1 - Math.exp(-BOAT_PACE * dt));
    const share = stage.boatK;
    const afloat = 1 - clamp((share - 0.9) / 0.1, 0, 1);
    boat.position.set(
      lerp(BOAT_FAR[0], BOAT_BEACHED[0], share),
      lerp(BOAT_FAR[1], BOAT_BEACHED[1], share) + Math.sin(time * 1.2) * 0.07 * afloat,
      lerp(BOAT_FAR[2], BOAT_BEACHED[2], share),
    );
    boat.rotation.set(
      Math.sin(time * 0.9) * 0.04 * afloat,
      lerp(-1.2, -0.45, share),
      Math.sin(time * 0.7) * 0.03 * afloat,
    );
  };
  return way;
}

/* ---------- the curtain of cloth of gold ---------- */
const DOOR = { middle: 4.1, width: 3.7, height: 3, z: 0.6 }; // metres
const FOLDS = 26;

// the posts, the beam and the little roof that join the door to the pavilion behind it
function doorFrame() {
  const { middle, width, height, z } = DOOR;
  const parts = [
    { shape: box(width + 0.5, 0.2, 0.28), color: '#d9a441', at: [middle, height + 0.1, z] },
    { shape: box(width + 0.7, 0.14, 2.2), color: '#cf5a50', at: [middle, height + 0.26, z - 0.95] },
  ];
  for (const side of [-1, 1]) {
    const x = middle + side * (width / 2 + 0.1);
    parts.push({ shape: post(0.08, 0.1, height, 10), color: '#f2e8d2', at: [x, height / 2, z] });
    parts.push({ shape: ball(0.13, 8), color: '#d9a441', at: [x, height + 0.36, z] });
    parts.push({ shape: box(0.3, 0.14, 0.3), color: '#d9a441', at: [x, 0.07, z] });
  }
  return paintedMesh(bake(parts));
}

// one half of the curtain: side -1 is the left one. draw(open, time) folds it toward its post, open from 0 to 1
function makeCurtainHalf(side) {
  const { middle, width, height, z } = DOOR;
  const cloth = new THREE.PlaneGeometry(1, 1, FOLDS, 6);
  paintVertices(cloth, '#ffffff');
  const points = cloth.attributes.position;
  const colors = cloth.attributes.color;
  const paint = new THREE.Color();
  for (let i = 0; i < points.count; i++) {
    const column = i % (FOLDS + 1);
    paint.set(mixColor('#e8b44c', '#c07a3a', column % 2 ? 0.8 : 0.1));
    if (Math.floor(i / (FOLDS + 1)) === 6) paint.set('#a8322e');
    colors.setXYZ(i, paint.r, paint.g, paint.b);
  }
  const half = new THREE.Mesh(cloth, clothMaterial);
  half.castShadow = true;
  half.userData.draw = (open, time) => {
    const reach = (width / 2) * (1 - open * 0.84);
    for (let i = 0; i < points.count; i++) {
      const column = i % (FOLDS + 1);
      const down = Math.floor(i / (FOLDS + 1)) / 6;
      const share = column / FOLDS; // 0 at the post, 1 at the middle of the door
      const sway = Math.sin(time * 1.5 + share * 5) * 0.05 * down;
      const x = middle + side * (width / 2 - share * reach) + sway;
      const fold = (column % 2 ? 1 : -1) * (0.05 + open * 0.08);
      points.setXYZ(i, x, height * (1 - down) + 0.02, z + fold + sway);
    }
    points.needsUpdate = true;
    cloth.computeVertexNormals();
  };
  return half;
}

// the door of Nestan's pavilion; the scene opens it with stage.curtain, from 0 (shut) to 1
function nestanCurtain(set, stage) {
  const door = new THREE.Group();
  const halves = [makeCurtainHalf(-1), makeCurtainHalf(1)];
  door.add(doorFrame(), ...halves);
  door.userData.update = time => {
    for (const half of halves) half.userData.draw(stage.curtain ?? 1, time);
  };
  return door;
}

export const COUNTRY_SCENERY = { frontReeds, nestanBoat, nestanCurtain };
