/* The light and dust of a 3D duel, in the scene itself: sparks where the blades meet, the swoosh behind a blade in a
   strike, the bright slash of a cut, the glint that warns of a blow, dust from feet and dodges, the petals of the
   place, and a flash on a fighter who is hit.

   duel.js still makes its particles (sparks, dust, slashes) in stage pixels, by the rules of the fight; each one is
   seen here once, when it is new, and given a twin in metres that lives the same time. */
import * as THREE from 'three';
import { THEMES } from '../../engine/paint.js';
import { STAGE_PIXELS_PER_METRE, stageHeight, stageX } from '../measure.js';
import { makePetals } from '../puffs.js';
import { paintedMaterial } from '../shapes.js';
import { Glint } from './glint.js';
import { Streaks } from './streaks.js';
import { Swooshes, clawsAt } from './swooshes.js';

const GRAVITY = 9; // metres a second, each second, on a spark
const SPARK_TRAIL = 0.025; // seconds of flight a spark's streak shows, as in the painted one
const GLINT_ON_BLADE = 0.66; // how far from the hand to the tip the warning glint shines
const BLADES_MEET = 0.75; // metres: blades closer than this meet; farther, the sparks fly from the body hit
const FLASH_SECONDS = 0.12;

export class DuelEffects {
  // theatre: the duel's Theatre; fight: its entry of DUELS
  constructor(theatre, fight) {
    this.theatre = theatre;
    this.theme = THEMES[fight.theme] || THEMES.road;
    this.seen = new WeakSet(); // the particles of duel.js already given a twin
    this.sparks = []; // { at, speed, life, age, color }
    this.slashes = []; // { at, angle, life, age }
    this.glowing = new Streaks(400);
    this.swooshes = new Swooshes();
    this.glint = new Glint();
    this.flashes = new Map(); // figure -> { seconds, lastHp }
    // the fighter's own paint, lit up from inside: he flashes but stays himself
    this.flashMaterial = paintedMaterial.clone();
    this.flashMaterial.emissive.set('#fff0d0');
    this.flashMaterial.emissiveIntensity = 0.34;
    this.flashMaterial.side = THREE.DoubleSide; // capes are cloth, seen from both sides
    const leafCount = theatre.set.sky ? (this.theme.leafN || 20) * 4 : 0; // none blow indoors
    const petals = makePetals(this.theme.leaf || '#e0893a', theatre.set.time, leafCount);
    for (const part of [this.glowing.mesh, this.swooshes.mesh, this.glint.group, petals]) {
      theatre.company.add(part);
    }
  }

  /* state: from duel.js ({ player, foe, particles, ... }); shown: [{ fighter, figure }] for the hero and the foe;
     dt: game seconds (slowed with the fight); realDt: seconds */
  update(state, shown, dt, realDt) {
    const camera = this.theatre.camera;
    const [hero, foe] = shown;
    for (const particle of state.particles) this.twin(particle, hero.figure, foe.figure);
    this.glowing.begin();
    this.moveSparks(dt, camera.position);
    this.moveSlashes(dt, camera);
    this.glowing.end();
    this.swooshes.update(shown, state.foe, camera.position, dt);
    const feet = foe.figure.root.position;
    const glint = state.scene === 'fight' ? state.foe.glint : null; // its clock stops when the fight ends
    this.glint.update(glint, warningPoint(foe), feet, Math.max(1, state.foe.scale));
    for (const { fighter, figure } of shown) this.flashOnHit(fighter, figure, realDt);
  }

  /* ---------- twins of the painted particles ---------- */

  twin(particle, heroFigure, foeFigure) {
    if (this.seen.has(particle)) return;
    this.seen.add(particle);
    if (particle.k === 'dust') {
      this.dust(stageX(particle.x), particle.z / STAGE_PIXELS_PER_METRE, 1);
      return;
    }
    const at = this.whereBladesMeet(particle, heroFigure, foeFigure);
    if (particle.k === 'slash') {
      this.slashes.push({ at, angle: particle.a, life: particle.life, age: 0 });
      return;
    }
    const angle = this.sparks.length * 12.9898; // the painted spark flies left or right, this one any way round
    const along = particle.vx / STAGE_PIXELS_PER_METRE;
    const up = -particle.vy / STAGE_PIXELS_PER_METRE;
    this.sparks.push({
      at: at.clone(),
      speed: new THREE.Vector3(Math.cos(angle) * along, up, Math.sin(angle) * along),
      life: particle.life,
      age: 0,
      color: particle.col,
    });
  }

  // where the two blades are closest, if they truly meet there; otherwise the point of the painted particle
  whereBladesMeet(particle, heroFigure, foeFigure) {
    const z = particle.z / STAGE_PIXELS_PER_METRE;
    const painted = new THREE.Vector3(stageX(particle.x), stageHeight(particle.y), z);
    if (heroFigure.isBeast || foeFigure.isBeast) return painted;
    const meet = closestBetweenBlades(heroFigure, foeFigure);
    return meet.distance < BLADES_MEET ? meet.point : painted;
  }

