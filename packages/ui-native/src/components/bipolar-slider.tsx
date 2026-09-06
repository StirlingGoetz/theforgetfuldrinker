import { View } from "react-native";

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

// ATDD RED scaffold only: inert host lets acceptance assertions execute.
// DEV must replace this body with the controlled component before merge.
export function BipolarSlider({ testID }: BipolarSliderProps) {
	return <View testID={testID} />;
}
