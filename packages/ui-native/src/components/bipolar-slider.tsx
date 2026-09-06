import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { useRef, useState } from "react";
import { type GestureResponderEvent, Platform, StyleSheet, Text, View } from "react-native";

export type BipolarSliderMode = "capture" | "read" | "edit";
export interface BipolarSliderProps {
	mode: BipolarSliderMode;
	value: number | null;
	leftLabel: string;
	rightLabel: string;
	accessibilityLabel: string;
	getValueText: (value: number | null) => string;
	onValueChange?: (value: number) => void;
	testID?: string;
}
// Unit conversion: normalized position to React Native percentage, not a spacing dimension.
const PERCENT_SCALE = 100;
const clamp = (position: number) => Math.max(0, Math.min(1, position));
type Touch = { pageX: number; pageY: number; horizontal: boolean; canceled: boolean };

/** Controlled normalized position; only an explicit gesture/action can answer. */
export function BipolarSlider({
	mode,
	value,
	leftLabel,
	rightLabel,
	accessibilityLabel,
	getValueText,
	onValueChange,
	testID,
}: BipolarSliderProps) {
	const width = useRef(0);
	const touch = useRef<Touch | null>(null);
	const [pressed, setPressed] = useState(false);
	const interactive = mode !== "read";
	const target =
		Platform.OS === "ios" ? platformConstants.tapTarget.minPt : platformConstants.tapTarget.minDp;
	const finish = () => {
		touch.current = null;
		setPressed(false);
	};
	const valid = (event: GestureResponderEvent) =>
		width.current > 0 &&
		Number.isFinite(event.nativeEvent?.locationX) &&
		Number.isFinite(event.nativeEvent?.pageX) &&
		Number.isFinite(event.nativeEvent?.pageY);
	const emit = (event: GestureResponderEvent) => {
		if (valid(event)) onValueChange?.(clamp(event.nativeEvent.locationX / width.current));
	};
	const move = (event: GestureResponderEvent) => {
		const start = touch.current;
		if (!start || start.canceled || !valid(event)) return;
		const dx = Math.abs(event.nativeEvent.pageX - start.pageX);
		const dy = Math.abs(event.nativeEvent.pageY - start.pageY);
		if (!start.horizontal) {
			if (dy > dx && dy > spacing["space-2xs"]) {
				start.canceled = true;
				setPressed(false);
				return;
			}
			if (dx <= dy || dx <= spacing["space-2xs"]) return;
			start.horizontal = true;
		}
		emit(event);
	};
	const handlers = interactive
		? {
				onStartShouldSetResponder: () => true,
				// A stationary tap needs the initial responder. Yield immediately to the page
				// until a horizontal drag is established; a vertical movement never answers.
				onResponderGrant: (event: GestureResponderEvent) => {
					if (!valid(event)) return;
					touch.current = {
						pageX: event.nativeEvent.pageX,
						pageY: event.nativeEvent.pageY,
						horizontal: false,
						canceled: false,
					};
					setPressed(true);
				},
				onResponderMove: move,
				onResponderRelease: (event: GestureResponderEvent) => {
					move(event);
					if (touch.current && !touch.current.canceled) emit(event);
					finish();
				},
				onResponderTerminationRequest: () => !touch.current?.horizontal,
				onResponderTerminate: finish,
			}
		: {};
	return (
		<View testID={testID} style={styles.row}>
			<View
				accessible
				accessibilityRole={interactive ? "adjustable" : "text"}
				accessibilityLabel={accessibilityLabel}
				accessibilityValue={{ text: getValueText(value) }}
				{...(interactive
					? {
							accessibilityActions: [{ name: "increment" }, { name: "decrement" }],
							onAccessibilityAction: (event: { nativeEvent: { actionName: string } }) => {
								const action = event.nativeEvent.actionName;
								if (action === "increment" || action === "decrement")
									onValueChange?.(clamp((value ?? 0.5) + (action === "increment" ? 0.1 : -0.1)));
							},
						}
					: {})}
			>
				<View style={styles.labels} pointerEvents="none">
					<Text allowFontScaling style={styles.label}>
						{leftLabel}
					</Text>
					<Text allowFontScaling style={[styles.label, styles.rightLabel]}>
						{rightLabel}
					</Text>
				</View>
				<View
					testID={testID ? `${testID}-track` : undefined}
					style={[styles.target, { minHeight: target, minWidth: target }]}
					onLayout={(event) => {
						const measured = event.nativeEvent.layout.width;
						width.current = Number.isFinite(measured) && measured > 0 ? measured : 0;
					}}
					{...handlers}
				>
					<View pointerEvents="none" style={styles.rail} />
					{value !== null ? (
						<View
							pointerEvents="none"
							testID={testID ? `${testID}-marker` : undefined}
							style={[
								styles.marker,
								{ left: `${clamp(value) * PERCENT_SCALE}%` },
								interactive && pressed && styles.pressedMarker,
							]}
						/>
					) : null}
				</View>
			</View>
		</View>
	);
}
const styles = StyleSheet.create({
	row: { gap: spacing["space-xs"], paddingHorizontal: spacing["space-sm"] },
	labels: { flexDirection: "row", gap: spacing["space-md"] },
	label: { flex: 1, flexShrink: 1, color: colors.textMuted, fontSize: typeScale["text-sm"] },
	rightLabel: { textAlign: "right" },
	target: { justifyContent: "center" },
	rail: {
		height: spacing["space-xs"],
		borderRadius: spacing["space-2xs"],
		borderWidth: spacing["space-3xs"],
		borderColor: colors.trackDim,
	},
	marker: {
		position: "absolute",
		width: spacing["space-md"],
		height: spacing["space-md"],
		borderRadius: spacing["space-xs"],
		backgroundColor: colors.accent,
		transform: [{ translateX: -spacing["space-xs"] }],
	},
	pressedMarker: {
		width: spacing["space-lg"],
		height: spacing["space-lg"],
		borderRadius: spacing["space-sm"],
		transform: [{ translateX: -spacing["space-sm"] }],
	},
});
