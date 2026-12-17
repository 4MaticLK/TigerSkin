/* Dev tool: a duel played from a script of keys, shown as a sheet of pictures, to judge the camera, the steps and the
   rolls without playing. In the console of the dev server's page, on the title screen:
     const film = await import('/tools/duelfilm.js')
     film.show(1, [{ keys: 'w', for: 1.5 }, { keys: 'd', for: 1.5 }, { tap: ' ', keys: 'd', for: 0.5 }])
     film.show(1, script, { every: 0.1, columns: 5, calm: false })
     film.close()
   The first argument is a duel as Duel.start takes it (Chapters.load(n) chooses the chapter). In each step of the script
   `keys` are held down for `for` seconds and `tap` is pressed once, at its start; `do` is called then with Duel.debug,
   to set a state by hand. The title is skipped, unless `intro` is true. calm: the foe never strikes. from: the second
   at which the pictures begin. */
const SHEET_WIDTH = 1500; // pixels
const FRAME_TIME = 1 / 60;

let sheet = null;

export function show(
  duel,
  script,
  { every = 0.25, columns = 4, calm = true, intro = false, from = 0 } = {},
) {
  close();
  const pictures = [];
  Story.save = () => {}; // a test never touches the player's save
  Duel.start(duel, { maxHp: 120 });
  if (calm) Duel.debug.foe.ai.aggro = 0;
  if (!intro) press('enter');
  let time = 0;
  let nextPicture = from;
  for (const step of script) {
    if (step.do) step.do(Duel.debug);
    if (step.tap) press(step.tap);
    const keys = (step.keys || '').split(' ').filter(Boolean);
    for (const key of keys) down[key] = true;
    for (let i = 0; i < Math.round(step.for / FRAME_TIME); i++) {
      Duel.update(FRAME_TIME);
      for (const key in hit) delete hit[key];
      time += FRAME_TIME;
      if (time < nextPicture) continue;
      nextPicture += every;
      Duel.render();
      pictures.push(copyOfGame());
    }
    for (const key of keys) down[key] = false;
  }
  layOut(pictures, columns);
  const { player, foe } = Duel.debug;
  return { pictures: pictures.length, player: placeOf(player), foe: placeOf(foe) };
}

function press(key) {
  hit[key] = true;
}

function copyOfGame() {
  const game = document.querySelector('canvas');
  const copy = document.createElement('canvas');
  copy.width = 750;
  copy.height = Math.round((750 * game.height) / game.width);
  copy.getContext('2d').drawImage(game, 0, 0, copy.width, copy.height);
  return copy;
}

function layOut(pictures, columns) {
  const wide = SHEET_WIDTH / columns;
  const tall = (wide * 9) / 16;
  sheet = document.createElement('canvas');
  sheet.width = SHEET_WIDTH;
  sheet.height = Math.ceil(pictures.length / columns) * tall;
  sheet.style.cssText = 'position:fixed;left:0;top:0;z-index:99;width:100vw';
  document.body.append(sheet);
  const paint = sheet.getContext('2d');
  pictures.forEach((picture, i) => {
    const x = (i % columns) * wide;
    const y = Math.floor(i / columns) * tall;
    paint.drawImage(picture, x, y, wide - 2, tall - 2);
  });
}

const placeOf = ({ x, z, heading, state }) => ({
  x: Math.round(x),
  z: Math.round(z),
  heading: +heading.toFixed(2),
  state,
});

export function close() {
  if (sheet) sheet.remove();
  sheet = null;
}
