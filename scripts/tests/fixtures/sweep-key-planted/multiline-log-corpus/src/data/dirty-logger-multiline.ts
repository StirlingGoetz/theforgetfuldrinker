// Planted proof fixture (§B/§H, step-6a hardening) — the MULTILINE evasion class:
// the log channel opens on one line and the key-named argument sits on a
// continuation line INSIDE the same statement. A line-scoped sweep misses this;
// the span-scoped sweep's channel (2) MUST fire NAMING the needle below.
// FICTITIOUS planted material under the scripts/tests/fixtures allowance zone,
// never a realistic key shape.
const dbKey = "FIXT-generated-stand-in";
console.log(
	"multiline debug dump follows:",
	dbKey,
	"FIXT_PLANTED_KEY_NEEDLE_mlog_0b1e7",
);
