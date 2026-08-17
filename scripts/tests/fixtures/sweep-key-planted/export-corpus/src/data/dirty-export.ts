// Planted proof fixture (§B/§H) — a data-layer-shaped source with an
// export/file-channel statement CO-SITED with a key reference. FICTITIOUS
// planted material under the scripts/tests/fixtures allowance zone.
// The sweep's channel (3) MUST fire on this file and name the needle below.
import { writeAsStringAsync } from "expo-file-system/legacy";

const leakedKey = "FIXT-generated-stand-in";
export async function dumpDatabaseCopy(uri: string): Promise<void> {
	await writeAsStringAsync(uri, JSON.stringify({ dbKey: leakedKey, tag: "FIXT_PLANTED_KEY_NEEDLE_exp_f1a5e" }));
}
