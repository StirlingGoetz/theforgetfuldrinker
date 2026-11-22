export type StrictChild = {
	documentId: string;
	name: string;
	mimeType: string;
	kind: "file" | "directory";
	uri: string;
};
export type StrictInventory = { grant: string; children: StrictChild[] };

/** Android-only lazy bridge; absence of the module rejects instead of listing elsewhere. */
export async function listChildrenStrict(grant: string): Promise<StrictInventory> {
	const { requireNativeModule } = await import("expo");
	return requireNativeModule<{
		listChildrenStrict(grant: string): Promise<StrictInventory>;
	}>("Project015BackupTree").listChildrenStrict(grant);
}
