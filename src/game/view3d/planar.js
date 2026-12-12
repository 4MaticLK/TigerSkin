/* Sums with points [x, y] in the upright plane of a beast's body, and the bending of a leg in that plane. Beasts move
   their legs straight forward and back, so their whole gait can be worked out flat. */
import { clamp, lerp } from '../engine/core.js';

export const angleOf = (start, end) => Math.atan2(end[1] - start[1], end[0] - start[0]);
export const lengthOf = (start, end) => Math.hypot(end[0] - start[0], end[1] - start[1]);
export const plus = (first, second) => [first[0] + second[0], first[1] + second[1]];
export const minus = (first, second) => [first[0] - second[0], first[1] - second[1]];

export function turned([x, y], angle) {
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  return [x * cosine - y * sine, x * sine + y * cosine];
}

export function between(first, second, share) {
  return [lerp(first[0], second[0], share), lerp(first[1], second[1], share)];
}

/* The directions of the two bones of a limb that reaches from start to end. bend is 1 when the joint between them
   points forward (a knee), -1 when it points back (an elbow). */
export function bendTo(start, end, upper, lower, bend) {
  const shortest = Math.abs(upper - lower) + 0.01;
  const reach = clamp(lengthOf(start, end), shortest, (upper + lower) * 0.995);
  const line = angleOf(start, end);
  const cosine = (upper * upper + reach * reach - lower * lower) / (2 * upper * reach);
  const upperAngle = line + bend * Math.acos(clamp(cosine, -1, 1));
  const joint = plus(start, [Math.cos(upperAngle) * upper, Math.sin(upperAngle) * upper]);
  const reached = plus(start, [Math.cos(line) * reach, Math.sin(line) * reach]);
  return [upperAngle, angleOf(joint, reached)];
}
