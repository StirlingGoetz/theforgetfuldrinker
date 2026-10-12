import { jest } from "@jest/globals";
import mockSafeAreaContext from "react-native-safe-area-context/jest/mock";

// Bottom chrome (bottom-bar, action-bar) consumes safe-area insets; mocked per
// react-native-safe-area-context's documented jest setup (insets controllable
// per test via SafeAreaProvider initialMetrics).
jest.mock("react-native-safe-area-context", () => mockSafeAreaContext);

// Expo installs fetch lazily. Resolve its native-module getter while the Jest
// environment is alive; teardown enumerates globals after that environment closes.
void globalThis.fetch;
