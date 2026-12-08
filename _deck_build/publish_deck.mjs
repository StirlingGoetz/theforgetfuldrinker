import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { chmodSync, closeSync, openSync, renameSync, unlinkSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const sanitizer = fileURLToPath(new URL("./sanitize_metadata.py", import.meta.url));

// The save callback is the exporter boundary; tests use synthetic ZIP bytes.
export async function publishDeck(finalPath, save, { python = "python3" } = {}) {
  const temporary = path.join(path.dirname(finalPath), `.deck-${randomUUID()}.tmp.pptx`);
  let owned = false;
  const cleanup = () => {
    if (!owned) return;
    try {
      unlinkSync(temporary);
      owned = false;
    } catch (error) {
      if (error.code !== "ENOENT") throw new Error("DECK-TEMP-CLEANUP-FAILED");
      owned = false;
    }
  };
  const handlers = new Map([ ["SIGINT", 130], ["SIGTERM", 143], ["SIGHUP", 129] ].map(([signal, code]) => [signal, () => {
    try { cleanup(); } catch {
      process.stderr.write("DECK-TEMP-CLEANUP-FAILED\n");
      process.exit(1);
    }
    process.exit(code);
  }]));
  try {
    const descriptor = openSync(temporary, "wx", 0o600);
    owned = true;
    closeSync(descriptor);
    for (const [signal, handler] of handlers) process.once(signal, handler);
    await save(temporary);
    chmodSync(temporary, 0o600);
    execFileSync(python, [sanitizer, temporary], { stdio: "ignore" });
    // Verify from disk with the owned verifier, even if sanitization reported success.
    execFileSync("python3", [sanitizer, "--verify", temporary], { stdio: "ignore" });
    renameSync(temporary, finalPath);
    owned = false;
  } catch {
    throw new Error("DECK-PUBLISH-FAILED");
  } finally {
    for (const [signal, handler] of handlers) process.removeListener(signal, handler);
    cleanup();
  }
}