  moveSparks(dt, cameraPosition) {
    for (const spark of this.sparks) {
      spark.age += dt;
      spark.speed.y -= GRAVITY * dt;
      spark.speed.multiplyScalar(Math.pow(0.96, dt * 60));
      spark.at.addScaledVector(spark.speed, dt);
    }
    this.sparks = this.sparks.filter(spark => spark.age < spark.life);
    for (const spark of this.sparks) {
      const fade = 1 - spark.age / spark.life;
      const tail = spark.at.clone().addScaledVector(spark.speed, -SPARK_TRAIL * 1.6);
      this.glowing.line(spark.at, tail, 0.03, spark.color, fade, 0, cameraPosition);
    }
  }

  // the bright line of a cut across the body, growing as it fades (like the painted one), square to the camera
  moveSlashes(dt, camera) {
    const toRight = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    for (const slash of this.slashes) slash.age += dt;
    this.slashes = this.slashes.filter(slash => slash.age < slash.life);
    for (const slash of this.slashes) {
      const share = slash.age / slash.life;
      const half = 0.7 + 0.4 * share;
      const along = toRight.clone().multiplyScalar(Math.cos(slash.angle));
      along.y -= Math.sin(slash.angle);
      along.normalize().multiplyScalar(half);
      const start = slash.at.clone().sub(along);
      const end = slash.at.clone().add(along);
      const width = 0.05 * (1 - share) + 0.012;
      this.glowing.line(start, slash.at, width, '#fff8e8', 0, 1 - share, camera.position);
      this.glowing.line(slash.at, end, width, '#fff8e8', 1 - share, 0, camera.position);
    }
  }

  /* ---------- dust and the flash of a hit ---------- */

  // a few puffs of the ground's colour at x and z metres; count about 1 for a step, more for a roll or a fall
  dust(x, z, count) {
    const color = this.theme.gLight || '#c8b48a';
    for (let i = 0; i < count; i++) {
      const spread = Math.sin((this.theatre.set.time.value + i) * 91.7);
      this.theatre.set.puffs.add({
        at: [x + spread * 0.25, 0.08, z + spread * 0.15],
        speed: [spread * 0.5, 0.25 + Math.abs(spread) * 0.2, 0.1],
        life: 0.7 + Math.abs(spread) * 0.4,
        size: 0.22,
        growth: 0.45,
        color,
        strength: 0.4,
      });
    }
  }

  // a fighter who loses health lights up for a moment, all but his ink outline
  flashOnHit(fighter, figure, realDt) {
    let flash = this.flashes.get(figure);
    if (!flash) {
      flash = { seconds: 0, lastHp: fighter.hp, painted: new Map() };
      this.flashes.set(figure, flash);
    }
    if (fighter.hp < flash.lastHp) flash.seconds = FLASH_SECONDS;
    flash.lastHp = fighter.hp;
    flash.seconds = Math.max(0, flash.seconds - realDt);
    const isLit = flash.seconds > 0;
    if (isLit === flash.painted.size > 0) return;
    figure.root.traverse(part => {
      if (!part.isMesh) return;
      if (isLit && part.material.side !== THREE.BackSide) {
        flash.painted.set(part, part.material);
        part.material = this.flashMaterial;
      }
    });
    if (!isLit) {
      for (const [part, material] of flash.painted) part.material = material;
      flash.painted.clear();
    }
  }

  dispose() {
    this.glowing.dispose();
    this.swooshes.dispose();
    this.glint.dispose();
    this.flashMaterial.dispose();
  }
}

/* Where the glint that warns of a blow shines. On a blade: two thirds of the way to the tip, so that it stays in the
   picture when he raises his sword above his head. On a great cat: before its chest at the line it will strike. */
function warningPoint({ fighter, figure }) {
  if (figure.isBeast) return clawsAt(fighter, figure.root.position);
  return figure.hand.clone().lerp(figure.tip, GLINT_ON_BLADE);
}

/* The closest points of the two blades, each the line from the hand to the tip (FighterFigure keeps both, in
   metres). Returns the point halfway between them and how far apart they are. */
function closestBetweenBlades(first, second) {
  const samples = 8;
  let best = { distance: Infinity, point: new THREE.Vector3() };
  const along = new THREE.Vector3();
  const other = new THREE.Vector3();
  for (let i = 0; i <= samples; i++) {
    along.lerpVectors(first.hand, first.tip, i / samples);
    for (let j = 0; j <= samples; j++) {
      other.lerpVectors(second.hand, second.tip, j / samples);
      const distance = along.distanceTo(other);
      if (distance < best.distance) {
        best = { distance, point: along.clone().add(other).multiplyScalar(0.5) };
      }
    }
  }
  return best;
}
