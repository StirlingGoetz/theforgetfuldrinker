// PLANTED VIOLATIONS: JSX attribute numeric forms on length attributes.
import { Image } from "react-native";

export function A(): React.ReactElement {
	return <Image source={0} height={56} width={200} />;
}
