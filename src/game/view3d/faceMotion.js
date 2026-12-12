/* What a face does by itself: it blinks, glances about, moves its mouth while it speaks, and shows what it feels.
   MOODS are the faces of the states of a fighter; see FighterFigure. */
import { clamp, lerp } from '../engine/core.js';
import { PERSON_BONES } from './personBones.js';

/* shut    how far the eyes are closed, 0 to 1
   mouth   how far the mouth is open, 0 to 1
   brow    the brows raised (1) or drawn down (-1)
   worry   the inner ends of the brows raised (1: grief, pain) or lowered (-1: anger) */
export const MOODS = {
  calm: { shut: 0.08, mouth: 0, brow: 0, worry: 0 },
  fierce: { shut: 0.12, mouth: 0, brow: -0.6, worry: -0.9 },
  shout: { shut: 0, mouth: 0.8, brow: -0.3, worry: -1 },
  pain: { shut: 0.55, mouth: 0.55, brow: -0.1, worry: 1 },
  tender: { shut: 0.3, mouth: 0, brow: 0.35, worry: 0.45 },
  grief: { shut: 1, mouth: 0.25, brow: 0.1, worry: 1 },
  lost: { shut: 1, mouth: 0.12, brow: 0.2, worry: 0.3 },
};

const JAW = PERSON_BONES.jaw;
const BROW = PERSON_BONES.browL;

export class FaceMotion {
  constructor(bones) {
    this.bones = bones;
    this.feeling = { ...MOODS.calm };
    this.seed = Math.random() * 10;
    this.talking = 0; // 0 silent, 1 speaking, eased
  }

  // mood is one of MOODS; glance is how far the eyes look to the figure's right (1) or left (-1)
  update(time, dt, { mood = MOODS.calm, isTalking = false, glance = 0 } = {}) {
    const share = 1 - Math.exp(-dt * 9);
    for (const key in this.feeling) this.feeling[key] = lerp(this.feeling[key], mood[key], share);
    this.talking = lerp(this.talking, isTalking ? 1 : 0, 1 - Math.exp(-dt * 12));
    const { shut, mouth, brow, worry } = this.feeling;
    const clock = time + this.seed;
    this.closeEyes(Math.max(shut, blinkAt(clock)));
    const { irises, jaw, browL, browR } = this.bones;
    const idle = Math.sin(clock * 0.43) > 0.8 ? Math.sin(clock * 0.7) * 0.6 : 0;
    irises.position.z = lerp(irises.position.z, clamp(glance + idle, -1, 1) * 0.0038, 0.15);
    // syllables: quick openings of changing size
    const syllable = Math.max(0, Math.sin(clock * 15) * 0.6 + Math.sin(clock * 9.3) * 0.5);
    const open = Math.max(mouth, syllable * this.talking);
    jaw.position.y = JAW[2] - open * 0.013;
    jaw.position.x = JAW[1] - open * 0.004;
    const lift = brow * 0.006 + this.talking * Math.max(0, Math.sin(clock * 1.9)) * 0.004;
    browL.position.y = BROW[2] + lift;
    browR.position.y = BROW[2] + lift;
    browL.rotation.x = worry * 0.32;
    browR.rotation.x = -worry * 0.32;
  }

  closeEyes(shut) {
    this.bones.eyes.scale.y = lerp(1, 0.08, shut);
  }
}

// a quick blink every few seconds: how far the eyes are shut, 0 to 1
function blinkAt(clock) {
  const turn = Math.floor(clock / 3.1);
  const wait = 1 + (Math.sin(turn * 12.9) * 0.5 + 0.5) * 1.6;
  const since = clock - turn * 3.1 - wait;
  if (since < 0 || since > 0.2) return 0;
  return Math.sin((since / 0.2) * Math.PI);
}
