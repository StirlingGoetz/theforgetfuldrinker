import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import { appRequire, cli, dependency, json, receiptPath, requester, requesters } from './lib/dependency-high-dec09-context.mjs';
import { Owner } from './lib/dependency-high-dec09-owner.mjs';

test('build 26 Router keeps routes and query semantics with one decoding pass', () => {
  const router = dependency(appRequire, 'expo-router');
  const { getStateFromPath } = router.require('./build/react-navigation/core/getStateFromPath.js');
  const query = dependency(router.require, 'query-string');
  const decode = query.require('decode-uri-component');
  assert.equal(typeof decode, 'function');
  assert.equal(decode('a%2Fb'), 'a/b');
  for (const [input, expected] of [
    ['juniper', 'juniper'], ['a%2Fb%3Fc+note', 'a/b?c note'], ['caf%C3%A9', 'café'],
    ['%ZZ%20note', '%ZZ note'], ['%2520%ZZ', '%20%ZZ'], ['%25%32%30%ZZ', '%20%ZZ'],
  ]) {
    const state = getStateFromPath('/settings?label=' + input + '&tag=one&tag=two');
    assert.equal(state.routes.length, 1);
    const [route] = state.routes;
    assert.equal(route.name, 'settings');
    assert.equal(route.params.label, expected);
    assert.deepEqual(route.params.tag, ['one', 'two']);
  }
});

test('build 26 installed Expo linking fork preserves route, escaped and repeated query values', () => {
  const router = dependency(appRequire, 'expo-router');
  const fork = router.require.resolve('./build/fork/getStateFromPath.js');
  // The native barrel initializes React Native. Resolve only its actual path
  // validator re-export so the installed fork and URL parser run in Node.
  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === '../react-navigation/native' && context.parentURL === pathToFileURL(fork).href) {
        return nextResolve('../react-navigation/core/validatePathConfig.js', context);
      }
      return nextResolve(specifier, context);
    },
  });
  const cached = router.require.cache[fork];
  try {
    const { getStateFromPath } = router.require(fork);
    const config = { screens: { 'entry/[id]': 'entry/:id' } };
    for (const [input, expected] of [
      ['juniper', 'juniper'], ['a%2Fb%3Fc+note', 'a/b?c note'], ['%ZZ%20note', '%ZZ note'],
      ['%2520%ZZ', '%20%ZZ'], ['caf%C3%A9', 'café'],
    ]) {
      const state = getStateFromPath('/entry/sample-1?label=' + input + '&tag=one&tag=two', config);
      assert.equal(state.routes.length, 1);
      const [route] = state.routes;
      assert.equal(route.name, 'entry/[id]');
      assert.equal(route.params.id, 'sample-1');
      assert.equal(route.params.label, expected);
      assert.deepEqual(route.params.tag, ['one', 'two']);
    }
  } finally {
    hooks.deregister();
    if (!cached) delete router.require.cache[fork];
  }
});

test('build 26 Expo CLI schemas accept ordinary commands and reject invalid parameters', () => {
  const expo = cli();
  const { PluginSchema, DevToolsPluginOutputSchema } = expo.require('./build/src/start/server/DevToolsPlugin.schema.js');
  const { createMCPDevToolsExtensionSchema } = expo.require('./build/src/start/server/createMCPDevToolsExtensionSchema.js');
  const plugin = {
    packageName: 'fictional', packageRoot: 'fixtures',
    cliExtensions: { description: 'Fixture', entryPoint: 'index.js', commands: [
      { name: 'list', title: 'List', environments: ['cli', 'mcp'],
        parameters: [{ name: 'size', type: 'number' }, { name: 'detail', type: 'confirm' }] },
    ] },
  };
  assert.equal(PluginSchema.safeParse({ ...plugin, packageName: '' }).success, false);
  const schema = createMCPDevToolsExtensionSchema(PluginSchema.parse(plugin));
  const valid = { command: 'list', size: 2, detail: true };
  assert.deepEqual(schema.parse(valid), valid);
  for (const invalid of [{ ...valid, command: 'other' }, { ...valid, size: '2' }, { ...valid, extra: true }]) {
    assert.equal(schema.safeParse(invalid).success, false);
  }
  const lines = [{ type: 'text', text: 'ready', level: 'info' }];
  assert.deepEqual(DevToolsPluginOutputSchema.parse(lines), lines);
  assert.equal(DevToolsPluginOutputSchema.safeParse([{ type: 'other' }]).success, false);
});

