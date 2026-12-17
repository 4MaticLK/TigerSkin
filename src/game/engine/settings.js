/* The player's settings: difficulty, music, sound effects, screen shake and text speed. They live in localStorage
   under their own key, apart from the game save, so starting a new game keeps them. This file holds no drawing and imports nothing,
   so any module can read a setting; the screen that changes them is settingsMenu.js.

   Other code reads settings like this:
     Settings.difficulty()            -1 (Story), 0 (Normal) or 1 (Hard); 0 is the game exactly as it was designed
     Settings.get('screenShake')      true or false
     Settings.get('effectsVolume')    the sound effects' volume in percent, 0 to 100 in tens
     Settings.textCharsPerSecond()    how fast dialogue is typed out */

const STORAGE_KEY = 'tigersSkin.settings';

/* Each difficulty: its name in the menu, a short line under it, and its level. `level` is the number other code
   scales things by: negative is easier than Normal, positive is harder. */
export const DIFFICULTIES = [
  { key: 'story', label: 'Story', level: -1, note: 'Gentler fights, easier sneaking' },
  { key: 'normal', label: 'Normal', level: 0, note: 'The game as it was made' },
  { key: 'hard', label: 'Hard', level: 1, note: 'Sharper foes, keener guards' },
];

// how quickly dialogue appears, in letters per second; Normal is the speed the game always had
export const TEXT_SPEEDS = [
  { key: 'slow', label: 'Slow', charsPerSecond: 30 },
  { key: 'normal', label: 'Normal', charsPerSecond: 60 },
  { key: 'fast', label: 'Fast', charsPerSecond: 150 },
];

// each setting's default (what a new player gets) and, for a pick-one setting, its allowed values
const DEFINITIONS = {
  difficulty: { default: 'normal', choices: DIFFICULTIES.map(difficulty => difficulty.key) },
  music: { default: true },
  effectsVolume: { default: 70, choices: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100] },
  screenShake: { default: true },
  textSpeed: { default: 'normal', choices: TEXT_SPEEDS.map(speed => speed.key) },
};

function isAllowed(definition, value) {
  if (definition.choices) return definition.choices.includes(value);
  return typeof value === 'boolean';
}

function readStored() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {}; // no storage, or damaged text: use the defaults
  }
}

function load() {
  const stored = readStored();
  const values = {};
  for (const [name, definition] of Object.entries(DEFINITIONS)) {
    const isValid = isAllowed(definition, stored[name]);
    values[name] = isValid ? stored[name] : definition.default;
  }
  return values;
}

const values = load();

export const Settings = {
  get(name) {
    return values[name];
  },
  set(name, value) {
    const definition = DEFINITIONS[name];
    if (!definition || !isAllowed(definition, value)) return;
    values[name] = value;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(values));
    } catch {
      // no storage (private browsing): the setting lasts until the page closes
    }
  },
  // the next (step 1) or previous (step -1) value of a setting, going round: true/false for an on-off setting
  cycle(name, step = 1) {
    const definition = DEFINITIONS[name];
    if (!definition.choices) {
      this.set(name, !values[name]);
      return;
    }
    const count = definition.choices.length;
    const index = definition.choices.indexOf(values[name]);
    this.set(name, definition.choices[(index + step + count) % count]);
  },
  difficulty() {
    return DIFFICULTIES.find(difficulty => difficulty.key === values.difficulty).level;
  },
  textCharsPerSecond() {
    return TEXT_SPEEDS.find(speed => speed.key === values.textSpeed).charsPerSecond;
  },
};
