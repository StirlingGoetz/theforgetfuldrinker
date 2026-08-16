import { Link } from "expo-router";

import { strings } from "../src/strings/en.ts";

// Route paths and hrefs are non-user-facing channels: legal pass-through.
export default function LogScreen() {
	return (
		<>
			<Text testID="log-title">{strings.logTitle}</Text>
			<Link href="/">{strings.backLabel}</Link>
			<TextInput placeholder={strings.logPlaceholder} accessibilityHint={strings.logHint} />
		</>
	);
}
