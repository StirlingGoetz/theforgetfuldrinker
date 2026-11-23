// Exact independently accepted scopes; no suffix-wide or fixture-wide dispatch.
export type Accepted16Binding = {
	index: number;
	id: string;
	group: string;
	effectiveFixture: string;
	phase: string;
	selected: "A" | "B";
	later: boolean;
	binding: string;
	oldText: string;
	newText: string;
	rawMetadataNormalizedSha256: string;
	unknown: {
		uri: string;
		name: string;
		mime: string;
		kind: string;
		byteLength: number;
		sha256: string;
		independentRawBytesPresent: boolean;
		utf8MatchesCapturedRaw: boolean | null;
	};
	documents: {
		uri: string;
		name: string;
		mime: string;
		kind: string;
		byteLength: number;
		sha256: string;
		independentRawBytesPresent: boolean;
		utf8MatchesCapturedRaw: boolean | null;
	}[];
};
export const ACCEPTED16: readonly Accepted16Binding[] = [
	{
		index: 23,
		id: "R1-B07/create-T/wrong-suffix/applicable-fixture/recovery-fails-then-next-event",
		group: "staging-FP",
		effectiveFixture: "applicable-fixture",
		phase: "staging",
		selected: "A",
		later: true,
		binding: "4116dff9233f53339524641011444cec63b9b5c0d14d7880d2aea015e8652708",
		oldText: "71085ad6be7dffb85b3df3ad47e6baea0dfc76e6f01607d7d21a4f18108e69ce",
		newText: "a1fbef63cf7895ad5745b0b9cd4bb06e9fdceb6ae240607f5e148b66c2697a3b",
		rawMetadataNormalizedSha256: "0b6d003a3cc8ac58458795cbe205c8cf8a0d8febb1572fb6a0e57413f0c13a90",
		unknown: {
			uri: "content://r1.synthetic.documents/tree/backup-fixture/document/fixture-3",
			name: "forgetfuldrinker-backup.tmp.json.json",
			mime: "application/json",
			kind: "file",
			byteLength: 0,
			sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
			independentRawBytesPresent: false,
			utf8MatchesCapturedRaw: null,
		},
		documents: [
			{
				uri: "content://r1.synthetic.documents/tree/backup-fixture/document/fixture-1",
				name: "forgetfuldrinker-backup.json",
				mime: "application/json",
				kind: "file",
				byteLength: 2115,
				sha256: "eb7470e7a5db3652f888489716fc3f23fdee2c0f6ec4abac341f8fb17e0e5757",
				independentRawBytesPresent: false,
				utf8MatchesCapturedRaw: null,
			},
			{
				uri: "content://r1.synthetic.documents/tree/backup-fixture/document/fixture-2",
				name: "forgetfuldrinker-backup.previous.json",
				mime: "application/json",
				kind: "file",
				byteLength: 2115,
				sha256: "eb7470e7a5db3652f888489716fc3f23fdee2c0f6ec4abac341f8fb17e0e5757",
				independentRawBytesPresent: false,
				utf8MatchesCapturedRaw: null,
			},
			{
				uri: "content://r1.synthetic.documents/tree/backup-fixture/document/fixture-3",
				name: "forgetfuldrinker-backup.tmp.json.json",
				mime: "application/json",
				kind: "file",
				byteLength: 0,
				sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
				independentRawBytesPresent: false,
				utf8MatchesCapturedRaw: null,
			},
		],
	},
	{
		index: 41,
		id: "R1-B15/create-T/wrong-suffix/prior-A/recovery-fails-then-next-event",
		group: "staging-FP",
		effectiveFixture: "prior-A",
		phase: "staging",
		selected: "A",
		later: true,
		binding: "5012e74c046586ea2e0fc3ed5caca21ebb5c18fd6899f90245acb54e31113928",
		oldText: "71085ad6be7dffb85b3df3ad47e6baea0dfc76e6f01607d7d21a4f18108e69ce",
		newText: "a1fbef63cf7895ad5745b0b9cd4bb06e9fdceb6ae240607f5e148b66c2697a3b",
		rawMetadataNormalizedSha256: "0b6d003a3cc8ac58458795cbe205c8cf8a0d8febb1572fb6a0e57413f0c13a90",
		unknown: {
			uri: "content://r1.synthetic.documents/tree/backup-fixture/document/fixture-3",
			name: "forgetfuldrinker-backup.tmp.json.json",
			mime: "application/json",
			kind: "file",
			byteLength: 0,
			sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
			independentRawBytesPresent: false,
			utf8MatchesCapturedRaw: null,
		},
		documents: [
			{
				uri: "content://r1.synthetic.documents/tree/backup-fixture/document/fixture-1",
				name: "forgetfuldrinker-backup.json",
				mime: "application/json",
				kind: "file",
				byteLength: 2115,
				sha256: "eb7470e7a5db3652f888489716fc3f23fdee2c0f6ec4abac341f8fb17e0e5757",
				independentRawBytesPresent: false,
				utf8MatchesCapturedRaw: null,
			},
			{
				uri: "content://r1.synthetic.documents/tree/backup-fixture/document/fixture-2",
				name: "forgetfuldrinker-backup.previous.json",
				mime: "application/json",
				kind: "file",
				byteLength: 2115,
				sha256: "eb7470e7a5db3652f888489716fc3f23fdee2c0f6ec4abac341f8fb17e0e5757",
				independentRawBytesPresent: false,
				utf8MatchesCapturedRaw: null,
			},
			{
				uri: "content://r1.synthetic.documents/tree/backup-fixture/document/fixture-3",
				name: "forgetfuldrinker-backup.tmp.json.json",
				mime: "application/json",
				kind: "file",
				byteLength: 0,
				sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
				independentRawBytesPresent: false,
				utf8MatchesCapturedRaw: null,
			},
		],
	},
	{
		index: 39,
		id: "R1-B15/create-P/wrong-suffix/prior-A/recovery-fails-then-next-event",
		group: "protecting-F",
		effectiveFixture: "prior-A",
		phase: "protecting",
		selected: "A",
		later: true,
		binding: "66d996b5af319aafc13f4afd7aeb9f9a18c887cbf1606d9109227034fc80419b",
		oldText: "71085ad6be7dffb85b3df3ad47e6baea0dfc76e6f01607d7d21a4f18108e69ce",
		newText: "63a01a8ff9f45b3cccbf0b85061c8525278a5dc33759c2ecc826f30384365dc4",
		rawMetadataNormalizedSha256: "8f89a38d250c238637af4d1c59b875ea7647f9eed7db67d70e08486c52ac5c46",
		unknown: {
			uri: "content://r1.synthetic.documents/tree/backup-fixture/document/fixture-2",
			name: "forgetfuldrinker-backup.previous.json.json",
			mime: "application/json",
			kind: "file",
			byteLength: 0,
			sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
			independentRawBytesPresent: false,
			utf8MatchesCapturedRaw: null,
		},
		documents: [
			{
				uri: "content://r1.synthetic.documents/tree/backup-fixture/document/fixture-1",
				name: "forgetfuldrinker-backup.json",
				mime: "application/json",
				kind: "file",
				byteLength: 2115,
				sha256: "eb7470e7a5db3652f888489716fc3f23fdee2c0f6ec4abac341f8fb17e0e5757",
				independentRawBytesPresent: false,
				utf8MatchesCapturedRaw: null,
			},
			{
				uri: "content://r1.synthetic.documents/tree/backup-fixture/document/fixture-2",
				name: "forgetfuldrinker-backup.previous.json.json",
				mime: "application/json",
				kind: "file",
				byteLength: 0,
				sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
				independentRawBytesPresent: false,
				utf8MatchesCapturedRaw: null,
			},
		],
	},
	{
		index: 40,
		id: "R1-B15/create-P/wrong-suffix/first-setup/recovery-fails-then-next-event",
		group: "protecting-F",
		effectiveFixture: "prior-A (B15 P preservation primitive; frozen ID retained)",
		phase: "protecting",
		selected: "A",
		later: true,
		binding: "0c27ba4dc2ba0e4318f3154ac19e041a93078665312bec64b6b98a853e9499ae",
		oldText: "71085ad6be7dffb85b3df3ad47e6baea0dfc76e6f01607d7d21a4f18108e69ce",
		newText: "63a01a8ff9f45b3cccbf0b85061c8525278a5dc33759c2ecc826f30384365dc4",
		rawMetadataNormalizedSha256: "8f89a38d250c238637af4d1c59b875ea7647f9eed7db67d70e08486c52ac5c46",
		unknown: {
			uri: "content://r1.synthetic.documents/tree/backup-fixture/document/fixture-2",
			name: "forgetfuldrinker-backup.previous.json.json",
			mime: "application/json",
			kind: "file",
			byteLength: 0,
			sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
			independentRawBytesPresent: false,
			utf8MatchesCapturedRaw: null,
		},
		documents: [
			{
				uri: "content://r1.synthetic.documents/tree/backup-fixture/document/fixture-1",
				name: "forgetfuldrinker-backup.json",
				mime: "application/json",
				kind: "file",
				byteLength: 2115,
				sha256: "eb7470e7a5db3652f888489716fc3f23fdee2c0f6ec4abac341f8fb17e0e5757",
				independentRawBytesPresent: false,
				utf8MatchesCapturedRaw: null,
			},
			{
				uri: "content://r1.synthetic.documents/tree/backup-fixture/document/fixture-2",
				name: "forgetfuldrinker-backup.previous.json.json",
				mime: "application/json",
				kind: "file",
				byteLength: 0,
				sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
				independentRawBytesPresent: false,
				utf8MatchesCapturedRaw: null,
			},
		],
	},
];
