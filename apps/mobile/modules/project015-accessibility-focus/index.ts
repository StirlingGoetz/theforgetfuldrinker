import { requireNativeModule } from "expo";
import { Platform } from "react-native";

export type FocusOutcome =
	| "cancelled"
	| "superseded"
	| "accessibility-inactive"
	| "target-missing"
	| "target-not-ready"
	| "already-focused"
	| "action-accepted"
	| "action-rejected"
	| "native-unavailable"
	| "native-error";

type FocusModule = {
	requestAccessibilityFocus(tag: number, requestId: number): Promise<FocusOutcome>;
	cancelAccessibilityFocus(requestId: number): Promise<void>;
};

/** Android-only, lazy view action. An accepted action is not TalkBack proof. */
export async function requestAccessibilityFocus(
	tag: number,
	requestId: number,
): Promise<FocusOutcome> {
	if (Platform.OS !== "android") return "native-unavailable";
	if (!Number.isInteger(tag) || tag <= 0) return "target-missing";
	if (!Number.isSafeInteger(requestId) || requestId <= 0) return "native-error";
	let native: FocusModule;
	try {
		native = requireNativeModule<FocusModule>("Project015AccessibilityFocus");
	} catch {
		return "native-unavailable";
	}
	try {
		return await native.requestAccessibilityFocus(tag, requestId);
	} catch {
		return "native-error";
	}
}

/** Invalidates this and older IDs; cannot reverse an already executed action. */
export async function cancelAccessibilityFocus(requestId: number): Promise<void> {
	if (Platform.OS !== "android" || !Number.isSafeInteger(requestId) || requestId <= 0) return;
	const native = requireNativeModule<FocusModule>("Project015AccessibilityFocus");
	await native.cancelAccessibilityFocus(requestId);
}
