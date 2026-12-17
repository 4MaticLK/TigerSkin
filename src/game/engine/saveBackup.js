/* Save backups. The whole journey lives in one localStorage entry (SAVE_KEY in script.js), so one bad write or one
   mistaken "New game" used to lose everything. This module keeps the last few copies of that entry under its own key,
   and can export the save to a file and import one back.
   It only ever READS the live save, except in importSave and restoreBackup, which back the live save up first.
   script.js tells it how chapters are named through configureSaveBackup, so this file does not import script.js. */

const SAVE_KEY = 'tigersSkin.game';
const BACKUPS_KEY = 'tigersSkin.backups';
const MAX_BACKUPS = 5;
// during play a copy is taken at most this often (milliseconds), so a long session still leaves a recent copy
const TIMED_BACKUP_GAP_MS = 5 * 60 * 1000;

let chapterTitleOf = number => 'Chapter ' + number;
let countChapters = () => 99;
let lastBackupAt = 0;
let isPaused = false;

/* Tests call pauseBackups(true), like replacing Story.save: a test run starts chapters over and over, and must not
   fill the player's backups with copies of the real save. */
export function pauseBackups(paused) {
  isPaused = paused;
}

// script.js calls this once: titleOf(number) gives a chapter's title, count() how many chapters the game has
export function configureSaveBackup(titleOf, count) {
  chapterTitleOf = titleOf;
  countChapters = count;
}

function readLiveSaveText() {
  try {
    return localStorage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
}

// every backup is { id, time (ms since 1970), chapter, label, reason, data (the save, as the text that was stored) }
function readBackups() {
  try {
    const list = JSON.parse(localStorage.getItem(BACKUPS_KEY));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

// a full disk throws: drop the oldest backup and try again, until it fits or nothing is left to drop
function writeBackups(list) {
  const kept = [...list];
  while (true) {
    try {
      localStorage.setItem(BACKUPS_KEY, JSON.stringify(kept));
      return true;
    } catch {
      if (kept.length === 0) return false;
      kept.shift();
    }
  }
}

/* Check that text is a Tiger's Skin save. Returns { ok: true, save, chapter, label } or { ok: false, reason }. */
export function checkSaveText(text) {
  let save;
  try {
    save = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'This is not a save file: it is not valid JSON.' };
  }
  if (!save || typeof save !== 'object' || Array.isArray(save)) {
    return { ok: false, reason: 'This is not a Tiger’s Skin save: it holds no game object.' };
  }
  const chapterIsWhole = Number.isInteger(save.chapter);
  if (!chapterIsWhole || save.chapter < 1 || save.chapter > countChapters()) {
    return {
      ok: false,
      reason: 'This is not a Tiger’s Skin save: it names no chapter of the story.',
    };
  }
  if (!save.flags || typeof save.flags !== 'object' || !Array.isArray(save.ledger)) {
    return { ok: false, reason: 'This save is damaged: its flags or oath ledger are missing.' };
  }
  return { ok: true, save, chapter: save.chapter, label: chapterTitleOf(save.chapter) };
}

/* Copy the live save into the rolling backups. reason is a short word for why ('new game', 'restart', 'chapter',
   'timed', 'import', 'restore'). Does nothing when there is no save, or when the newest backup is the same save.
   Returns the backup, or null. */
export function takeBackup(reason) {
  if (isPaused) return null;
  const text = readLiveSaveText();
  if (!text) return null;
  const check = checkSaveText(text);
  if (!check.ok) return null;
  const backups = readBackups();
  const newest = backups[backups.length - 1];
  if (newest && newest.data === text) return null;
  const backup = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    time: Date.now(),
    chapter: check.chapter,
    label: check.label,
    reason,
    data: text,
  };
  lastBackupAt = backup.time;
  writeBackups([...backups, backup].slice(-MAX_BACKUPS));
  return backup;
}

// Story.save calls this before every write: it backs up only if the last backup is old enough
export function takeTimedBackup() {
  if (Date.now() - lastBackupAt < TIMED_BACKUP_GAP_MS) return;
  lastBackupAt = Date.now();
  takeBackup('timed');
}

// newest first, without the save itself: [{ id, time, chapter, label, reason }]
export function listBackups() {
  return readBackups()
    .map(({ id, time, chapter, label, reason }) => ({ id, time, chapter, label, reason }))
    .reverse();
}

// Put a backup back as the live save (the current save is backed up first). The game must then be re-entered with
// Story.continueGame(). Returns { ok: true, chapter, label } or { ok: false, reason }.
export function restoreBackup(id) {
  const backup = readBackups().find(entry => entry.id === id);
  if (!backup) return { ok: false, reason: 'That backup no longer exists.' };
  return writeLiveSave(backup.data, 'restore');
}

function writeLiveSave(text, reason) {
  const check = checkSaveText(text);
  if (!check.ok) return check;
  takeBackup(reason);
  try {
    localStorage.setItem(SAVE_KEY, text);
  } catch {
    return { ok: false, reason: 'The browser has no room to store the save.' };
  }
  return { ok: true, chapter: check.chapter, label: check.label };
}

function exportFileName() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return 'tigers-skin-save-' + now.getFullYear() + '-' + month + '-' + day + '.json';
}

// Download the live save, and nothing else (no language, no backups), as a .json file.
export function exportSave() {
  const text = readLiveSaveText();
  if (!text) return { ok: false, reason: 'There is no save to export.' };
  const fileName = exportFileName();
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return { ok: true, fileName };
}

/* Import a save from text or from a File (from an <input type="file">). Async because a File is read.
   Backs up the current save first. Re-enter the game afterwards with Story.continueGame(). */
export async function importSave(source) {
  let text = source;
  if (typeof source !== 'string') {
    try {
      text = await source.text();
    } catch {
      return { ok: false, reason: 'The file could not be read.' };
    }
  }
  return writeLiveSave(text, 'import');
}
