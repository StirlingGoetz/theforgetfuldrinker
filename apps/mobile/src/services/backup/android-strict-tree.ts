import type {
	StrictChild,
	StrictInventory,
} from "../../../modules/project015-backup-tree/index.ts";

const DIRECTORY_MIME = "vnd.android.document/directory";

function record(value: unknown, keys: string[]): value is Record<string, unknown> {
	return (
		typeof value === "object" &&
		value !== null &&
		!Array.isArray(value) &&
		Object.keys(value).length === keys.length &&
		keys.every((key) => Object.hasOwn(value, key))
	);
}

function nonblank(value: unknown): value is string {
	return typeof value === "string" && value.trim().length > 0;
}

/** Distinguishes strict inventory uncertainty from ordinary, independently repairable provider errors. */
export class StrictInventoryError extends Error {
	constructor(cause: unknown) {
		super(cause instanceof Error ? cause.message : String(cause), { cause });
		this.name = "StrictInventoryError";
	}
}

/** Validate transport data without normalizing the original grant or opaque IDs. */
export async function listAndroidChildrenStrict(grant: string): Promise<StrictInventory> {
	try {
		return await queryAndroidChildrenStrict(grant);
	} catch (error) {
		throw error instanceof StrictInventoryError ? error : new StrictInventoryError(error);
	}
}

async function queryAndroidChildrenStrict(grant: string): Promise<StrictInventory> {
	const tree = /^content:\/\/([^/?#]+)\/tree\/([^/?#]+)(?:\/document\/[^/?#]+)?$/.exec(grant);
	if (!tree || !nonblank(decodeURIComponent(tree[2]!))) {
		throw new Error("backup tree grant unavailable");
	}
	// Loading this module is Android-only and deferred; module failure rejects.
	const { listChildrenStrict } = await import("../../../modules/project015-backup-tree/index.ts");
	const result: unknown = await listChildrenStrict(grant);
	if (
		!record(result, ["grant", "children"]) ||
		result.grant !== grant ||
		!Array.isArray(result.children)
	) {
		throw new Error("backup strict inventory unavailable");
	}
	const children: StrictChild[] = [];
	for (const child of result.children) {
		if (
			!record(child, ["documentId", "name", "mimeType", "kind", "uri"]) ||
			!nonblank(child.documentId) ||
			!nonblank(child.name) ||
			!nonblank(child.mimeType) ||
			!nonblank(child.uri) ||
			child.kind !== (child.mimeType === DIRECTORY_MIME ? "directory" : "file")
		)
			throw new Error("backup strict document metadata unavailable");
		const uri = /^content:\/\/([^/?#]+)\/tree\/([^/?#]+)\/document\/([^/?#]+)$/.exec(child.uri);
		if (
			!uri ||
			uri[1] !== tree[1] ||
			decodeURIComponent(uri[2]!) !== decodeURIComponent(tree[2]!) ||
			decodeURIComponent(uri[3]!) !== child.documentId
		) {
			throw new Error("backup strict document URI differs");
		}
		// Preserve order and duplicates, and detach from the bridge's mutable result.
		children.push({
			documentId: child.documentId,
			name: child.name,
			mimeType: child.mimeType,
			kind: child.mimeType === DIRECTORY_MIME ? "directory" : "file",
			uri: child.uri,
		});
	}
	return { grant, children };
}
