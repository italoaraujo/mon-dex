const { transformSync } = require('@swc/core');

module.exports = {
  process(sourceText, sourcePath) {
    const result = transformSync(sourceText, {
      filename: sourcePath,
      jsc: {
        parser: { syntax: 'ecmascript' },
        target: 'es2022',
      },
      module: { type: 'commonjs' },
    });
    return { code: result.code, map: result.map };
  },
};
