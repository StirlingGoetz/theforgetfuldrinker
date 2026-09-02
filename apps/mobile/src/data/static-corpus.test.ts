import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { describe, test } from "node:test";
import { parse as parseSource } from "@babel/parser";

// ATDD Story 2.3→3.1 — L1 static data-layer corpus arms (test-design-story-2-3.md:
// §D exactly-one canonical PRAGMA key site; §A composition-root purity invariant;
// A2-schema transition (`entries` only in schema.ts and chain.ts); §G boundary specifier needle + never
// string-produced code; A1-securestore channel discipline (static half);
// A2-schema import whitelist (pure domain public entry plus Drizzle modules).
// L1 static, plain node --test, zero RN/expo/native imports, no tsc project
// graph and no native spawn. Sole external dependency: @babel/parser 7.29.8 —
// the §A arm's AST engine (added as a direct devDependency under Stirling's
// F-7re3-1 parser-swap ruling; the exact version copy was already locked in the
// repo supply chain transitively via the jest-expo toolchain, so the manifest
// delta is the importer declaration only and frozen install stays clean). The
// corpus-scan arms are RED at baseline ae77ae4 naming the emptiness, never a
// vacuous pass: the corpus apps/mobile/src/data/** does not exist yet).

const DATA_DIR = join(import.meta.dirname);

function walk(dir: string): string[] {
	const out: string[] = [];
	let entries: string[];
	try {
		entries = readdirSync(dir);
	} catch (error) {
		throw new Error(`Unreadable corpus path: ${dir}`, { cause: error });
	}
	for (const name of entries) {
		const full = join(dir, name);
		let isDirectory: boolean;
		try {
			isDirectory = statSync(full).isDirectory();
		} catch (error) {
			throw new Error(`Unreadable corpus path: ${full}`, { cause: error });
		}
		if (isDirectory) out.push(...walk(full));
		else out.push(full);
	}
	return out;
}

function corpusFiles() {
	return walk(DATA_DIR).filter(
		(f) =>
			/\.(ts|tsx)$/.test(f) &&
			!f.includes(".test.") &&
			!f.includes(".render.test.") &&
			!f.endsWith(".d.ts"),
	);
}

const files = corpusFiles();

