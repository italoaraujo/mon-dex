import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const WORKSPACE_ROOT = path.resolve(__dirname, '../../../..');
const SCRIPT_PATH = path.join(
  WORKSPACE_ROOT,
  'tools/scripts/verify-boundaries.mjs',
);

function createValidFixtureRoot(): string {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mondex-boundary-'));
  fs.copyFileSync(
    path.join(WORKSPACE_ROOT, 'eslint.config.mjs'),
    path.join(tmpDir, 'eslint.config.mjs'),
  );
  fs.mkdirSync(path.join(tmpDir, 'prisma'), { recursive: true });
  fs.copyFileSync(
    path.join(WORKSPACE_ROOT, 'prisma/schema.prisma'),
    path.join(tmpDir, 'prisma/schema.prisma'),
  );
  for (const rel of [
    'libs/shared/src',
    'libs/shared-infra/src',
    'libs/catalog/src',
    'libs/trainer/src',
    'libs/identity/src',
    'apps/web/src',
  ]) {
    fs.mkdirSync(path.join(tmpDir, rel), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, rel, 'index.ts'), 'export const ok = true;\n');
  }
  return tmpDir;
}

function runVerifierExpectFail(rootDir: string): string {
  try {
    execFileSync(process.execPath, [SCRIPT_PATH, '--root', rootDir], {
      encoding: 'utf8',
      stdio: 'pipe',
    });
    throw new Error('Expected verify-boundaries.mjs to fail, but it exited 0');
  } catch (error) {
    const err = error as { status?: number; stderr?: string; stdout?: string };
    if (err.status === undefined || err.status === 0) {
      throw error;
    }
    return `${err.stderr ?? ''}${err.stdout ?? ''}`;
  }
}

describe('verify-boundaries.mjs', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('passes cleanly on the MonDex workspace', () => {
    const out = execFileSync(
      process.execPath,
      [SCRIPT_PATH, '--root', WORKSPACE_ROOT],
      { encoding: 'utf8' },
    );
    expect(out).toContain('verify-boundaries: OK');
  });

  it('fails when trainer module imports directly from catalog', () => {
    const dir = createValidFixtureRoot();
    tempDirs.push(dir);

    fs.writeFileSync(
      path.join(dir, 'libs/trainer/src/leak.ts'),
      "import { CatalogModule } from '@mon-dex/catalog';\nexport const leak = CatalogModule;\n",
    );

    const output = runVerifierExpectFail(dir);
    expect(output).toContain('FORBIDDEN_IMPORT');
    expect(output).toContain('@mon-dex/catalog');
  });

  it('fails when frontend web imports Prisma client', () => {
    const dir = createValidFixtureRoot();
    tempDirs.push(dir);

    fs.writeFileSync(
      path.join(dir, 'apps/web/src/leak.ts'),
      "import { PrismaClient } from '@prisma/client';\nexport const client = PrismaClient;\n",
    );

    const output = runVerifierExpectFail(dir);
    expect(output).toContain('FORBIDDEN_IMPORT');
    expect(output).toContain('@prisma/client');
  });

  it('fails when Prisma schema defines a cross-schema relation or unprefixed model', () => {
    const dir = createValidFixtureRoot();
    tempDirs.push(dir);

    const schemaPath = path.join(dir, 'prisma/schema.prisma');
    const existing = fs.readFileSync(schemaPath, 'utf8');
    fs.writeFileSync(
      schemaPath,
      `${existing}\nmodel Team {\n  id String @id\n  pokemon CatalogPokemon @relation(fields: [id], references: [id])\n  @@schema("trainer")\n}\n`,
    );

    const output = runVerifierExpectFail(dir);
    expect(output).toContain('MODEL_PREFIX_MISMATCH');
    expect(output).toContain('CROSS_SCHEMA_FK');
  });
});
