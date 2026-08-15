// PLANTED VIOLATION (fixture): raw hex literal in a style value.
import { StyleSheet } from "react-native";

import { colors } from "@forgetfuldrinker/design-tokens";

export const styles = StyleSheet.create({
	root: { backgroundColor: colors.bgBase },
	pinned: { color: "#FF00AA" },
});
