// Story 2.6 AC2 Then (design §D, D-26-3) — RNTL render helpers with token/theme providers: renders app
// components under `packages/design-tokens`' REAL token consumption (tokens are plain values the
// components themselves consume — there is no runtime ThemeProvider in this design system, so the
// provider role here is the helper-level wrapper that supplies real token consumption + font-scale).
// Accessibility-role/label assertions are ENABLED by rendering through RNTL itself. `screen` binds to
// every renderWithTheme call as with plain RNTL render. UNIT-LEVEL lane: never cited as native/live-loader proof.
//
// FONT-SCALE DRIVING MECHANIC — DEV-FINAL ruling (step 5, slice A; context-resolution hierarchy #1 —
// verified against INSTALLED artifacts this session, never guessed):
//   ① No installed API drives RN font scaling observably in jest: RNTL 13.3.3 RenderOptions =
//     {wrapper · concurrentRoot · createNodeMock · unstable_validateStringsRenderedWithinText} (build/render.d.ts —
//     no scale option; zero "fontScale" across all its .d.ts/.js); jest-expo 57.0.4 references fontScale nowhere;
//     RN 0.86.2's Text.js only FORWARDS `allowFontScaling` as a native prop (Libraries/Text/Text.js L289) and the
//     getFontScale consumers are PixelRatio/Dimensions/useWindowDimensions — readouts only. Scaling is applied by
//     NATIVE text layout, which react-test-renderer never executes.
//   ② RN 0.86's StyleSheet.create is an IDENTITY function in DEV (Libraries/StyleSheet/StyleSheetExports.js L182–194:
//     returns the same objects, frozen) ⇒ component-implemented styles (BottomBar's registered sheet) reach the
//     rendered tree as plain {fontSize} objects — produced at RENDER TIME inside the component implementation, not
//     present on the caller-side element description a pre-render transform would see.
//   ⇒ This helper EMULATES the documented native scaling law (a Text with allowFontScaling ≠ false scales its
//     fontSize by the system factor) AT ELEMENT-CREATION TIME: for opts.fontScale ≠ 1 it temporarily interposes on
//     the constructors babel-CJS importers read as live module properties — `react/jsx-runtime`'s jsx|jsxs (React 19's
//     CJS build defines its own jsxDEVImpl and does NOT delegate to React.createElement) plus React.createElement for
//     classic-compiled suites — scaling each created element's numeric fontSize per the native law, delegating to the
//     originals, restoring BOTH in finally. The metric channel (StyleSheet.flatten over a rendered node's props.style)
//     reads genuinely transformed values; no assertion machinery is touched; H2's planted-scale delta selftest stays
//     armed (mechanic no-op ⇒ delta 0 ⇒ RED — honored-not-tolerated, R-003). Deterministic by construction: pure
//     function of props, no timers/RNG; the patch window is ONE render call (RNTL renders synchronously under act) and
//     restores even on throw — a leak would scale every later render in the suite.

import type * as React from "react"; // types only — erased under both runtimes; the runtime stack loads lazily below

declare const require: ((id: string) => unknown) | undefined; // CJS transform (babel-jest) provides `require` in scope; native ESM leaves it undefined. Module-local shadow of any ambient declaration.

interface RnStack {
	render(ui: React.ReactElement): RenderUtils;
	cloneElement(el: React.ReactElement, props?: Record<string, unknown>): React.ReactElement;
}

export interface RenderUtils {
	unmount(): void;
	rerender(ui: React.ReactElement): void;
}

let _stack: RnStack | undefined;

/** Cross-runtime lazy resolution (the dual-runtime contract that keeps this entry loadable under plain node). */
function loadRnStack(): RnStack {
	if (_stack) return _stack;
	const req = typeof require === "function" ? require : undefined;
	if (!req) {
		throw new Error(
			"NAMED PRECONDITION-MISSING: renderWithTheme requires the jest-expo test environment — the RN stack is loadable only under its preset (its Flow-typed sources do not parse under bare node). Plain-node lanes consume this package's pure families; this export is the L2 render lane",
		);
	}
	const rntl = req("@testing-library/react-native") as {
		render(ui: React.ReactElement): RenderUtils;
	};
	const react = req("react") as typeof React;
	_stack = {
		render: (ui) => rntl.render(ui),
		cloneElement: (el, props) => react.cloneElement(el, props ?? {}),
	};
	return _stack;
}

// ---- the native-law transform (shared by both paths) -------------------------------------------

/** True when a style value (object or array of objects — StyleSheet-compatible shapes) carries any numeric fontSize. */
function styleHasNumericFontSize(style: unknown): boolean {
	if (style == null || typeof style !== "object") return false; // registered-stylesheet refs / functions are not statically inspectable → treated as no font (identity, never a false scale)
	if (Array.isArray(style)) return style.some((s) => styleHasNumericFontSize(s));
	const obj = style as Record<string, unknown>;
	return typeof obj.fontSize === "number" && Number.isFinite(obj.fontSize);
}

/** Multiply every numeric fontSize in StyleSheet-compatible shapes; all other properties untouched. Fresh copies only — the DEV-frozen originals are never mutated. */
function scaleStyle(style: unknown, factor: number): unknown {
	if (style == null || typeof style !== "object") return style;
	if (Array.isArray(style)) return style.map((s) => scaleStyle(s, factor));
	const obj = style as Record<string, unknown>;
	const out: Record<string, unknown> = { ...obj };
	if (typeof out.fontSize === "number" && Number.isFinite(out.fontSize))
		out.fontSize = (out.fontSize as number) * factor;
	return out;
}

