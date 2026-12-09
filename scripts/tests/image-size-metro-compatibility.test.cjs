// Ordinary complete files only. Historical malformed-input tests are never imported.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { createRequire } = require("node:module");
const root = path.resolve(__dirname, "../..");
const store = fs.realpathSync(path.join(root, "node_modules/.pnpm"));
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const json = (name) => JSON.parse(fs.readFileSync(name, "utf8"));
const expected = {
 "upstreamCount": 118,
 "upstreamBytes": 95250,
 "upstreamDigest": "2ffbf735b56281dc42c3a92ea9075c9599e5ca1e7c64cc6c9ab8eb7668a4de88",
 // HOST official-source oracle: pristine base and independently verified package
 // have identical 395-row JSON after excluding the two patch targets and pnpm's
 // root node_modules shims. Receipt SHA256:
 // 43725bb4d75bdb742c36f8a5760c4d481ee7375dea55ddb97b3337bd7d23dcde
 "metroUnchangedDigest": "6480ac86276546792ebc58736cce6f9e6b1de56833425dc6015e0881904cc1bd",
 "metroUnchangedCount": 395,
 "metroPatched": {
  "src/Assets.js": "06349b136a2f78c9e62d5e8aef2428cb8c0bde9543fa46f8038cf40d9c306550",
  "src/Assets.js.flow": "2695ac9800aa8d5c5c1a068d1ca3f1abe1537b6f3ac81dc2735a18049e587ffb"
 },
 "metroOriginal": {
  "src/Assets.js": "5614658f2f2e892736637a084b0425d2317d4d975ca468cea48d9ff21b83b34d",
  "src/Assets.js.flow": "4cbcb9067e49f8432137ab046afbb0cfcb341d1a8adb93a97a4ef273db934141"
 },
 "integrity": "sha512-9BJAtVCBth+76NwqnEfWr3PiRnYhbquk6K/USuQ1GQajz5NgLzO7tNsnoNjHfO7LuftgkBf+CCH6j28hjMbIYQ=="
};
const encoded = {
 "png": "iVBORw0KGgoAAAANSUhEUgAAAAQAAAACCAIAAADwyuo0AAAACXBIWXMAAAABAAAAAQBPJcTWAAAAEElEQVR4nGP4y8AARwzIHABuygfpbgaHdgAAAABJRU5ErkJggg==",
 "jpg": "/9j/4AAQSkZJRgABAgAAAQABAAD//gAQTGF2YzU5LjM3LjEwMAD/2wBDAAgEBAQEBAUFBQUFBQYGBgYGBgYGBgYGBgYHBwcICAgHBwcGBgcHCAgICAkJCQgICAgJCQoKCgwMCwsODg4RERT/xABMAAEBAAAAAAAAAAAAAAAAAAAABgEBAQAAAAAAAAAAAAAAAAAABgcQAQAAAAAAAAAAAAAAAAAAAAARAQAAAAAAAAAAAAAAAAAAAAD/wAARCAACAAQDASIAAhEAAxEA/9oADAMBAAIRAxEAPwCLAFF/f//Z",
 "gif": "R0lGODlhBAACAPcfMQAAACQAAEgAAGwAAJAAALQAANgAAPwAAAAkACQkAEgkAGwkAJAkALQkANgkAPwkAABIACRIAEhIAGxIAJBIALRIANhIAPxIAABsACRsAEhsAGxsAJBsALRsANhsAPxsAACQACSQAEiQAGyQAJCQALSQANiQAPyQAAC0ACS0AEi0AGy0AJC0ALS0ANi0APy0AADYACTYAEjYAGzYAJDYALTYANjYAPzYAAD8ACT8AEj8AGz8AJD8ALT8ANj8APz8AAAAVSQAVUgAVWwAVZAAVbQAVdgAVfwAVQAkVSQkVUgkVWwkVZAkVbQkVdgkVfwkVQBIVSRIVUhIVWxIVZBIVbRIVdhIVfxIVQBsVSRsVUhsVWxsVZBsVbRsVdhsVfxsVQCQVSSQVUiQVWyQVZCQVbSQVdiQVfyQVQC0VSS0VUi0VWy0VZC0VbS0Vdi0Vfy0VQDYVSTYVUjYVWzYVZDYVbTYVdjYVfzYVQD8VST8VUj8VWz8VZD8VbT8Vdj8Vfz8VQAAqiQAqkgAqmwAqpAAqrQAqtgAqvwAqgAkqiQkqkgkqmwkqpAkqrQkqtgkqvwkqgBIqiRIqkhIqmxIqpBIqrRIqthIqvxIqgBsqiRsqkhsqmxsqpBsqrRsqthsqvxsqgCQqiSQqkiQqmyQqpCQqrSQqtiQqvyQqgC0qiS0qki0qmy0qpC0qrS0qti0qvy0qgDYqiTYqkjYqmzYqpDYqrTYqtjYqvzYqgD8qiT8qkj8qmz8qpD8qrT8qtj8qvz8qgAA/yQA/0gA/2wA/5AA/7QA/9gA//wA/wAk/yQk/0gk/2wk/5Ak/7Qk/9gk//wk/wBI/yRI/0hI/2xI/5BI/7RI/9hI//xI/wBs/yRs/0hs/2xs/5Bs/7Rs/9hs//xs/wCQ/ySQ/0iQ/2yQ/5CQ/7SQ/9iQ//yQ/wC0/yS0/0i0/2y0/5C0/7S0/9i0//y0/wDY/yTY/0jY/2zY/5DY/7TY/9jY//zY/wD8/yT8/0j8/2z8/5D8/7T8/9j8//z8/yH/C05FVFNDQVBFMi4wAwEAAAAh+QQEAAAfACwAAAAABAACAAAIBwAPCBwoMCAAOw==",
 "bmp": "Qk1OAAAAAAAAADYAAAAoAAAABAAAAAIAAAABABgAAAAAABgAAAAAAAAAAAAAAAAAAAAAAAAAAAD9AAD9AAD9AAD9AAD9AAD9AAD9AAD9",
 "webp": "UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoEAAIAAgA0JaACdLoB+AADsAD+8Oj3/yC5YXXI1/8gP+QH/ID/+PIAAAA="
};
const fixtures = Object.entries(encoded).map(([type, data]) => ({
 type, bytes: Buffer.from(data, "base64"), width: 4, height: 2,
}));
fixtures.push({type: "svg", bytes: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="4" height="2"><rect width="4" height="2" fill="red"/></svg>'), width: 4, height: 2});
function candidate(file) {
 const real = fs.realpathSync(file);
 assert.ok(real.startsWith(store + path.sep), "resolution must stay inside candidate store");
 return real;
}
const appRequire = createRequire(path.join(root, "apps/mobile/package.json"));
const expoRequire = createRequire(candidate(appRequire.resolve("expo/package.json")));
const configRequire = createRequire(candidate(expoRequire.resolve("@expo/metro-config")));
const metroPackage = candidate(configRequire.resolve("metro/package.json"));
const metroRoot = path.dirname(metroPackage);
const metroRequire = createRequire(metroPackage);
function imagePackage(requester) {
 // 2.0.3 intentionally does not export its package.json subpath.
 let directory = path.dirname(candidate(requester.resolve("image-size")));
 while (!fs.existsSync(path.join(directory, "package.json")) ||
  json(path.join(directory, "package.json")).name !== "image-size") {
  directory = path.dirname(directory);
  assert.ok(directory.startsWith(store + path.sep), "image-size package boundary");
 }
 return candidate(path.join(directory, "package.json"));
}
const imageRoot = path.dirname(imagePackage(metroRequire));
// Load the installed export, rather than copying or evaluating the implementation.
const assets = configRequire("metro/private/Assets");
const yamlEntry = fs.readdirSync(store).filter((name) => name === "yaml@2.9.0");
assert.equal(yamlEntry.length, 1, "candidate YAML reader prerequisite");
const YAML = require(path.join(store, yamlEntry[0], "node_modules/yaml"));
const lock = YAML.parse(fs.readFileSync(path.join(root, "pnpm-lock.yaml"), "utf8"));
const policy = YAML.parse(fs.readFileSync(path.join(root, "pnpm-workspace.yaml"), "utf8"));
function tree(directory, excluded = []) {
 const rows = [];
 function walk(base) {
  for (const entry of fs.readdirSync(base, {withFileTypes: true})) {
   const file = path.join(base, entry.name);
   const relative = path.relative(directory, file).split(path.sep).join("/");
   if (excluded.includes(relative)) continue;
   if (entry.isDirectory()) walk(file);
   else {
    assert.ok(entry.isFile(), `unexpected source entry ${relative}`);
    const bytes = fs.readFileSync(file);
    rows.push({path: relative, bytes: bytes.length, sha256: hash(bytes)});
   }
  }
 }
 walk(directory);
 rows.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
 return rows;
}

test("AC-1 Metro's actual requester and complete lock graph resolve fixed image-size 2.0.3", () => {
 assert.equal(json(path.join(imageRoot, "package.json")).version, "2.0.3");
 assert.equal(json(metroPackage).version, "0.84.4");
 assert.equal(policy.overrides["metro@0.84.4>image-size"], "2.0.3");
 assert.equal(lock.overrides["metro@0.84.4>image-size"], "2.0.3");
 const edges = Object.entries(lock.snapshots).flatMap(([name, value]) =>
  ["dependencies", "optionalDependencies"].flatMap((section) =>
   value[section]?.["image-size"] ? [{name, version: value[section]["image-size"]}] : []));
 assert.ok(edges.length > 0, "positive requester coverage");
 for (const edge of edges) {
  assert.match(edge.name, /^metro@0\.84\.4(?:\(|$)/);
  assert.equal(edge.version, "2.0.3");
 }
 assert.deepEqual(Object.keys(lock.packages).filter((key) => key.startsWith("image-size@")), ["image-size@2.0.3"]);
 assert.deepEqual(Object.keys(lock.snapshots).filter((key) => key.startsWith("image-size@")), ["image-size@2.0.3"]);
 // pnpm retains orphan cache directories after partial/frozen installs. Count only
 // current lock-bound Metro instances; stale cache presence is not an active edge.
 const installed = fs.readdirSync(store).filter((name) => name.startsWith("metro@") && name.includes("patch_hash=" + lock.patchedDependencies["metro@0.84.4"]));
 assert.equal(installed.length, edges.length, "cover every installed Metro requester");
 for (const entry of installed) {
  const requester = candidate(path.join(store, entry, "node_modules/metro/package.json"));
  assert.equal(json(requester).version, "0.84.4");
  const actual = imagePackage(createRequire(requester));
  assert.equal(path.dirname(actual), imageRoot);
 }
 assert.ok(!Object.keys(policy.patchedDependencies || {}).some((key) => key.startsWith("image-size@")), "fixed upstream parser must not retain a local parser patch");
});

test("AC-2 fixed parser has official integrity and unchanged complete upstream source", () => {
 const rows = tree(imageRoot);
 assert.equal(hash(JSON.stringify(rows)), expected.upstreamDigest);
 assert.equal(rows.length, expected.upstreamCount);
 assert.equal(rows.reduce((sum, row) => sum + row.bytes, 0), expected.upstreamBytes);
 assert.equal(lock.packages["image-size@2.0.3"].resolution.integrity, expected.integrity);
});

test("AC-3 seven-day release hold and empty exclusions remain unchanged", () => {
 assert.equal(policy.minimumReleaseAge, 10080);
 assert.deepEqual(policy.minimumReleaseAgeExclude, []);
});

test("AC-4 explicit requester patch changes both Assets sources and no other Metro file", () => {
 const patchPath = policy.patchedDependencies?.["metro@0.84.4"];
 assert.equal(typeof patchPath, "string", "register the intentional Metro requester patch");
 const patch = fs.readFileSync(path.join(root, patchPath), "utf8");
 const targets = [...patch.matchAll(/^\+\+\+ b\/(.+)$/gm)].map((match) => match[1]).sort();
 assert.deepEqual(targets, Object.keys(expected.metroOriginal).sort());
 assert.equal(lock.patchedDependencies["metro@0.84.4"], hash(patch));
 for (const [name, original] of Object.entries(expected.metroOriginal)) {
  const actual = hash(fs.readFileSync(path.join(metroRoot, name)));
  assert.notEqual(actual, original, `${name} must carry the caller repair`);
  assert.equal(actual, expected.metroPatched[name], `${name} must match the official base plus actual patch`);
 }
 // Only pnpm's generated package-root shims are outside shipped content.
 const unchanged = tree(metroRoot, [...targets, "node_modules"]);
 assert.equal(unchanged.length, expected.metroUnchangedCount);
 assert.equal(hash(JSON.stringify(unchanged)), expected.metroUnchangedDigest);
});

for (const fixture of fixtures) {
 test(`AC-5 real Metro getAssetSize accepts complete ${fixture.type} bytes`, () => {
  assert.deepEqual(assets.getAssetSize(fixture.type, fixture.bytes, `normal.${fixture.type}`),
   {width: fixture.width, height: fixture.height});
 });
 for (const zipPath of [false, true]) {
  test(`AC-6 real Metro getAssetData accepts complete ${fixture.type} ${zipPath ? ".zip/ byte branch" : "ordinary filesystem path"}`, async () => {
   const owner = process.env.IMAGE_SIZE_METRO_TMP;
   assert.ok(owner, "run through test-image-size-metro.sh for all-exit cleanup");
   const directory = fs.mkdtempSync(path.join(owner, "asset-"));
   const folder = zipPath ? path.join(directory, "bundle.zip") : directory;
   fs.mkdirSync(folder, {recursive: true});
   const file = path.join(folder, `normal.${fixture.type}`);
   fs.writeFileSync(file, fixture.bytes);
   const data = await assets.getAssetData(file, `assets/normal.${fixture.type}`, [], null, "/assets");
   assert.equal(data.width, fixture.width);
   assert.equal(data.height, fixture.height);
   assert.equal(data.type, fixture.type);
   assert.equal(data.name, "normal");
   assert.deepEqual(data.files, [file]);
   assert.deepEqual(data.scales, [1]);
   assert.equal(data.hash, createHash("md5").update(fixture.bytes).digest("hex"));
   assert.equal(data.__packager_asset, true);
  });
 }
}

for (const zipPath of [false, true]) {
 test(`AC-7 ordinary nonimage ${zipPath ? ".zip/" : "filesystem"} asset adds no dimension read`, async () => {
  const owner = process.env.IMAGE_SIZE_METRO_TMP;
  assert.ok(owner, "owned wrapper scratch required");
  const directory = fs.mkdtempSync(path.join(owner, "nonimage-"));
  const folder = zipPath ? path.join(directory, "bundle.zip") : directory;
  fs.mkdirSync(folder, {recursive: true});
  const file = path.join(folder, "ordinary.txt");
  const bytes = Buffer.from("Ordinary complete text asset.\n");
  fs.writeFileSync(file, bytes);
  const originalSync = fs.readFileSync;
  const originalAsync = fs.promises.readFile;
  let dimensionReads = 0;
  let hashReads = 0;
  fs.readFileSync = function(name, ...args) {
   if (name === file) dimensionReads++;
   return Reflect.apply(originalSync, this, [name, ...args]);
  };
  fs.promises.readFile = function(name, ...args) {
   if (name === file) hashReads++;
   return Reflect.apply(originalAsync, this, [name, ...args]);
  };
  let data;
  try {
   data = await assets.getAssetData(file, "assets/ordinary.txt", [], null, "/assets");
  } finally {
   fs.readFileSync = originalSync;
   fs.promises.readFile = originalAsync;
  }
  assert.equal(dimensionReads, 0, "nonimages must not allocate a synchronous dimension buffer");
  assert.equal(hashReads, 1, "the existing async asset hash read remains");
  assert.equal(data.width, undefined);
  assert.equal(data.height, undefined);
  assert.equal(data.type, "txt");
  assert.deepEqual(data.files, [file]);
  assert.equal(data.hash, createHash("md5").update(bytes).digest("hex"));
 });
}
