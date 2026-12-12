'use strict';
/* 3D test helper. Paste into the console of the dev server (npm run dev) to jump straight into a 3D region, hold keys
   for the hero, mounted or on foot, and look at him from any side. It never writes the real save.
   Usage: Ride3D.start()                  the hunt, after its opening scene
          Ride3D.start('cityNight', 3)    any region of any chapter; a third argument lists story flags to set
          Ride3D.put(1200, 800, 90)       stand at a map point, facing 90 degrees (0 is right, 90 is down the map)
          Ride3D.hold('w', 'shift')       keep keys down (no names: let go of all)
          Ride3D.orbit(90, 4, 1.6)        look at the rider from 90 degrees off his heading, 4 m away, 1.6 m up
          Ride3D.orbit()                  give the camera back to the game
          Ride3D.run(seconds)             play that much of the game at once, without waiting for it
          Ride3D.speed(seconds)           frames per second, and the 3D triangles and draw calls of a frame */
const Ride3D = {
  start(region = 'hunt', chapter = 1, flags = ['introDone']) {
    Story.save = () => {};
    Chapters.load(chapter);
    Story.state = Story.fresh(); // not Story.newGame(), which would start a real journey
    Story.pending = null;
    Game.mode = 'play';
    Script.stop();
    Card.cur = null;
    Dialog.cur = null;
    Stage.close();
    flags.forEach(flag => Story.flag(flag));
    Story.enterRegion(region);
    Fade.a = 0;
    Fade.to(0);
  },
  put(x, y, degrees = 0) {
    Object.assign(World.player, { x, y, ang: (degrees * Math.PI) / 180 });
    World.snapCam();
  },
  hold(...keys) {
    for (const key in down) down[key] = false;
    for (const key of keys) down[key] = true;
  },
  orbit(degrees, distance, height, entity = World.player) {
    const view = View3D.stage.view;
    delete view.place;
    if (degrees === undefined) return;
    view.place = () => {
      const angle = entity.ang + (degrees * Math.PI) / 180;
      const x = entity.x / 10;
      const z = entity.y / 10;
      const ground = View3D.stage.land.heightAt(entity.x, entity.y);
      const { camera } = view;
      camera.position.set(
        x + Math.cos(angle) * distance,
        ground + height,
        z + Math.sin(angle) * distance,
      );
      camera.lookAt(x, ground + 1.3, z);
      camera.fov = 50;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    };
  },
  run(seconds) {
    for (let t = 0; t < seconds; t += 1 / 60) update(1 / 60);
    render();
  },
  async speed(seconds = 2) {
    let frames = 0;
    const start = performance.now();
    while (performance.now() - start < seconds * 1000) {
      await new Promise(requestAnimationFrame);
      frames++;
    }
    return { framesPerSecond: Math.round(frames / seconds), ...View3D.drawn };
  },
};
window.Ride3D = Ride3D;
