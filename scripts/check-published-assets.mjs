/* Check the publishable files in Git before Vite can regenerate missing files. */
import { execFileSync } from "node:child_process";
import { strict as assert } from "node:assert";

const git = (...args) => execFileSync("git", args, {encoding:"utf8"});
const files = new Set(git("ls-files", "-z", "public").split("\0"));
const manifest = JSON.parse(git("show", ":public/.vite/manifest.json"));
const assets = new Set();
for (const chunk of Object.values(manifest)) {
  for (const key of [...chunk.imports ?? [], ...chunk.dynamicImports ?? []]) {
    assert.ok(Object.hasOwn(manifest, key), "Missing import " + key);
  }
  for (const path of [chunk.file, ...chunk.css ?? [], ...chunk.assets ?? []]) {
    assets.add("public/" + path);
  }
}
assert.ok(Object.values(manifest).some(chunk => chunk.isEntry), "Missing app entry");
const missing = [...assets].filter(path => !files.has(path));
assert.deepEqual(missing, [], "Commit every manifest file before deploying. Missing " + missing.join(", "));
console.log("Verified " + assets.size + " published assets in the Git index.");
