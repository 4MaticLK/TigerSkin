/* The automatic test of the whole game (`npm test`, and on GitHub before every deploy). In headless Chrome it
   1. plays Chapters 1 to 7 in a row, the way the game carries a journey on, with tools/storyrun.js and the routes in
      routes.js: twice, once taking the first answer at every choice and sparing every foe, drawing a frame now and
      then, once taking the second answer and finishing every foe, without drawing (faster);
   2. has the duel bots of tools/duelsim.js fight every duel, and checks how often they win (limits.js);
   3. has the sneaking bot of tools/stealthsim.js creep along the night routes in limits.js.
   It prints a line for each part and exits with 1 if anything failed, so a broken chapter cannot reach the live site.
   It uses the dev server on TEST_PORT (8790 unless set), and starts one if none is running there. It refuses 8765 and
   8770: a test page there would share its storage with the player's saves. CHROME_PATH runs another Chrome than the
   installed one; TEST_SEED changes the random numbers the bots and the guards draw (the same seed, the same run). */
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { ROUTES } from './routes.js';
import {
  DUEL_EXCEPTIONS,
  DUEL_LIMITS,
  DUEL_TRIALS,
  STEALTH_ROUTES,
  STEALTH_TRIALS,
} from './limits.js';

const PORT = Number(process.env.TEST_PORT || 8790);
const SEED = Number(process.env.TEST_SEED || 1);
const ADDRESS = `http://localhost:${PORT}/`;
const TOOLS = new URL('../', import.meta.url);
const CHAPTERS = [1, 2, 3, 4, 5, 6, 7];
// in the first playthrough, draw a frame after this many game updates (30 a second), so a scene that fails only when
// drawn fails the test; not every frame, because a machine without a graphics card (GitHub's) draws 3D slowly
const DRAW_EVERY = 60;
// the ports the player's own game runs on (8765 is vite.config.js's), whose saves a test must not touch
const PLAYER_PORTS = [8765, 8770];
// the longest one chapter, or one set of bot fights, may take before the test gives up on it (milliseconds)
const PART_TIMEOUT = 180000;

const failures = [];

function fail(text) {
  failures.push(text);
  console.log('  FAIL ' + text);
}

function seconds(since) {
  return ((Date.now() - since) / 1000).toFixed(1) + 's';
}

