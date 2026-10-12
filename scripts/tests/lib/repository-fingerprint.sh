#!/usr/bin/env bash
# Capture tracked and untracked content, index changes, and history independently
# of status letters: an already-modified file can change without a status change.
repository_fingerprint() {
  node --input-type=module <<'NODE'
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readlinkSync } from "node:fs";
const hash = createHash("sha256");
async function gitOutput(args, consume) {
  const child = spawn("git", args, { stdio: ["ignore", "pipe", "pipe"] });
  let stderr = "";
  child.stdout.on("data", consume);
  child.stderr.on("data", chunk => { stderr = (stderr + chunk).slice(-65536); });
  await new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("close", code => code === 0 ? resolve() : reject(new Error("git " + args[0] + " failed (" + code + "): " + stderr)));
  });
}
for (const args of [["rev-parse", "HEAD"], ["status", "--porcelain", "--untracked-files=all"], ["diff", "--binary", "--no-ext-diff"], ["diff", "--cached", "--binary", "--no-ext-diff"]]) {
  await gitOutput(args, chunk => hash.update(chunk));
  hash.update("\0");
}
const pathChunks = [];
await gitOutput(["ls-files", "--cached", "--others", "--exclude-standard", "-z"], chunk => pathChunks.push(chunk));
const paths = [...new Set(Buffer.concat(pathChunks).toString().split("\0").filter(Boolean))].sort();
for (const path of paths) {
  hash.update(path + "\0");
  try {
    const stat = lstatSync(path);
    const data = stat.isSymbolicLink() ? Buffer.from(readlinkSync(path)) : stat.isFile() ? readFileSync(path) : Buffer.from("directory");
    hash.update(String(stat.mode) + "\0" + String(data.length) + "\0");
    hash.update(data);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    hash.update("missing");
  }
  hash.update("\0");
}
console.log(hash.digest("hex"));
NODE
}
