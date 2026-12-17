/* Dev tool: every duel of the game played with keys pressed at random, to find what no one would find by playing: a
   fighter outside the ground he has, one who is not in the picture, a camera that jumps or comes too near.
   In the console of the dev server's page, on the title screen:
     const stress = await import('/tools/duelstress.js')
     await stress.run()                     // every duel of every chapter, about 40 seconds
     await stress.run({ chapters: [4], seconds: 120 })
   It gives one line for each duel:
     out     fighters found outside the ground, in frames         hidden  share of time a head or foot is not in the picture
     nearest metres from the camera to a fighter, along the ground   jump  the farthest it moved in one frame, in metres
     turned  how often it changed shoulders                       gap     the nearest the two came, in pixels */
import { GROUND } from '../src/game/engine/core.js';

const FRAME_TIME = 1 / 60;
const CHAPTERS = [1, 2, 3, 4, 5, 6, 7];
const MOVES = ['w', 'a', 's', 'd'];
const PRESSES = ['j', 'k', 'l', ' ', ' '];
const FOOT_AND_HEAD = [10, 170]; // pixels above the ground
const SETTLING = 90; // frames before it begins to measure

export async function run({ chapters = CHAPTERS, seconds = 40 } = {}) {
  Story.save = () => {}; // a test never touches the player's save
  const lines = [];
  for (const chapter of chapters) {
    Chapters.load(chapter);
    for (let i = 0; i < DUELS.length; i++) {
      lines.push(`${chapter}.${i} ${DUELS[i].foe.name.padEnd(22)} ${playAtRandom(i, seconds)}`);
      await new Promise(resolve => setTimeout(resolve, 0)); // let the page breathe
    }
  }
  return lines.join('\n');
}

function playAtRandom(index, seconds) {
  const seen = { frames: 0, out: 0, hidden: 0, nearest: 99, jump: 0, turned: 0, gap: 999 };
  const hands = { left: 0 };
  Duel.start(index, { maxHp: 120 });
  hit['enter'] = true;
  for (let frame = 0; frame < seconds / FRAME_TIME; frame++) {
    pressKeys(hands);
    Duel.update(FRAME_TIME);
    for (const key in hit) delete hit[key];
    const { player, foe } = Duel.debug;
    player.hp = player.maxHp; // so that it goes on
    foe.hp = foe.maxHp;
    if (frame > SETTLING) look(seen, Duel.debug);
  }
  for (const key of MOVES) down[key] = false;
  const { frames, out, hidden, nearest, jump, turned, gap } = seen;
  const share = ((hidden / frames / 4) * 100).toFixed(1);
  return (
    `out ${out}  hidden ${share}%  nearest ${nearest.toFixed(1)}  jump ${jump.toFixed(2)}  ` +
    `turned ${turned}  gap ${Math.round(gap)}`
  );
}

// other keys are held every half second or so, and one is pressed now and then
function pressKeys(hands) {
  hands.left -= 1;
  if (hands.left <= 0) {
    for (const key of MOVES) down[key] = Math.random() < 0.4;
    hands.left = 6 + Math.random() * 50;
  }
  const press = PRESSES[Math.floor(Math.random() * PRESSES.length)];
  if (Math.random() < 0.03) hit[press] = true;
}

function look(seen, { player, foe, ground, view }) {
  const { stageCamera } = view.theatre;
  const at = stageCamera.camera.position;
  seen.frames++;
  for (const fighter of [player, foe]) {
    if (!isOnGround(fighter, ground)) seen.out++;
    for (const height of FOOT_AND_HEAD) {
      const point = view.toScreen({ x: fighter.x, y: GROUND - height, z: fighter.z });
      if (point.x < 20 || point.x > 1260 || point.y < 0 || point.y > 715) seen.hidden++;
    }
    const away = Math.hypot(at.x - (fighter.x - 640) / 100, at.z - fighter.z / 100);
    seen.nearest = Math.min(seen.nearest, away);
  }
  seen.gap = Math.min(seen.gap, Math.hypot(player.x - foe.x, player.z - foe.z));
  if (seen.lastAt) seen.jump = Math.max(seen.jump, at.distanceTo(seen.lastAt));
  seen.lastAt = at.clone();
  if (seen.shoulder && seen.shoulder !== view.camera.shoulder) seen.turned++;
  seen.shoulder = view.camera.shoulder;
}

// (also false when a place is not a number)
const isOnGround = ({ x, z, heading }, { left, right, back, front }) =>
  x > left - 1 && x < right + 1 && z > back - 1 && z < front + 1 && Number.isFinite(heading);
