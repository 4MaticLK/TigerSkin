/* Dev tool: look at a set from every side. A duel's camera goes all round the fighters, so a set that fights happen in
   has to be whole: nothing missing behind the place the scenes are seen from, and nothing in the camera's way.
   In the console of the dev server's page:
     const round = await import('/tools/setround.js')
     round.show(['dawn', 'shipDeck'])                   one row of pictures for each set, a quarter turn apart
     round.show(['chachChamber'], { away: 5, views: 8 }) `away` metres from the middle (default 8), `views` pictures
     round.close() */
import * as THREE from 'three';
import { drawPicture } from '/src/game/view3d/renderer.js';
import { openSet } from '/src/game/view3d/sets/index.js';

const WIDTH = 1500; // of the whole sheet, in pixels

let sheet = null;

export function show(keys, { away = 8, views = 4, height = 2.5 } = {}) {
  close();
  sheet = document.createElement('canvas');
  const wide = WIDTH / views;
  const tall = Math.round((wide * 9) / 16);
  sheet.width = WIDTH;
  sheet.height = tall * keys.length;
  sheet.style.cssText = 'position:fixed;left:0;top:0;z-index:99;width:100vw';
  document.body.append(sheet);
  const paint = sheet.getContext('2d');
  const game = document.querySelector('canvas');
  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 3000);
  keys.forEach((key, row) => {
    const set = openSet(key);
    for (let i = 0; i < views; i++) {
      const turn = (i / views) * Math.PI * 2;
      camera.position.set(Math.sin(turn) * away, height, Math.cos(turn) * away);
      camera.lookAt(0, 1.3, 0);
      camera.updateMatrixWorld();
      for (let k = 0; k < 3; k++) set.update(1 / 60, camera);
      drawPicture(set.scene, camera);
      paint.drawImage(game, i * wide, row * tall, wide, tall);
    }
    paint.fillStyle = '#fff';
    paint.font = '16px sans-serif';
    paint.fillText(key, 8, row * tall + 20);
  });
}

export function close() {
  if (sheet) sheet.remove();
  sheet = null;
}
