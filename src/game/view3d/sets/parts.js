/* Small helpers shared by the outdoor sets: solid shapes to bake together (see `bake` in shapes.js), things that shine
   by themselves, cloth that moves, and a soft light on the actors' faces. All sizes are in metres. */
import * as THREE from 'three';
import { bake, clothMaterial, paintVertices } from '../shapes.js';

/* ---------- shapes ---------- */
export const box = (width, height, depth) => new THREE.BoxGeometry(width, height, depth);
export const ball = (radius, sides = 10) => {
  return new THREE.SphereGeometry(radius, sides, Math.max(5, Math.round(sides * 0.7)));
};
// a round post, thinner or thicker at the top
export const post = (topRadius, bottomRadius, height, sides = 10) => {
  return new THREE.CylinderGeometry(topRadius, bottomRadius, height, sides);
};
// a solid turned on a wheel: profile is a list of [radius, height] from the bottom up
export const turned = (profile, sides = 20) => {
  const points = profile.map(([radius, height]) => new THREE.Vector2(radius, height));
  return new THREE.LatheGeometry(points, sides);
};

// a rope, pole or branch through a list of points [x, y, z]
export function tube(points, radius, steps = 12, sides = 5) {
  const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  return new THREE.TubeGeometry(curve, steps, radius, sides);
}

/* The outline of a pointed arch, its foot in the middle at (0, 0). `spring` is the share of the height at which the
   sides start to bend inward. */
function archOutline(width, height, spring, outline = new THREE.Shape()) {
  const half = width / 2;
  const bend = height * spring;
  const rise = height - bend;
  outline.moveTo(-half, 0);
  outline.lineTo(-half, bend);
  outline.bezierCurveTo(-half, bend + rise * 0.55, -half * 0.45, height - rise * 0.16, 0, height);
  outline.bezierCurveTo(half * 0.45, height - rise * 0.16, half, bend + rise * 0.55, half, bend);
  outline.lineTo(half, 0);
  outline.lineTo(-half, 0);
  return outline;
}

// a solid slab in the shape of a pointed arch (a door, a window), `depth` thick around z = 0
export function archSlab(width, height, depth, spring = 0.55) {
  const slab = new THREE.ExtrudeGeometry(archOutline(width, height, spring), {
    depth,
    bevelEnabled: false,
    curveSegments: 8,
  });
  return slab.translate(0, 0, -depth / 2);
}

// a wall panel with a pointed arch cut out of it
export function wallWithArch(width, height, depth, archWidth, archHeight, spring = 0.55) {
  const panel = new THREE.Shape();
  panel.moveTo(-width / 2, 0);
  panel.lineTo(width / 2, 0);
  panel.lineTo(width / 2, height);
  panel.lineTo(-width / 2, height);
  panel.lineTo(-width / 2, 0);
  panel.holes.push(archOutline(archWidth, archHeight, spring, new THREE.Path()));
  const wall = new THREE.ExtrudeGeometry(panel, {
    depth,
    bevelEnabled: false,
    curveSegments: 8,
  });
  return wall.translate(0, 0, -depth / 2);
}

// several parts made into one that can be moved, turned and repeated as a whole
export function group(parts, place = {}) {
  return { shape: bake(parts), ...place };
}

/* ---------- light ---------- */
const glowMaterial = new THREE.MeshBasicMaterial({ vertexColors: true });

// things that shine by themselves: lit windows, lamps, embers. No ink and no shadow
export function glowingMesh(parts) {
  return new THREE.Mesh(bake(parts), glowMaterial);
}

/* A soft light without shadows from the camera's side, so that faces can be read when the sun is behind the actors or
   has gone. from is the direction it comes from. */
export function lightFaces(set, color, strength, from = [-4, 4, 9]) {
  const light = new THREE.DirectionalLight(color, strength);
  light.position.set(...from);
  set.scene.add(light, light.target);
  return light;
}

/* ---------- cloth ---------- */
/* A flag that streams from x = 0 toward +x and ripples. `taper` is how much narrower its end is: 0 a square banner,
   0.9 a pennant. */
export function makeFlag(color, width, height, taper = 0.85) {
  const cloth = new THREE.PlaneGeometry(width, height, 8, 1);
  cloth.translate(width / 2, 0, 0);
  const points = cloth.attributes.position;
  for (let i = 0; i < points.count; i++) {
    points.setY(i, points.getY(i) * (1 - (points.getX(i) / width) * taper));
  }
  const flag = new THREE.Mesh(paintVertices(cloth, color), clothMaterial);
  const beat = width * 13 + height * 31;
  flag.userData.update = time => {
    for (let i = 0; i < points.count; i++) {
      const along = points.getX(i);
      points.setZ(i, Math.sin(along * 5 - time * 6 + beat) * 0.12 * along);
    }
    points.needsUpdate = true;
  };
  return flag;
}

/* ---------- the far distance ---------- */
/* By the sea the sky's mountains would close the view like a wall: press them down to low, far coasts, so there is a
   horizon. share is how much of their height is left. */
export function lowerMountains(set, share = 0.2) {
  const { sky } = set;
  for (const part of sky.group.children) {
    if (part.isMesh && part !== sky.dome) part.scale.y = share;
  }
}
