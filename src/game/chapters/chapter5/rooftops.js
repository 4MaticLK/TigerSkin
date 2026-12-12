import {
  H,
  INK,
  W,
  brushBar,
  clamp,
  ctx,
  down,
  ell,
  hit,
  keyText,
  lerp,
  rng,
  sfx,
  text,
} from '../../engine/core.js';
import { POSES, drawFighter, makeFighter } from '../../engine/fighter.js';
import { drawMiniEnd, drawMiniIntro } from '../../engine/mini.js';
import { finishFrame } from '../../engine/paint.js';
import { bg } from '../../engine/ui.js';
import { RooftopsView } from '../../view3d/games/rooftops.js';
import { canShow3D } from '../../view3d/theatre.js';
/* Chapter 5's rooftop chase: a thief runs over the flat roofs of Gulansharo toward the harbour, and Avtandil runs after
   him. Invented for the game. A scene plays it with `yield mini(makeRooftops(opts))`.

   Seen from the side. You run by yourself; jump the gaps between the houses and the jars on the roofs with Space (hold
   it to jump higher), and slide under the washing lines with S. A jar or a line in your way trips you up; a gap you
   fall into costs you the climb back up. The thief starts well ahead, and tires as he runs. Catch him before he reaches
   the last roof, over the quay, or before he gets too far ahead to see.

   The course is the same every time (it is built from a seed), so it can be learned.
   opts: { title, sub, bg, heroLook, thiefName, thiefLook, seed, tries }
     tries   how many times the player has tried before: each slows the thief a little, up to three
   result: { caught, falls, trips } */

const HERO_SCREEN_X = 360; // where the hero stays on screen while the roofs scroll past, in pixels
const RUN_SPEED = 380; // pixels per second
const TRIP_SPEED = 150; // his speed while he picks himself up
const TRIP_TIME = 0.45; // seconds
const GRAVITY = 2600; // pixels per second, per second
const JUMP_SPEED = 860; // pixels per second, upward
const JUMP_CUT = 320; // let go of the key while rising and the rise slows to this, for a shorter hop
const SLIDE_TIME = 0.6; // seconds
const STAND_HEIGHT = 120; // the hero's height for hitting things, in pixels
const SLIDE_HEIGHT = 54;
const HALF_WIDTH = 16;
const STEP_UP = 12; // a roof this much higher can be stepped onto; any higher is a wall
const CLIMB_TIME = 0.8; // seconds to climb out of an alley onto the next roof
const FALL_DEPTH = 260; // how far below the roofs counts as fallen into the alley
const FIGURE_SCALE = 0.72;
const START_GAP = 460; // how far ahead the thief starts, in pixels
const CATCH_GAP = 70; // this close, and you have him
const LOSE_GAP = 1000; // this far ahead, and he is out of sight
const JAR_HEIGHT = 44; // the jars stand this high on a roof
const LINE_LOW = 62; // the washing on a line hangs from LINE_HIGH down to LINE_LOW above the roof
const LINE_HIGH = 150;
const THIEF_FRESH = 380; // the thief's speed at the start of the course, and once he is tired at its end
const THIEF_TIRED = 315;

// running, in mid-air: joint angles as in fighter.js (sliding uses the kneeling pose)
const RUN_POSE = {
  lean: 0.38,
  fT: 0.35,
  fS: 0.25,
  bT: -0.35,
  bS: -0.7,
  sU: 0.9,
  sF: 2.0,
  sw: 2.4,
  oU: -0.6,
  oF: 0.4,
};
const JUMP_POSE = {
  lean: 0.3,
  fT: 1.25,
  fS: -0.9,
  bT: 0.2,
  bS: -1.3,
  sU: 1.6,
  sF: 2.3,
  sw: 2.6,
  oU: 1.4,
  oF: 2.0,
};

/* The roofs, from left to right: { x, w, y, things }, y being the top of the roof on screen (smaller is higher).
   things are what stands on a roof: { kind: 'jars' | 'line', x, w }. */
