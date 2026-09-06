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
// Add integer tenths to the original decimal value, rounding to Number only once.
// This avoids cumulative binary drift without rounding supplied pointer positions.
function offsetTenths(origin: number, steps: number) {
	if (steps === 0) return origin;
	const [coefficient = "", exponent = "0"] = origin.toString().split("e");
	const [whole, fraction = ""] = coefficient.split(".");
	const decimals = fraction.length - Number(exponent);
	const scale = Math.max(1, decimals);
	const original = BigInt(`${whole}${fraction}`) * 10n ** BigInt(scale - decimals);
	const offset = BigInt(steps) * 10n ** BigInt(scale - 1);
	return Number(`${original + offset}e-${scale}`);
}
type Adjustment = { origin: number; steps: number; emitted: number; mode: BipolarSliderMode };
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
	const adjustment = useRef<Adjustment | null>(null);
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
		if (valid(event)) {
			adjustment.current = null;
			onValueChange?.(clamp(event.nativeEvent.locationX / width.current));
		}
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
								if (action !== "increment" && action !== "decrement") return;
								const previous = adjustment.current;
								const origin =
									previous?.emitted === value && previous.mode === mode
										? previous.origin
										: (value ?? 0.5);
								const steps =
									(previous?.emitted === value && previous.mode === mode ? previous.steps : 0) +
									(action === "increment" ? 1 : -1);
								const next = clamp(offsetTenths(origin, steps));
								// At a bound, discard overshoot so the next reversal immediately moves.
								adjustment.current =
									next === 0 || next === 1
										? { origin: next, steps: 0, emitted: next, mode }
										: { origin, steps, emitted: next, mode };
								onValueChange?.(next);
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