// an evaluate that gives up after PART_TIMEOUT, so a game stuck in a loop fails the test instead of hanging it
async function evaluateInTime(page, work, argument) {
  let timer = null;
  const timeout = new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error('timed out')), PART_TIMEOUT);
  });
  try {
    return await Promise.race([page.evaluate(work, argument), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

async function isServerUp() {
  try {
    const response = await fetch(ADDRESS);
    return response.ok;
  } catch {
    return false;
  }
}

// the dev server, started here unless one already runs on PORT; returns it, or null when it was already running
async function startServer() {
  if (await isServerUp()) {
    console.log(`Using the dev server already running at ${ADDRESS}`);
    return null;
  }
  const server = await createServer({
    server: { port: PORT, strictPort: true },
    logLevel: 'warn',
  });
  await server.listen();
  console.log(`Started a dev server at ${ADDRESS}`);
  return server;
}

/* A fresh game page: the engine loaded, its own loop stopped (the tests drive update and render themselves), saving
   switched off, Math.random seeded, and every error the page shows collected in pageErrors. */
async function openGame(browser, pageErrors) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.addInitScript(seedRandom, SEED);
  page.on('pageerror', error => pageErrors.push(String(error.stack || error)));
  page.on('console', message => {
    const isMissingIcon = (message.location().url || '').endsWith('/favicon.ico');
    if (message.type() === 'error' && !isMissingIcon) pageErrors.push(message.text());
  });
  await page.goto(ADDRESS);
  await page.waitForFunction(() => window.Story && window.Game && window.stopGame, null, {
    timeout: 60000,
  });
  await page.evaluate(() => {
    stopGame();
    Story.save = () => {};
    pauseBackups(true);
  });
  return page;
}

/* A freshly started dev server bundles the game's libraries on the first visit, and may reload the page once when it
   finds more of them: one visit first, so that no test page is reloaded under its test. */
async function warmUp(browser) {
  const page = await browser.newPage();
  await page.goto(ADDRESS);
  await page.waitForFunction(() => window.Story && window.Game, null, { timeout: 120000 });
  await page.waitForLoadState('networkidle');
  await page.close();
}

// runs in the page before the game: Math.random from a seed (mulberry32), so every run draws the same numbers
function seedRandom(seed) {
  let state = seed >>> 0;
  Math.random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

async function loadTool(page, name) {
  const code = await readFile(new URL(name, TOOLS), 'utf8');
  await page.addScriptTag({ content: code });
}

// what one chapter's run showed, in a few words
function describeRun(result) {
  const duels = result.log.filter(line => line.startsWith('[duel')).length;
  const games = result.log.filter(line => line === '[mini-game]').length;
  return `${result.log.length} lines, ${duels} duels, ${games} mini-games`;
}

/* part 1: Chapters 1 to 7 in a row; pick is the answer taken at every choice (0 the first, 1 the second), and a frame
   is drawn after every drawEvery updates (0: none) */
async function playStory(browser, pick, drawEvery) {
  const drawing = drawEvery ? `, drawing every ${drawEvery} updates` : ', not drawing';
  console.log(`\nThe story, taking answer ${pick + 1} at every choice${drawing}:`);
  const pageErrors = [];
  const page = await openGame(browser, pageErrors);
  await loadTool(page, 'storyrun.js');
  const hasWebGL = await page.evaluate(
    () => !!document.createElement('canvas').getContext('webgl2'),
  );
  console.log(
    `  (WebGL ${hasWebGL ? 'works, so the 3D view is tested too' : 'is missing: only the flat view is tested'})`,
  );
  for (const chapter of CHAPTERS) {
    const since = Date.now();
    const options = chapter === CHAPTERS[0] ? { chapter, drawEvery } : { carryOn: true, drawEvery };
    let result;
    try {
      result = await evaluateInTime(
        page,
        ([steps, choice, runOptions]) => StoryRun.run(steps, choice, runOptions),
        [ROUTES[chapter], pick, options],
      );
    } catch (error) {
      fail(`Chapter ${chapter}: ${error.message}`);
      break;
    }
    const problems = [...result.errors, ...pageErrors.splice(0)];
    if (result.chapter !== chapter) problems.push(`the game was in Chapter ${result.chapter}`);
    if (!problems.length && !result.ended) {
      problems.push(`the route ended before the chapter did (flags: ${Object.keys(result.flags)})`);
    }
    if (problems.length) {
      fail(`Chapter ${chapter} (${seconds(since)}):\n    ${problems.join('\n    ')}`);
      break;
    }
    console.log(`  ok   Chapter ${chapter}  ${describeRun(result)}  ${seconds(since)}`);
  }
  await page.close();
}

// whether one bot's win rate in one duel is within its limit; the reason when it is not
function duelProblem(skill, win, key) {
  const limit = DUEL_LIMITS[skill];
  if (DUEL_EXCEPTIONS[key] && DUEL_EXCEPTIONS[key][skill]) return null;
  if (limit.atLeast != null && win < limit.atLeast) return `wins ${win}, at least ${limit.atLeast}`;
  if (limit.atMost != null && win > limit.atMost) return `wins ${win}, at most ${limit.atMost}`;
  return null;
}

// every duel of one chapter, fought by every bot; returns [{ duel, foe, wins: { skill: rate } }]
function fightChapter([chapter, skills, trials]) {
  Chapters.load(chapter);
  const maxHp = Story.fresh().maxHp;
  const rows = [];
  for (let duel = 0; duel < DUELS.length; duel++) {
    const wins = {};
    for (const skill of skills) wins[skill] = simDuel(duel, maxHp, SKILLS[skill], trials).win;
    rows.push({ duel, foe: DUELS[duel].foe.name, wins });
  }
  return rows;
}

// part 2: the duel bots
async function checkDuels(browser) {
  console.log(
    `\nThe duels, ${DUEL_TRIALS} fights per bot (win rates: ${Object.keys(DUEL_LIMITS)}):`,
  );
  const pageErrors = [];
  const page = await openGame(browser, pageErrors);
  await loadTool(page, 'duelsim.js');
  const skills = Object.keys(DUEL_LIMITS);
  for (const chapter of CHAPTERS) {
    let rows;
    try {
      rows = await evaluateInTime(page, fightChapter, [chapter, skills, DUEL_TRIALS]);
    } catch (error) {
      fail(`Chapter ${chapter} duels: ${error.message}`);
      continue;
    }
    for (const row of rows) {
      const key = `${chapter}.${row.duel}`;
      const rates = skills.map(skill => row.wins[skill].toFixed(2)).join(' ');
      const problems = skills
        .map(skill => [skill, duelProblem(skill, row.wins[skill], key)])
        .filter(([, problem]) => problem)
        .map(([skill, problem]) => `${skill} ${problem}`);
      const label = `Chapter ${chapter} duel ${row.duel}, ${row.foe}: ${rates}`;
      if (problems.length) {
        fail(`${label}  (${problems.join('; ')})`);
      } else {
        console.log(`  ok   ${label}`);
      }
    }
  }
  if (pageErrors.length) fail(`errors on the page:\n    ${pageErrors.join('\n    ')}`);
  await page.close();
}

// one night route, run STEALTH_TRIALS times in the page
function sneak([night, trials]) {
  Chapters.load(night.chapter);
  Story.state = Story.fresh();
  return stealthTrials(night.region, night.start, night.route, trials);
}

// part 3: the sneaking bot on the night routes
async function checkStealth(browser) {
  console.log(`\nThe night routes, ${STEALTH_TRIALS} tries each:`);
  const pageErrors = [];
  const page = await openGame(browser, pageErrors);
  await loadTool(page, 'stealthsim.js');
  for (const night of STEALTH_ROUTES) {
    let result;
    try {
      result = await evaluateInTime(page, sneak, [night, STEALTH_TRIALS]);
    } catch (error) {
      fail(`${night.name}: ${error.message}`);
      continue;
    }
    const reached = Number(result.reached.split('/')[0]);
    const label = `${night.name}: reached ${result.reached}, ${result.cleanRuns} unseen, seen ${result.avgCaught} times a try`;
    const problems = [];
    if (reached < STEALTH_TRIALS) problems.push(`stuck at ${result.stuck.join(' ')}`);
    if (result.cleanRuns < night.clean) problems.push(`at least ${night.clean} unseen`);
    if (result.avgCaught > night.caught) problems.push(`seen at most ${night.caught} times a try`);
    if (problems.length) {
      fail(`${label}  (${problems.join('; ')})`);
    } else {
      console.log(`  ok   ${label}`);
    }
  }
  if (pageErrors.length) fail(`errors on the page:\n    ${pageErrors.join('\n    ')}`);
  await page.close();
}

async function main() {
  const since = Date.now();
  if (PLAYER_PORTS.includes(PORT)) {
    console.log(`TEST_PORT ${PORT} is where the player's saves live: choose another port`);
    process.exitCode = 1;
    return;
  }
  const server = await startServer();
  const browser = await chromium.launch({
    channel: process.env.CHROME_PATH ? undefined : 'chrome',
    executablePath: process.env.CHROME_PATH || undefined,
    headless: true,
    // a machine without a graphics card (GitHub's) draws WebGL in software, which Chrome only allows when asked
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    if (server) await warmUp(browser);
    await playStory(browser, 0, DRAW_EVERY);
    await playStory(browser, 1, 0);
    await checkDuels(browser);
    await checkStealth(browser);
  } finally {
    await browser.close();
    if (server) await server.close();
  }
  console.log(
    `\n${failures.length ? failures.length + ' failed' : 'All passed'} in ${seconds(since)}`,
  );
  process.exitCode = failures.length ? 1 : 0;
}

await main();