function buildCourse(seed) {
  const random = rng(seed);
  const roofs = [];
  let x = -300;
  let y = 520;
  // the first roof is long and clear, to find your feet on
  roofs.push({ x, w: 1200, y, things: [] });
  x += 1200;
  for (let i = 0; i < 12; i++) {
    const gap = i > 2 && random() < 0.2 ? 0 : 90 + Math.floor(random() * 90);
    const rise = [-60, -40, 0, 0, 40, 60][Math.floor(random() * 6)];
    y = clamp(y + rise, 440, 560);
    x += gap;
    const width = 480 + Math.floor(random() * 320);
    const roof = { x, w: width, y, things: [] };
    // one thing to jump or slide under on a roof, two on a long one; the first two teach the jump and the slide
    const count = width > 680 ? 2 : 1;
    for (let k = 0; k < count; k++) {
      let kind = random() < 0.5 ? 'jars' : 'line';
      if (i === 0) kind = 'jars';
      if (i === 1) kind = 'line';
      const room = (width - 320) / count;
      const at = x + 160 + room * (k + 0.2 + random() * 0.6);
      roof.things.push({ kind, x: at, w: kind === 'jars' ? 54 : 96, hit: false });
    }
    roofs.push(roof);
    x += width;
  }
  return { roofs, end: x - 160 };
}

