// TD-4 — Story 2.4 (test-design-story-2-4.md Testability #1; verified 2026-08-19
// against the INSTALLED expo-router@57.0.12 — context-resolution hierarchy
// priority 1, node_modules/expo-router/package.json: main build/index, types
// build/index.d.ts, the exports map is EMPTY ⇒ NO official jest preset/mock
// subpath exists in this version ⇒ the manual __mocks__/expo-router.ts
// node-module auto-mock is the mechanism. PLACEMENT (recorded substitution):
// `src/__mocks__/` — INSIDE a declared jest root. TD-1's roots config
// (src + app + ui-native) removes the project root from the haste roots, so a
// rootDir-level __mocks__/ is NOT discovered for node-module auto-mock: with
// it there, the baseline _layout's real Stack ran and threw
// `useLinkPreviewContext must be used within a LinkPreviewContextProvider`
// (verified 2026-08-19, step-4 recovery). Auto-applied wherever 'expo-router'
// is imported — no jest.mock() call needed; no existing render test imports
// expo-router, so nothing else is affected (R-009). The render suites that
// drive the double import `__control` from this path.
// Verified surface (build/index.d.ts → exports.d.ts + stack + link + color):
//   router (imperative singleton) · useRouter · useSegments · useLocalSearchParams
//   useIsFocused · useFocusEffect (focus ⇒ re-run, blur ⇒ cleanup — the §F
//   register/unregister channel) · Stack + Stack.Screen · Tabs + Tabs.Screen
//   (root-level Tabs is deprecation-annotated but IS the SDK-57 surface — the
//   annotation points at a js-tabs subpath that this version does not ship)
//   · Link.
//
// THE DOUBLE (pinned here; every L2 suite drives it through __control and
// asserts its recorded calls — unit-level by construction):
//   router — RECORDING: push/replace/back/navigate append to routerCalls
//   (method + args); the hooks return the same singleton.
//   Stack / Tabs — RENDER-THROUGH: children render as-is (a Screen child renders
//   its given children, or the test-registered screen factory for that name);
//   NO native tab bar is rendered (the "native bar absent" half of S2 is a
//   structural property of this double — the UNIT-LEVEL label carries the
//   evidence limit; native proof is L3-only, R-003).
//   useFocusEffect — faithful focus model: the effect runs when its screen
//   (the enclosing Tabs/Stack.Screen name context, or "root") is focused;
//   the cleanup runs when it loses focus. Tests drive focus with __control
//   (focus/blur/setSegments/setParams/reset) — deterministic, no real timers
//   (design Testability #4).
// NOTE (assumption 5 verification, recorded 2026-08-19): this file is TEST-ONLY
// surface under apps/mobile/__mocks__/ — OUTSIDE the externalized-strings gate
// scope (apps/mobile/app/** + src/**) and the network-ban corpus (app/** +
// src/data/**); Biome lints it as TS. The gate-scope check ran green at ATDD.

// TSX-FREE BY PIN (same discipline as 2.3's init-failure-boundary.ts): jest-expo's
// withTypescriptMapping parses .ts WITHOUT the JSX syntax plugin (JSX is .tsx-only),
// so this mock renders through createElement — behavior identical to JSX.
import {
	createContext,
	createElement,
	type ReactNode,
	useContext,
	useEffect,
	useRef,
	useSyncExternalStore,
} from "react";
import { Pressable } from "react-native";

interface RouterCall {
	method: string;
	args: string[];
}

interface FocusRecord {
	cb: () => undefined | (() => void);
	cleanup: (() => void) | null;
}

const state: {
	segments: string[];
	params: Record<string, string>;
	focused: string | null;
	routerCalls: RouterCall[];
	effects: Map<string, FocusRecord>;
	screens: Map<string, () => ReactNode>;
	canGoBack: boolean;
	navigatorOptions: Record<string, unknown>[];
	version: number;
} = {
	segments: [],
	params: {},
	focused: null,
	routerCalls: [],
	effects: new Map(),
	screens: new Map(),
	// History presence is a suite-controlled fact: default true (the flow was
	// reached from a doorway, so back has somewhere to go), false drives the
	// launch-surface arm where the flow IS the navigation root.
	canGoBack: true,
	navigatorOptions: [],
	version: 0,
};

const listeners = new Set<() => void>();
function bump(): void {
	state.version += 1;
	for (const l of listeners) l();
}
const subscribe = (l: () => void): (() => void) => {
	listeners.add(l);
	return () => listeners.delete(l);
};

/** Test control surface — the only way a suite drives the mock state. */
export const __control = {
	reset(): void {
		state.segments = [];
		state.params = {};
		state.focused = null;
		state.routerCalls.length = 0;
		state.effects.clear();
		state.screens.clear();
		state.canGoBack = true;
		state.navigatorOptions.length = 0;
		bump();
	},
	/** Drive the navigation-history fact: false = the mounted flow is the
	 *  navigation ROOT (the launch-surface arm), true = a doorway pushed it. */
	setCanGoBack(value: boolean): void {
		// Production answers with a boolean (the page normalizes `=== true`); a
		// bogus seed would prove an arm the app can never take.
		if (typeof value !== "boolean") {
			throw new TypeError("__control.setCanGoBack requires a boolean");
		}
		state.canGoBack = value;
		bump();
	},
	setSegments(segments: string[]): void {
		state.segments = segments;
		bump();
	},
	setParams(params: Record<string, string>): void {
		state.params = params;
		bump();
	},
	/** Focus a screen (or null to blur all): the focused screen's effect runs,
	 *  the previously registered effects clean up (the §F blur channel). */
	focus(name: string | null): void {
		state.focused = name;
		bump();
	},
	/** Register the component a test wants materialized for a file-convention
	 *  Screen (no children passed in the layout JSX). */
	setScreen(name: string, factory: () => ReactNode): void {
		state.screens.set(name, factory);
		bump();
	},
	get calls(): readonly RouterCall[] {
		return state.routerCalls;
	},
	/** Every `screenOptions` object the mounted navigator(s) requested, in order. */
	get navigatorOptions(): readonly Record<string, unknown>[] {
		return state.navigatorOptions;
	},
	get focused(): string | null {
		return state.focused;
	},
};

