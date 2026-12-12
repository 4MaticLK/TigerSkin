/* Small things people have about them on the 3D map: a guard's torch, and the tears of the weeping knight. Each is a
   group with userData.update(time) to keep it alive. Sizes in metres. */
import * as THREE from 'three';
import { bake, paintedMesh } from './shapes.js';

const FLAME_COLORS = ['#e2552a', '#f39a3a', '#ffe08a'];
const TEAR_COLOR = '#cfe4ff';
const TEARS = 3;
const SECONDS_PER_TEAR = 1.25;

// a torch held upright: a stick wrapped in pitch-cloth, and a flame that flickers
export function makeTorch() {
  const torch = new THREE.Group();
  torch.add(
    paintedMesh(
      bake([
        {
          shape: new THREE.CylinderGeometry(0.022, 0.028, 0.62, 6),
          color: '#5a3a22',
          at: [0, 0.05, 0],
        },
        {
          shape: new THREE.CylinderGeometry(0.045, 0.035, 0.12, 7),
          color: '#2e2219',
          at: [0, 0.38, 0],
        },
      ]),
    ),
  );
  const flames = FLAME_COLORS.map((color, i) => {
    const shape = new THREE.ConeGeometry(0.09 - i * 0.022, 0.32 - i * 0.07, 6);
    shape.translate(0, 0.16, 0);
    const side = i < 2 ? THREE.BackSide : THREE.FrontSide; // the brighter inner flames show through the outer ones
    const flame = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ color, side }));
    flame.position.y = 0.43;
    torch.add(flame);
    return flame;
  });
  torch.userData.flameHeight = 0.62; // above the hand: where its light is
  torch.userData.update = time => {
    flames.forEach((flame, i) => {
      const flicker = Math.sin(time * 13 + i * 2.3) * 0.16 + Math.sin(time * 21 + i) * 0.08;
      flame.scale.set(1 - flicker * 0.4, 1 + flicker, 1 - flicker * 0.4);
      flame.rotation.y = time * 2 + i;
    });
  };
  return torch;
}

// drops that run down from the eyes of someone sitting bent over (Person.grieve), one after another
export function makeTears() {
  const tears = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ color: TEAR_COLOR, transparent: true });
  const shape = new THREE.SphereGeometry(0.014, 6, 5);
  shape.scale(1, 1.5, 1);
  const drops = [];
  for (let i = 0; i < TEARS; i++) {
    const drop = new THREE.Mesh(shape, material);
    drop.position.set(0.26, 1.05, (i % 2 ? 1 : -1) * 0.035);
    tears.add(drop);
    drops.push(drop);
  }
  tears.userData.update = time => {
    drops.forEach((drop, i) => {
      const share = (time / SECONDS_PER_TEAR + i / TEARS) % 1;
      drop.position.y = 1.05 - share * 0.5;
      drop.scale.setScalar(share < 0.85 ? 1 : (1 - share) / 0.15);
    });
  };
  return tears;
}
