/* Marks painted on the screen over the 3D picture, at the spot of something in the region: the alarm ring of a guard,
   a camp or a beast that has noticed the hero, and the glint that leads the eye to something to take up. They are
   the same marks the top-down map paints, so they read the same. x, y are screen pixels. */
import { TAU, ctx, star, text } from '../engine/core.js';

/* A ring that fills with alarm (0 to 1). isRaised turns it red (the cry is up); isSure shows '!' instead of '?'. */
export function drawAlarm(x, y, alert, isRaised, isSure = isRaised) {
  ctx.fillStyle = 'rgba(18,10,6,0.6)';
  ctx.beginPath();
  ctx.arc(x, y, 15, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = isRaised ? '#ff5a3c' : '#ffcf6a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 15, -Math.PI / 2, -Math.PI / 2 + TAU * alert);
  ctx.stroke();
  text(isSure ? '!' : '?', x, y + 1, 20, isSure ? '#ff7a5a' : '#ffe2a0', 'center', true, '700');
}

// a small star that comes and goes; t is a time in seconds, offset for each thing so they do not pulse together
export function drawGlint(x, y, t) {
  ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3);
  star(x, y, 7, '#fff4c8', t);
  ctx.globalAlpha = 1;
}

// a guard's lamp, for one who is near but out of the picture; nearness is 0 to 1
export function drawLamp(x, y, nearness) {
  ctx.globalAlpha = 0.45 + 0.55 * nearness;
  ctx.fillStyle = 'rgba(18,10,6,0.6)';
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, TAU);
  ctx.fill();
  for (const [color, radius] of [
    ['#e2772a', 6],
    ['#ffd98a', 3.5],
  ]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
