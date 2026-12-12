/* The glint on a foe's blade that warns of a blow: gold for a blow that can be parried, red for a heavy one that must
   be dodged. It is the most important signal of a fight, so it is drawn over everything (no depth test), larger than
   the painted one was, with a ring on the ground under a heavy blow as well. */
import * as THREE from 'three';

const PICTURE = 256; // pixels of the painted star
const GLINT_SECONDS = 0.4; // as long as fighter.glint lives in duel.js
const COLORS = { light: '#ffd56e', heavy: '#ff4a2d' };

let starTexture = null; // shared by every glint

// a soft round glow with a four-pointed star of light in it, white in the middle; tinted by the sprite's colour
function paintStar() {
  const canvas = document.createElement('canvas');
  canvas.width = PICTURE;
  canvas.height = PICTURE;
  const paint = canvas.getContext('2d');
  const middle = PICTURE / 2;
  const glow = paint.createRadialGradient(middle, middle, 0, middle, middle, middle);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.18, 'rgba(255,255,255,0.75)');
  glow.addColorStop(0.5, 'rgba(255,255,255,0.22)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  paint.fillStyle = glow;
  paint.fillRect(0, 0, PICTURE, PICTURE);
  paint.fillStyle = 'rgba(255,255,255,0.95)';
  for (let i = 0; i < 4; i++) {
    paint.save();
    paint.translate(middle, middle);
    paint.rotate((i * Math.PI) / 2);
    paint.beginPath();
    paint.moveTo(0, -middle * 0.96);
    paint.lineTo(PICTURE * 0.035, 0);
    paint.lineTo(-PICTURE * 0.035, 0);
    paint.closePath();
    paint.fill();
    paint.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function glowMaterial(texture) {
  return new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

export class Glint {
  constructor() {
    if (!starTexture) starTexture = paintStar();
    this.group = new THREE.Group();
    this.star = new THREE.Sprite(glowMaterial(starTexture));
    this.halo = new THREE.Sprite(glowMaterial(starTexture)); // a second, wider and dimmer glow behind the star
    this.star.renderOrder = 10;
    this.halo.renderOrder = 9;
    this.ring = makeGroundRing();
    this.group.add(this.halo, this.star, this.ring);
    this.group.visible = false;
  }

  /* glint: fighter.glint ({ t, heavy }) or null; tip: where the blade's tip (or the claws) are, in metres; feet: the
     point under the foe. size grows the whole glint, for a far camera. */
  update(glint, tip, feet, size = 1) {
    this.group.visible = !!glint;
    if (!glint) return;
    const progress = Math.min(1, glint.t / GLINT_SECONDS);
    const color = glint.heavy ? COLORS.heavy : COLORS.light;
    const fade = 1 - progress;
    const radius = (glint.heavy ? 1.15 : 0.95) * (1 - progress * 0.45) * size;
    this.star.position.copy(tip);
    this.star.scale.setScalar(radius);
    this.star.material.color.set(color);
    this.star.material.opacity = Math.min(1, 0.4 + fade);
    this.star.material.rotation = progress * 1.2;
    this.halo.position.copy(tip);
    this.halo.scale.setScalar(radius * 2.6);
    this.halo.material.color.set(color);
    this.halo.material.opacity = 0.55 * fade;
    this.ring.visible = glint.heavy;
    this.ring.position.set(feet.x, 0.03, feet.z);
    this.ring.scale.setScalar(0.7 + progress * 1.1);
    this.ring.material.opacity = 0.85 * fade;
  }

  dispose() {
    for (const part of [this.star, this.halo, this.ring]) part.material.dispose();
    this.ring.geometry.dispose();
  }
}

// a red ring that spreads on the ground under a heavy blow
function makeGroundRing() {
  const geometry = new THREE.RingGeometry(0.8, 1, 48);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({
    color: COLORS.heavy,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const ring = new THREE.Mesh(geometry, material);
  ring.renderOrder = 6;
  return ring;
}
