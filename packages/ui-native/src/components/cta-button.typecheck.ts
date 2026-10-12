// Required ui-native typecheck includes src; these are compile-time API gates,
// not assertion-free Jest cases. Build excludes *.typecheck.ts fixtures.
import type { CtaButtonProps } from "../index.ts";

declare const label: string;
declare const onPress: () => void;

const invalidVariant: CtaButtonProps = {
	// @ts-expect-error -- the public union rejects an invented third variant.
	variant: "urgent",
	label,
	onPress,
};
void invalidVariant;

const invalidIcon: CtaButtonProps = {
	variant: "empty-state",
	label,
	onPress,
	// @ts-expect-error -- icons are not part of the public API.
	icon: "⭐",
};
void invalidIcon;
