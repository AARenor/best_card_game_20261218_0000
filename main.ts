// CINDERGLASS: the program that hands the game in. The game is this repository's game/ folder, plain
// static files (index.html and the ES modules under game/src/, no library, no network request). This
// program copies game/ and screenshots/ to /output and writes /output/dossier.json, the summary the
// judge reads, with the vendored make.fun library. Outside the grader, MAKEFUN_OUTPUT_DIR stands in
// for /output:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// It is deliberately short: every decision about what a dossier holds belongs to buildDossier, and
// this file only says where the bytes are and what the caps are.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: game/ at most 993 entries and 48 MiB, screenshots at most 4 and 256 KiB
// each, and the dossier text at 160 KiB. They are passed through so a local run refuses what the
// sealed scorer would refuse, before the entry is sent.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`CINDERGLASS handed in: ${join(out, 'dossier.json')}`);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`main.ts: no dossier.json written: ${error.message}`);
  process.exitCode = 1;
}
