import { execFileSync } from 'node:child_process';
import * as path from 'path';
import { PrismaClient } from '@prisma/client';

const DEFAULT_BASE_DB_URL =
  'postgresql://mondex:mondex_dev_password@localhost:5432/mondex?schema=public';
const DEFAULT_E2E_DB_URL =
  'postgresql://mondex:mondex_dev_password@localhost:5432/mondex_e2e?schema=public';

module.exports = async function globalSetup(): Promise<void> {
  console.log('\nSetting up isolated mondex_e2e database...\n');

  const workspaceRoot = path.resolve(__dirname, '../../../..');
  const adminUrl = process.env['DATABASE_URL'] || DEFAULT_BASE_DB_URL;
  const e2eUrl = process.env['E2E_DATABASE_URL'] || DEFAULT_E2E_DB_URL;

  const prisma = new PrismaClient({
    datasources: { db: { url: adminUrl } },
  });

  try {
    const existing = await prisma.$queryRawUnsafe<Array<{ found: number }>>(
      "SELECT 1 AS found FROM pg_database WHERE datname = 'mondex_e2e'",
    );
    if (existing.length === 0) {
      await prisma.$executeRawUnsafe('CREATE DATABASE "mondex_e2e"');
    }
  } finally {
    await prisma.$disconnect();
  }

  const prismaBin = path.join(workspaceRoot, 'node_modules', '.bin', 'prisma');
  execFileSync(prismaBin, ['migrate', 'deploy'], {
    cwd: workspaceRoot,
    env: {
      ...process.env,
      DATABASE_URL: e2eUrl,
    },
    stdio: 'inherit',
  });

  process.env['DATABASE_URL'] = e2eUrl;
  (globalThis as Record<string, unknown>)['__TEARDOWN_MESSAGE__'] =
    '\nTearing down...\n';
};
