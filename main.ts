// main.ts — hands in the Gobble Dash entry for turkey-run-game-01.
// Node 22, standard library only. It copies game/ and screenshots/ from
// beside this file into /output (or MAKEFUN_OUTPUT_DIR outside the grader)
// and writes /output/dossier.json with the kit's vendored library, so the
// judge reads exactly the files that were built and screenshotted.
// Run locally: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
// Screenshots travel in the repo as single-line base64 (*.jpg.b64) because
// the push path only accepts UTF-8 text; decode them back to JPGs here
// with stdlib Buffer only, before the dossier is built from /output.
const shotDir = join(here, 'screenshots');
if (existsSync(shotDir)) {
  for (const name of readdirSync(shotDir).sort()) {
    if (!name.endsWith('.jpg.b64')) continue;
    const jpg = name.slice(0, -'.b64'.length);
    const b64 = readFileSync(join(shotDir, name), 'utf8').trim();
    writeFileSync(join(out, 'screenshots', jpg), Buffer.from(b64, 'base64'));
  }
}

// Caps from the competition gate: the dossier text is capped at 160 KiB,
// at most 4 screenshots of 256 KiB each, game/ at most 993 files and
// 48 MiB, no path under game/ longer than 1000 bytes.
const dossierPath = join(out, 'dossier.json');
writeFileSync(
  dossierPath,
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
console.log(`wrote ${dossierPath} (${statSync(dossierPath).size} bytes)`);
