import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
export const base = '7d189d7c0d1328e8cb7b8c4335af84032b701e60';
export const build26Base = 'cb663161a8aa6235f7458dab3abe4cfa4d94cd9b';
export const bmad7Base = 'c6c0c140e7cdab1f2a237be36f016608150e7698';
export const bmad7Receipt = 'security/dependency-change-bmad-20261229.json';
export const receiptPath = 'security/dependency-change-build26.json';
export const read = p => fs.readFileSync(path.join(root, p));
export const json = p => JSON.parse(read(p));
export const hash = bytes => createHash('sha256').update(bytes).digest('hex');
export function historical(p, commit = base) {
  try { return execFileSync('git', ['show', `${commit}:${p}`], { cwd: root, maxBuffer: 32 * 1024 * 1024 }); }
  catch (error) { throw new Error(`BASELINE-READ-FAILED:${p}:${error.code ?? error.status}`, { cause: error }); }
}
export const appRequire = createRequire(path.join(root, 'apps/mobile/package.json'));
export const validationRequire = createRequire(path.join(root, 'packages/validation/package.json'));
function packagePath(loader, name) {
  try { return loader.resolve(`${name}/package.json`); }
  catch {
    // Metadata-only packages can export subpaths without either a main or package.json.
    // Follow the requester's actual node_modules search paths, never stale store entries.
    for (const directory of loader.resolve.paths(name) ?? []) {
      const manifest = path.join(directory, name, 'package.json');
      if (fs.existsSync(manifest)) return manifest;
    }
    let directory = path.dirname(loader.resolve(name));
    while (directory !== path.dirname(directory)) {
      const manifest = path.join(directory, 'package.json');
      if (fs.existsSync(manifest) && JSON.parse(fs.readFileSync(manifest)).name === name) return manifest;
      directory = path.dirname(directory);
    }
    throw new Error(`REQUESTER-PACKAGE-MISSING:${name}`);
  }
}
export function dependency(loader, name) {
  const manifestPath = fs.realpathSync(packagePath(loader, name));
  return { ...JSON.parse(fs.readFileSync(manifestPath)), directory: path.dirname(manifestPath),
    require: createRequire(manifestPath), manifestPath };
}
let graph;
export function requesters(name, version) {
  if (!graph) {
    const discovered = new Map();
    const queue = ['package.json', 'apps/mobile/package.json', 'packages/validation/package.json']
      .map(p => ({ file: path.join(root, p), importer: true }));
    while (queue.length) {
      const { file, importer } = queue.shift();
      const actual = fs.realpathSync(file);
      if (discovered.has(actual)) continue;
      const manifest = JSON.parse(fs.readFileSync(actual));
      const loader = createRequire(actual);
      discovered.set(actual, { ...manifest, require: loader, manifestPath: actual, directory: path.dirname(actual) });
      const required = { ...manifest.dependencies, ...(importer ? manifest.devDependencies : {}) };
      const optional = { ...manifest.peerDependencies, ...manifest.optionalDependencies };
      for (const dep of new Set([...Object.keys(required), ...Object.keys(optional)])) {
        try { queue.push({ file: packagePath(loader, dep), importer: false }); }
        catch (error) { if (required[dep] && !optional[dep]) throw error; }
      }
    }
    graph = discovered;
  }
  const matches = [...graph.values()].filter(p => p.name === name && p.version === version);
  assert.ok(matches.length > 0, `ACTIVE-REQUESTER-MISSING:${name}@${version}`);
  return matches;
}
export const requester = (name, version) => requesters(name, version)[0];
export const cli = () => dependency(dependency(appRequire, 'expo').require, '@expo/cli');
export const yaml = () => requester('js-yaml', '4.3.2').require('./index.js');
export const loadYaml = p => yaml().load(read(p).toString());
export const replacements = [
  ['node-forge', '1.4.0', '1.4.4'], ['ws', '7.5.13', '7.5.14'], ['ws', '8.21.3', '8.23.0'],
  ['brace-expansion', '1.1.18', '1.1.21'], ['source-map-js', '1.2.1', '1.2.2'],
  ['minimatch', '11.0.5', '11.0.10'], ['zod', '4.6.5', '4.6.6'], ['compression', '1.8.1', '1.8.2'],
];
export const edges = [
  ['@expo/cli', '57.0.14', 'node-forge', '1.4.4'],
  ['@expo/code-signing-certificates', '0.0.6', 'node-forge', '1.4.4'],
  ['metro', '0.84.4', 'ws', '7.5.14'], ['react-native', '0.86.2', 'ws', '7.5.14'],
  ['@react-native/dev-middleware', '0.86.2', 'ws', '7.5.14'],
  ['react-devtools-core', '6.1.5', 'ws', '7.5.14'], ['@expo/cli', '57.0.14', 'ws', '8.23.0'],
  ['jsdom', '20.0.3', 'ws', '8.23.0'], ['@expo/ws-tunnel', '2.0.0', 'ws', '8.23.0'],
  ['minimatch', '3.1.5', 'brace-expansion', '1.1.21'],
  ['postcss', '8.5.26', 'source-map-js', '1.2.2'], ['@tailwindcss/node', '4.3.3', 'source-map-js', '1.2.2'],
  ['glob', '14.0.3', 'minimatch', '11.0.10'], ['@expo/cli', '57.0.14', 'compression', '1.8.2'],
];
// The tunnel consumes Expo's actual ws provider; preserve its upstream ^8.0.0 peer.
// Keep its installed-resolution edge above, without rewriting its peer declaration.
export const overrides = Object.fromEntries(edges.filter(([n]) => n !== '@expo/ws-tunnel')
  .map(([n, v, d, target]) => [`${n}@${v}>${d}`, target]));
