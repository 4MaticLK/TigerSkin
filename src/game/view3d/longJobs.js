/* Long jobs, cut into steps. Building a 3D region takes about half a second, which would stop the game if it were done
   at once. So the slow parts are written as generators (their names end in InSteps) that `yield` between two steps,
   and the same code can be run either way: at once with `finish`, or a little in every frame with `workOn`. */

// what a job yields when it can only go on later, because it waits for the graphics card; such a job needs workOn
export const NEXT_FRAME = 'next frame';

// do all that is left of a job now; returns what the job returns
export function finish(job) {
  let step = job.next();
  while (!step.done) step = job.next();
  return step.value;
}

/* Do steps of a job until `milliseconds` have gone by (a step is never broken off) or it has to wait. Returns true once
   the job is done. */
export function workOn(job, milliseconds) {
  const end = performance.now() + milliseconds;
  while (performance.now() < end) {
    const step = job.next();
    if (step.done) return true;
    if (step.value === NEXT_FRAME) return false;
  }
  return false;
}
