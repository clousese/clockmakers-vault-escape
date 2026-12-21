// main.ts — make.fun program/v1 entry point.
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json describing them. Runs under `node /bot/main.ts` with
// cwd=/ and a read-only repo, so everything is located relative to
// this file, never the working directory.
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, chmodSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoDir: string = fileURLToPath(new URL('.', import.meta.url));
const outDir: string = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function clearDirectoryContents(dir: string): void {
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTreeWithModes(source: string, target: string): void {
  mkdirSync(target, { recursive: true });
  chmodSync(target, 0o755);
  for (const entry of readdirSync(source)) {
    const from = join(source, entry);
    const to = join(target, entry);
    if (statSync(from).isDirectory()) {
      copyTreeWithModes(from, to);
    } else {
      copyFileSync(from, to);
      chmodSync(to, 0o644);
    }
  }
}

function main(): void {
  if (!existsSync(outDir)) {
    mkdirSync(outDir, { recursive: true });
  }
  // /output is pre-created and root-owned in the grader: clear only its
  // contents, never delete, rename, recreate, or chmod the directory.
  clearDirectoryContents(outDir);
  copyTreeWithModes(join(repoDir, 'game'), join(outDir, 'game'));
  copyTreeWithModes(join(repoDir, 'screenshots'), join(outDir, 'screenshots'));
  try {
    const dossier: Uint8Array = buildDossier(outDir, caps);
    writeFileSync(join(outDir, 'dossier.json'), dossier);
    chmodSync(join(outDir, 'dossier.json'), 0o644);
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`dossier error: ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

main();
