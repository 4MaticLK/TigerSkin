/* Streaks: a batch of flat four-cornered strips of light, rebuilt every frame on the processor. The sparks where
   blades meet, the swoosh behind a blade and the bright slash of a cut are all drawn as streaks, so a whole fight's
   worth of them costs one draw call each for the glowing (added) light and the plain (painted) colour. */
import * as THREE from 'three';

const CORNERS_PER_QUAD = 4;
const scratch = {
  side: new THREE.Vector3(),
  toCamera: new THREE.Vector3(),
  along: new THREE.Vector3(),
};

export class Streaks {
  // mostQuads: how many strips at once; isGlowing: light that adds to what is behind (sparks), or plain paint
  constructor(mostQuads, { isGlowing = true } = {}) {
    this.mostQuads = mostQuads;
    this.count = 0;
    this.positions = new Float32Array(mostQuads * CORNERS_PER_QUAD * 3);
    this.colors = new Float32Array(mostQuads * CORNERS_PER_QUAD * 4); // red, green, blue, strength
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 4));
    geometry.setIndex(makeQuadIndex(mostQuads));
    const material = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: isGlowing ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5; // after the figures, so the light lies over them
    this.paint = new THREE.Color();
  }

  begin() {
    this.count = 0;
  }

  /* One strip with its four corners given in order around it (Vector3s, metres). colorA lights the first two corners
     and colorB the last two; strengthA and strengthB are 0 to 1. */
  quad(corners, colorA, strengthA, colorB = colorA, strengthB = strengthA) {
    if (this.count >= this.mostQuads) return;
    const first = this.count * CORNERS_PER_QUAD;
    corners.forEach((corner, i) => {
      this.positions.set([corner.x, corner.y, corner.z], (first + i) * 3);
      this.paint.set(i < 2 ? colorA : colorB);
      const strength = i < 2 ? strengthA : strengthB;
      this.colors.set([this.paint.r, this.paint.g, this.paint.b, strength], (first + i) * 4);
    });
    this.count++;
  }

  /* A line from start to end, width metres wide, turned to face the camera. strength fades from start to end. */
  line(start, end, width, color, strengthStart, strengthEnd, cameraPosition) {
    const { side, toCamera, along } = scratch;
    along.subVectors(end, start);
    toCamera.subVectors(cameraPosition, start);
    side
      .crossVectors(along, toCamera)
      .normalize()
      .multiplyScalar(width / 2);
    const corners = [
      start.clone().add(side),
      start.clone().sub(side),
      end.clone().sub(side),
      end.clone().add(side),
    ];
    this.quad(corners, color, strengthStart, color, strengthEnd);
  }

  end() {
    const geometry = this.mesh.geometry;
    geometry.setDrawRange(0, this.count * 6);
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

// two triangles for each strip of four corners
function makeQuadIndex(mostQuads) {
  const index = [];
  for (let i = 0; i < mostQuads; i++) {
    const first = i * CORNERS_PER_QUAD;
    index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  return index;
}
