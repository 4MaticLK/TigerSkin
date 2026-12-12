/* Staging shared by the rooms: lamps hung over the stage, shafts of light through the back wall, strips of tiles,
   side walls with niches, turning parts made along the back wall to stand along a side wall, and two ways to light
   the people: a soft light from the audience's side, and a window behind the audience that throws its pattern. */
import * as THREE from 'three';
import { archOutline, archPanel, latticeFor, wallParts } from './arches.js';
import { dust, hangingLamp, lightShaft } from './lights.js';
import { surfacePlane } from './patterns.js';

// lamps hanging over the stage, each at [x, z], `drop` metres below the ceiling
export function hangLamps(set, places, { ceiling, drop, glass, size = 1 }) {
  places.forEach(([x, z], i) => {
    const lamp = hangingLamp({ drop, glass, size, beat: i * 1.7 });
    set.add(lamp, x, ceiling - drop, z);
  });
}

/* Shafts of light coming in through openings in the back wall (each at x, its top at `top`, the wall at z = wall),
   falling forward to the floor; with dust drifting in them. */
export function shaftsThrough(
  set,
  places,
  { top, wall, reach = 4, color, strength = 0.16, width = 1.6 },
) {
  places.forEach((x, i) => {
    set.add(lightShaft([x, top, wall], [x + 0.6, 0, wall + reach], { width, color, strength }));
    set.add(
      dust([x + 0.3, top / 2, wall + reach / 2], [width, top, reach], {
        seed: i + 1,
        count: 50,
        color,
      }),
    );
  });
}

// a long strip of painted tiles along the foot of a wall (z = its face), between left and right, `height` tall
export function dado(set, { left, right, z, height, tiles, turn = 0, x = 0 }) {
  const strip = surfacePlane(right - left, height, tiles);
  tiles.repeat.set((right - left) / height, 1);
  strip.position.set(x + (left + right) / 2, height / 2, z);
  strip.rotation.y = turn;
  set.scene.add(strip);
}

// a part made for the back wall (along x, standing out toward +z), turned to stand along a side wall
export function turnedPart(part, side, wallX = 13) {
  const [x, y, z] = part.at;
  const turn = part.turn || [0, 0, 0];
  return {
    ...part,
    at: [side * (wallX - z), y, x],
    turn: [turn[0], turn[1] + (side * -Math.PI) / 2, turn[2]],
  };
}

/* A side wall at x = side * wallX (side -1 left, 1 right) from z = from to z = to, with niches cut into it and backed
   by a panel of their own colour. niches: openings along the wall, their x measured along it from its middle.
   colors: { wall, frame, reveal, niche } */
export function sideWallParts({ side, wallX, from, to, height, niches = [], colors, depth = 0.6 }) {
  const middle = (from + to) / 2;
  const length = to - from;
  const turn = (side * -Math.PI) / 2;
  const at = [side * wallX, 0, middle];
  const parts = wallParts({
    wall: { left: -length / 2, right: length / 2, height, thickness: depth },
    openings: niches,
    colors,
    at,
    turn,
  });
  for (const niche of niches) {
    parts.push({
      shape: archPanel(niche),
      color: colors.niche || colors.reveal,
      at: [side * (wallX + depth * 0.6), 0, middle],
      turn: [0, turn, 0],
    });
  }
  return parts;
}

/* A light without shadows from the audience's side, so that faces can be read in a dark room. from: [x, y, z] */
export function faceLight(set, { color = '#ffd8a8', strength = 1, from = [-5, 4, 9] } = {}) {
  const light = new THREE.DirectionalLight(color, strength);
  light.position.set(...from);
  set.scene.add(light);
}

/* Windows behind the audience, never seen themselves: a great dark sheet across the path of the set's key light with
   windows cut in it, so that light falls into the room only in their shapes. `from` is the key light's place (see
   StageSet.indoors); each opening (see archOutline) is placed at [x, height] as seen from the light, where [0, 0]
   shines on the middle of the stage. */
export function windowsBehind(set, from, openings) {
  const sheet = new THREE.Shape([
    new THREE.Vector2(-20, -20),
    new THREE.Vector2(20, -20),
    new THREE.Vector2(20, 20),
    new THREE.Vector2(-20, 20),
  ]);
  const unseen = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shutter = new THREE.Group();
  for (const opening of openings) {
    sheet.holes.push(new THREE.Path(archOutline(opening)));
    shutter.add(new THREE.Mesh(latticeFor(opening, 0.3, 0.07), unseen));
  }
  shutter.add(new THREE.Mesh(new THREE.ShapeGeometry(sheet), unseen));
  for (const part of shutter.children) part.castShadow = true;
  const place = new THREE.Vector3(...from);
  shutter.position.copy(place.multiplyScalar(0.82));
  shutter.lookAt(0, 0, 0);
  set.scene.add(shutter);
}
