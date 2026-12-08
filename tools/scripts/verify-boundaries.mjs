#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']);

const SCHEMA_PREFIX_RULES = {
  catalog: 'Catalog',
  trainer: 'Trainer',
  identity: 'Identity',
};

const MODULE_IMPORT_RULES = [
  {
    name: 'libs/shared',
    relDir: path.join('libs', 'shared', 'src'),
    projectRootRel: path.join('libs', 'shared'),
    forbiddenExactOrPrefix: [
      '@mon-dex/',
      '@nestjs/',
      '@prisma/client',
      'better-auth',
    ],
  },
  {
    name: 'libs/shared-infra',
    relDir: path.join('libs', 'shared-infra', 'src'),
    projectRootRel: path.join('libs', 'shared-infra'),
    forbiddenExactOrPrefix: [
      '@mon-dex/catalog',
      '@mon-dex/trainer',
      '@mon-dex/identity',
    ],
  },
  {
    name: 'libs/catalog',
    relDir: path.join('libs', 'catalog', 'src'),
    projectRootRel: path.join('libs', 'catalog'),
    forbiddenExactOrPrefix: ['@mon-dex/trainer', '@mon-dex/identity'],
  },
  {
    name: 'libs/trainer',
    relDir: path.join('libs', 'trainer', 'src'),
    projectRootRel: path.join('libs', 'trainer'),
    forbiddenExactOrPrefix: ['@mon-dex/catalog', '@mon-dex/identity'],
  },
  {
    name: 'libs/identity',
    relDir: path.join('libs', 'identity', 'src'),
    projectRootRel: path.join('libs', 'identity'),
    forbiddenExactOrPrefix: ['@mon-dex/catalog', '@mon-dex/trainer'],
  },
  {
    name: 'apps/web',
    relDir: path.join('apps', 'web', 'src'),
    projectRootRel: path.join('apps', 'web'),
    forbiddenExactOrPrefix: [
      '@mon-dex/shared-infra',
      '@mon-dex/catalog',
      '@mon-dex/trainer',
      '@mon-dex/identity',
      '@nestjs/',
      '@prisma/client',
    ],
  },
];

function walkSourceFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkSourceFiles(full));
    } else if (SOURCE_EXTENSIONS.has(path.extname(entry.name))) {
      results.push(full);
    }
  }
  return results;
}

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

