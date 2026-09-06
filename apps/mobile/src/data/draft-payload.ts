// Story 3.8 RED SCAFFOLD — intentionally WRONG, not an implementation.
// Exists only so the ATDD freeze's payload assertions run and fail on values
// (an import failure is never acceptable RED). Story 3.8 Task 2 MUST replace
// this file with the real omit-when-unset projection before merge.

export interface DraftCaptureState {
	type: string | null;
	origin: string | null;
	flavors: string[];
	intensity: { sweetDry?: number | null; lightFull?: number | null; smoothPunchy?: number | null };
	distillery: string;
	expression: string;
}

export function serializeDraftPayload(state: DraftCaptureState): string {
	return JSON.stringify({
		type: state.type,
		origin: state.origin,
		flavors: state.flavors,
		intensity: state.intensity,
		distillery: state.distillery,
		expression: state.expression,
	});
}

export function parseDraftPayload(payload: unknown): DraftCaptureState {
	const record = (typeof payload === "string" ? JSON.parse(payload) : payload) as Record<
		string,
		unknown
	>;
	return {
		type: (record.type as string | null) ?? null,
		origin: (record.origin as string | null) ?? null,
		flavors: record.flavors as string[],
		intensity: (record.intensity ?? {}) as DraftCaptureState["intensity"],
		distillery: (record.distillery as string) ?? "",
		expression: (record.expression as string) ?? "",
	};
}

export function hasDraftUserContent(state: DraftCaptureState): boolean {
	return JSON.stringify(state.intensity) === JSON.stringify({});
}

export function deriveRestoredExpansion(_state: DraftCaptureState): {
	typesExpanded: boolean;
	flavorsExpanded: boolean;
} {
	return { typesExpanded: false, flavorsExpanded: false };
}
