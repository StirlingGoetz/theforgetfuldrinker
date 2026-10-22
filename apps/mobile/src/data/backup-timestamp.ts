import { composeLoggedDatePart } from "./entry-detail-projection.ts";

/** Absolute backup date and 24-hour time in UTC; the caller owns all copy.
 * Accepts the same parseable timestamps as restore validation, including offsets.
 */
export function composeBackupTimestamp(value: unknown, template: string): string | null {
	const datePart = composeLoggedDatePart(value);
	if (datePart === null || typeof value !== "string") return null;
	if (
		typeof template !== "string" ||
		!template.includes("{date}") ||
		!template.includes("{time}")
	) {
		return null;
	}
	const date = new Date(value);
	const time = `${String(date.getUTCHours()).padStart(2, "0")}:${String(date.getUTCMinutes()).padStart(2, "0")}`;
	return template.replaceAll("{date}", datePart).replaceAll("{time}", time);
}
