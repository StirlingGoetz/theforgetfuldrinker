import { requireNativeModule } from "expo";
import { Platform } from "react-native";

export type FocusOutcome =
	| "accessibility-inactive"
	| "target-missing"
	| "target-not-ready"
	| "already-focused"
	| "action-accepted"
	| "action-rejected"
	| "native-unavailable"
	| "native-error";

type FocusModule = {
	requestAccessibilityFocus(tag: number): Promise<FocusOutcome>;
};

/** Android-only, lazy view action. An accepted action is not TalkBack proof. */
export async function requestAccessibilityFocus(tag: number): Promise<FocusOutcome> {
	if (Platform.OS !== "android") return "native-unavailable";
	if (!Number.isInteger(tag) || tag <= 0) return "target-missing";
	let native: FocusModule;
	try {
		native = requireNativeModule<FocusModule>("Project015AccessibilityFocus");
	} catch {
		return "native-unavailable";
	}
	try {
		return await native.requestAccessibilityFocus(tag);
	} catch {
		return "native-error";
	}
}
