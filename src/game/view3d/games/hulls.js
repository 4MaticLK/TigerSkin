/* The hulls of the ships in the mini-games: the corsairs' ship with the ram, and the merchant ship that is loaded at the
   quay. A hull is a row of cross-sections from the prow to the stern, with planks, a painted band and a deck. */
import * as THREE from 'three';
import { lerp } from '../../engine/core.js';
import { smoothstep } from '../measure.js';
import { clothMaterial, mixColor, paintedMesh } from '../shapes.js';

const STATIONS = 26; // cross-sections along the hull
const PLANKS = 9; // planks from the rail round to the keel, on each side

/* The measures of a hull, in metres. x runs from the prow at 0 to the stern at `length`; heights are from the water.
   beam      how wide it is amidships
   side      how high its rail stands amidships
   prowRise  how much higher the rail climbs at the prow; sternRise the same at the stern
   draft     how deep the keel goes
   bulwark   how far the deck lies below the rail */
export class Hull {
  constructor(measures) {
    this.measures = { draft: 1, bulwark: 0.55, prowRise: 1.2, sternRise: 0.9, ...measures };
  }

  // half the width at a place along the hull; along is 0 at the prow and 1 at the stern
  halfBeam(along) {
    const { beam } = this.measures;
    const opening = Math.sin((Math.min(1, along * 1.9) * Math.PI) / 2) ** 0.75;
    const closing = 1 - 0.38 * smoothstep(0.72, 1, along);
    return Math.max(0.04, (beam / 2) * opening * closing);
  }

  railHeight(along) {
    const { side, prowRise, sternRise } = this.measures;
    return side + prowRise * (1 - along) ** 4 + sternRise * smoothstep(0.6, 1, along) ** 1.6;
  }

  deckHeight(along) {
    return this.railHeight(along) - this.measures.bulwark;
  }

  // the keel sweeps up to the stem at the prow
  keelHeight(along) {
    const { draft } = this.measures;
    const toStem = Math.max(0, 1 - along / 0.3) ** 2;
    return lerp(-draft, this.railHeight(along) * 0.55, toStem);
  }

  // colors: { wood, dark, band, deck }
  makeModel(colors) {
    const model = new THREE.Group();
    for (const shape of [this.sideShape(colors), this.deckShape(colors)]) {
      const mesh = paintedMesh(shape);
      mesh.material = clothMaterial; // the inside of the far rail is seen too
      model.add(mesh);
    }
    return model;
  }

  sideShape({ wood, dark, band }) {
    const painter = new FacePainter();
    const pointOn = (station, plank) => {
      const along = station / STATIONS;
      const around = (plank / (PLANKS * 2)) * Math.PI; // 0 at one rail, PI at the other
      const rail = this.railHeight(along);
      const down = Math.sin(around) ** 0.62;
      return [
        along * this.measures.length,
        rail + (this.keelHeight(along) - rail) * down,
        Math.cos(around) * this.halfBeam(along),
      ];
    };
    for (let station = 0; station < STATIONS; station++) {
      for (let plank = 0; plank < PLANKS * 2; plank++) {
        const fromRail = Math.min(plank, PLANKS * 2 - 1 - plank);
        const color = fromRail === 1 ? band : fromRail % 2 ? wood : mixColor(wood, dark, 0.45);
        painter.addSquare(
          pointOn(station, plank),
          pointOn(station + 1, plank),
          pointOn(station + 1, plank + 1),
          pointOn(station, plank + 1),
          color,
        );
      }
    }
    // the flat stern
    for (let plank = 0; plank < PLANKS; plank++) {
      painter.addSquare(
        pointOn(STATIONS, plank),
        pointOn(STATIONS, PLANKS * 2 - plank),
        pointOn(STATIONS, PLANKS * 2 - plank - 1),
        pointOn(STATIONS, plank + 1),
        plank === 1 ? band : dark,
      );
    }
    return painter.finish();
  }

  deckShape({ deck }) {
    const painter = new FacePainter();
    const strips = 8;
    const pointOn = (station, strip) => {
      const along = station / STATIONS;
      const width = this.halfBeam(along) * 0.97;
      return [
        along * this.measures.length,
        this.deckHeight(along),
        lerp(-width, width, strip / strips),
      ];
    };
    for (let station = 1; station < STATIONS; station++) {
      for (let strip = 0; strip < strips; strip++) {
        painter.addSquare(
          pointOn(station, strip),
          pointOn(station, strip + 1),
          pointOn(station + 1, strip + 1),
          pointOn(station + 1, strip),
          mixColor(deck, '#3a2414', strip % 2 ? 0.16 : 0),
        );
      }
    }
    return painter.finish();
  }
}

// gathers flat four-cornered faces, each with its own colour, into one shape
class FacePainter {
  constructor() {
    this.positions = [];
    this.colors = [];
    this.paint = new THREE.Color();
  }

  addSquare(first, second, third, fourth, color) {
    this.paint.set(color);
    for (const corner of [first, second, third, first, third, fourth]) {
      this.positions.push(...corner);
      this.colors.push(this.paint.r, this.paint.g, this.paint.b);
    }
  }

  finish() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.computeVertexNormals();
    return geometry;
  }
}

/* A sail bellied by the wind, hung from a yard at the origin and `height` metres long, seen from both sides. Every
   `stripe`-th strip is the second colour. Its update lets it breathe. */
export function makeBellySail({ width, height, belly, color, second = color, stripe = 2 }) {
  const across = 10;
  const down = 8;
  const cloth = new THREE.PlaneGeometry(width, height, across, down).toNonIndexed();
  const points = cloth.attributes.position;
  const flat = points.clone();
  const colors = [];
  const paint = new THREE.Color();
  for (let i = 0; i < points.count; i++) {
    const strip = Math.floor(Math.floor(i / 6) % across);
    paint.set(strip % stripe ? second : color);
    colors.push(paint.r, paint.g, paint.b);
  }
  cloth.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const fill = time => {
    for (let i = 0; i < points.count; i++) {
      const x = flat.getX(i);
      const y = flat.getY(i);
      const sideways = Math.cos((x / width) * Math.PI);
      const drop = 0.5 - y / height; // 0 at the yard, 1 at the foot
      const full = Math.sin(Math.min(1, drop * 1.25) * Math.PI * 0.72);
      const breath = 1 + Math.sin(time * 1.4 + drop * 3) * 0.07;
      points.setXYZ(i, x * (1 - drop * 0.12), y - height / 2, sideways * full * belly * breath);
    }
    points.needsUpdate = true;
    cloth.computeVertexNormals();
  };
  fill(0);
  const sail = new THREE.Mesh(cloth, clothMaterial);
  sail.castShadow = true;
  sail.userData.update = fill;
  return sail;
}
