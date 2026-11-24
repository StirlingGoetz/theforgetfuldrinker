# Strict backup tree module DOX

## Purpose

Own the Android-only, read-only selected-tree enumeration seam for backup authority.

## Ownership

- This module owns native registration/build metadata, strict cursor acquisition/traversal/closure, the JS module types and production-core native tests.
- Root AGENTS.md owns backup authority, file-slot/FIFO ordering, Settings truth, acceptance and device/test wrappers. platform.ts owns integration and all File operations.

## Local Contracts

- Expose only Project015BackupTree.listChildrenStrict for the exact bound Android tree grant. No native mutation, picker, permission persistence, iOS registration, network, fallback listing or cache.
- Use ContentResolver/DocumentsContract actual tree/document IDs; required typed metadata, complete traversal, permitted loading/error/info extras and successful cursor close precede returned inventory. Preserve duplicates and exact names/URIs; uncertainty rejects without partial/empty success.
- Cursor closure is attempted on every acquired-cursor exit; close errors reject and retain original failures. No timeout-as-cancel or fabricated process-death close.
- Returned inventory is observation only; never ownership, durable proof, global atomicity or provider conformance. Root receipt/UTF8/authority checks remain required.

## Work Guidance

- Follow installed Expo Module/ModuleDefinition/AsyncFunction/default modules autolinking and existing Gradle plugin; no app dependency or config change. Exact proposal/test map must be independently admitted before adoption/ATDD.
- Explicit junit:junit:4.13.2 and inherited/transitive native/build/test graph require exact independent dependency/security review; source plans never claim a resolved graph, compilation or test run. No silent runtime/lock/app.json delta or relaxed disposition.
- Tests own fake cursor/interrupt state and self-clean on every exit. Pure JVM tests cannot certify ContentResolver/provider/runtime execution.

## Verification

- From the worktree root, run `scripts/dev/test-backup-enumeration-native.sh --test` for the production-core JVM suite.

## Child DOX Index

- None.