function extractSpecifiers(source) {
  const clean = stripComments(source);
  const specifiers = [];
  const importExportRe =
    /(?:^|\n)\s*(?:import|export)\s+(?:type\s+)?(?:[^'"`;]+\s+from\s+)?['"]([^'"]+)['"]/g;
  const requireRe = /\brequire\(\s*['"]([^'"]+)['"]\s*\)/g;
  const dynamicImportRe = /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g;

  for (const re of [importExportRe, requireRe, dynamicImportRe]) {
    let match;
    while ((match = re.exec(clean)) !== null) {
      if (match[1]) specifiers.push(match[1]);
    }
  }
  return specifiers;
}

function isForbiddenPackage(specifier, forbiddenPatterns) {
  return forbiddenPatterns.some((pattern) =>
    pattern.endsWith('/')
      ? specifier.startsWith(pattern)
      : specifier === pattern || specifier.startsWith(`${pattern}/`),
  );
}

function checkEslintBoundaries(rootDir, violations) {
  const eslintPath = path.join(rootDir, 'eslint.config.mjs');
  if (!fs.existsSync(eslintPath)) {
    violations.push({
      code: 'MISSING_ESLINT_CONFIG',
      file: 'eslint.config.mjs',
      message: 'Root eslint.config.mjs is missing',
    });
    return;
  }

  const content = fs.readFileSync(eslintPath, 'utf8');
  if (!content.includes('@nx/enforce-module-boundaries')) {
    violations.push({
      code: 'MISSING_BOUNDARY_RULE',
      file: 'eslint.config.mjs',
      message: '@nx/enforce-module-boundaries rule is not configured',
    });
    return;
  }

  const requiredScopes = [
    'scope:shared',
    'scope:shared-infra',
    'scope:catalog',
    'scope:trainer',
    'scope:identity',
    'scope:web',
    'scope:api',
  ];
  for (const scope of requiredScopes) {
    if (!content.includes(`'${scope}'`) && !content.includes(`"${scope}"`)) {
      violations.push({
        code: 'MISSING_SCOPE_CONSTRAINT',
        file: 'eslint.config.mjs',
        message: `Missing depConstraints entry for ${scope}`,
      });
    }
  }
}

function checkModuleImports(rootDir, violations) {
  for (const rule of MODULE_IMPORT_RULES) {
    const srcRoot = path.join(rootDir, rule.relDir);
    const projectRoot = path.resolve(rootDir, rule.projectRootRel);
    const files = walkSourceFiles(srcRoot);

    for (const filePath of files) {
      const content = fs.readFileSync(filePath, 'utf8');
      const specifiers = extractSpecifiers(content);
      const relFile = path.relative(rootDir, filePath);

      for (const spec of specifiers) {
        if (isForbiddenPackage(spec, rule.forbiddenExactOrPrefix)) {
          violations.push({
            code: 'FORBIDDEN_IMPORT',
            file: relFile,
            message: `${rule.name} must not import "${spec}"`,
          });
          continue;
        }

        if (spec.startsWith('.')) {
          const resolved = path.resolve(path.dirname(filePath), spec);
          const relFromProject = path.relative(projectRoot, resolved);
          if (
            relFromProject.startsWith('..') ||
            path.isAbsolute(relFromProject)
          ) {
            violations.push({
              code: 'FORBIDDEN_RELATIVE_ESCAPE',
              file: relFile,
              message: `${rule.name} relative import "${spec}" escapes module root`,
            });
          }
        }
      }
    }
  }
}

function parsePrismaModels(schemaContent) {
  const models = [];
  const modelHeaderRe = /\bmodel\s+([A-Za-z_][A-Za-z0-9_]*)\s*\{/g;
  let match;

  while ((match = modelHeaderRe.exec(schemaContent)) !== null) {
    const name = match[1];
    let idx = modelHeaderRe.lastIndex;
    let depth = 1;
    while (idx < schemaContent.length && depth > 0) {
      const ch = schemaContent[idx];
      if (ch === '{') depth += 1;
      else if (ch === '}') depth -= 1;
      idx += 1;
    }
    const body = schemaContent.slice(modelHeaderRe.lastIndex, idx - 1);
    const schemaMatch = body.match(/@@schema\(\s*["']([^"']+)["']\s*\)/);
    models.push({
      name,
      schema: schemaMatch ? schemaMatch[1] : null,
      body,
    });
  }

  return models;
}

function checkPrismaIsolation(rootDir, violations) {
  const schemaPath = path.join(rootDir, 'prisma', 'schema.prisma');
  if (!fs.existsSync(schemaPath)) {
    violations.push({
      code: 'MISSING_PRISMA_SCHEMA',
      file: 'prisma/schema.prisma',
      message: 'prisma/schema.prisma does not exist',
    });
    return;
  }

  const content = fs.readFileSync(schemaPath, 'utf8');
  const models = parsePrismaModels(content);
  const schemaByModel = new Map(models.map((m) => [m.name, m.schema]));

  for (const model of models) {
    if (!model.schema || !(model.schema in SCHEMA_PREFIX_RULES)) {
      violations.push({
        code: 'INVALID_MODEL_SCHEMA',
        file: 'prisma/schema.prisma',
        message: `Model ${model.name} is missing a valid @@schema("catalog" | "trainer" | "identity")`,
      });
      continue;
    }

    const expectedPrefix = SCHEMA_PREFIX_RULES[model.schema];
    if (!model.name.startsWith(expectedPrefix)) {
      violations.push({
        code: 'MODEL_PREFIX_MISMATCH',
        file: 'prisma/schema.prisma',
        message: `Model ${model.name} in schema "${model.schema}" must start with "${expectedPrefix}"`,
      });
    }

    for (const rawLine of model.body.split('\n')) {
      const line = rawLine.trim();
      if (!line || line.startsWith('//') || line.startsWith('@@')) continue;

      const fieldMatch = line.match(
        /^[A-Za-z_][A-Za-z0-9_]*\s+([A-Za-z_][A-Za-z0-9_]*)(\[\]|\?)?(?:\s|$)/,
      );
      if (!fieldMatch) continue;

      const targetType = fieldMatch[1];
      if (!schemaByModel.has(targetType)) continue;

      const targetSchema = schemaByModel.get(targetType);
      if (targetSchema !== model.schema) {
        violations.push({
          code: 'CROSS_SCHEMA_FK',
          file: 'prisma/schema.prisma',
          message: `Model ${model.name} (${model.schema}) cannot relate to ${targetType} (${targetSchema})`,
        });
      }
    }
  }
}

export function verifyBoundaries(rootDir) {
  const resolvedRoot = path.resolve(rootDir);
  const violations = [];

  checkEslintBoundaries(resolvedRoot, violations);
  checkModuleImports(resolvedRoot, violations);
  checkPrismaIsolation(resolvedRoot, violations);

  return {
    ok: violations.length === 0,
    rootDir: resolvedRoot,
    violations,
  };
}

function parseRootArg(argv) {
  const idx = argv.indexOf('--root');
  if (idx >= 0 && argv[idx + 1]) {
    return argv[idx + 1];
  }
  return process.cwd();
}

const isEntrypoint =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isEntrypoint) {
  const rootDir = parseRootArg(process.argv.slice(2));
  const result = verifyBoundaries(rootDir);

  if (!result.ok) {
    for (const v of result.violations) {
      console.error(`[${v.code}] ${v.file}: ${v.message}`);
    }
    process.exit(1);
  }

  console.log('verify-boundaries: OK (ESLint rules, module imports, and Prisma schema isolation passed)');
}
