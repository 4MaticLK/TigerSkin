/* How fast people and horses go in a 3D region. Stories and rules give speeds for the top-down map, in map pixels a
   second; people there are drawn about three times too big for their ground, so in 3D the same speeds would be a wild
   rush. Each kind of movement therefore keeps its own share of the map's speed:

     riding      the share that makes the map's gallop (340) the 3D gallop, so races and chases stay as hard
     on foot     the share that makes the hero's walk (125) a brisk 4.5 metres a second; he creeps (70) at 2.5, and
                 guards and runaways are slowed by the same share, so they are as hard to pass or catch as before.
                 Where guards are on their rounds (night stealth) the share is larger, for hero and guards alike,
                 so that sneaking does not take three times as long as it did on the flat map
     in a scene  everyone hurries more, since the player can only wait for them: riders gallop, people on foot run

   Horses and people also gather speed and slow down, instead of starting and stopping at once. */
import { clamp } from '../engine/core.js';
import { Script } from '../engine/script.js';
import { toPixels } from './measure.js';
import { GALLOP, WADING } from './riding.js';

const MAP_GALLOP = 340; // map pixels a second, as in World.moveOnMap
const rideScale = () => toPixels(GALLOP) / MAP_GALLOP;

const SCENE_RIDE_SCALE = 0.8;
const SCENE_FOOT_SCALE = 0.62;
const FASTEST_RIDER = 18; // metres a second
const FASTEST_RUNNER = 7.5; // on foot

const SPUR = 6; // metres per second per second
const SCENE_SPUR = 10;
const STEP_OUT = 9;
const REIN_IN = 9; // how hard a rider brakes as he comes to the end of a scripted ride
const SLOWEST_ARRIVAL = 3; // metres a second
const PAUSE = 0.2; // seconds without moving after which someone starts again from a stand
const WADING_DEPTH = 0.08; // metres of water that slow a horse

/* The share of the map's speeds that someone keeps in 3D. footScale is the share of people on foot in this region
   (FOOT_SCALE, or WATCHED_FOOT_SCALE where guards are on their rounds). */
export function paceScale(entity, footScale) {
  if (Script.active) return entity.mounted ? SCENE_RIDE_SCALE : SCENE_FOOT_SCALE;
  return entity.mounted ? rideScale() : footScale;
}

/* How fast an entity moves this frame, in map pixels a second, when the map's rules move it at `speed`. `distance` is
   how far it still has to go (pixels), `depth` the water it stands in (metres), `now` World's clock (seconds),
   `footScale` the share of the map's speeds that people on foot keep in this region. */
export function easedPace(entity, speed, distance, depth, now, footScale, dt) {
  const pace = entity.pace && now - entity.pace.at < PAUSE ? entity.pace : { speed: 0, at: now };
  let goal = speed * paceScale(entity, footScale);
  const isHorse = entity.mounted; // a horse with no rider counts as mounted too
  goal = Math.min(goal, toPixels(isHorse ? FASTEST_RIDER : FASTEST_RUNNER));
  if (isHorse && depth > WADING_DEPTH) goal = Math.min(goal, toPixels(WADING));
  if (isHorse && Script.active) {
    const arrival = Math.sqrt(2 * toPixels(REIN_IN) * distance);
    goal = Math.min(goal, Math.max(toPixels(SLOWEST_ARRIVAL), arrival));
  }
  const spur = Script.active ? SCENE_SPUR : SPUR;
  const change = toPixels(isHorse ? spur : STEP_OUT) * dt;
  pace.speed = Math.min(goal, pace.speed + clamp(goal - pace.speed, 0, change));
  pace.at = now;
  entity.pace = pace;
  return pace.speed;
}
