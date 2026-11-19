import type { MetaBookkeepingPort } from "./ports.ts";
import type { ReplacementContext, ReplacementCrypto } from "./replacement-types.ts";

export interface ReplacementFifo {
	enqueue<T>(job: () => Promise<T>): Promise<T>;
}

// No native import at module load. Installed expo-crypto@57.0.1 owns the native binding.
export const replacementCrypto: ReplacementCrypto = {
	async sha256(text) {
		if (globalThis.crypto?.subtle) {
			const bytes = new TextEncoder().encode(text);
			const hash = await globalThis.crypto.subtle.digest("SHA-256", bytes);
			return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
		}
		const crypto = await import("expo-crypto");
		return await crypto.digestStringAsync(crypto.CryptoDigestAlgorithm.SHA256, text);
	},
	async uuid() {
		if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
		return (await import("expo-crypto")).randomUUID();
	},
};

const queuedMeta = new WeakMap<MetaBookkeepingPort, MetaBookkeepingPort>();
export function serializeReplacementMeta(
	meta: MetaBookkeepingPort,
	queue: ReplacementFifo,
): MetaBookkeepingPort {
	const alreadyQueued = queuedMeta.get(meta);
	if (alreadyQueued) return alreadyQueued;
	const result: MetaBookkeepingPort = {
		get: (key) => queue.enqueue(() => meta.get(key)),
		set: (key, value) => queue.enqueue(() => meta.set(key, value)),
	};
	queuedMeta.set(result, result);
	return result;
}

/** Injected raw-meta/FIFO seams take precedence; native setup resolves the booted store lazily. */
export async function resolveReplacementContext(options?: {
	meta: MetaBookkeepingPort;
	writeQueue?: ReplacementFifo;
	replacementCrypto?: ReplacementCrypto;
}): Promise<ReplacementContext> {
	if (options?.writeQueue) {
		return {
			meta: serializeReplacementMeta(options.meta, options.writeQueue),
			crypto: options.replacementCrypto ?? replacementCrypto,
		};
	}
	const existing = options && queuedMeta.get(options.meta);
	if (existing) return { meta: existing, crypto: options?.replacementCrypto ?? replacementCrypto };
	const { getStoreRuntime } = await import("../../data/runtime-access.ts");
	const runtime = getStoreRuntime();
	const meta = options?.meta ?? runtime?.meta;
	if (!meta) throw new Error("backup replacement requires local checkpoint storage");
	const queue = options?.writeQueue ?? (runtime?.meta === meta ? runtime.writeQueue : undefined);
	return {
		meta: queuedMeta.get(meta) ?? (queue ? serializeReplacementMeta(meta, queue) : meta),
		crypto: options?.replacementCrypto ?? replacementCrypto,
	};
}
