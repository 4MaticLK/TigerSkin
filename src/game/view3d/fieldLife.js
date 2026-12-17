/* What Field (field.js) and the chapters put on a 3D map besides people: bandit camps round their fires, with smoke
   that can be seen from far off and cold ashes once they are cleared; the dens of the beasts; a turning coin over each
   merchant; and the things a chapter lays on the ground (CHAPTER.groundItems: Chapter 5's drifted bales). Over the
   picture it paints the alarm of a camp or a beast that has noticed the hero, and a glint over each thing to take up.
   The men of the camps and the beasts themselves are World's npcs, and figures.js draws them. */
import { CHAPTER, Story } from '../engine/script.js';
import { Field } from '../engine/field.js';
import { shopsHere } from '../engine/kit.js';
import { makeBale, makeDen, makeFallenTree } from './fieldProps.js';
import { toMetres } from './measure.js';
import { makeBanditCamp, makeCoinMark } from './props/bandits.js';
import { drawAlarm, drawGlint } from './screenMarks.js';

const SMOKE_EVERY = 0.55; // seconds between the puffs of a camp's tall column of smoke
const CAMP_MARK_HEIGHT = 4.2; // where the alarm ring stands over a camp and over a beast, in metres
const LAIR_MARK_HEIGHT = 2.2;
const GLINT_HEIGHT = 1.4;

// the models made for one kind of thing, kept by what they stand for, and put away when it is gone
class Models {
  constructor(stage, make) {
    this.stage = stage;
    this.make = make;
    this.made = new Map();
  }

  // show a model for each thing in the list, standing at its x, y; hide those for things no longer there
  show(things) {
    for (const [thing, model] of this.made) model.visible = things.includes(thing);
    for (const thing of things) {
      if (!this.made.has(thing)) {
        this.made.set(thing, this.stage.standOnLand(this.make(thing), thing.x, thing.y));
      }
      this.place(this.made.get(thing), thing);
    }
  }

  place(model, thing) {
    model.position.set(
      toMetres(thing.x),
      this.stage.land.heightAt(thing.x, thing.y),
      toMetres(thing.y),
    );
  }

  forEach(visit) {
    this.made.forEach(visit);
  }
}

export class FieldLife {
  constructor(stage) {
    this.stage = stage;
    this.smokeIn = 0;
    this.camps = new Models(stage, camp => makeBanditCamp(camp.i + 1));
    this.dens = new Models(stage, lair => makeDen(lair.i + 1));
    this.coins = new Models(stage, () => makeCoinMark()); // over a merchant, who may walk about
    this.bales = new Models(stage, () => makeBale());
    this.fallenTrees = new Models(stage, tree => {
      return makeFallenTree(tree, stage.spec.pal.trunk, stage.land);
    });
  }

  /* Set up the camps and dens before the hero comes (View3D.prepare). Their fires are lights, and a light more or less
     means that the graphics card has to make ready every material of the region again. */
  setUpEarly() {
    const { id, region } = this.stage;
    const places = Field.placesIn(id, region);
    this.fallenTrees.show(region.fallenTrees);
    if (!places) return;
    this.camps.show(places.camps);
    this.camps.forEach((model, camp) => {
      model.userData.setCleared(Story.has(Field.flagKey('camp', camp.i, id)));
    });
    this.dens.show(places.lairs);
  }

  update(world, dt) {
    const here = this.fieldHere();
    this.camps.show(here ? here.camps : []);
    this.dens.show(here ? here.lairs : []);
    this.fallenTrees.show(this.stage.fallenTrees);
    const merchants = shopsHere(this.stage.id).map(shop => shop.npc);
    this.coins.show(merchants.filter(npc => npc && npc.visible));
    const items = CHAPTER.groundItems ? CHAPTER.groundItems(world.key) : [];
    this.bales.show(items.filter(item => item.type === 'bale'));
    this.items = items;
    this.smokeIn -= dt;
    this.camps.forEach((model, camp) => {
      if (!model.visible) return;
      const isCleared = Field.done('camp', camp.i);
      model.userData.setCleared(isCleared);
      if (!isCleared && this.smokeIn <= 0) this.sendUpSmoke(model.position);
    });
    if (this.smokeIn <= 0) this.smokeIn = SMOKE_EVERY;
  }

  // Field keeps the last field it set up; it belongs to this map only if it was made for this chapter and region
  fieldHere() {
    return Field.cur && Field.key === this.stage.id ? Field.cur : null;
  }

  // a dark column rising high over a camp, to be seen across the region
  sendUpSmoke(at) {
    this.stage.puffs.add({
      at: [at.x + (Math.random() - 0.5) * 0.4, at.y + 2.5, at.z],
      speed: [0.6 + Math.random() * 0.3, 2.2, 0.2],
      life: 7,
      size: 0.9,
      growth: 0.9,
      color: '#5a524c',
      strength: 0.38,
    });
  }

  // the alarm of camps and beasts, and the glint over things to take up; toScreen(x, y, metres) finds their spot
  drawMarks(toScreen, time) {
    const here = this.fieldHere();
    if (here) {
      here.camps.forEach(camp => {
        if (Field.done('camp', camp.i) || camp.alert <= 0.05) return;
        const spot = toScreen(camp.x, camp.y, CAMP_MARK_HEIGHT);
        if (spot.isInFront) {
          drawAlarm(spot.x, spot.y, camp.alert, camp.alert >= 1, camp.alert > 0.6);
        }
      });
      here.lairs.forEach(lair => {
        if (Field.done('lair', lair.i) || lair.alert <= 0.05) return;
        const spot = toScreen(lair.x, lair.y, LAIR_MARK_HEIGHT);
        if (spot.isInFront) {
          drawAlarm(spot.x, spot.y, lair.alert, lair.alert >= 1, lair.alert > 0.6);
        }
      });
    }
    (this.items || []).forEach((item, i) => {
      if (!item.glint) return;
      const spot = toScreen(item.x, item.y, GLINT_HEIGHT);
      if (spot.isInFront) drawGlint(spot.x, spot.y, time + i);
    });
  }
}
