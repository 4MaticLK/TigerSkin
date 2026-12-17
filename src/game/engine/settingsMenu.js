/* The settings screen, in the pause menu (O) and on the title screen. The caller dims what is behind it. One panel with a row for each setting; the
   player moves between rows with the arrows or W / S, changes a row with Enter, Space, the sideways arrows or A / D,
   and goes back with Esc. The settings themselves are kept by settings.js. */
import { Music, W, click, ctx, hintLine, inBox, panel, pressed, sfx, text } from './core.js';
import { Lang } from './lang.js';
import { refreshEffectsLevel } from './sfx.js';
import { DIFFICULTIES, Settings, TEXT_SPEEDS } from './settings.js';

const PANEL = { x: 290, y: 110, w: 700, h: 500 };
const FIRST_ROW_Y = 246; // pixels from the top of the screen to the middle of the first row
const ROW_HEIGHT = 48; // six rows have to fit above the hint line
const ROW_LEFT = 340; // the highlight behind the chosen row runs from here
const ROW_WIDTH = 600;
const LABEL_X = 370;
const VALUE_CENTER_X = 800; // the middle of a row's value, on the right
const ARROW_OFFSET = 120; // from that middle to each of the two arrows that frame the chosen row's value
const GOLD = '#d9a441';
const CREAM = '#efe2c8';
const FAINT = '#b8a688';

const onOff = isOn => (isOn ? 'On' : 'Off');

function labelOf(table, key) {
  return table.find(entry => entry.key === key).label;
}

/* The rows. Each: its label, `valueText` (what it is now), `hint` (one line under the rows while it is chosen) and
   `change(step)`, which moves it to the next value (step 1) or the previous one (step -1). */
const ROWS = [
  {
    label: 'Difficulty',
    valueText: () => labelOf(DIFFICULTIES, Settings.get('difficulty')),
    hint: () => DIFFICULTIES.find(entry => entry.key === Settings.get('difficulty')).note,
    change: step => Settings.cycle('difficulty', step),
  },
  {
    label: 'Music',
    valueText: () => onOff(Music.on),
    hint: () => 'The M key does this too',
    change: () => Music.toggle(), // Music keeps the setting itself, and mutes the sound
  },
  {
    label: 'Sound effects',
    valueText: () => `${Settings.get('effectsVolume')}%`,
    hint: () => 'How loud blades, hooves and footsteps are. M silences all sound',
    change: step => {
      Settings.cycle('effectsVolume', step);
      refreshEffectsLevel();
    },
  },
  {
    label: 'Screen shake',
    valueText: () => onOff(Settings.get('screenShake')),
    hint: () => 'The jolt of the screen in sword fights',
    change: step => Settings.cycle('screenShake', step),
  },
  {
    label: 'Text speed',
    valueText: () => labelOf(TEXT_SPEEDS, Settings.get('textSpeed')),
    hint: () => 'How fast the words of the story appear',
    change: step => Settings.cycle('textSpeed', step),
  },
  {
    label: 'Language',
    valueText: () => Lang.names[Lang.cur],
    hint: () => 'The G key does this too',
    change: () => Lang.toggle(), // Lang remembers the choice itself, apart from the save
  },
];

const rowY = index => FIRST_ROW_Y + index * ROW_HEIGHT;

export const SettingsMenu = {
  selected: 0, // index into ROWS
  open() {
    this.selected = 0;
  },
  // answers the keys for one frame; true when the player has asked to go back
  update() {
    if (pressed('escape', 'backspace')) return true;
    if (pressed('arrowup', 'w')) {
      this.selected = (this.selected + ROWS.length - 1) % ROWS.length;
      sfx('select');
    }
    if (pressed('arrowdown', 's')) {
      this.selected = (this.selected + 1) % ROWS.length;
      sfx('select');
    }
    if (pressed('arrowleft', 'a')) this.change(-1);
    if (pressed('arrowright', 'd', 'enter', ' ')) this.change(1);
    ROWS.forEach((row, index) => {
      const top = rowY(index) - ROW_HEIGHT / 2;
      if (!inBox(click, ROW_LEFT, top, ROW_WIDTH, ROW_HEIGHT)) return;
      this.selected = index;
      this.change(1);
    });
    return false;
  },
  change(step) {
    ROWS[this.selected].change(step);
    sfx('select');
  },
  render() {
    panel(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 0.93);
    text('Settings', W / 2, 168, 42, '#f6e2b0', 'center', true, '600');
    ROWS.forEach((row, index) => this.drawRow(row, index));
    const chosen = ROWS[this.selected];
    text(chosen.hint(), W / 2, 540, 19, FAINT, 'center', true, '', false);
    text(
      hintLine('Up / Down  choose     Enter or Left / Right  change     Esc  back'),
      W / 2,
      580,
      17,
      GOLD,
      'center',
      true,
    );
  },
  drawRow(row, index) {
    const y = rowY(index);
    const isChosen = index === this.selected;
    if (isChosen) {
      ctx.fillStyle = 'rgba(217,164,65,0.14)';
      ctx.beginPath();
      ctx.roundRect(ROW_LEFT, y - ROW_HEIGHT / 2 + 6, ROW_WIDTH, ROW_HEIGHT - 12, 12);
      ctx.fill();
    }
    text(row.label, LABEL_X, y, 26, isChosen ? '#ffe2a0' : CREAM, 'left', true);
    text(row.valueText(), VALUE_CENTER_X, y, 26, isChosen ? '#ffe2a0' : GOLD, 'center', true);
    if (!isChosen) return;
    text('◀', VALUE_CENTER_X - ARROW_OFFSET, y, 22, GOLD, 'center', true);
    text('▶', VALUE_CENTER_X + ARROW_OFFSET, y, 22, GOLD, 'center', true);
  },
};