test('build 26 Metro minifier keeps reserved names, source maps and syntax errors', async () => {
  const metro = requester('metro-minify-terser', '0.84.4');
  const minify = metro.require(metro.directory);
  const options = { filename: 'fixture.js', code: 'function sample(kept) { return kept + 1; }',
    reserved: ['kept'], config: {}, map: { version: 3, sources: ['fixture.js'], names: [], mappings: 'AAAA' } };
  const result = await minify(options);
  assert.match(result.code, /sample\(kept\)/);
  assert.deepEqual(result.map.sources, ['fixture.js']);
  assert.ok(result.map.mappings.length > 0);
  await assert.rejects(minify({ ...options, code: 'function sample(' }), { name: 'SyntaxError', line: 1 });
});

test('build 26 glob callers enumerate, filter and instrument ordinary fixtures', async t => {
  const cwd = new Owner(t).scratch();
  for (const relative of ['keep.js', 'skip.js', 'notes.txt', 'nested/keep.js']) {
    fs.mkdirSync(path.dirname(path.join(cwd, relative)), { recursive: true });
    fs.writeFileSync(path.join(cwd, relative), 'const answer = 42;\n');
  }
  const { anyMatchAsync, everyMatchAsync } = cli().require('./build/src/utils/glob.js');
  assert.deepEqual((await everyMatchAsync('**/keep.js', { cwd })).sort(), ['keep.js', 'nested/keep.js']);
  assert.deepEqual(await anyMatchAsync('*.txt', { cwd }), ['notes.txt']);
  assert.deepEqual(await anyMatchAsync('*.ts', { cwd }), []);
  for (const name of ['alpha', 'beta']) fs.mkdirSync(path.join(cwd, 'projects', name), { recursive: true });
  const configs = requesters('jest-config', '29.7.0');
  assert.equal(configs.length, 2);
  for (const config of configs) {
    assert.deepEqual(config.require('glob').sync('*.txt', { cwd }), ['notes.txt']);
    const { normalize } = config.require(config.directory);
    const { options } = await normalize({ rootDir: cwd, projects: ['<rootDir>/projects/*'] }, {});
    assert.deepEqual(options.projects.sort(), ['alpha', 'beta'].map(name => path.join(cwd, 'projects', name)));
  }
  const plugin = requester('babel-plugin-istanbul', '6.1.1');
  const TestExclude = plugin.require('test-exclude');
  const filter = new TestExclude({ cwd, extension: ['.js'], exclude: ['skip.js'] });
  const expected = ['keep.js', 'nested/keep.js'];
  assert.deepEqual(filter.globSync().sort(), expected);
  assert.deepEqual((await filter.glob()).sort(), expected);
  assert.ok(filter.shouldInstrument(path.join(cwd, 'keep.js')));
  assert.equal(filter.shouldInstrument(path.join(cwd, 'skip.js')), false);
});

test('build 26 Babel Jest instruments TSX inside its project and excludes outside files', t => {
  const scratch = new Owner(t).scratch();
  const cwd = path.join(scratch, 'project');
  fs.mkdirSync(cwd);
  const babelJest = requester('babel-jest', '29.7.0');
  const plugin = dependency(babelJest.require, 'babel-plugin-istanbul');
  assert.equal(plugin.version, '6.1.1');
  assert.equal(dependency(plugin.require, 'test-exclude').version, '8.0.0');
  const transform = babelJest.require(babelJest.directory).createTransformer({
    configFile: false, babelrc: false,
    plugins: [
      [requester('@babel/plugin-transform-typescript', '7.29.7').directory, { isTSX: true }],
      [requester('@babel/plugin-transform-react-jsx', '7.29.7').directory, { runtime: 'classic' }],
    ],
  });
  const source = "const View = (label: string) => <span>{label}</span>; globalThis.value = View('Juniper').props.children;";
  for (const directory of [cwd, scratch]) {
    const file = path.join(directory, 'view.tsx');
    fs.writeFileSync(file, source);
    // babel-jest injects its installed Istanbul plugin with { cwd, exclude: [] }.
    const { code } = transform.process(source, file, { instrument: true, config: { cwd, rootDir: cwd } });
    const sandbox = { React: appRequire('react') };
    runInNewContext(code, sandbox, { filename: file, timeout: 1000 });
    assert.equal(sandbox.value, 'Juniper');
    if (directory === cwd) {
      assert.deepEqual(Object.keys(sandbox.__coverage__), [file]);
      const counters = Object.values(sandbox.__coverage__[file].s);
      assert.ok(counters.length > 0 && counters.every(n => n > 0));
    } else {
      assert.equal(sandbox.__coverage__, undefined);
    }
  }
});

