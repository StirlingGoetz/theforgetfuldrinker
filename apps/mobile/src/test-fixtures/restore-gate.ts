// Fresh restore-gate inputs. Counts and composed-copy expectations stay independent in the tests.
export interface RestoreGateFixture {
	readonly outcome: "gate";
	readonly currentCount: number;
	readonly fileCount: number;
	readonly backupDate: string;
}
export function restoreGateOutcome(
	backupDate: string,
	overrides: Partial<Omit<RestoreGateFixture, "backupDate">> = {},
): RestoreGateFixture {
	return { outcome: "gate", currentCount: 3, fileCount: 2, backupDate, ...overrides };
}
