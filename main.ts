// The program that hands the entry in (Node 22, standard library only): it copies game/ and
// screenshots/ from this directory to /output and writes /output/dossier.json, the summary the
// judge reads, with buildDossier from the kit's vendored library. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Counterproof is a card duel of ledgers: two cases of up to four cards, four inks with printed
// roles, and a pull that deals the lead between the cases as damage.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes; the others refuse an entry
// the scorer would refuse before it is sent.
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
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log(`wrote ${join(out, 'dossier.json')}`);
