/* The Saves screen: the rolling backups of saveBackup.js as a list, with going back to one, exporting the save to a
   file and importing one. It opens from the pause menu and from the title screen, and works the same in both:
   Up/Down choose, Enter does it, Esc leaves. Going back to a backup or importing a file asks for Enter a second
   time, because the current game is replaced (it is backed up first, so nothing is lost). */
import { H, W, click, ctx, hintLine, inBox, panel, pressed, sfx, text } from './core.js';
import { Story } from './script.js';
import { Toast } from './ui.js';
import { exportSave, importSave, listBackups, restoreBackup } from './saveBackup.js';

const PANEL = { x: 200, y: 56, w: 880, h: 608 };
const ROW_HEIGHT = 50;
const FIRST_ROW_Y = 190;
const ROW_BOX = { x: 240, w: 800, h: 44 };
const GOLD = '#d9a441';
const CREAM = '#efe2c8';
const FAINT = '#b8a688';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// how each backup reason (see saveBackup.js) is said to the player
const REASON_WORDS = {
  'new game': 'before a new game',
  restart: 'before a restart',
  chapter: 'at a chapter start',
  timed: 'while playing',
  import: 'before an import',
  restore: 'before going back',
};

function twoDigits(number) {
  return String(number).padStart(2, '0');
}

// "today 14:05" for a time on today's date, otherwise "Dec 14 21:30"; time is milliseconds since 1970
export function describeTime(time, now = new Date()) {
  const moment = new Date(time);
  const clock = twoDigits(moment.getHours()) + ':' + twoDigits(moment.getMinutes());
  const sameDay = moment.toDateString() === now.toDateString();
  if (sameDay) return 'today ' + clock;
  return MONTHS[moment.getMonth()] + ' ' + moment.getDate() + ' ' + clock;
}

// the player picked a file in the hidden file chooser, or none
function askForFile(onFile) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.addEventListener('change', () => {
    if (input.files && input.files[0]) onFile(input.files[0]);
  });
  input.click();
}

export const SavesScreen = {
  active: false,
  startedGame: false, // true when the screen closed because a save was loaded and the game began
  backups: [], // listBackups() as it was when the screen opened or last changed
  sel: 0, // the chosen row: the backups first, then Export, Import, Back
  armed: false, // true after the first Enter on a backup, waiting for the second
  message: '',
  messageIsBad: false,
  onClose: null, // called when the screen closes without starting the game

  open(onClose) {
    this.active = true;
    this.startedGame = false;
    this.onClose = onClose;
    this.sel = 0;
    this.armed = false;
    this.message = '';
    this.refresh();
  },
  refresh() {
    this.backups = listBackups();
    this.sel = Math.min(this.sel, this.rowCount() - 1);
  },
  rowCount() {
    return this.backups.length + 3;
  },
  close() {
    this.active = false;
    if (this.onClose) this.onClose();
  },
  say(message, isBad) {
    this.message = message;
    this.messageIsBad = isBad;
  },
  // a save has been put in place: start playing from it
  resume(result) {
    this.active = false;
    this.startedGame = true;
    Story.continueGame();
    Toast.show('Save loaded', result.label);
  },
  restoreChosen() {
    const backup = this.backups[this.sel];
    const result = restoreBackup(backup.id);
    if (result.ok) this.resume(result);
    else this.say(result.reason, true);
    this.armed = false;
    this.refresh();
  },
  async importFile(file) {
    const result = await importSave(file);
    if (result.ok) this.resume(result);
    else this.say(result.reason, true);
    this.refresh();
  },
  doExport() {
    const result = exportSave();
    if (result.ok) this.say('Saved to ' + result.fileName + ' in your downloads.', false);
    else this.say(result.reason, true);
  },
  choose() {
    const firstAction = this.backups.length;
    if (this.sel < firstAction) {
      // the second press is the one that counts
      if (!this.armed) this.armed = true;
      else this.restoreChosen();
      return;
    }
    this.armed = false;
    if (this.sel === firstAction) this.doExport();
    else if (this.sel === firstAction + 1) askForFile(file => this.importFile(file));
    else this.close();
  },
  moveSelection(step) {
    this.sel = (this.sel + step + this.rowCount()) % this.rowCount();
    this.armed = false;
    this.message = '';
    sfx('select');
  },
  update() {
    if (pressed('arrowup', 'w')) this.moveSelection(-1);
    else if (pressed('arrowdown', 's')) this.moveSelection(1);
    else if (pressed('escape')) this.close();
    else if (pressed('enter', ' ')) this.choose();
    else if (click) this.clickRow();
  },
  clickRow() {
    for (let row = 0; row < this.rowCount(); row++) {
      if (!inBox(click, ROW_BOX.x, rowY(row) - 22, ROW_BOX.w, ROW_BOX.h)) continue;
      if (row !== this.sel) this.moveSelection(row - this.sel);
      this.choose();
      return;
    }
  },

  render() {
    ctx.fillStyle = 'rgba(10,6,4,0.65)';
    ctx.fillRect(0, 0, W, H);
    // fully opaque, or the title's own text shows through when the screen opens from the title
    panel(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 1);
    text('Saves', W / 2, 108, 42, '#f6e2b0', 'center', true, '600');
    text(
      this.backups.length ? 'Copies of your journey, newest first' : 'No backups yet',
      W / 2,
      152,
      19,
      FAINT,
      'center',
      true,
    );
    this.backups.forEach((backup, row) => this.drawBackupRow(backup, row));
    const firstAction = this.backups.length;
    this.drawActionRow('Export save to a file', firstAction);
    this.drawActionRow('Import a save file', firstAction + 1);
    this.drawActionRow('Back', firstAction + 2);
    this.drawFooter();
  },
  drawSelection(row) {
    if (row !== this.sel) return;
    ctx.fillStyle = 'rgba(217,164,65,0.18)';
    ctx.beginPath();
    ctx.roundRect(ROW_BOX.x, rowY(row) - 22, ROW_BOX.w, ROW_BOX.h, 12);
    ctx.fill();
  },
  drawBackupRow(backup, row) {
    this.drawSelection(row);
    const color = row === this.sel ? '#ffe2a0' : CREAM;
    text(describeTime(backup.time), 270, rowY(row), 20, color, 'left', true, '', false);
    text(backup.label, 440, rowY(row), 20, color, 'left', true, '', false);
    const why = REASON_WORDS[backup.reason] || backup.reason;
    text(why, 1010, rowY(row), 17, FAINT, 'right', true, '', false);
  },
  drawActionRow(label, row) {
    this.drawSelection(row);
    text(label, W / 2, rowY(row), 22, row === this.sel ? '#ffe2a0' : GOLD, 'center', true);
  },
  drawFooter() {
    const onBackup = this.sel < this.backups.length;
    let words = hintLine('Up / Down choose     Enter do it     Esc back');
    if (this.armed && onBackup) {
      words = hintLine(
        'Press Enter again to go back to this save; your current game is backed up first',
      );
    }
    text(words, W / 2, 612, 18, this.armed ? '#ff9a7a' : GOLD, 'center', true);
    if (this.message) {
      const color = this.messageIsBad ? '#ff9a7a' : '#a8d8a0';
      text(this.message, W / 2, 576, 19, color, 'center', true);
    }
  },
};

function rowY(row) {
  return FIRST_ROW_Y + row * ROW_HEIGHT;
}