function record(method: string, ...args: string[]): void {
	state.routerCalls.push({ method, args });
}

/** The recording imperative router (the real expo-router `router` surface). */
export const router = {
	push: (href: string) => {
		record("push", href);
		state.segments = href.split("/").filter(Boolean);
		bump();
	},
	replace: (href: string) => {
		record("replace", href);
		state.segments = href.split("/").filter(Boolean);
		bump();
	},
	navigate: (href: string) => {
		record("navigate", href);
		state.segments = href.split("/").filter(Boolean);
		bump();
	},
	back: () => {
		record("back");
	},
	canGoBack: () => state.canGoBack,
};

export function useRouter() {
	return router;
}

export function useSegments(): string[] {
	useSyncExternalStore(subscribe, () => state.version);
	return state.segments;
}

export function useLocalSearchParams(): Record<string, string> {
	useSyncExternalStore(subscribe, () => state.version);
	return state.params;
}

export function useIsFocused(): boolean {
	useSyncExternalStore(subscribe, () => state.version);
	const name = useContext(ScreenNameContext);
	return state.focused === (name ?? "root");
}

const ScreenNameContext = createContext<string | null>(null);

/**
 * The focus-hook double. Effect (re)runs when focus or the memoized callback
 * changes, matching expo-router without re-firing merely because the focused
 * screen committed local state. Focus changes (via __control.focus) bump the
 * store version so register-on-focus and cleanup-on-blur remain deterministic.
 */
export function useFocusEffect(effect: () => undefined | (() => void)): void {
	const name = useContext(ScreenNameContext) ?? "root";
	const effectRef = useRef(effect);
	effectRef.current = effect;
	useSyncExternalStore(subscribe, () => state.version);
	const focused = state.focused === name;
	// biome-ignore lint/correctness/useExhaustiveDependencies: callback identity is an observable input even though invocation is routed through the current-value ref.
	useEffect(() => {
		const prev = state.effects.get(name);
		if (prev) {
			try {
				prev.cleanup?.();
			} catch {
				// a faulty cleanup must not break the re-registration
			}
		}
		const rec: FocusRecord = { cb: effectRef.current, cleanup: null };
		state.effects.set(name, rec);
		if (focused) {
			const c = rec.cb();
			rec.cleanup = typeof c === "function" ? c : null;
		}
	}, [effect, focused, name]);
}

/** Minimal Screen double: provides the name context; renders given children,
 *  else the test-registered factory, else nothing. Native-only `options` are
 *  accepted and ignored (Story 3.8 route-level gesture gate passes them through
 *  expo-router's file-convention Screen; the double has no navigator to style). */
function makeScreen() {
	return function Screen({
		name,
		children,
	}: {
		name?: string;
		children?: ReactNode;
		options?: Record<string, unknown>;
	}) {
		// The context read is UNCONDITIONAL (hook order is stable per component
		// render — the React rules lint police this); the `name` prop only
		// decides which value wins.
		const ctxName = useContext(ScreenNameContext);
		const provided = name ?? ctxName;
		const body =
			children !== undefined
				? children
				: provided !== null
					? state.screens.get(provided)?.()
					: null;
		return createElement(ScreenNameContext.Provider, { value: provided ?? "root" }, body ?? null);
	};
}

function makeNavigator() {
	// `screenOptions` is RECORDED (not rendered): the double has no navigator
	// chrome, so the assertion surface is the requested options themselves. This
	// pins that the layout ASKS for header suppression — the real navigator's
	// nested header painted a light band with the raw route name over the project
	// header on device (2026-10-21 defect).
	return function Navigator({
		children,
		screenOptions,
	}: {
		children?: ReactNode;
		screenOptions?: Record<string, unknown>;
	}) {
		if (screenOptions !== undefined) state.navigatorOptions.push(screenOptions);
		return children ?? null;
	};
}

const StackBase = makeNavigator();
const ScreenDouble = makeScreen();
export const Stack = Object.assign(StackBase, { Screen: ScreenDouble }) as typeof StackBase & {
	Screen: typeof ScreenDouble;
};
const TabsBase = makeNavigator();
export const Tabs = Object.assign(TabsBase, { Screen: ScreenDouble }) as typeof TabsBase & {
	Screen: typeof ScreenDouble;
};

/** Link double: press records a push with the href (recording surface). */
export function Link({
	href,
	children,
	testID,
}: {
	href: string;
	children?: ReactNode;
	testID?: string;
}) {
	return createElement(
		Pressable,
		{ testID, accessibilityRole: "button", onPress: () => router.push(href) },
		children ?? null,
	);
}

export function Redirect({ href }: { href: string }): null {
	useEffect(() => {
		router.replace(href);
	});
	return null;
}
