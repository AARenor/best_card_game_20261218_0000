// A small screenshot runner (Node 22, standard library only, no install): it starts serve.ts on a free
// port, opens each entry of shots.json in headless Chrome at the stage's 1280x800, waits out the page's
// own frames, and writes the PNG it sees into out/shots/. The final screenshots/ files are made from
// those PNGs, so the pictures the judge sees are the game's own current render.
//
//   node tools/shoot.mjs            (all shots)
//   node tools/shoot.mjs 1 3        (just those, by their number in shots.json)
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
const only = process.argv.slice(2).map(Number).filter((n) => Number.isInteger(n));
const wanted = only.length === 0 ? shots : shots.filter((_, i) => only.includes(i + 1));

// A port of this run's own: another agent's server may already hold any fixed one, and a shot of the
// wrong game would pass for ours.
const port = 20000 + (process.pid % 20000);
const server = spawn(process.execPath, [join(root, 'serve.ts'), '--port', String(port)], { stdio: 'ignore' });
await new Promise((resolve) => setTimeout(resolve, 1200));

const chrome = ['google-chrome', 'chromium', 'chromium-browser', 'google-chrome-stable']
  .map((name) => `/usr/bin/${name}`)
  .find((path) => existsSync(path));
if (chrome === undefined) {
  console.error('no chrome found');
  server.kill();
  process.exit(1);
}

mkdirSync(join(root, 'out', 'shots'), { recursive: true });
let failed = 0;
for (const shot of wanted) {
  const target = join(root, 'out', 'shots', shot.name.replace(/\.(jpg|jpeg|png)$/i, '.png'));
  const url = `http://localhost:${port}/index.html${shot.query}`;
  const code = await new Promise((resolve) => {
    const child = spawn(chrome, [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-sandbox',
      '--force-device-scale-factor=1',
      '--window-size=1280,800',
      '--virtual-time-budget=6000',
      `--screenshot=${target}`,
      url,
    ], { stdio: 'ignore' });
    child.on('exit', (status) => resolve(status ?? 1));
  });
  if (code !== 0 || !existsSync(target)) {
    console.error(`shot ${shot.name} failed (${code})`);
    failed += 1;
  } else {
    console.log(`shot ${shot.name} -> ${target}`);
  }
}
server.kill();
process.exit(failed === 0 ? 0 : 1);
