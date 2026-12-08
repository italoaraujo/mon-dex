module.exports = async function globalTeardown(): Promise<void> {
  const message = (globalThis as Record<string, unknown>)[
    '__TEARDOWN_MESSAGE__'
  ];
  if (typeof message === 'string') {
    console.log(message);
  }
};
