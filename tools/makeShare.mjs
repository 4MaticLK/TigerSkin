// Packs the output of `vite build --config vite.share.config.js` into dist-share/Tigers-Skin.zip:
// the single game file plus a short "How to play.txt". Uses PowerShell's Compress-Archive (Windows).
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const outputFolder = 'dist-share';
const packFolder = join(outputFolder, 'pack');
const zipPath = join(outputFolder, 'Tigers-Skin.zip');

const howToPlay = `Tiger's Skin

1. Double-click Tigers-Skin.html. It opens in your browser and needs no internet.
   Chrome, Edge and Firefox all work.
2. The game saves in the browser you opened it with, so use the same browser each time.
3. You can also play online at https://4maticlk.github.io/TigerSkin/
`;

rmSync(packFolder, { recursive: true, force: true });
rmSync(zipPath, { force: true });
mkdirSync(packFolder, { recursive: true });
copyFileSync(join(outputFolder, 'index.html'), join(packFolder, 'Tigers-Skin.html'));
writeFileSync(join(packFolder, 'How to play.txt'), howToPlay.replace(/\n/g, '\r\n'));
execFileSync('powershell', [
  '-NoProfile',
  '-Command',
  `Compress-Archive -Path '${packFolder}\\*' -DestinationPath '${zipPath}'`,
]);
rmSync(packFolder, { recursive: true, force: true });
console.log(`Wrote ${zipPath}`);
