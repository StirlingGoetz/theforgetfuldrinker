// Planted proof fixture (§B/§H, step-6a hardening) — the MULTILINE export-channel
// evasion class: the file/share channel opens on one line and the key reference
// rides argument lines INSIDE the same statement. The span-scoped sweep's
// channel (3) MUST fire NAMING the needle below. FICTITIOUS planted material
// under the scripts/tests/fixtures allowance zone.
import { writeAsStringAsync } from "expo-file-system/legacy";

const leakedKey = "FIXT-generated-stand-in";
export async function dumpDatabaseCopyMultiline(uri: string): Promise<void> {
	await writeAsStringAsync(
		uri,
		JSON.stringify({
			dbKey: leakedKey,
			tag: "FIXT_PLANTED_KEY_NEEDLE_mexp_a2c9d",
		}),
	);
}
