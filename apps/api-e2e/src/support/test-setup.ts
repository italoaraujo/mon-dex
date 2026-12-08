const DEFAULT_E2E_DB_URL =
  'postgresql://mondex:mondex_dev_password@localhost:5432/mondex_e2e?schema=public';

module.exports = async function testSetup(): Promise<void> {
  process.env['DATABASE_URL'] =
    process.env['E2E_DATABASE_URL'] ?? DEFAULT_E2E_DB_URL;
};
