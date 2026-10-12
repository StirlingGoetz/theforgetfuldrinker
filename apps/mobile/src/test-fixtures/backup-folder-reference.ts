// Fresh Settings input references; expected UI and persistence outcomes stay in each test.
export interface BackupFolderReferenceFixture {
	readonly platform: "android-saf";
	readonly uri: string;
	readonly displayName: string;
}
export function backupFolderReference(
	overrides: Partial<BackupFolderReferenceFixture> = {},
): BackupFolderReferenceFixture {
	return {
		platform: "android-saf",
		uri: "content://com.android.externalstorage.documents/tree/primary%3ABackups",
		displayName: "Backups",
		...overrides,
	};
}
