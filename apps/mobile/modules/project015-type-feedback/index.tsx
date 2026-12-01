import { requireNativeView } from "expo";
import type { ComponentType, PropsWithChildren } from "react";
import { Platform, type ViewProps } from "react-native";

export type TypeFeedback = { label: string; eventType: number; dispatchedAt: number };
type BoundaryProps = PropsWithChildren<
	ViewProps & {
		onFeedback: (event: { nativeEvent: TypeFeedback }) => void;
	}
>;

let nativeView: ComponentType<BoundaryProps> | null = null;

/** Android-only passive transport; never a screen-reader completion event. */
export function TypeFeedbackBoundary(props: BoundaryProps) {
	if (Platform.OS !== "android") return <>{props.children}</>;
	const NativeView = nativeView ?? requireNativeView<BoundaryProps>("Project015TypeFeedback");
	nativeView = NativeView;
	return (
		<NativeView {...props} accessible={false} importantForAccessibility="no" collapsable={false} />
	);
}
