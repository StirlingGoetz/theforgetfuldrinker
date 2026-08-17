// Story 2.3 (Task 5; NFR-14) — drizzle-kit migration-generation wiring.
// `dialect: "sqlite"` + expo driver against the data-layer schema; generated
// artifacts land in src/data/migrations/ (colocated with the data layer per the
// drizzle-kit expo convention). The runtime consumes the §F forward-only chain
// machinery (migrator-bookkeeping.ts) — generation is forward-only by
// construction; a chain change = NEW step, never an edited step.
//
// Regenerate (DEV procedure, recorded 2026-08-17):
//   pnpm exec drizzle-kit generate --config apps/mobile/drizzle.config.ts
// then mirror the emitted statements into src/data/migrations/chain.ts in
// journal order (chain.ts header carries the rule: steps are append-only),
// and finally `npx biome check --write apps/mobile` (drizzle-kit emits
// 2-space JSON/JS; the single root Biome config owns indentation).
//
// drizzle-kit stays dev tooling (2026-08-05 pin: drizzle-kit@0.31.10, root
// devDependencies); drizzle-orm@0.45.2 is the runtime driver against the app.

import { defineConfig } from "drizzle-kit";

export default defineConfig({
	dialect: "sqlite",
	driver: "expo",
	schema: "./src/data/schema.ts",
	out: "./src/data/migrations",
});
