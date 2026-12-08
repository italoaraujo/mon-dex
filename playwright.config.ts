for (const key of ['HTTP_PROXY', 'http_proxy', 'HTTPS_PROXY', 'https_proxy']) {
  delete process.env[key];
}
process.env['NO_PROXY'] = '127.0.0.1,localhost';
process.env['no_proxy'] = '127.0.0.1,localhost';

// eslint-disable-next-line @typescript-eslint/no-require-imports
module.exports = require('./apps/web-e2e/playwright.config').default;
