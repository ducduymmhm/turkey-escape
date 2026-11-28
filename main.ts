// Not On The Menu! — hand-in program for make.fun's turkey-run-game-01 bounty.
// Node 22, standard library only. It copies the static game (game/) and the screenshots
// (screenshots/) next to this file into the output directory, then writes dossier.json with
// the kit's vendored library so the gate can rebuild and compare it byte for byte.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Both runs of the grader must write identical bytes: nothing here reads the clock or randomness.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The scorer's caps for this bounty: 4 screenshots of 256 KiB, 993 game entries, 48 MiB. */
const limits: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(root, name);
  mkdirSync(join(outDir, name), { recursive: true });
  if (existsSync(from)) cpSync(from, join(outDir, name), { recursive: true });
}

function handIn(): number {
  mkdirSync(outDir, { recursive: true });
  copyTree('game');
  copyTree('screenshots');
  const shots = readdirSync(join(outDir, 'screenshots')).filter((n) => !n.startsWith('.'));
  // The gate takes 3 or 4 images; say so here, where a local run can read it, before the grader does.
  if (shots.length < 3 || shots.length > 4) {
    console.error(`main.ts: screenshots/ holds ${shots.length} images (${shots.join(', ')}); the gate wants 3 or 4.`);
  }
  try {
    writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, limits));
    return 0;
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: dossier refused: ${err.message}`);
      return 1;
    }
    throw err;
  }
}

process.exitCode = handIn();