test('build 26 Jest runtime suggests sibling files and reporter enforces glob thresholds', t => {
  const cwd = new Owner(t).scratch();
  const file = path.join(cwd, 'sample.js');
  fs.writeFileSync(file, 'const sample = 1;\n');
  const runtime = requester('jest-runtime', '29.7.0');
  const helpers = runtime.require('./build/helpers.js');
  assert.match(helpers.findSiblingsWithFileExtension(['js'], path.join(cwd, 'from.js'), './sample'), /sample\.js/);
  const reporters = requester('@jest/reporters', '29.7.0');
  const Reporter = reporters.require('./build/CoverageReporter.js').default;
  const { createCoverageMap } = reporters.require('istanbul-lib-coverage');
  const position = { start: { line: 1, column: 0 }, end: { line: 1, column: 16 } };
  const map = createCoverageMap({ [file]: {
    path: file, statementMap: { 0: position }, s: { 0: 0 }, fnMap: {}, f: {}, branchMap: {}, b: {},
  } });
  const reporter = new Reporter({ coverageThreshold: { [path.join(cwd, '*.js')]: { statements: 100 } } }, {});
  reporter.log = () => {};
  reporter._checkThreshold(map);
  assert.match(reporter.getLastError()?.message, /sample\.js.*threshold for statements.*not met/);
});

test('build 26 applies one Android constraints block and rejects unsupported or conflicting output', async () => {
  const plugin = appRequire('./with-android-dependency-constraints.js');
  const apply = async (contents, language = 'groovy') => {
    const config = plugin({ name: 'Fixture', slug: 'fixture' });
    const result = await config.mods.android.appBuildGradle({
      ...config, modRequest: {}, modResults: { contents, language },
    });
    return result.modResults.contents;
  };
  const original = 'dependencies { implementation("example:sample:1.0") }\n';
  const once = await apply(original);
  const coordinates = json(receiptPath).androidConstraints;
  assert.deepEqual(coordinates, { 'com.google.code.gson:gson': '2.11.0', 'commons-io:commons-io': '2.16.1' });
  const expected = original + `
// Project 015 Android dependency constraints
dependencies {
    constraints {
        implementation("com.google.code.gson:gson") {
            version { strictly("${coordinates['com.google.code.gson:gson']}") }
        }
        implementation("commons-io:commons-io") {
            version { strictly("${coordinates['commons-io:commons-io']}") }
        }
    }
}
`;
  const checkConstraints = output => assert.equal(output, expected, 'CONSTRAINTS-ONLY-DELTA');
  checkConstraints(once);
  assert.equal(await apply(once), once);
  const unwrapped = once.replace('    constraints {\n', '').replace('    }\n}\n', '}\n');
  assert.throws(() => checkConstraints(unwrapped), /CONSTRAINTS-ONLY-DELTA/);
  const direct = once.replace('    constraints {', '    implementation("extra:direct:1")\n    constraints {');
  assert.throws(() => checkConstraints(direct), /CONSTRAINTS-ONLY-DELTA/);
  await assert.rejects(apply(original, 'kotlin'), /require Groovy/);
  await assert.rejects(apply(once + once), /Conflicting/);
  await assert.rejects(apply(once.replace('2.11.0', '2.10.0')), /Conflicting/);
});