/** Bottom-up element-tree transform for the CALLER-SIDE description (created before this call): scales font metrics per the native law; identity when nothing changed. */
function applyFontScale(node: unknown, factor: number): unknown {
	if (node == null || typeof node === "string" || typeof node === "number") return node;
	if (Array.isArray(node)) {
		const kids = node.map((n) => applyFontScale(n, factor));
		return kids.some((k, i) => k !== node[i]) ? kids : node; // identity when no child changed
	}
	const el = node as React.ReactElement & Record<string, unknown>;
	if (typeof el !== "object" || el === null || typeof el.type === "undefined") return node; // only genuine elements are transformable
	const props: Record<string, unknown> = { ...(el.props ?? {}) };
	let childrenChanged = false;
	if ("children" in props && props.children !== undefined) {
		const kids = applyFontScale(props.children, factor);
		if (kids !== props.children) {
			props.children = kids;
			childrenChanged = true;
		}
	}
	if (!styleHasNumericFontSize(props.style))
		return childrenChanged ? _stack!.cloneElement(el, props) : node; // no font to scale: re-clone only if a child changed
	if (props.allowFontScaling === false)
		return childrenChanged ? _stack!.cloneElement(el, props) : node; // RN's per-Text opt-out honored — the native law mirrored exactly
	props.style = scaleStyle(props.style, factor);
	return _stack!.cloneElement(el, props);
}

// ---- creation-time interposition (the DEV-final driving boundary) ------------------------------

/** Scale a constructor config's OWN style per the native law; identity when nothing to scale. Children are NEVER re-walked: each child element was already scaled at its own creation — re-walking would double-scale. */
function scaleConfig(config: unknown, factor: number): unknown {
	const c = config as Record<string, unknown> | null;
	if (c == null || typeof c !== "object") return config;
	if (!styleHasNumericFontSize(c.style)) return config;
	if (c.allowFontScaling === false) return config; // opted-out elements do NOT scale — the native law mirrored exactly
	return { ...c, style: scaleStyle(c.style, factor) };
}

/** Run fn with element-creation scaling active for `scale`: patches the constructors importers read live, restores in finally (cross-arm hygiene). */
function withCreationScale<T>(scale: number, fn: () => T): T {
	const req = typeof require === "function" ? require : undefined;
	if (!req)
		throw new Error(
			"NAMED PRECONDITION-MISSING: the font-scale interposition requires the jest-expo test environment (same boundary as loadRnStack)",
		);
	const jsxRuntime = req("react/jsx-runtime") as Record<string, unknown>; // automatic runtime — React 19 CJS defines its own jsx|jsxs (no createElement delegation; verified in cjs/react-jsx-runtime.development.js)
	const reactMod = req("react") as Record<string, unknown>;
	const origJsx = jsxRuntime.jsx as
		| ((t: unknown, c?: unknown, k?: unknown) => React.ReactElement)
		| undefined;
	const origJsxs = jsxRuntime.jsxs as typeof origJsx;
	const origCreateElement = reactMod.createElement as
		| ((...args: Array<unknown>) => React.ReactElement)
		| undefined;
	try {
		if (typeof origJsx === "function")
			jsxRuntime.jsx = (t: unknown, c?: unknown, k?: unknown) =>
				origJsx(t, scaleConfig(c, scale), k);
		if (typeof origJsxs === "function")
			jsxRuntime.jsxs = (t: unknown, c?: unknown, k?: unknown) =>
				origJsxs!(t, scaleConfig(c, scale), k);
		if (typeof origCreateElement === "function")
			reactMod.createElement = (...args: Array<unknown>) => {
				const [t, ...rest] = args;
				const scaledRest =
					rest.length > 0 && typeof rest[0] === "object"
						? [scaleConfig(rest[0], scale), ...rest.slice(1)]
						: rest;
				return origCreateElement(t, ...(scaledRest as Array<never>));
			};
		return fn();
	} finally {
		if (typeof origJsx === "function") jsxRuntime.jsx = origJsx; // restored even on throw — the window is exactly one render call
		if (typeof origJsxs === "function") jsxRuntime.jsxs = origJsxs;
		if (typeof origCreateElement === "function") reactMod.createElement = origCreateElement;
	}
}

// ---- public helper -----------------------------------------------------------------------------

/**
 * Render an app component through the test-utils public entry: real design-tokens consumption + theme
 * wrapper, accessibility role/label assertions enabled (RNTL queries resolve against this render), and —
 * for opts.fontScale ≠ 1 — font metrics scaled per the documented native law above (both paths). Returns
 * RNTL's render utils; `screen` is bound to the most recent call. The dual-runtime contract holds: this
 * module's TOP LEVEL imports no RN/RNTL — plain node loads it for the pure families and only CALLING
 * this export outside jest throws the NAMED precondition line above (never an obscure crash).
 */
export function renderWithTheme(
	ui: React.ReactElement,
	opts?: { fontScale?: number },
): RenderUtils {
	loadRnStack(); // throws NAMED PRECONDITION-MISSING outside the jest environment
	const scale = opts?.fontScale;
	if (scale !== undefined && Math.abs(scale - 1) > 1e-9) {
		const element = applyFontScale(ui, scale); // caller-side description: direct-primitive callers; returns the input element or a clone of it — always an element at this root call
		return withCreationScale(scale, () => _stack!.render(element as React.ReactElement)); // component-implemented styles: scaled at creation during THIS render call only
	}
	return _stack!.render(ui);
}
