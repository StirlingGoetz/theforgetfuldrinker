import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { appRequire, validationRequire, requester, dependency, root, read } from './lib/dependency-high-dec09-context.mjs';
import { Owner } from './lib/dependency-high-dec09-owner.mjs';

test('A05 AC4 minimatch 11 caller preserves ordinary named brace expansion and nobrace', () => {
  const caller = requester('minimatch', '11.0.10');
  const { expand: braces } = caller.require('brace-expansion');
  const { minimatch: match } = caller.require(caller.directory);
  assert.equal(typeof braces, 'function');
  assert.deepEqual(braces('juniper-{one,two}'), ['juniper-one', 'juniper-two']);
  assert.deepEqual(braces('note-{1..3}'), ['note-1', 'note-2', 'note-3']);
  assert.deepEqual(braces('note-\\{one\\,two\\}'), ['note-{one,two}']);
  assert.equal(match('juniper-one', 'juniper-{one,two}'), true);
  assert.equal(match('juniper-one', 'juniper-{one,two}', { nobrace: true }), false);
  assert.equal(match('juniper-{one,two}', 'juniper-{one,two}', { nobrace: true }), true);
});

test('A05 AC4 glob 14 consumes named Minimatch/set/globParts and ordinary traversal options', t => {
  const owner = new Owner(t);
  const directory = owner.scratch();
  for (const name of ['src/one.js', 'src/two.TS', 'src/.hidden.ts', 'ignored/three.js', '{one,two}.txt']) {
    fs.mkdirSync(path.dirname(path.join(directory, name)), { recursive: true });
    fs.writeFileSync(path.join(directory, name), 'ordinary fictional fixture\n');
  }
  const caller = requester('glob', '14.0.6');
  const { Minimatch } = caller.require('minimatch');
  const pattern = new Minimatch('src/*.{js,ts}', { nocase: true, dot: true });
  assert.ok(pattern.set.length > 0, 'MINIMATCH-SET-EMPTY');
  assert.equal(pattern.set.length, pattern.globParts.length);
  for (let i = 0; i < pattern.set.length; i++) assert.equal(pattern.set[i].length, pattern.globParts[i].length);
  assert.equal(pattern.match('src/one.js'), true);
  assert.equal(pattern.match('src/two.TS'), true);
  const { globSync } = caller.require(caller.directory);
  assert.deepEqual(globSync('**/*.{js,ts}', { cwd: directory, dot: true, nocase: true,
    ignore: 'ignored/**' }).sort(), ['src/.hidden.ts', 'src/one.js', 'src/two.TS']);
  assert.deepEqual(globSync('src/*.ts', { cwd: directory, nocase: true }), ['src/two.TS']);
  assert.deepEqual(globSync('{one,two}.txt', { cwd: directory, nobrace: true }), ['{one,two}.txt']);
  assert.equal(requester('minimatch', '11.0.10').require(requester('minimatch', '11.0.10').directory)
    .minimatch('src/one.js', 'src/*.js'), true);
});

test('A06 AC4 synchronous maps and actual PostCSS composition preserve ordinary source positions', () => {
  const caller = requester('postcss', '8.5.26');
  const { SourceMapGenerator, SourceMapConsumer } = caller.require('source-map-js');
  const map = new SourceMapGenerator({ file: 'generated.css' });
  map.addMapping({ generated: { line: 1, column: 0 }, original: { line: 2, column: 4 }, source: 'juniper.css' });
  map.setSourceContent('juniper.css', '\na { color: red }');
  const consumer = new SourceMapConsumer(map.toJSON());
  assert.deepEqual(consumer.originalPositionFor({ line: 1, column: 0 }),
    { source: 'juniper.css', line: 2, column: 4, name: null });
  assert.equal(consumer.sourceContentFor('juniper.css'), '\na { color: red }');
  const postcss = caller.require(caller.directory);
  const css = 'a { color: red }';
  const first = postcss([]).process(css, { from: 'juniper.css', to: 'intermediate.css',
    map: { inline: false, annotation: false } });
  const second = postcss([{ postcssPlugin: 'ordinary-property', Declaration(declaration) {
    if (declaration.prop === 'color') declaration.prop = 'background';
  } }]).process(first.css, { from: 'intermediate.css', to: 'final.css',
    map: { prev: first.map.toJSON(), inline: false, annotation: false } });
  assert.equal(second.css, 'a { background: red }');
  const composed = new SourceMapConsumer(second.map.toJSON());
  const original = composed.originalPositionFor({ line: 1, column: 0 });
  assert.equal(original.source, 'juniper.css');
  assert.equal(original.line, 1);
  assert.equal(original.column, 0);
  assert.equal(composed.sourceContentFor('juniper.css'), css);
});