describe("Data-layer static corpus contracts", () => {
	test("corpus vacuity guard: apps/mobile/src/data/** has scannable non-test sources (named emptiness)", () => {
		assert.ok(
			files.length > 0,
			"corpus emptiness: apps/mobile/src/data/** holds zero non-test sources " +
				"— every corpus arm below is RED naming this emptiness (loop §3 no-false-green #2), never a pass",
		);
		console.log(`[static-corpus] files scanned: ${files.length}`);
	});

	test("Given an unreadable traversal target, the corpus walker fails with the exact path", () => {
		const nonDirectoryPath = join(DATA_DIR, "schema.ts");
		assert.throws(() => walk(nonDirectoryPath), {
			message: `Unreadable corpus path: ${nonDirectoryPath}`,
		});
	});

	function corpusText() {
		assert.ok(files.length > 0, "corpus empty — guarded arm reds on the named emptiness");
		return files.map((f) => ({ file: f, text: readFileSync(f, "utf8") }));
	}

	test("§D single canonical site: exactly one PRAGMA-key statement site data-layer-wide", () => {
		const corpus = corpusText();
		const sites = [];
		for (const { file, text } of corpus) {
			const matches = text.match(/PRAGMA\s+key\b/gi) ?? [];
			for (const _ of matches) sites.push(basename(file));
		}
		assert.equal(
			sites.length,
			1,
			`exactly one PRAGMA key site allowed in the data layer (§D single canonical builder); sites found: [${sites.join(", ")}]`,
		);
		console.log(`[§D] PRAGMA key sites: ${sites.length}`);
	});

	test("§D no second formatting site: PRAGMA key = '<value>' emission occurs exactly once", () => {
		const corpus = corpusText();
		let emissions = 0;
		const filesWithEmission = new Set();
		for (const { file, text } of corpus) {
			const matches = text.match(/PRAGMA\s+key\s*=/gi) ?? [];
			emissions += matches.length;
			if (matches.length > 0) filesWithEmission.add(basename(file));
		}
		assert.equal(
			emissions,
			1,
			`exactly one key-formatting emission site allowed (§D no string-spliced PRAGMA); ` +
				`emissions found: ${emissions} in [${[...filesWithEmission].join(", ")}]`,
		);
	});

	// --- §A AST-walker engine (F-7re3-1 — Stirling's parser-swap ruling) ---------
	// The regex/text engine that carried this arm through bounce #5 was RETIRED:
	// its TAIL_ARG repair (F-7re2-1) silently swallowed comma-chained subsequent
	// anchors (F-7re3-1 — one lazy text match consumed a sanctioned-first require
	// pair and matchAll stepped over the unsanctioned second site; proven on
	// byte-true pre-swap code 2026-08-17: connection.ts and key.ts comma-chain
	// decoys GREEN at counters 4/4 with biome rc=0 AND tsc rc=0, order-swap control
	// RED). Under Stirling's recorded ruling (story rulings ledger, bounce #6)
	// matching is now done on the PARSED syntax tree — there are no text spans to
	// swallow because every call/import is its own node. The corpus is parsed with
	// @babel/parser (7.29.8, TypeScript grammar, .ts/.tsx plugins by extension);
	// every collected site is one of exactly four syntactic channel classes:
	//  (1) ImportDeclaration.source — static import (incl. type-only),
	//  (2) ExportNamed/ExportAllDeclaration.source — re-export,
	//  (3) CallExpression callee Identifier `require` — first argument (the TS
	//      import-assignment spelling `import x = require("…")` is the same
	//      channel: TSImportEqualsDeclaration → TSExternalModuleReference),
	//  (4) CallExpression callee Import — dynamic import(), first argument.
	// A StringLiteral-family specifier (StringLiteral, or a substitution-free
	// TemplateLiteral — escapes/quotes resolved BY THE PARSER) is a found site.
	// ANY other first-argument expression (substituted template, identifier,
	// concatenation/binary, call result, spread, arity-0) is RED BY CONSTRUCTION:
	// nothing in the swept corpus legitimately computes an import target — the old
	// recorded GREEN classes (alias/assembled/variable specifiers, escape
	// obfuscation) are RED outright now, a STRONGER contract. Two escorts close
	// the channel-surface in the same direction: the ambient `require` binding
	// is RED outside the direct call callee position for every DIRECT-tooling
	// form probed (require.call/require.resolve/require.bind member-objects,
	// alias-by-assignment, Reflect.apply(require, …), array/object-value
	// positions — RED, never GREEN; safe-direction over-rotation accepted: a
	// non-ambient same-name binding such as a class/object method or catch
	// binding named `require` also REDs loud, never GREEN). Recorded
	// deliberate-adversary escort holes, ACCEPTED (never load-bearing): the
	// RENAME-destructure spelling `const { require: r } = globalThis` hides the
	// binding behind an exempt object-property KEY (the same-name destructure
	// `const { require } = …` does NOT hide — its calls still count as channel
	// sites), and string-assembled property lookups never name it at all.
	// import.meta/new URL sites are not resolution-channel nodes and stay ignored
	// (proven). Comments are parser-erased: comment-bait contributes NOTHING (the
	// old loud-RED-by-design raw-text class inverts — bait is inert and a real
	// site wrapped in bait REDs the site, never the bait). The keyword↔paren-gap
	// family (require (· / import (· / import /*c*/() is immune by construction —
	// whitespace/comments/paren runs never enter the tree. The F-7re3-1 comma
	// chain is two sibling CallExpression nodes — both counted against the
	// multiset. Single-quote specifiers are parser-identical to double (the biome
	// quoteStyle closure is RETIRED from the load-bearing claim; repo hygiene
	// note only). Trailing arguments (second argument / import attributes /
	// trailing comma) cannot hide a site: first-argument discrimination is
	// tree-level; the require 1-arity tsc-TS2554 gate stays as a hygiene note.
	// Every retired class above is re-proven by the transient-decoy corpus replay
	// (2026-08-17, per-shape evidence in the story/blind-hunter artifacts).
	// A syntactically INVALID corpus file is RED NAMED (parse failure names the
	// file — nothing is ever silently skipped).
	// The recorded residual classes (deliberate-adversary territory beyond any
	// honest contributor surface — ACCEPTED, never load-bearing):
	//  (R1) code-as-data BEYOND the two pinned direct spellings — member-
	//      expression eval (globalThis.eval(…), w.eval?.(…)), Function(…) called
	//      WITHOUT `new` (ECMA-equivalent to new Function), indirect `(0, eval)(…)`,
	//      alias-of-eval (`const e = eval`), member new-Function (new
	//      globalThis.Function(…)), string-assembled callee/property lookups
	//      (globalThis["ev"+"al"], globalThis["req"+"uire"]("expo-sqlite")), and
	//      constructor-chain smuggling (({}).constructor.constructor("…")) — the
	//      terminal proof that NO token-level closure exists for this family:
	//      shapes carrying no eval/Function/require TOKEN cannot be pinned by any
	//      parser-only engine (the alternate ts API would not close it either).
	//      The DIRECT spellings eval( and new Function( stay pinned RED above.
	//  (R2) channel fabrication — node:module `createRequire` over the real
	//      filesystem: req("expo-sqlite") loads a native module outside the four
	//      syntactic channel classes; same-trust-domain adversary construction,
	//      nonsense in the Metro bundle, closed by neither tsc nor biome —
	//      recorded, not pinned (pinning it is engine work for a remediation
	//      lane if the team ever rules it honest-reachable).
	// Constructor routing (recorded deviation, zero behavior gap): Stirling's
	// ruling named the classic ts.createSourceFile/ts.forEachChild API; the
	// repo-pinned typescript@7.0.2 ships NO in-process JavaScript parser (its main
	// export is a version stub; parsing lives behind the ./unstable/sync native
	// RPC client, which binds the real tsconfig project graph — the mandate's own
	// noProgram/no-side-effects constraint forbids it). The walker therefore runs
	// on @babel/parser with the TypeScript plugin — the same tree-level semantics
	// (per-extension grammar, parser-resolved literals/escapes, comment-erased
	// tree), in-process, ~2 ms/file, zero program graph. Details: story rulings
	// ledger bounce-#6 row.

	interface AstNode {
		type: string;
		start?: number | null;
		end?: number | null;
		[key: string]: unknown;
	}

	type CorpusChannel = "staticImport" | "callTimeRequire" | "dynamicImport";
	interface FoundSite {
		channel: CorpusChannel;
		specifier: string;
	}
	interface ComputedSite {
		kind: "computed-specifier" | "require-as-value" | "code-as-data";
		channel: CorpusChannel | "code-as-data";
		nodeType: string;
		excerpt: string;
	}
	interface CorpusScan {
		sites: FoundSite[];
		staticImports: string[];
		computed: ComputedSite[];
		syntaxError: string | null;
	}

	const AST_SKIP_KEYS = new Set([
		"loc",
		"start",
		"end",
		"extra",
		"leadingComments",
		"trailingComments",
		"innerComments",
		"range",
	]);

	function walkAst(
		value: unknown,
		parent: AstNode | null,
		key: string,
		visit: (node: AstNode, parent: AstNode | null, key: string) => void,
	): void {
		if (Array.isArray(value)) {
			for (const item of value) walkAst(item, parent, key, visit);
			return;
		}
		if (value === null || typeof value !== "object") return;
		const node = value as AstNode;
		if (typeof node.type !== "string") return;
		visit(node, parent, key);
		for (const childKey of Object.keys(node)) {
			if (AST_SKIP_KEYS.has(childKey)) continue;
			walkAst(node[childKey], node, childKey, visit);
		}
	}

	// A StringLiteral-family specifier; escapes/quotes are parser-resolved.
	function literalSpecifier(node: AstNode | null): string | null {
		if (node === null) return null;
		if (node.type === "StringLiteral") return node.value as string;
		if (node.type === "TemplateLiteral") {
			const expressions = node.expressions as unknown[];
			const quasis = node.quasis as AstNode[];
			const only = quasis.length === 1 ? (quasis[0] as AstNode | undefined) : undefined;
			if (expressions.length === 0 && quasis.length === 1 && only !== undefined) {
				const cooked = (only.value as AstNode).cooked;
				return typeof cooked === "string" ? cooked : null;
			}
		}
		return null;
	}

	// First call argument; spread/placeholder/arity-0 can never be a literal site.
	function firstCallArgument(call: AstNode): AstNode | null {
		const args = call.arguments as AstNode[];
		if (args.length === 0) return null;
		const first: AstNode | undefined = args[0] as AstNode | undefined;
		if (first === undefined) return null;
		if (first.type === "SpreadElement" || first.type === "ArgumentPlaceholder") return null;
		return first;
	}

	function excerpt(text: string, node: AstNode): string {
		const start = typeof node.start === "number" ? node.start : 0;
		const end = typeof node.end === "number" ? node.end : Math.min(start + 48, text.length);
		return text
			.slice(start, Math.min(end, start + 48))
			.replace(/\s+/g, " ")
			.trim();
	}

	function scanCorpusFile(file: string, text: string): CorpusScan {
		const sites: FoundSite[] = [];
		const staticImports: string[] = [];
		const computed: ComputedSite[] = [];
		let ast: AstNode;
		try {
			ast = parseSource(text, {
				sourceType: "module",
				errorRecovery: false, // any syntax error throws — RED NAMED, never skipped
				plugins: ["typescript", ...(extname(file) === ".tsx" ? (["jsx"] as const) : [])],
			}) as unknown as AstNode;
		} catch (error) {
			return {
				sites,
				staticImports,
				computed,
				syntaxError: `${basename(file)}: ${(error as Error).message.split("\n")[0]}`,
			};
		}
		const pushChannel = (node: AstNode, channel: CorpusChannel, candidate: AstNode | null) => {
			const literal = literalSpecifier(candidate);
			if (literal !== null) {
				sites.push({ channel, specifier: literal });
			} else {
				computed.push({
					kind: "computed-specifier",
					channel,
					nodeType: candidate?.type ?? "arity-0",
					excerpt: excerpt(text, node),
				});
			}
		};
		walkAst(ast, null, "", (node, parent, key) => {
			switch (node.type) {
				case "ImportDeclaration": {
					const specifier = literalSpecifier((node.source as AstNode) ?? null);
					if (specifier !== null) staticImports.push(specifier);
					pushChannel(node, "staticImport", (node.source as AstNode) ?? null);
					return;
				}
				case "ExportNamedDeclaration":
				case "ExportAllDeclaration":
					if (node.source) pushChannel(node, "staticImport", node.source as AstNode);
					return;
				case "TSImportEqualsDeclaration": {
					const ref = node.moduleReference as AstNode | undefined;
					if (ref?.type === "TSExternalModuleReference") {
						pushChannel(node, "callTimeRequire", (ref.expression as AstNode) ?? null);
					}
					return;
				}
				case "CallExpression": {
					const callee = node.callee as AstNode;
					if (callee.type === "Identifier" && callee.name === "require") {
						pushChannel(node, "callTimeRequire", firstCallArgument(node));
					} else if (callee.type === "Import") {
						pushChannel(node, "dynamicImport", firstCallArgument(node));
					} else if (callee.type === "Identifier" && callee.name === "eval") {
						computed.push({
							kind: "code-as-data",
							channel: "code-as-data",
							nodeType: "CallExpression[callee=eval]",
							excerpt: excerpt(text, node),
						});
					}
					return;
				}
				case "NewExpression": {
					const callee = node.callee as AstNode;
					if (callee.type === "Identifier" && callee.name === "Function") {
						computed.push({
							kind: "code-as-data",
							channel: "code-as-data",
							nodeType: "NewExpression[callee=Function]",
							excerpt: excerpt(text, node),
						});
					}
					return;
				}
				case "Identifier": {
					if (node.name !== "require") return;
					// Escort: the ambient require binding may appear ONLY as the direct
					// callee of a call. Binding-name positions are exempt (the corpus's
					// own `declare const require` ambient declarations); every value
					// position — require.call, Reflect.apply(require, …), alias const r
					// = require, require-as-argument — is RED by construction. The TS
					// import-assignment `require` is not an Identifier node (verified),
					// so it is unreachable here.
					const isDirectCallCallee =
						parent !== null && parent.type === "CallExpression" && parent.callee === node;
					const isBindingName =
						parent !== null &&
						(parent.id === node || key === "params") &&
						(parent.type === "VariableDeclarator" ||
							parent.type === "FunctionDeclaration" ||
							parent.type === "FunctionExpression" ||
							parent.type === "ArrowFunctionExpression" ||
							parent.type === "ClassDeclaration" ||
							parent.type === "TSImportEqualsDeclaration" ||
							parent.type === "TSDeclareFunction");
					const isMemberName =
						parent !== null &&
						parent.type === "MemberExpression" &&
						parent.property === node &&
						parent.computed !== true;
					const isPropertyKey =
						parent !== null &&
						parent.type === "ObjectProperty" &&
						parent.key === node &&
						parent.computed !== true;
					const isModuleSpecifierName =
						parent !== null &&
						(parent.type === "ImportSpecifier" ||
							parent.type === "ImportDefaultSpecifier" ||
							parent.type === "ImportNamespaceSpecifier" ||
							parent.type === "ExportSpecifier");
					if (
						!isDirectCallCallee &&
						!isBindingName &&
						!isMemberName &&
						!isPropertyKey &&
						!isModuleSpecifierName
					) {
						computed.push({
							kind: "require-as-value",
							channel: "callTimeRequire",
							nodeType: `Identifier(require) as ${parent?.type ?? "<detached>"}.${key}`,
							excerpt: excerpt(text, parent ?? node),
						});
					}
					return;
				}
				default:
					return;
			}
		});
		return { sites, staticImports, computed, syntaxError: null };
	}

	// Engine lineage: F-7-2/BH-2/AA-2, F-7re-1/F-7re2-1, and F-7re3-1.
	test("Given the data corpus, every Expo native-module resolution site matches the pinned ledger", () => {
		const corpus = corpusText();
		// The expo native-module specifier pin (same alternation the retired regex
		// engine embedded): only literal sites matching NATIVE_SPEC count toward
		// the ledger — non-native literal imports (./schema, @forgetfuldrinker/*,
		// drizzle-orm/*) are not resolution-channel surface and stay ignored.
		const NATIVE_SPEC = /^(?:expo-sqlite(?:\/[\w/.-]*)?|expo-secure-store|expo-crypto)$/;
		// The pinned ledger — the ONLY sanctioned resolution sites (exact multisets).
		const LEDGER: Record<string, Record<CorpusChannel, readonly string[]>> = {
			"connection.ts": {
				staticImport: ["expo-sqlite"], // type-only import (erased at runtime)
				callTimeRequire: ["expo-sqlite"], // the single open seam (deferred, D2)
				dynamicImport: [],
			},
			"key.ts": {
				staticImport: [],
				callTimeRequire: ["expo-secure-store", "expo-crypto"], // deferred key-channel seams (D2)
				dynamicImport: [],
			},
		};
		const violations: string[] = [];
		let totalSites = 0;
		const byFile = new Map<string, Record<CorpusChannel, string[]>>();
		for (const { file, text } of corpus) {
			const name = basename(file);
			const scan = scanCorpusFile(file, text);
			if (scan.syntaxError !== null) {
				violations.push(
					`${name}: SYNTAX ERROR — corpus file failed to parse and is NEVER silently skipped (§A no-false-green): ${scan.syntaxError}`,
				);
				continue;
			}
			const found: Record<CorpusChannel, string[]> = {
				staticImport: [],
				callTimeRequire: [],
				dynamicImport: [],
			};
			for (const site of scan.sites) {
				if (NATIVE_SPEC.test(site.specifier)) {
					found[site.channel].push(site.specifier);
					totalSites += 1;
				}
			}
			byFile.set(name, found);
			for (const c of scan.computed) {
				if (c.kind === "computed-specifier") {
					violations.push(
						`${name}: COMPUTED ${c.channel} specifier (${c.nodeType}) "${c.excerpt}" — nothing in the swept corpus legitimately computes an import target; any non-literal specifier at a resolution site is RED by construction (§A/F-7re3-1)`,
					);
				} else if (c.kind === "require-as-value") {
					violations.push(
						`${name}: require binding outside the direct call position (${c.nodeType}) "${c.excerpt}" — the ambient require is the corpus's only native resolution route and never appears as a value (§A/F-7re3-1)`,
					);
				} else {
					violations.push(
						`${name}: code-as-data channel (${c.nodeType}) "${c.excerpt}" — eval(/new Function( spellings are pinned RED (§A/F-7re3-1)`,
					);
				}
			}
		}
		for (const [name, expected] of Object.entries(LEDGER)) {
			const actual = byFile.get(name);
			for (const channel of Object.keys(expected) as CorpusChannel[]) {
				const actualSorted = [...(actual?.[channel] ?? [])].sort();
				const expectedSorted = [...expected[channel]].sort();
				if (JSON.stringify(actualSorted) !== JSON.stringify(expectedSorted)) {
					violations.push(
						`${name} ${channel}: ledger drift — exact multiset pin expected [${expectedSorted.join(", ")}], found [${actualSorted.join(", ")}]`,
					);
				}
			}
		}
		for (const [name, found] of byFile) {
			if (name in LEDGER) continue;
			for (const channel of Object.keys(found) as CorpusChannel[]) {
				for (const specifier of found[channel]) {
					violations.push(
						`${name}: UNSANCTIONED ${channel} site "${specifier}" — no expo native-module resolution outside the pinned ledger (§A/F-7-2)`,
					);
				}
			}
		}
		assert.deepEqual(
			violations,
			[],
			"§A invariant (AST-walker engine): the swept corpus is PARSED per-extension (.ts/.tsx TypeScript grammar) — every expo native-module resolution site across the four syntactic channel classes " +
				"(static import, export-from re-export, call-time require incl. TS import-assignment, dynamic import) carries a StringLiteral-family specifier whose text the parser resolves, and is confined to the pinned " +
				"per-file/per-channel exact-multiset ledger both ways (new site = RED NAMED; vacated site = RED NAMED); comments/whitespace/parens/quote-style/escapes are parser-level non-events and comment-bait is inert; " +
				"ANY non-literal first argument at a channel site, value-position use of the ambient require binding in its direct-tooling forms, and the direct eval(/new Function( spellings are RED BY CONSTRUCTION naming file+channel; " +
				"trailing arguments (import attributes, second argument, trailing comma) cannot hide a site — first-argument discrimination is tree-level; a corpus file that fails to parse is RED NAMED, never skipped; " +
				'the recorded residual classes are deliberate-adversary territory, accepted and never load-bearing: R1 code-as-data beyond the direct spellings (member/indirect/aliased eval & Function forms, string-assembled callees such as globalThis["req"+"uire"], constructor-chain smuggling — no token-level closure exists for any parser-only engine); R2 node:module createRequire channel fabrication; R3 rename-destructure require alias; ' +
				"hygiene notes, not load-bearing: biome quoteStyle double-quote rewrite, tsc TS2554 require-arity gate; " +
				`violations: ${violations.join("; ")}`,
		);
		console.log(
			`[§A AST] native resolution sites scanned: ${totalSites}; corpus files: ${corpus.length}`,
		);
	});

	test("Given the pinned native-module ledger, at least one sanctioned site is occupied", () => {
		const nativeSpecifier = /^(?:expo-sqlite(?:\/[\w/.-]*)?|expo-secure-store|expo-crypto)$/;
		const occupied = corpusText().flatMap(({ file, text }) =>
			scanCorpusFile(file, text).sites.filter(({ specifier }) => nativeSpecifier.test(specifier)),
		);
		assert.ok(
			occupied.length > 0,
			"ledger sites verified occupied (vacuity guard — an empty occupied ledger is never a pass)",
		);
	});

	test("A2-schema transition: entries is declared only by the Story 3.1 schema and runtime migration", () => {
		const corpus = corpusText();
		const offenders = [];
		for (const { file, text } of corpus) {
			const ddlSites = text.match(
				/create\s+table\b[^;]*\bentries\b|sqliteTable\(\s*"entries"|DROP\s+TABLE\b[^;]*\bentries\b/gi,
			);
			if (ddlSites && ddlSites.length > 0) offenders.push(basename(file));
		}
		assert.deepEqual(
			offenders.sort(),
			["chain.ts", "schema.ts"],
			"Story 3.1 must declare entries exactly at the schema and append-only runtime-chain boundaries;" +
				` offenders: ${offenders.join(", ")}`,
		);
	});

	test("§G boundary import specifier needle: exactly one exact public-entry specifier, code never string-produced", () => {
		const corpus = corpusText();
		const boundaries = corpus.filter(({ file }) => basename(file) === "init-failure-boundary.ts");
		assert.equal(
			boundaries.length,
			1,
			"init-failure-boundary.ts absent from the data layer corpus (§G failure surface; the boundary composes REAL QuietError + REAL seeded strings)",
		);
		assert.ok(boundaries[0], "boundary element present (count asserted above)");
		const source = boundaries[0].text;
		// Needle repair (DEV-in-flight, intent-preserving — loop step 5 recorded decision):
		// the original lookahead `(?!\/|\S)` after the closing quote is un-satisfiable
		// under the enforced biome `semicolons: "always"` shape (`";` follows the quote —
		// biome normalizes every alternate terminator shape away; verified empirically
		// against space-;/newline-;/import-attributes). The literal's own closing quote
		// already excludes every NEGATIVE the arm names: deep subpaths
		// (`...@forgetfuldrinker/domain/errors"`), suffixed aliases (`...domainXYZ"`), and
		// absolute/escaping specifiers all fail to match the quote-terminated literal; the
		// count assertion == 1 keeps the exact-public-entry pin. No assertion removed or
		// loosened; the second half (never string-produced code) is untouched.
		const specifierSites = source.match(/import\s[^;]*from\s+"@forgetfuldrinker\/domain"/g) ?? [];
		assert.equal(
			specifierSites.length,
			1,
			'§G: the boundary\'s domain import specifier is EXACTLY "@forgetfuldrinker/domain" (public entry, 2.2 Amendment #1 edge) —' +
				` deep-subpath/absolute specifiers are red; sites found: ${specifierSites.length}`,
		);
		assert.ok(
			!source.includes('"ERR_STORE_READ_FAILED"') && !source.includes("'ERR_STORE_READ_FAILED'"),
			"§G: ERR_STORE_READ_FAILED is never string-produced in the boundary — it is consumed as the domain public-entry value (exact-match code equality)",
		);
	});

	test("A1-securestore channel discipline (static half): key storage channel is expo-secure-store only", () => {
		const corpus = corpusText();
		const forbidden =
			/from\s+"(@react-native-async-storage\/async-storage|expo-file-system[^"]*|node:fs)"/g;
		const offenders = [];
		for (const { file, text } of corpus) {
			if (basename(file) === "connection.ts") continue; // composition root may import what it wires
			const matches = text.match(forbidden) ?? [];
			if (matches.length > 0) offenders.push(`${basename(file)}: ${matches.join(", ")}`);
		}
		assert.deepEqual(
			offenders,
			[],
			"storage channel discipline (§C): the key lives in expo-secure-store ONLY — " +
				"no AsyncStorage/file/env/node:fs channel beside the composition root; offenders: " +
				`${offenders.join("; ")}`,
		);
	});

	test("A2-schema import whitelist: schema.ts imports only pure domain and Drizzle modules", () => {
		const corpus = corpusText();
		const schemas = corpus.filter(({ file }) => basename(file) === "schema.ts");
		assert.equal(schemas.length, 1, "schema.ts absent from the data layer corpus (A2-schema)");
		assert.ok(schemas[0], "schema element present (count asserted above)");
		const staticImports = (source: string) => {
			const scan = scanCorpusFile("schema-import-census.ts", source);
			assert.equal(scan.syntaxError, null, `schema import census must parse: ${scan.syntaxError}`);
			return scan.staticImports;
		};
		const approved = [
			"@forgetfuldrinker/domain",
			"drizzle-orm",
			"drizzle-orm/sqlite-core",
		];
		const sites = staticImports(schemas[0].text);
		const violations = sites.filter((specifier) => !approved.includes(specifier));
		assert.deepEqual([...sites].sort(), approved, "schema.ts must retain the exact approved imports");
		assert.deepEqual(
			violations,
			[],
			"schema.ts stays node-safe composable: external imports limited to pure domain and Drizzle modules; " +
				`violations: ${violations.join("; ")}`,
		);
		const negativeMutants = [
			['import { poison } from "@evil/named-double";', "@evil/named-double"],
			["import { poison } from '@evil/named-single';", "@evil/named-single"],
			['import poison from "@evil/default";', "@evil/default"],
			["import * as poison from '@evil/namespace';", "@evil/namespace"],
			['import "@evil/side-effect-double";', "@evil/side-effect-double"],
			["import '@evil/side-effect-single';", "@evil/side-effect-single"],
		] as const;
		for (const [source, expectedSpecifier] of negativeMutants) {
			const mutantSites = staticImports(source);
			assert.deepEqual(mutantSites, [expectedSpecifier]);
			assert.deepEqual(
				mutantSites.filter((specifier) => !approved.includes(specifier)),
				mutantSites,
				`unapproved import must not escape the census: ${source}`,
			);
		}
		console.log(`[A2-schema whitelist] import sites scanned: ${sites.length}`);
	});
});
