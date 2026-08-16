import { strings } from "../src/strings/en.ts";

// Legal-forms matrix (design §B): every channel below MUST stay green.
// When the record can't be found we offer a way back — comment-quoted prose
// like this sentence must never fire (comments are tokenizer-classified away).
export default function HomeScreen() {
	return (
		<>
			{/* keyed reference: visible text arrives as an expression, never as raw JSX text */}
			<Text testID="home-title" className="text-base bg-bg-base">
				{strings.homeTitle}
			</Text>
			<Pressable accessibilityLabel={strings.backAction} testID="back-btn">
				<Text>{strings.backLabel}</Text>
			</Pressable>
		</>
	);
}