test('A07 AC5 both direct Zod consumers parse valid schemas and bundled taxonomy', async () => {
  for (const loader of [appRequire, validationRequire]) {
    const { z } = loader('zod');
    const schema = z.object({ name: z.string(), quantity: z.number().nullable(), tags: z.array(z.string()) }).strict();
    const value = { name: 'Juniper', quantity: 0, tags: ['Cocoa', 'flavor-retired-example'] };
    assert.deepEqual(schema.parse(value), value);
    assert.deepEqual(schema.parse({ ...value, quantity: null }).quantity, null);
  }
  const schemas = await import('../../packages/validation/src/index.ts');
  for (const [schema, file] of [['FlavorLexiconSchema', 'flavor-lexicon.json'],
    ['OriginOptionsSchema', 'origin-options.json'], ['DistilleriesSchema', 'distilleries.json']]) {
    const value = JSON.parse(read(`apps/mobile/src/assets/data/${file}`));
    assert.deepEqual(schemas[schema].parse(value), value, `BUNDLED-TAXONOMY:${schema}`);
  }
});

test('A07 AC5 actual serializer and restore preserve ordinary null, zero, custom and retired stored facts', async () => {
  const { serializeSnapshot } = await import('../../apps/mobile/src/services/backup/serializer.ts');
  const { validateSnapshotFile } = await import('../../apps/mobile/src/services/backup/restore-decisions.ts');
  const date = '2026-01-15T12:00:00.000Z';
  const entry = { id: 'fictional-juniper-1', type: 'scotch', distillery: 'Juniper Examples',
    expression: 'Ordinary Reserve', name_override: null, origin: 'retired-origin-example',
    flavor_tags: ['Cocoa', 'flavor-retired-example'], slider_sweet_dry: 0, slider_light_full: null,
    slider_smooth_punchy: 0.5, verdict: 'Liked', notes: 'Ordinary café notes', price_paid: null,
    logged_at: date, activity_at: date };
  const meta = { milestone_backup_suggestion_dismissed: '1' };
  const text = serializeSnapshot([entry], date, meta);
  const result = validateSnapshotFile(text);
  assert.equal(result.ok, true, 'ORDINARY-PRODUCER-RESTORE-REJECTED');
  assert.deepEqual(result.snapshot.entries, [entry]);
  assert.deepEqual(result.snapshot.recordMeta, meta);
  assert.equal(serializeSnapshot(result.snapshot.entries, result.snapshot.exportedAt, result.snapshot.recordMeta), text);
});

test('A07 AC5 both installed Zod declarations retain inferred scalar and taxonomy types', t => {
  const owner = new Owner(t);
  const directory = owner.scratch();
  const imports = [appRequire, validationRequire].map((loader, i) => {
    const location = path.join(dependency(loader, 'zod').directory, 'index.js');
    return `import { z as z${i} } from ${JSON.stringify(location)};\n` +
      `const schema${i} = z${i}.object({name:z${i}.string(), value:z${i}.number().nullable()});\n` +
      `type Value${i} = z${i}.infer<typeof schema${i}>;\n` +
      `const value${i}: Value${i} = {name:'Juniper',value:0};\n` +
      `const exact${i}: string = value${i}.name;\n` +
      `type IsAny${i}<T> = 0 extends (1 & T) ? true : false;\n` +
      `const inferred${i}: IsAny${i}<Value${i}> = false;\n`;
  }).join('');
  const file = path.join(directory, 'ordinary.mts');
  fs.writeFileSync(file, imports + `import { FlavorLexiconSchema } from ${JSON.stringify(path.join(root, 'packages/validation/src/index.ts'))};\n` +
    `type Lexicon = z0.infer<typeof FlavorLexiconSchema>;\n` +
    `const version: Lexicon['version'] = 1;\n` +
    `const numericVersion: number = FlavorLexiconSchema.parse({version,tags:[]}).version;\n`);
  // TypeScript 7 exports version metadata at its root; use its installed compiler entry.
  const compiler = path.join(dependency(appRequire, 'typescript').directory, 'bin/tsc');
  let output;
  try {
    output = execFileSync(process.execPath, [compiler, '--noEmit', '--strict', '--skipLibCheck',
      '--allowImportingTsExtensions', '--target', 'esnext', '--module', 'nodenext',
      '--moduleResolution', 'nodenext', file], { cwd: directory, encoding: 'utf8', timeout: 60000 });
  } catch (error) {
    // Keep the compiler's ordinary fixture diagnostics in the capped runner log.
    if (error.stdout) process.stderr.write(error.stdout);
    if (error.stderr) process.stderr.write(error.stderr);
    throw new Error(`TYPECHECK-EXECUTION-FAILED:${error.code ?? error.status}`, { cause: error });
  }
  assert.equal(output.trim(), '', 'ORDINARY-INFERENCE-DIAGNOSTICS');
});
