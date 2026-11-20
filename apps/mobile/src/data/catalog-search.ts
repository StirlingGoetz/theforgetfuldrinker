export const CATALOG_QUERY_MAX_LENGTH = 120;

export interface CatalogSearchRow {
	id: string;
	type: string;
	distillery: string | null;
	expression: string | null;
	name_override: string | null;
	origin: string | null;
	verdict: string;
	notes: string | null;
	flavor_tags: readonly string[];
}

export interface CatalogSearchOptions {
	typeLabels: Readonly<Record<string, string>>;
	originLabelFor: (type: string, origin: string | null) => string | null;
	flavorLabelFor: (tagId: string) => string | null;
	/**
	 * Optional additive fact (Story 5.4 defect fix): resolve a stored flavor tag to
	 * its FAMILY label so a palate claim's landing query ("Sweet", "Smoke & Earth",
	 * …) finds the claim's supporting set. Absent ⇒ byte-identical legacy matching.
	 */
	flavorFamilyLabelFor?: (tagId: string) => string | null;
}

export function truncateCatalogQuery(input: string): string {
	return typeof input === "string" ? input.slice(0, CATALOG_QUERY_MAX_LENGTH) : "";
}

function normalizeSearchText(value: string): string {
	return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function isNonblankString(value: unknown): value is string {
	return typeof value === "string" && value.length > 0;
}

function typeLabelFor(type: string, typeLabels: CatalogSearchOptions["typeLabels"]): string | null {
	if (typeof typeLabels !== "object" || typeLabels === null) return type;
	if (!Object.hasOwn(typeLabels, type)) return type;
	const label = typeLabels[type];
	return isNonblankString(label) ? label : null;
}

function searchableFacts(row: CatalogSearchRow, options: CatalogSearchOptions): string[] {
	const facts: string[] = [];
	if (isNonblankString(row.name_override)) facts.push(row.name_override);
	if (isNonblankString(row.distillery)) facts.push(row.distillery);
	if (isNonblankString(row.expression)) facts.push(row.expression);
	const typeLabel = typeLabelFor(row.type, options.typeLabels);
	if (typeLabel !== null) facts.push(typeLabel);
	if (typeof options.originLabelFor === "function") {
		const originLabel = options.originLabelFor(row.type, row.origin);
		if (isNonblankString(originLabel)) facts.push(originLabel);
	}
	if (Array.isArray(row.flavor_tags)) {
		for (const tag of row.flavor_tags) {
			if (typeof tag !== "string") continue;
			if (typeof options.flavorLabelFor === "function") {
				const label = options.flavorLabelFor(tag);
				if (isNonblankString(label)) facts.push(label);
			}
			if (typeof options.flavorFamilyLabelFor === "function") {
				const familyLabel = options.flavorFamilyLabelFor(tag);
				if (isNonblankString(familyLabel)) facts.push(familyLabel);
			}
		}
	}
	if (isNonblankString(row.notes)) facts.push(row.notes);
	return facts;
}

function rowMatches(row: CatalogSearchRow, needle: string, options: CatalogSearchOptions): boolean {
	for (const fact of searchableFacts(row, options)) {
		if (normalizeSearchText(fact).includes(needle)) return true;
	}
	return false;
}

export function filterCatalogRows<Row extends CatalogSearchRow>(
	rows: readonly Row[],
	query: string,
	options: CatalogSearchOptions,
): readonly Row[] {
	const needle = normalizeSearchText(truncateCatalogQuery(query));
	if (needle.length === 0) return rows;
	const matched: Row[] = [];
	for (const row of rows) {
		if (row === null || typeof row !== "object") continue;
		if (rowMatches(row, needle, options)) matched.push(row);
	}
	return matched;
}
