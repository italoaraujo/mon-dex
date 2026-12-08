import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

for (const key of ['HTTP_PROXY', 'http_proxy', 'HTTPS_PROXY', 'https_proxy']) {
  delete process.env[key];
}
process.env['NO_PROXY'] = '127.0.0.1,localhost';
process.env['no_proxy'] = '127.0.0.1,localhost';

import { defineConfig, devices } from '@playwright/test';
import { nxE2EPreset } from '@nx/playwright/preset';
import { workspaceRoot } from '@nx/devkit';

const webPort = Number(process.env['WEB_E2E_PORT'] || 4100);
const apiPort = Number(process.env['API_E2E_PORT'] || 4101);
const baseURL = process.env['BASE_URL'] || `http://127.0.0.1:${webPort}`;

const syslibsRoot = path.join(os.homedir(), '.cache', 'ms-playwright', 'syslibs');
const syslibDirs = [
  path.join(syslibsRoot, 'usr', 'lib', 'x86_64-linux-gnu'),
  path.join(syslibsRoot, 'lib', 'x86_64-linux-gnu'),
].filter((dir) => fs.existsSync(dir));

const mergedLdLibraryPath = [...syslibDirs, process.env['LD_LIBRARY_PATH'] || '']
  .filter((segment) => segment.length > 0)
  .join(':');

const browserLaunchEnv: Record<string, string> = {};
for (const [key, value] of Object.entries(process.env)) {
  if (
    typeof value === 'string' &&
    !['HTTP_PROXY', 'http_proxy', 'HTTPS_PROXY', 'https_proxy'].includes(key)
  ) {
    browserLaunchEnv[key] = value;
  }
}
browserLaunchEnv['NO_PROXY'] = '127.0.0.1,localhost';
browserLaunchEnv['no_proxy'] = '127.0.0.1,localhost';
if (mergedLdLibraryPath.length > 0) {
  browserLaunchEnv['LD_LIBRARY_PATH'] = mergedLdLibraryPath;
}

export default defineConfig({
  ...nxE2EPreset(__filename, {
    testDir: path.join(workspaceRoot, 'apps/web-e2e/src'),
  }),
  testDir: path.join(workspaceRoot, 'apps/web-e2e/src'),
  outputDir: path.join(workspaceRoot, 'dist/.playwright/apps/web-e2e/test-output'),
  reporter: [['list']],
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL,
    trace: 'on-first-retry',
    launchOptions: {
      args: ['--no-proxy-server'],
      env: browserLaunchEnv,
    },
  },
  webServer: [
    {
      command: 'node --env-file-if-exists=.env dist/apps/api/main.js',
      port: apiPort,
      reuseExistingServer: false,
      timeout: 120_000,
      cwd: workspaceRoot,
      env: {
        DATABASE_URL:
          process.env['DATABASE_URL'] ||
          'postgresql://mondex:mondex_dev_password@localhost:5432/mondex?schema=public',
        POKEAPI_BASE_URL: 'http://127.0.0.1:1/forbidden-runtime-pokeapi',
        API_PORT: String(apiPort),
        AUTH_SECURE_COOKIES: 'false',
        BETTER_AUTH_URL: `http://127.0.0.1:${apiPort}`,
        CORS_ORIGIN: baseURL,
        CORS_ORIGINS: `${baseURL},http://127.0.0.1:${apiPort}`,
        NO_PROXY: '127.0.0.1,localhost',
        no_proxy: '127.0.0.1,localhost',
      },
    },
    {
      command: `./node_modules/.bin/next start apps/web -H 127.0.0.1 -p ${webPort}`,
      port: webPort,
      reuseExistingServer: false,
      timeout: 120_000,
      cwd: workspaceRoot,
      env: {
        API_INTERNAL_URL: `http://127.0.0.1:${apiPort}`,
        NO_PROXY: '127.0.0.1,localhost',
        no_proxy: '127.0.0.1,localhost',
      },
    },
  ],
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