export function makeRooftops(opts) {
  const course = buildCourse(opts.seed);
  const roofs = course.roofs;
  const tries = Math.min(3, opts.tries || 0);
  const thiefSlowing = 1 - 0.04 * tries;
  const hero = makeFighter({
    name: 'Avtandil',
    look: opts.heroLook,
    x: 0,
    facing: 1,
    scale: FIGURE_SCALE,
  });
  const thief = makeFighter({
    name: opts.thiefName,
    look: opts.thiefLook,
    x: START_GAP,
    facing: 1,
    scale: FIGURE_SCALE * 0.92,
  });
  const runner = {
    x: 0, // along the course, in pixels
    y: roofs[0].y, // his feet, on screen
    vy: 0, // pixels per second, downward
    air: false, // in a jump, or falling
    slideT: 0, // seconds left of a slide
    tripT: 0, // seconds left of picking himself up
    climbT: 0, // seconds left of climbing out of an alley
    stride: 0, // the running legs' phase
  };
  const game = {
    done: false,
    result: null,
    phase: 'intro', // intro, play, end
    t: 0, // seconds in the current phase
    thiefX: START_GAP,
    falls: 0,
    trips: 0,
    shards: [], // bits of broken jar: { x, y, vx, vy, t }
    runner, // the hero's run, and the course: kept on the game so a test can read them
    course,
  };
  const setPhase = phase => {
    game.phase = phase;
    game.t = 0;
  };
  const roofAt = x => roofs.find(roof => x >= roof.x && x <= roof.x + roof.w) || null;
  const nextRoof = x => roofs.find(roof => roof.x > x - HALF_WIDTH) || roofs[roofs.length - 1];
  const lowestRoof = Math.max(...roofs.map(roof => roof.y));

  function trip() {
    runner.tripT = TRIP_TIME;
    game.trips++;
    sfx('hit');
  }
  function breakJars(thing, roof) {
    for (let i = 0; i < 9; i++) {
      game.shards.push({
        x: thing.x + (Math.random() - 0.5) * 40,
        y: roof.y - Math.random() * 30,
        vx: 120 + Math.random() * 260,
        vy: -200 - Math.random() * 260,
        t: 0,
      });
    }
  }

  function updateRunner(dt) {
    if (runner.climbT > 0) {
      runner.climbT -= dt;
      if (runner.climbT <= 0) {
        const roof = nextRoof(runner.x);
        runner.x = roof.x + 30;
        runner.y = roof.y;
        runner.vy = 0;
        runner.air = false;
      }
      return;
    }
    runner.tripT = Math.max(0, runner.tripT - dt);
    runner.slideT = Math.max(0, runner.slideT - dt);
    const jumpPressed = hit[' '] || hit['w'] || hit['arrowup'] || hit['j'];
    const jumpHeld = down[' '] || down['w'] || down['arrowup'] || down['j'];
    const slidePressed = hit['s'] || hit['arrowdown'] || hit['k'];
    if (!runner.air && jumpPressed) {
      runner.vy = -JUMP_SPEED;
      runner.air = true;
      runner.slideT = 0;
      sfx('dodge');
    } else if (!runner.air && slidePressed && runner.slideT <= 0) {
      runner.slideT = SLIDE_TIME;
      sfx('dodge');
    }
    if (runner.air && !jumpHeld && runner.vy < -JUMP_CUT) runner.vy = -JUMP_CUT;
    const speed = runner.tripT > 0 ? TRIP_SPEED : RUN_SPEED;
    runner.x += speed * dt;
    // the wall of a higher roof: it stops you until you jump (or, down in a gap, you slide down it into the alley)
    const ahead = roofAt(runner.x + HALF_WIDTH);
    if (ahead && runner.y > ahead.y + STEP_UP && runner.x + HALF_WIDTH - ahead.x < 40) {
      runner.x = ahead.x - HALF_WIDTH - 0.5;
    }
    if (runner.air) {
      runner.vy += GRAVITY * dt;
      runner.y += runner.vy * dt;
    }
    const under = roofAt(runner.x);
    if (runner.air) {
      // land on a roof, if he comes down onto one from above
      const fallingOnto =
        under && runner.vy >= 0 && runner.y >= under.y && runner.y - runner.vy * dt <= under.y + 4;
      if (fallingOnto) {
        runner.y = under.y;
        runner.vy = 0;
        runner.air = false;
      }
    } else if (!under || under.y > runner.y + 1) {
      // he runs off the edge: into a gap, or down onto a lower roof
      runner.air = true;
      runner.vy = 0;
    } else {
      runner.y = under.y;
    }
    if (runner.y > lowestRoof + FALL_DEPTH) {
      game.falls++;
      runner.climbT = CLIMB_TIME;
      sfx('lose');
    }
    // in the air too: a jump that clears a jar too low still knocks it over
    hitThings(under);
  }

  // what on the roof he runs into: jars below his feet, washing at the height of his body
  function hitThings(roof) {
    if (!roof || runner.tripT > 0) return;
    const height = runner.slideT > 0 && !runner.air ? SLIDE_HEIGHT : STAND_HEIGHT;
    for (const thing of roof.things) {
      if (thing.hit || Math.abs(runner.x - thing.x) > HALF_WIDTH + thing.w / 2) continue;
      if (thing.kind === 'jars' && runner.y > roof.y - JAR_HEIGHT) {
        thing.hit = true;
        breakJars(thing, roof);
        trip();
      } else if (thing.kind === 'line') {
        const top = runner.y - height;
        if (top < roof.y - LINE_LOW && runner.y > roof.y - LINE_HIGH) {
          thing.hit = true;
          trip();
        }
      }
    }
  }

  // the thief runs the course perfectly, slowing as he tires; his feet follow the roofs, and leap the gaps and jars
  function updateThief(dt) {
    const progress = clamp(game.thiefX / course.end, 0, 1);
    game.thiefX += lerp(THIEF_FRESH, THIEF_TIRED, progress) * thiefSlowing * dt;
  }
  function thiefFeet() {
    const x = game.thiefX;
    const roof = roofAt(x);
    if (roof) {
      let y = roof.y;
      for (const thing of roof.things) {
        const offset = Math.abs(x - thing.x);
        if (thing.kind === 'jars' && offset < 70) y -= Math.cos((offset / 70) * (Math.PI / 2)) * 70;
      }
      return { y, sliding: roof.things.some(t => t.kind === 'line' && Math.abs(x - t.x) < 80) };
    }
    // over a gap: an arc from one roof to the next
    const before = [...roofs].reverse().find(r => r.x + r.w < x);
    const after = roofs.find(r => r.x > x);
    if (!before || !after) return { y: lowestRoof, sliding: false };
    const from = before.x + before.w;
    const k = (x - from) / (after.x - from);
    const y = lerp(before.y, after.y, k) - Math.sin(k * Math.PI) * 90;
    return { y, sliding: false };
  }

  game.update = function (dt) {
    game.t += dt;
    for (const shard of game.shards) {
      shard.t += dt;
      shard.vy += GRAVITY * 0.6 * dt;
      shard.x += shard.vx * dt;
      shard.y += shard.vy * dt;
    }
    game.shards = game.shards.filter(shard => shard.t < 1.2);
    if (game.phase === 'intro') {
      poseHero(dt);
      poseThief(dt);
      if (game.t > 2.6 || hit['enter']) setPhase('play');
      return;
    }
    if (game.phase === 'end') {
      if (game.t > 0.6 && (hit['enter'] || hit[' '])) game.done = true;
      return;
    }
    updateRunner(dt);
    updateThief(dt);
    poseHero(dt);
    poseThief(dt);
    const gap = game.thiefX - runner.x;
    const caught = gap < CATCH_GAP && runner.climbT <= 0;
    const lost = gap > LOSE_GAP || game.thiefX >= course.end;
    if (caught || lost) {
      game.result = { caught, falls: game.falls, trips: game.trips };
      sfx(caught ? 'win' : 'lose');
      setPhase('end');
    }
  };

  // the figures' poses: running legs, a tuck in the air, a crouch to slide
  function runningPose(fighter, base, stride) {
    fighter.pose = { ...base };
    fighter.pose.fT += Math.sin(stride) * 0.75;
    fighter.pose.bT -= Math.sin(stride) * 0.75;
    fighter.pose.fS += Math.max(0, -Math.sin(stride)) * 0.9;
    fighter.pose.bS -= Math.max(0, Math.sin(stride)) * 0.5;
    fighter.pose.oU -= Math.sin(stride) * 0.6;
    fighter.walk = 0;
  }
  function poseHero(dt) {
    hero.clock += dt;
    hero.state = 'idle';
    if (runner.climbT > 0) {
      hero.pose = { ...POSES.kneel };
    } else if (runner.air) {
      hero.pose = { ...JUMP_POSE };
    } else if (runner.slideT > 0) {
      hero.state = 'kneel';
      hero.pose = { ...POSES.kneel, lean: -0.15 };
    } else {
      const speed = runner.tripT > 0 ? TRIP_SPEED : RUN_SPEED;
      runner.stride += dt * speed * 0.034;
      runningPose(hero, runner.tripT > 0 ? { ...RUN_POSE, lean: 0.75 } : RUN_POSE, runner.stride);
    }
  }
  function poseThief(dt) {
    thief.clock += dt;
    const feet = thiefFeet();
    thief.groundY = feet.y;
    thief.state = feet.sliding ? 'kneel' : 'idle';
    if (feet.sliding) {
      thief.pose = { ...POSES.kneel, lean: -0.15 };
    } else if (!roofAt(game.thiefX)) {
      thief.pose = { ...JUMP_POSE };
    } else {
      thief.stride = (thief.stride || 0) + dt * THIEF_FRESH * 0.036;
      runningPose(thief, RUN_POSE, thief.stride);
    }
  }

  let view = null; // the 3D view (view3d/games/rooftops.js), made when the chase is first drawn in 3D
  game.render = function () {
    let thiefScreenX;
    if (canShow3D()) {
      if (!view) view = new RooftopsView(game, hero, thief);
      game.view = view; // for tests
      view.draw();
      thiefScreenX = view.thiefScreenX();
    } else {
      const cameraX = runner.x - HERO_SCREEN_X;
      drawPainted(cameraX);
      thiefScreenX = game.thiefX - cameraX;
    }
    finishFrame();
    drawHUD(thiefScreenX);
    if (game.phase === 'intro') drawMiniIntro(opts.title, opts.sub, game.t, 2.6);
    if (game.phase === 'end') {
      const result = game.result;
      const lines = result.caught
        ? ['You have him by the collar, at the edge of a roof.']
        : [
            game.thiefX >= course.end
              ? 'He dropped from the last roof onto the quay, and was lost among the porters.'
              : 'He is over the roofs and away, too far ahead to follow.',
          ];
      drawMiniEnd(result.caught ? 'Caught!' : 'He got away', lines, game.t);
    }
  };

  // the painted chase, for a browser without 3D: seen from the side, the roofs scrolling past
  function drawPainted(cameraX) {
    ctx.drawImage(bg(opts.bg), 0, 0);
    drawFarHouses(cameraX);
    for (const roof of roofs) {
      if (roof.x + roof.w < cameraX - 40 || roof.x > cameraX + W + 40) continue;
      drawRoof(roof, cameraX);
    }
    drawAlleys(cameraX);
    for (const roof of roofs) {
      for (const thing of roof.things) {
        const x = thing.x - cameraX;
        if (x < -120 || x > W + 120) continue;
        if (thing.kind === 'jars') drawJars(x, roof.y, thing.hit);
        else drawLine(x, roof.y, thing.w, thing.hit);
      }
    }
    for (const shard of game.shards) {
      ctx.globalAlpha = 1 - shard.t / 1.2;
      ctx.fillStyle = '#b85a3a';
      ctx.fillRect(shard.x - cameraX - 3, shard.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;
    thief.x = game.thiefX - cameraX;
    drawFighter(thief, thief.groundY);
    hero.x = HERO_SCREEN_X;
    ctx.globalAlpha = runner.climbT > 0 ? 0.5 + 0.5 * Math.sin(game.t * 20) : 1;
    drawFighter(hero, runner.y);
    ctx.globalAlpha = 1;
  }

  // thiefScreenX: where the thief is across the screen, in pixels, to say so when he is out of sight ahead
  function drawHUD(thiefScreenX) {
    text(opts.title, 60, 44, 26, '#f6e8cc', 'left', true);
    if (game.phase !== 'play') return;
    const gap = game.thiefX - runner.x;
    const closeness = clamp(1 - (gap - CATCH_GAP) / (LOSE_GAP - CATCH_GAP), 0, 1);
    ctx.fillStyle = 'rgba(18,10,6,0.45)';
    ctx.beginPath();
    ctx.roundRect(W - 570, 24, 520, 68, 10);
    ctx.fill();
    text('How close', W - 470, 44, 18, '#ecd9b6', 'right', true);
    brushBar(W - 450, 44, 380, closeness, '#e3b85a', 10);
    const toQuay = Math.max(0, course.end - game.thiefX);
    text(
      `The quay: ${Math.ceil(toQuay / 40)} paces ahead of him`,
      W - 70,
      76,
      16,
      '#cdbb98',
      'right',
      true,
    );
    // where he is, when he is off the screen
    if (thiefScreenX > W - 30) {
      text('He is ahead ▶', W - 40, 300, 20, '#ffe2a0', 'right', true, '600');
    }
    ctx.fillStyle = 'rgba(18,10,6,0.45)';
    ctx.beginPath();
    ctx.roundRect(W / 2 - 300, H - 47, 600, 34, 10);
    ctx.fill();
    keyText('Jump: {Space} (hold it to jump higher)      Slide: {S}', W / 2, H - 30, 16, '#efe2c8');
  }

  // the city behind, scrolling slower than the roofs: pale houses and domes
  function drawFarHouses(cameraX) {
    const spacing = 230;
    const shift = cameraX * 0.35;
    const first = Math.floor(shift / spacing) - 1;
    for (let i = first; i < first + W / spacing + 3; i++) {
      const random = rng(1000 + i);
      const x = i * spacing - shift;
      const height = 120 + random() * 140;
      const width = 150 + random() * 70;
      ctx.fillStyle = '#e4d6bc';
      ctx.fillRect(x, 470 - height, width, height + 260);
      if (random() < 0.45) {
        ctx.beginPath();
        ctx.ellipse(x + width / 2, 470 - height, width * 0.28, width * 0.3, 0, Math.PI, 0);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(90,70,50,0.25)';
      for (let k = 0; k < 3; k++) ctx.fillRect(x + 22 + k * 44, 500 - height, 12, 20);
    }
  }

  // a house's roof and the top of its walls, down to the bottom of the screen
  function drawRoof(roof, cameraX) {
    const x = roof.x - cameraX;
    ctx.fillStyle = '#f2dcc4';
    ctx.fillRect(x, roof.y, roof.w, H - roof.y);
    ctx.fillStyle = '#d8b890';
    ctx.fillRect(x + roof.w - 18, roof.y, 18, H - roof.y);
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(x - 4, roof.y - 6, roof.w + 8, 8);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, roof.y - 6, roof.w, H - roof.y + 12);
    // arched windows
    ctx.fillStyle = '#4a3424';
    for (let wx = x + 50; wx < x + roof.w - 60; wx += 110) {
      ctx.beginPath();
      ctx.moveTo(wx, roof.y + 110);
      ctx.lineTo(wx, roof.y + 64);
      ctx.arc(wx + 14, roof.y + 64, 14, Math.PI, 0);
      ctx.lineTo(wx + 28, roof.y + 110);
      ctx.closePath();
      ctx.fill();
    }
  }

  // the alleys between the houses: deep shadow below the roofs
  function drawAlleys(cameraX) {
    for (let i = 0; i + 1 < roofs.length; i++) {
      const left = roofs[i].x + roofs[i].w;
      const right = roofs[i + 1].x;
      if (right - left < 2) continue;
      const x = left - cameraX;
      if (x > W || x + (right - left) < 0) continue;
      const top = Math.min(roofs[i].y, roofs[i + 1].y) + 30;
      ctx.fillStyle = 'rgba(40,28,20,0.55)';
      ctx.fillRect(x, top, right - left, H - top);
    }
  }

  // three terracotta jars, standing or broken
  function drawJars(x, roofY, broken) {
    for (const [dx, scale] of [
      [-16, 1],
      [12, 0.85],
      [32, 0.7],
    ]) {
      ctx.fillStyle = '#b85a3a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      if (broken) {
        ctx.beginPath();
        ctx.ellipse(x + dx, roofY - 6, 14 * scale, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        continue;
      }
      ctx.beginPath();
      ctx.ellipse(
        x + dx,
        roofY - JAR_HEIGHT * 0.45 * scale,
        15 * scale,
        JAR_HEIGHT * 0.45 * scale,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#8a3e26';
      ell(ctx, x + dx, roofY - JAR_HEIGHT * 0.9 * scale, 7 * scale, 3);
    }
  }

  // a line strung between two posts, with washing hanging from it (torn down once you have run through it)
  function drawLine(x, roofY, width, torn) {
    const left = x - width / 2 - 24;
    const right = x + width / 2 + 24;
    ctx.strokeStyle = '#5a3e26';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(left, roofY);
    ctx.lineTo(left, roofY - LINE_HIGH - 10);
    ctx.moveTo(right, roofY);
    ctx.lineTo(right, roofY - LINE_HIGH - 10);
    ctx.stroke();
    if (torn) {
      ctx.fillStyle = '#c84a3a';
      ctx.fillRect(x - 30, roofY - 8, 60, 8);
      return;
    }
    ctx.strokeStyle = '#efe2c4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left, roofY - LINE_HIGH);
    ctx.quadraticCurveTo(x, roofY - LINE_HIGH + 18, right, roofY - LINE_HIGH);
    ctx.stroke();
    const cloths = ['#c84a3a', '#efe0c8', '#2f6a6a', '#e3b85a'];
    cloths.forEach((color, i) => {
      const clothX = x - width / 2 + i * (width / 4) + 4;
      ctx.fillStyle = color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.fillRect(clothX, roofY - LINE_HIGH + 8, width / 4 - 8, LINE_HIGH - LINE_LOW - 8);
      ctx.strokeRect(clothX, roofY - LINE_HIGH + 8, width / 4 - 8, LINE_HIGH - LINE_LOW - 8);
    });
  }

  return game;
}
