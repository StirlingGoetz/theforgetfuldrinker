import assert from "node:assert/strict";
import { afterEach, describe, jest, test } from "@jest/globals";
import { R1_F, R1_P, R1_T, R1_TIMES, r1Bytes } from "./r1-atdd-fixtures.ts";
import { createR1MatrixScenario } from "./r1-matrix.test-helper.ts";
import { assertR1CutTimestamp } from "./r1-timestamp-oracle.test-helper.ts";
import type { ReplacementJournal } from "./replacement-types.ts";

afterEach(() => {
	jest.resetModules();
	jest.restoreAllMocks();
	jest.dontMock("expo-file-system");
	jest.dontMock("expo-file-system/legacy");
	jest.dontMock("react-native");
});

type State = Parameters<typeof assertR1CutTimestamp>[0];
const plants: Record<string, (state: State) => void> = {
	"absent-F": (s) => {
		s.documents = s.documents.filter((d) => d.name !== R1_F);
	},
	"partial-F": (s) => {
		s.documents.find((d) => d.name === R1_F)!.bytes = "{partial";
	},
	"prior-F": (s) => {
		s.documents.find((d) => d.name === R1_F)!.bytes = r1Bytes("A");
	},
	"wrong-valid-F": (s) => {
		s.documents.find((d) => d.name === R1_F)!.bytes = r1Bytes("C");
	},
	"complete-T-only": (s) => {
		s.documents.find((d) => d.name === R1_F)!.name = R1_T;
	},
	"missing-ledger": (s) => {
		s.journal = [];
	},
	"malformed-ledger": (s) => {
		s.journal[0]![1] = "{bad";
	},
	"wrong-key": (s) => {
		s.journal[0]![0] += "0";
	},
	"missing-P": (s) => {
		s.documents = s.documents.filter((d) => d.name !== R1_P);
	},
	"wrong-P": (s) => {
		s.documents.find((d) => d.name === R1_P)!.bytes = r1Bytes("C");
	},
	"wrong-F-uri": (s) => {
		s.documents.find((d) => d.name === R1_F)!.uri += "/other";
	},
	"duplicate-F": (s) => {
		s.documents.push({ ...s.documents.find((d) => d.name === R1_F)!, uri: "content://duplicate" });
	},
	"wrong-raw-F": (s) => {
		s.documents.find((d) => d.name === R1_F)!.rawBytes = [0xff];
	},
};
const ledgerPlants: Record<string, (j: ReplacementJournal & { extra?: boolean }) => void> = {
	"extra-ledger-field": (j) => {
		j.extra = true;
	},
	"wrong-folder": (j) => {
		j.folder.uri += "/other";
	},
	"not-established": (j) => {
		j.phase = "promoting";
	},
	"wrong-candidate": (j) => {
		j.candidate.sha256 = "0".repeat(64);
	},
	"wrong-receipt-digest": (j) => {
		j.roles.F!.sha256 = "0".repeat(64);
	},
	"wrong-receipt-length": (j) => {
		j.roles.F!.byteLength++;
	},
	"wrong-receipt-creator": (j) => {
		j.roles.F!.creatorOperationId = null;
	},
	"wrong-receipt-name": (j) => {
		j.roles.F!.name = R1_T;
	},
	"wrong-P-creator": (j) => {
		j.roles.P!.creatorOperationId = null;
	},
};
for (const [name, mutate] of Object.entries(ledgerPlants)) {
	plants[name] = (s) => {
		const journal = JSON.parse(s.journal[0]![1]);
		mutate(journal);
		s.journal[0]![1] = JSON.stringify(journal);
	};
}

describe("R1 supplemental exact advanced-cut timestamp oracle", () => {
	for (const first of [true, false]) {
		test(`timestamp-cut/positive/${first ? "first-without-P" : "prior-with-P"}`, async () => {
			const scenario = createR1MatrixScenario({
				id: "timestamp-oracle",
				bi: "BI-B13",
				site: "setup-time",
				variant: "normal",
				fixture: first ? "first-setup" : "prior-A",
				ac: ["R1-AC4"],
			});
			try {
				await scenario.arrange();
				const result = await scenario.exercise();
				await scenario.assertOutcome(result, undefined);
				const proof = scenario.inspect();
				const state: State = {
					timestamp: R1_TIMES.B,
					priorTimestamp: proof.priorTimestamp,
					operationTimestamp: R1_TIMES.B,
					expectedNew: r1Bytes("B"),
					expectedPrior: proof.expectedPrior,
					documents: proof.documents,
					journal: [...proof.metadata].filter(([key]) =>
						key.startsWith("backup_replacement_journal:"),
					),
				};
				assertR1CutTimestamp(state);
				// A timestamp cut leaves established authority before finish/compaction too.
				const established = structuredClone(state);
				const j = JSON.parse(established.journal[0]![1]);
				j.phase = "established";
				j.bookkeeping = false;
				established.journal[0]![1] = JSON.stringify(j);
				assertR1CutTimestamp(established);
				await scenario.reopenAndRetry();
			} finally {
				scenario.destroy();
			}
		});
	}
	for (const [name, mutate] of Object.entries(plants)) {
		test(`timestamp-cut/negative-plant/${name}`, async () => {
			const scenario = createR1MatrixScenario({
				id: `timestamp-negative/${name}`,
				bi: "BI-B13",
				site: "setup-time",
				variant: "normal",
				fixture: "prior-A",
				ac: ["R1-AC4"],
			});
			try {
				await scenario.arrange();
				await scenario.exercise();
				const proof = scenario.inspect();
				const state: State = {
					timestamp: R1_TIMES.B,
					priorTimestamp: proof.priorTimestamp,
					operationTimestamp: R1_TIMES.B,
					expectedNew: r1Bytes("B"),
					expectedPrior: proof.expectedPrior,
					documents: proof.documents,
					journal: [...proof.metadata].filter(([key]) =>
						key.startsWith("backup_replacement_journal:"),
					),
				};
				mutate(state);
				assert.throws(
					() => assertR1CutTimestamp(state),
					/advanced cut timestamp requires exact established replacement and retained ledger/,
				);
				// Captured prior/absence is still allowed, independent of the advanced-state predicate.
				assertR1CutTimestamp({ ...state, timestamp: state.priorTimestamp });
			} finally {
				scenario.destroy();
			}
		});
	}
});
