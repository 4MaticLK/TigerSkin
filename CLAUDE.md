# Tiger's Skin: rules for the code

Other people read this code, so it has to be easy to read. That matters as much as the game working.
[docs/code-guide.md](docs/code-guide.md) is the map of the code; keep it true when the code changes.

## Every change

- Run `npm run format`, then `npm run check`. Both must pass before a commit.
- Leave the code at least as readable as you found it.

## How the code is written

- **Names say what a thing is**: `player`, `foe`, `camp`, `color`, `palette`, `choice`, `result`. Never one- or
  two-letter names, except the few in the code guide's table (`x`, `y`, `dx`, `dy`, `t`, `dt`, `i`/`j`/`k` as loop
  counters, `r` for a radius, `W`, `H`, `ctx`, `layer`).
- **One statement per line**, and one variable per `let` or `const`. No `a = 1; b = 2;` on one line.
- **Short functions with one job.** When a function grows past a screen, split out the parts that have a name.
- **Comments say why**, and anything the code can't: units (seconds, pixels), ranges, what a field or a magic number
  means. Every file starts with a comment saying what it holds.
- **Fields that other files read** get a comment where the object is made (see `makeFighter` in `fighter.js`).
- **Data stays in tables** (`REGIONS`, `DUELS`, `ITEMS`, `LOOK`), logic stays in functions.
- New modules, chapter hooks or scene commands go into the code guide.

## The story

- Never shorten or cut story dialogue without asking. When the game needs more to do, add gameplay around the text.
- Choices may change tone and side deeds, never the poem's plot.

## Testing

- The scripts in `tools/` run in the dev server's browser console (`npm run dev`).
- A test must never write the player's real save: replace `Story.save` with a function that does nothing first.
  Also call `pauseBackups(true)`, or starting a chapter copies the real save into the save backups.
