import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { VERDICTS, type Verdict } from "@forgetfuldrinker/domain";
import {
	ActionBar,
	BipolarSlider,
	ChipGroup,
	DrillInHeader,
	QuietError,
	SectionLabel,
	VerdictSelector,
} from "@forgetfuldrinker/ui-native";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
	Alert,
	BackHandler,
	KeyboardAvoidingView,
	Platform,
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
	View,
} from "react-native";
import { createBackupSnapshotReader } from "../../../src/data/backup-read.ts";
import {
	decideFlavorTags,
	decideSliderValue,
	decideTextValue,
	type EditSaveDecisionInput,
	type EditStoredRow,
	listRetiredFlavorIds,
} from "../../../src/data/edit-form-decisions.ts";
import { readEntryRow } from "../../../src/data/entry-read.ts";
import { createEditUpdateRuntime, type EditUpdateRuntime } from "../../../src/data/entry-update.ts";
import { flavorOptions } from "../../../src/data/flavor-options.ts";
import { getOriginOptionsForType, originIdFromLabel } from "../../../src/data/origin-options.ts";
import { createStoreQuery, getStoreRuntime } from "../../../src/data/runtime-access.ts";
import { type JournalNotes, readJournal } from "../../../src/journal.ts";
import { createAnnouncementSerializer } from "../../../src/log/announcement-serializer.ts";
import { composeCaskLensAnnouncement } from "../../../src/log/flavor-picker.tsx";
import { Disclosure, Journal, useJournalScroll } from "../../../src/log/journal.tsx";
import {
	createAutoSnapshotEnqueuer,
	createPersistedReferenceFilePort,
} from "../../../src/services/backup/auto-snapshot.ts";
import {
	readRecordOwnedSnapshotMeta,
	serializeSnapshot,
} from "../../../src/services/backup/serializer.ts";
import { strings } from "../../../src/strings/en.ts";

// Story 4.7 (FR-23/FR-24; 2.3 edit-entry spec §2–10) — the edit form body over
// the 4.6 stub's preserved chrome: ID from ROUTE PARAMS ONLY, back-only
// DrillInHeader (title = the SAME frozen action-label cell the detail action
// bar uses), outside (tabs). Read-then-local-edit: ONE fresh read per landing
// on mount/param-change through the single-doorway seam with `cancelled` stale
// suppression — NO focus-return re-read (uncommitted edits outrank freshness;
// 4.8 owns durability). The monotonic firstReadLanded gate keeps pre-commit
// bare chrome; a missing/unreadable/rejected read (blank type, verdict outside
// the locked vocabulary, unparseable logged_at) funnels to the 4.6 full-page
// Quiet Error. Pre-fill is stored truth exactly via the edit-form-decisions
// module: unknown/retired flavor+origin ids and unknown nonblank types ride
// verbatim (no chip, never choices), stored `null` sliders stay hollow, stored
// `0` is a value, load never clears or seeds anything. The type re-key is the
// COMPONENT-OWNED adaptive clear-only-invalid cascade (adaptiveKey + the frozen
// logOriginRekeyAnnouncement through the page announcement serializer, exactly
// once per clearing transition) — capture's updateType is never imported,
// forked, or mirrored. All prior sections stay present in verification order,
// with additive Distillery or brand and Bottling name text controls beside the
// independent Name override. Their stored values pre-fill exactly, both inputs
// cap at 80, and the save boundary trims and maps blank to NULL. Token-only
// styling, no helper text, no spinner, no toast.
//
// Story 4.8 (FR-25/FR-26/FR-27/FR-28; AD-4) — the save/cancel/failure/
// interruption semantics over the preserved body plus its additive identity
// controls: a pinned single-action full-width Save bar (never disabled; every
// prior body/label contract stays intact above it), page-local dirty tracking (value-diff vs the
// loaded display values — the EXIT gate's predicate, deliberately distinct
// from the save's per-column stored-shape diff), the dual-path exit gate
// (DrillInHeader ✕ AND BackHandler hardware back gate the SAME arms: instant
// exit when clean; ONE OS-native "Discard changes?" confirm when dirty — no
// stacking; Keep editing preserves everything; Discard exits with zero
// writes), the save pipeline (touched-only projection → per-column stored-
// shape diff → one guarded FIFO UPDATE through the single-writer queue, or a
// harmless zero-write no-op; either outcome exits to the re-rendered Entry
// Detail whose parent 4.6 focus re-read IS the confirmation — no toast, no
// success announcement), the failure arm (a full-page Quiet Error with the
// frozen errorEntryWriteEdit copy is the page's ONLY content; the save input
// is HELD across the failure and Try again is exactly one user-initiated
// retry of the held write — no auto-retry; discard still wins over a retry),
// and layout-event preservation (rotation/keyboard toggle/dismiss/
// backgrounding clear NOTHING — dirty state is page-local component state,
// the keyboard never discards input, the focused field scrolls above the
// keyboard, Save stays pinned). The save runs on the additive entry-update
// seam over the boot-scoped singletons with ZERO DraftRuntime coupling (the
// draft singleton is the capture flow's row; this page persists through
// explicit saves only), and the real-save event is a pure emission seam
// (exactly one fire-and-forget event per committed real save — E7 owns
// consumption; zero consumers here).

const TYPE_LABELS: Record<string, string> = {
	scotch: strings.logTypeScotch,
	bourbon: strings.logTypeBourbon,
	rye: strings.logTypeRye,
	rum: strings.logTypeRum,
	irish: strings.logTypeIrish,
	american_single_malt: strings.logTypeAmericanSingleMalt,
	japanese: strings.logTypeJapanese,
	canadian: strings.logTypeCanadian,
	world_whisky: strings.logTypeWorldWhisky,
	other: strings.catalogTypeOther,
};

// The capture page's type corpora (logType* cells consumed — no new type copy):
// the PRIMARY six with the Other (+) expansion affordance, the four expanded
// corpus entries behind it.
const PRIMARY_TYPES = [
	{ id: "scotch", label: strings.logTypeScotch },
	{ id: "bourbon", label: strings.logTypeBourbon },
	{ id: "rye", label: strings.logTypeRye },
	{ id: "rum", label: strings.logTypeRum },
	{ id: "irish", label: strings.logTypeIrish },
	{ id: "other", label: strings.logTypeOtherExpanded },
] as const;

const EXPANDED_TYPES = [
	{ id: "american_single_malt", label: strings.logTypeAmericanSingleMalt },
	{ id: "japanese", label: strings.logTypeJapanese },
	{ id: "canadian", label: strings.logTypeCanadian },
	{ id: "world_whisky", label: strings.logTypeWorldWhisky },
] as const;

const EXPANDED_TYPE_IDS: ReadonlySet<string> = new Set(EXPANDED_TYPES.map((type) => type.id));

// The locked NFR-8 icon set — byte-identical to the capture/detail page maps
// (the vocabulary itself comes from the domain owner, never re-declared). The
// edit-mode SR labels are the 4.7 additive verdict cells (capture's
// "Save entry as X" cells are capture-specific and stay untouched).
const VERDICT_ICONS: Record<Verdict, string> = {
	Disliked: "👎",
	Fine: "😐",
	Liked: "👍",
	Loved: "⭐",
};

const VERDICT_EDIT_OPTIONS = VERDICTS.map((verdict) => ({
	value: verdict,
	word: verdict,
	icon: VERDICT_ICONS[verdict],
	accessibilityLabel:
		verdict === "Disliked"
			? strings.entryEditVerdictOptionDisliked
			: verdict === "Fine"
				? strings.entryEditVerdictOptionFine
				: verdict === "Liked"
					? strings.entryEditVerdictOptionLiked
					: strings.entryEditVerdictOptionLoved,
}));

// 2026-11-01 party-review amendment: the active lexicon's selectable ids — the
// `known` set for the retired-flavor note (`listRetiredFlavorIds`); resolved
// once at module scope from the same validated projection the picker renders.
const ACTIVE_FLAVOR_OPTION_IDS = flavorOptions.options.map((option) => option.id);

// Axis wiring mirrors capture exactly: the stored column → its endpoint labels,
// consumed from the string table (never re-added).
const SLIDER_AXES = [
	{
		key: "sliderSweetDry",
		column: "slider_sweet_dry",
		left: strings.logIntensitySweet,
		right: strings.logIntensityDry,
	},
	{
		key: "sliderLightFull",
		column: "slider_light_full",
		left: strings.logIntensityLight,
		right: strings.logIntensityFull,
	},
	{
		key: "sliderSmoothPunchy",
		column: "slider_smooth_punchy",
		left: strings.logIntensitySmooth,
		right: strings.logIntensityPunchy,
	},
] as const;

type SliderValueKey = (typeof SLIDER_AXES)[number]["key"];

// The page's touched-field keys for the slider axes (the decision module's
// FORM_FIELD_COLUMNS key shape — "sliders.<axis>").
const SLIDER_FIELD_KEYS: Record<SliderValueKey, string> = {
	sliderSweetDry: "sliders.sweetDry",
	sliderLightFull: "sliders.lightFull",
	sliderSmoothPunchy: "sliders.smoothPunchy",
};

// The locked UTC date compositions (page-owned, catalog-projection precedent):
// visible = the byte-identical 2.2 form behind the consumed entryDetailLogged
// Template cell (day + short month + full year, never local/relative); SR = the
// full-month composition behind the 4.7 additive not-editable template, which
// composes the PRD FR-23 string exactly for 30 July 2026.
const SHORT_MONTHS = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
] as const;

const LONG_MONTHS = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
] as const;

function composeLoggedLabels(value: unknown): { visible: string; spoken: string } | null {
	if (typeof value !== "string") return null;
	const date = new Date(value);
	if (!Number.isFinite(date.getTime())) return null;
	const short = SHORT_MONTHS[date.getUTCMonth()];
	const long = LONG_MONTHS[date.getUTCMonth()];
	if (short === undefined || long === undefined) return null;
	const day = `${date.getUTCDate()}`;
	const year = `${date.getUTCFullYear()}`;
	return {
		visible: strings.entryDetailLoggedTemplate.split("{date}").join(`${day} ${short} ${year}`),
		spoken: strings.entryEditLoggedNotEditableTemplate
			.split("{date}")
			.join(`${day} ${long} ${year}`),
	};
}

/** The name field's type-aware placeholder — a hint until touched, never a value. */
function composeNamePlaceholder(type: string): string {
	return strings.entryNameFallback.split("{type}").join(TYPE_LABELS[type] ?? type);
}

/** Present = nonblank after trim (the locked identity-fact presence rule). */
function presentTrimmedFact(value: unknown): string | null {
	const text = decideTextValue(value);
	if (text === null) return null;
	const trimmed = text.trim();
	return trimmed.length > 0 ? trimmed : null;
}

/**
 * The name field's derived display-name pre-fill (the story's recorded
 * decision): name_override (nonblank trimmed) else the space-join of present
 * distillery/expression, else EMPTY — the type-aware placeholder owns the
 * invitation (the `Untitled {Type}` fallback is a read-time composition, never
 * a fabricated field value). A changed Name writes only name_override; the
 * stored identity facts are corrected through their own explicit fields.
 */
function composeNamePreFill(data: Record<string, unknown>): string {
	const override = presentTrimmedFact(data.name_override);
	if (override !== null) return override;
	const facts = [presentTrimmedFact(data.distillery), presentTrimmedFact(data.expression)].filter(
		(value): value is string => value !== null,
	);
	return facts.length > 0 ? facts.join(" ") : "";
}

/**
 * The readable-row gate (T1/T2): a stored row is editable only with a nonblank
 * type, a verdict inside the locked vocabulary, and a parseable logged_at —
 * the detail projection's exact unreadable shapes. Malformed optionals never
 * block readability; they resolve absent through the decision module.
 */
function isReadableStoredRow(data: Record<string, unknown>): boolean {
	if (typeof data.type !== "string" || data.type.trim().length === 0) return false;
	if (typeof data.verdict !== "string" || !(VERDICTS as readonly string[]).includes(data.verdict))
		return false;
	if (typeof data.logged_at !== "string") return false;
	return Number.isFinite(new Date(data.logged_at).getTime());
}

/**
 * The loaded row's STORED shape (4.8): the exact values the save's per-column
 * diff compares against — nullable optionals as stored (string|number|null),
 * flavor tags as the stored JSON text (an already-parsed array re-serializes
 * defensively), never a parsed/projection shape.
 */
function buildStoredRow(data: Record<string, unknown>): EditStoredRow {
	const rawFlavorTags = data.flavor_tags;
	return {
		journal: readJournal(data),
		type: typeof data.type === "string" ? data.type : "",
		distillery: decideTextValue(data.distillery),
		expression: decideTextValue(data.expression),
		name_override: decideTextValue(data.name_override),
		origin: decideTextValue(data.origin),
		flavor_tags:
			typeof rawFlavorTags === "string"
				? rawFlavorTags
				: Array.isArray(rawFlavorTags)
					? JSON.stringify(rawFlavorTags)
					: null,
		slider_sweet_dry: decideSliderValue(data.slider_sweet_dry),
		slider_light_full: decideSliderValue(data.slider_light_full),
		slider_smooth_punchy: decideSliderValue(data.slider_smooth_punchy),
		verdict: typeof data.verdict === "string" ? data.verdict : "",
		notes: decideTextValue(data.notes),
		price_paid: decideTextValue(data.price_paid),
	};
}

/** Stored flavor tags: JSON text (an already-parsed array is accepted too). */
function parseStoredFlavorTags(value: unknown): unknown {
	if (typeof value !== "string") return value;
	try {
		return JSON.parse(value) as unknown;
	} catch {
		return null;
	}
}

interface EditFormState {
	journal: JournalNotes;
	verdict: Verdict;
	nameValue: string;
	nameTouched: boolean;
	distilleryValue: string;
	expressionValue: string;
	type: string;
	originSelection: string[];
	flavorSelection: string[];
	sliderSweetDry: number | null;
	sliderLightFull: number | null;
	sliderSmoothPunchy: number | null;
	notesValue: string;
	priceValue: string;
	loggedVisible: string;
	loggedSpoken: string;
}

/** T1 pre-fill: stored truth exactly — held ids verbatim, absent = absent, 0 = value. */
function buildEditFormState(data: Record<string, unknown>): EditFormState {
	const logged = composeLoggedLabels(data.logged_at) ?? { visible: "", spoken: "" };
	const storedOrigin = decideTextValue(data.origin);
	return {
		journal: readJournal(data),
		verdict: data.verdict as Verdict,
		nameValue: composeNamePreFill(data),
		nameTouched: false,
		distilleryValue: decideTextValue(data.distillery) ?? "",
		expressionValue: decideTextValue(data.expression) ?? "",
		type: typeof data.type === "string" ? data.type : "",
		originSelection: storedOrigin === null ? [] : [storedOrigin],
		flavorSelection: decideFlavorTags(parseStoredFlavorTags(data.flavor_tags)),
		sliderSweetDry: decideSliderValue(data.slider_sweet_dry),
		sliderLightFull: decideSliderValue(data.slider_light_full),
		sliderSmoothPunchy: decideSliderValue(data.slider_smooth_punchy),
		notesValue: decideTextValue(data.notes) ?? "",
		priceValue: decideTextValue(data.price_paid) ?? "",
		loggedVisible: logged.visible,
		loggedSpoken: logged.spoken,
	};
}

/** The plain-language SR position, composed exactly as capture composes it. */
function sliderValueText(value: number | null, left: string, right: string): string {
	return value === null
		? strings.logIntensityUnanswered
		: value === 0
			? left
			: value === 1
				? right
				: value === 0.5
					? strings.logIntensityMidway.replace("{left}", left).replace("{right}", right)
					: strings.logIntensityCloser.replace("{pole}", value < 0.5 ? left : right);
}

/**
 * 4.8 S1 — the exit gate's dirty predicate: ANY form value differs from its
 * loaded display value (S11's layout events mutate nothing, so they can never
 * flip it). Deliberately NOT the save's per-column stored-shape diff — the two
 * authorities differ (a facts-join name cleared is dirty yet saves as a
 * no-op), and each owns its own decision seam.
 */
function formDiffersFromLoaded(current: EditFormState, loaded: EditFormState): boolean {
	return (
		current.verdict !== loaded.verdict ||
		current.nameValue !== loaded.nameValue ||
		current.distilleryValue !== loaded.distilleryValue ||
		current.expressionValue !== loaded.expressionValue ||
		current.type !== loaded.type ||
		current.originSelection.join("\u0000") !== loaded.originSelection.join("\u0000") ||
		JSON.stringify(current.journal) !== JSON.stringify(loaded.journal) ||
		current.flavorSelection.join("\u0000") !== loaded.flavorSelection.join("\u0000") ||
		current.sliderSweetDry !== loaded.sliderSweetDry ||
		current.sliderLightFull !== loaded.sliderLightFull ||
		current.sliderSmoothPunchy !== loaded.sliderSmoothPunchy ||
		current.notesValue !== loaded.notesValue ||
		current.priceValue !== loaded.priceValue
	);
}

const tapTargetMin =
	Platform.OS === "ios" ? platformConstants.tapTarget.minPt : platformConstants.tapTarget.minDp;
const IDENTITY_INPUT_MAX_LENGTH = 80;

export default function EntryEditScreen() {
	// The doorway single input is typed at the param (the [id] segment is a
	// required string; the undefined guard below stays a safety net, never a
	// contract).
	const { id } = useLocalSearchParams<{ id: string }>();
	const [firstReadLanded, setFirstReadLanded] = useState(false);
	const [readFailed, setReadFailed] = useState(false);
	const journalScroll = useJournalScroll();
	const [form, setForm] = useState<EditFormState | null>(null);
	const [typesExpanded, setTypesExpanded] = useState(false);
	// Story 4.8 — S10's failure arm: the save's error surface is page-local;
	// the held save input lives in the update runtime, never in this flag.
	const [saveFailed, setSaveFailed] = useState(false);
	// 4.8 save-session refs: the loaded row's STORED shape + display-name
	// baseline + the pre-fill snapshot (the exit gate's dirty baseline), the
	// touched-field keys (the save's MAY-change set), the current dirty truth
	// for the stable back handler, the twice-consulted Discard probe's request
	// flag, the one-dialog guard, and the one-attempt-per-tap busy gate.
	const storedRowRef = useRef<EditStoredRow | null>(null);
	const loadedNameRef = useRef("");
	const loadedFormRef = useRef<EditFormState | null>(null);
	const touchedKeysRef = useRef<ReadonlySet<string>>(new Set<string>());
	const dirtyRef = useRef(false);
	const discardRequestedRef = useRef(false);
	const confirmOpenRef = useRef(false);
	const backHandlerActiveRef = useRef(true);
	const saveBusyRef = useRef(false);
	const updateRuntimeRef = useRef<EditUpdateRuntime | null>(null);
	// ADV-3.4-02 house rule: EVERY announcement from this screen routes through
	// ONE page-local serializer (the re-key copy, the flavor expansion) — fresh
	// per mount, cancelled on unmount.
	const announcer = useMemo(() => createAnnouncementSerializer(), []);
	useEffect(() => () => announcer.cancel(), [announcer]);

	// One fresh read per landing (mount/param-change) with `cancelled` stale
	// suppression — deliberately NOT useFocusEffect: a focus-return re-read
	// would clobber uncommitted dirty edits (4.8's save owns durability; no
	// nested flow exists). The parent detail page keeps its own lifecycle.
	useEffect(() => {
		if (id === undefined) return;
		let cancelled = false;
		void readEntryRow(createStoreQuery(), id).then(
			(row) => {
				if (cancelled) return;
				if (row !== null && isReadableStoredRow(row.data)) {
					// Wave-1 remediation (C01 cont.): a stored `other` id — the 3.9
					// verdict-only-save class — joins the recorded silent
					// expanded-corpus load class. Without it the Other chip renders
					// selected over a CLOSED corpus whose re-tap is the component's
					// single-select [] (the page's T3 no-op), leaving the four
					// expanded-family types unreachable. Opening the corpus at load
					// clears/seeds NOTHING (the selection stays [other]; T3's guard
					// and load-never-clears untouched) — the same silent-expansion
					// decision the stored expanded-family types already ride.
					const storedType = typeof row.data.type === "string" ? row.data.type : "";
					setTypesExpanded(storedType === "other" || EXPANDED_TYPE_IDS.has(storedType));
					// 4.8: a new landing is a NEW save session — the stored-shape
					// baseline, the display-name baseline, and the pre-fill
					// snapshot freeze here; the touched set and the failure arm
					// reset (load never carries a previous session's state).
					const loaded = buildEditFormState(row.data);
					setForm(loaded);
					storedRowRef.current = buildStoredRow(row.data);
					loadedNameRef.current = composeNamePreFill(row.data);
					loadedFormRef.current = loaded;
					touchedKeysRef.current = new Set<string>();
					discardRequestedRef.current = false;
					confirmOpenRef.current = false;
					saveBusyRef.current = false;
					setSaveFailed(false);
					// Wave-1 remediation (C07 cont.): the error arm is per-landing,
					// not a page-lifetime latch — a later param change re-reads, and
					// THIS success branch clears the previous landing's failure so
					// the form can paint again (T2→form across a param change).
					setReadFailed(false);
					setFirstReadLanded(true);
				} else {
					setReadFailed(true);
					setFirstReadLanded(true);
				}
			},
			() => {
				// A rejected statement is the not-found shape at this seam — the
				// screen owns the rendering: the full-page Quiet Error.
				if (cancelled) return;
				setReadFailed(true);
				setFirstReadLanded(true);
			},
		);
		return () => {
			cancelled = true;
		};
	}, [id]);

	// Story 4.8 — the update runtime composes on the SAME boot-scoped
	// singletons as the 3.9 capture save (AD-14: one long-lived connection,
	// one single-writer queue) with ZERO DraftRuntime coupling; the
	// composition-root failure channel stays silent, observed, counted.
	// Story 7.2 (FR-42): this root is the 4.8 real-save hook's FIRST consumer —
	// each committed real save (a zero-diff save is the harmless no-op and
	// never emits) is handed to the backup enqueue adapter (THE process-level
	// snapshot-writer instance; eligibility re-read from persisted meta AT the
	// event). Strictly post-commit and fire-and-forget: the save path never
	// awaits or fails because of backup work (FR-43); zero UI, zero copy.
	useEffect(() => {
		const runtime = getStoreRuntime();
		if (!runtime) return;
		const autoSnapshot = createAutoSnapshotEnqueuer({
			meta: runtime.meta,
			readEntries: createBackupSnapshotReader(createStoreQuery()).readEntries,
			readRecordMeta: () => readRecordOwnedSnapshotMeta(runtime.meta),
			serialize: serializeSnapshot,
			filePort: createPersistedReferenceFilePort(runtime.meta),
			clock: () => new Date().toISOString(),
			// Remediation wave 1: THE store runtime's single-writer FIFO — the
			// snapshot's run-time read and bookkeeping upserts dispatch through
			// it, so they never execute inside an open save transaction.
			writeQueue: runtime.writeQueue,
		});
		const updates = createEditUpdateRuntime({
			database: runtime.database,
			writeQueue: runtime.writeQueue,
			onRealSave: autoSnapshot.onRealSave,
		});
		updates.setSaveErrorObserver(() => undefined);
		updateRuntimeRef.current = updates;
		return () => {
			updates.setSaveErrorObserver(null);
			updateRuntimeRef.current = null;
		};
	}, []);

	// 4.8 — S1 dirty tracking: the exit gate's predicate is the VALUE diff
	// against the loaded display values (never presentational state). Mirrored
	// into a ref so the referentially stable back handler reads CURRENT truth.
	useEffect(() => {
		dirtyRef.current =
			form !== null &&
			loadedFormRef.current !== null &&
			formDiffersFromLoaded(form, loadedFormRef.current);
	});

	// Field handlers — referentially stable (4.1 lesson); every mutation is
	// page-local state with zero persisted effects, and each marks its field
	// key touched (4.8: the save's MAY-change set — page-local dirty tracking).
	const onVerdictSelect = useCallback((value: string) => {
		touchedKeysRef.current = new Set(touchedKeysRef.current).add("verdict");
		setForm((previous) =>
			previous === null ? previous : { ...previous, verdict: value as Verdict },
		);
	}, []);
	const onNameChange = useCallback((text: string) => {
		// Until-touched: the first input freezes the placeholder semantics (a
		// hint, never a label or value); clearing to empty is valid everywhere.
		touchedKeysRef.current = new Set(touchedKeysRef.current).add("name");
		setForm((previous) =>
			previous === null ? previous : { ...previous, nameValue: text, nameTouched: true },
		);
	}, []);
	const onDistilleryChange = useCallback((text: string) => {
		touchedKeysRef.current = new Set(touchedKeysRef.current).add("distillery");
		setForm((previous) =>
			previous === null
				? previous
				: { ...previous, distilleryValue: text.slice(0, IDENTITY_INPUT_MAX_LENGTH) },
		);
	}, []);
	const onExpressionChange = useCallback((text: string) => {
		touchedKeysRef.current = new Set(touchedKeysRef.current).add("expression");
		setForm((previous) =>
			previous === null
				? previous
				: { ...previous, expressionValue: text.slice(0, IDENTITY_INPUT_MAX_LENGTH) },
		);
	}, []);
	const onTypeSelectionChange = useCallback((values: string[]) => {
		// T3: a re-tap/deselect attempt (empty selection) is a NO-OP — the
		// required type is never cleared (the component's single-select re-tap
		// yields []; only an explicit tap on another type re-keys).
		const nextType = values[0];
		if (nextType === undefined) return;
		touchedKeysRef.current = new Set(touchedKeysRef.current).add("type");
		if (nextType === "other") setTypesExpanded(true);
		setForm((previous) => (previous === null ? previous : { ...previous, type: nextType }));
	}, []);
	const onOriginSelectionChange = useCallback((values: string[]) => {
		// The component-owned adaptive effect drives clears ([]) and taps — the
		// page only stores the resulting selection (never re-implements FR-24).
		touchedKeysRef.current = new Set(touchedKeysRef.current).add("origin");
		setForm((previous) =>
			previous === null ? previous : { ...previous, originSelection: values },
		);
	}, []);
	const onOriginResetAnnouncement = useCallback(() => {
		announcer.announce(strings.logOriginRekeyAnnouncement);
	}, [announcer]);
	const onFlavorSelectionChange = useCallback((values: string[]) => {
		touchedKeysRef.current = new Set(touchedKeysRef.current).add("flavorTags");
		setForm((previous) =>
			previous === null ? previous : { ...previous, flavorSelection: values },
		);
	}, []);
	const onSliderValueChange = useCallback((key: SliderValueKey, value: number) => {
		touchedKeysRef.current = new Set(touchedKeysRef.current).add(SLIDER_FIELD_KEYS[key]);
		setForm((previous) => (previous === null ? previous : { ...previous, [key]: value }));
	}, []);
	const onNotesChange = useCallback((text: string) => {
		touchedKeysRef.current = new Set(touchedKeysRef.current).add("notes");
		setForm((previous) => (previous === null ? previous : { ...previous, notesValue: text }));
	}, []);
	const onPriceChange = useCallback((text: string) => {
		touchedKeysRef.current = new Set(touchedKeysRef.current).add("pricePaid");
		setForm((previous) => (previous === null ? previous : { ...previous, priceValue: text }));
	}, []);

	// Cask-complete flavors (2026-10-31): the ONE composed SR announcement per
	// cask-lens activation commit — null→cask AND cask→cask alike (the capture
	// page's handleCaskLensChange discipline; the retired "(+ more)" expander
	// announcement is gone with it). Lens clears, tile taps, search, and
	// renders never announce.
	const activeCaskPrev = useRef<string | null>(null);
	const onCaskLensChange = useCallback(
		(caskId: string | null) => {
			if (caskId !== null && activeCaskPrev.current !== caskId) {
				announcer.announce(composeCaskLensAnnouncement(caskId));
			}
			activeCaskPrev.current = caskId;
		},
		[announcer],
	);

	// 2026-11-01 party-review amendment (founder ruling; deferred-work ledger):
	// the READ-ONLY retired-flavor note — stored flavors the current lexicon no
	// longer offers stay in the selection verbatim (never tiles, never choices;
	// the save seam is untouched) but must be VISIBLE for review before a
	// save. Composed display furniture only: no interactions, no
	// announcements; {tags} fills with the RAW stored ids (verbatim function
	// replacement — never a string fill that would expand `$` patterns), the
	// quiet muted-text precedent.
	const retiredFlavorIds = useMemo(
		() =>
			form === null ? [] : listRetiredFlavorIds(form.flavorSelection, ACTIVE_FLAVOR_OPTION_IDS),
		[form],
	);
	const intensityCount =
		form === null ? 0 : SLIDER_AXES.filter(({ key }) => form[key] !== null).length;
	const retiredFlavorsNote =
		retiredFlavorIds.length > 0
			? strings.entryEditRetiredFlavorsNote.replace("{tags}", () => retiredFlavorIds.join(", "))
			: null;

	// ─── Story 4.8: FR-26 dual-path exit gate (S2–S5) ───
	// An explicit Discard ALWAYS wins over an in-flight save (S9): the flag is
	// the save runtime's twice-consulted cancel probe (pre-enqueue + job
	// start), so a save can never commit against the discard — zero writes,
	// zero timestamp change, catalog order undisturbed.
	const discardAndExit = useCallback(() => {
		confirmOpenRef.current = false;
		discardRequestedRef.current = true;
		router.back();
	}, []);

	// The ONE OS-native confirm (3.8 precedent): frozen title, verb actions
	// (Keep safe / Discard destructive), never bare OK/Cancel; exactly one
	// dialog — a second gated exit while the confirm is open never stacks.
	// Wave-1 remediation (exit-gate-dismiss-latch): the Android OPTIONS object
	// carries onDismiss — RN 0.86.2 fires ONLY that callback on a hardware-back
	// dismissal (Alert.js: `options && options.onDismiss && options.onDismiss()`;
	// with no options object the dismissal fired nothing and this one-dialog
	// latch stayed closed, silently swallowing every later dirty exit — the
	// stranded-user class). Dismissal acts as Keep: the form stays, nothing is
	// written, the latch re-arms, and the next gated exit re-confirms (the
	// C02 re-arm arm pins the semantics; the no-stacking arm is unchanged).
	const showDiscardConfirmation = useCallback(() => {
		if (confirmOpenRef.current) return;
		confirmOpenRef.current = true;
		Alert.alert(
			strings.entryEditDiscardConfirmTitle,
			undefined,
			[
				{
					text: strings.entryEditKeepEditingAction,
					style: "cancel",
					onPress: () => {
						confirmOpenRef.current = false;
					},
				},
				{
					text: strings.entryEditDiscardConfirmAction,
					style: "destructive",
					onPress: discardAndExit,
				},
			],
			{
				onDismiss: () => {
					confirmOpenRef.current = false;
				},
			},
		);
	}, [discardAndExit]);

	// Both OS back paths gate the SAME arms: clean exits instantly (S5); dirty
	// consumes the event and shows the ONE frozen confirmation (S2). The gate
	// stays live during Saving — the exit decision always precedes it.
	useEffect(() => {
		const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
			if (!backHandlerActiveRef.current) return false;
			if (!dirtyRef.current) return false;
			showDiscardConfirmation();
			return true;
		});
		return () => {
			backHandlerActiveRef.current = false;
			subscription.remove();
		};
	}, [showDiscardConfirmation]);

	const requestExit = () => {
		if (dirtyRef.current) {
			showDiscardConfirmation();
			return;
		}
		router.back();
	};

	// ─── Story 4.8: FR-25 save pipeline (S6–S8) + FR-27 failure arm (S10) ───
	// Save is ALWAYS enabled: a zero-diff save is the harmless no-op (zero
	// writes, no timestamp, no backup trigger) and still exits to the
	// re-rendered Entry Detail — the confirmation (no toast, no success
	// announcement anywhere). A failure raises the page's ONLY error: the
	// full-page Quiet Error replaces the form; the save input is HELD in the
	// update runtime and Try again is exactly ONE user-initiated retry of the
	// held write — no auto-retry, and the Discard probe stays armed so a
	// discard still wins over a retry. The composed input is the touched-only
	// projection's decision input: current values, the touched field keys, the
	// loaded row's STORED shape, and the display-name baseline.
	const composeEditSaveInput = (): EditSaveDecisionInput | null => {
		const stored = storedRowRef.current;
		if (form === null || stored === null || id === undefined) return null;
		return {
			id,
			form: {
				verdict: form.verdict,
				name: form.nameValue,
				type: form.type,
				origin: form.originSelection[0] ?? null,
				// Stored identity facts are edited independently of the display override.
				// The touched-only projection trims them and maps blank to NULL.
				distillery: form.distilleryValue,
				expression: form.expressionValue,
				flavorTags: [...form.flavorSelection],
				journal: form.journal,
				sliders: {
					sweetDry: form.sliderSweetDry,
					lightFull: form.sliderLightFull,
					smoothPunchy: form.sliderSmoothPunchy,
				},
				// Cleared nullable text composes explicit NULL (the stored shape).
				notes: form.notesValue === "" ? null : form.notesValue,
				pricePaid: form.priceValue === "" ? null : form.priceValue,
			},
			touched: [...touchedKeysRef.current],
			stored,
			loadedName: loadedNameRef.current,
		};
	};

	const settleSave = (outcome: "saved" | "no-op" | "cancelled") => {
		saveBusyRef.current = false;
		// An explicit Discard always wins — never exit or retry against it.
		if (discardRequestedRef.current) return;
		if (outcome === "cancelled") return;
		setSaveFailed(false);
		// Saved AND no-op exit identically: the parent's 4.6 focus re-read
		// re-renders truth — the confirmation (no toast, no announcement).
		router.back();
	};

	const attemptSave = async () => {
		const updates = updateRuntimeRef.current;
		const input = composeEditSaveInput();
		if (updates === null || input === null || saveBusyRef.current) return;
		saveBusyRef.current = true;
		try {
			const outcome = await updates.saveEdits(input, {
				isCancelled: () => discardRequestedRef.current,
			});
			settleSave(outcome);
		} catch {
			// ERR_ENTRY_WRITE_FAILED is this page's ONLY error (NFR-9): the
			// full-page Quiet Error arm below. The input stays HELD in the
			// runtime (nothing lost); the retry is user-initiated only.
			saveBusyRef.current = false;
			if (discardRequestedRef.current) return;
			setSaveFailed(true);
		}
	};

	const retryHeldSave = async () => {
		const updates = updateRuntimeRef.current;
		if (updates === null || saveBusyRef.current) return;
		if (updates.heldEdits() === null) return;
		saveBusyRef.current = true;
		try {
			const outcome = await updates.retryEdits({
				isCancelled: () => discardRequestedRef.current,
			});
			settleSave(outcome);
		} catch {
			saveBusyRef.current = false;
			if (discardRequestedRef.current) return;
			setSaveFailed(true);
		}
	};

	const onSavePress = () => {
		void attemptSave();
	};

	const onRetryPress = () => {
		void retryHeldSave();
	};

	// T10 — pre-first-commit: bare drill-in chrome ONLY (no form, no error —
	// the false-state paint the monotonic gate fences; the gate never resets).
	if (!firstReadLanded) {
		return (
			<View className="flex-1 bg-bg-base">
				<DrillInHeader
					exit={{
						kind: "back",
						accessibilityLabel: strings.backActionLabel,
						onPress: () => router.back(),
					}}
				/>
			</View>
		);
	}

	// T2 — the missing/unreadable/rejected arm: the 4.6 full-page Quiet Error
	// is the page's ONLY content (frozen message + Back; the internal
	// ERR_ENTRY_NOT_FOUND code never renders; no form furniture).
	if (readFailed || form === null) {
		return (
			<View className="flex-1 bg-bg-base">
				<DrillInHeader
					exit={{
						kind: "back",
						accessibilityLabel: strings.backActionLabel,
						onPress: () => router.back(),
					}}
				/>
				<QuietError
					variant="full-page"
					message={strings.errorEntryNotFound}
					action={{
						label: strings.errorEntryNotFoundAction,
						onPress: () => router.back(),
					}}
				/>
			</View>
		);
	}

	// 4.8 S10 — the save's failure arm: the full-page Quiet Error is the
	// page's ONLY content (the frozen errorEntryWriteEdit copy + the frozen
	// Try again action; ERR_ENTRY_WRITE_FAILED never renders; no form
	// furniture, no spinner). The held save input + dirty values are retained
	// (nothing lost), Try again is exactly ONE user-initiated retry of the
	// held write, and the chrome exit stays gated so a discard still wins
	// over a retry.
	if (saveFailed) {
		return (
			<View className="flex-1 bg-bg-base">
				<DrillInHeader
					exit={{
						kind: "back",
						accessibilityLabel: strings.backActionLabel,
						onPress: requestExit,
					}}
				/>
				<QuietError
					variant="full-page"
					message={strings.errorEntryWriteEdit}
					action={{
						label: strings.errorEntryWriteEditAction,
						onPress: onRetryPress,
					}}
				/>
			</View>
		);
	}

	const typeOptions = (() => {
		const primary = PRIMARY_TYPES.map((option) =>
			option.id === "other" ? { ...option, expanded: typesExpanded } : option,
		);
		return typesExpanded ? [...primary, ...EXPANDED_TYPES] : primary;
	})();
	const typeSelection = typeOptions.some((option) => option.id === form.type) ? [form.type] : [];
	// Artifact-derived origin corpus for the CURRENT type (never re-typed
	// literals); an unknown type owns an empty corpus — held ids ride verbatim.
	const originOptions = getOriginOptionsForType(form.type).map((label) => ({
		id: originIdFromLabel(label),
		label,
	}));

	return (
		<KeyboardAvoidingView
			className="flex-1 bg-bg-base"
			behavior={Platform.OS === "ios" ? "padding" : "height"}
		>
			<DrillInHeader
				exit={{
					kind: "back",
					accessibilityLabel: strings.backActionLabel,
					onPress: requestExit,
				}}
				title={strings.entryDetailEditLabel}
			/>
			{/* One full-screen avoidance boundary measures keyboard overlap for
			    both the form viewport and Save. The scroll flexes into the
			    remaining space; iOS has no second automatic keyboard inset.
			    keyboardShouldPersistTaps (2026-11-01 party finding): `handled`
			    so a flavor-tile tap with the flavor search keyboard open lands
			    immediately — never swallowed by the RN default dismissal. */}
			<ScrollView
				ref={journalScroll.scroll}
				onLayout={journalScroll.onLayout}
				onScroll={journalScroll.onScroll}
				scrollEventThrottle={16}
				testID="edit-flow-scroll"
				className="flex-1"
				contentContainerStyle={styles.content}
				keyboardShouldPersistTaps="handled"
			>
				{/* 2.3 §2 — Verdict: four equal options, the current pre-selected. */}
				<View style={styles.section}>
					<SectionLabel label={strings.entryEditVerdictLabel} />
					<VerdictSelector
						mode="edit"
						value={form.verdict}
						options={VERDICT_EDIT_OPTIONS}
						onSelect={onVerdictSelect}
					/>
				</View>
				{/* 2.3 §3 — Name: an independent display override; stored identity facts follow separately. */}
				<View style={styles.section}>
					<SectionLabel label={strings.entryEditNameLabel} />
					<TextInput
						accessibilityLabel={strings.entryEditNameLabel}
						placeholder={form.nameTouched ? undefined : composeNamePlaceholder(form.type)}
						placeholderTextColor={colors.textMuted}
						style={styles.field}
						value={form.nameValue}
						onChangeText={onNameChange}
					/>
				</View>
				<View style={styles.section}>
					<SectionLabel label={strings.logDistilleryLabel} />
					<TextInput
						testID="edit-flow-distillery-input"
						accessibilityLabel={strings.logDistilleryLabel}
						maxLength={IDENTITY_INPUT_MAX_LENGTH}
						style={styles.field}
						value={form.distilleryValue}
						onChangeText={onDistilleryChange}
					/>
				</View>
				<View style={styles.section}>
					<SectionLabel label={strings.logExpressionInputLabel} />
					<TextInput
						testID="edit-flow-expression-input"
						accessibilityLabel={strings.logExpressionInputLabel}
						maxLength={IDENTITY_INPUT_MAX_LENGTH}
						style={styles.field}
						value={form.expressionValue}
						onChangeText={onExpressionChange}
					/>
				</View>
				{/* 2.3 §4 — Type: single-select chips + Other (+) expansion. */}
				<View style={styles.section}>
					<SectionLabel label={strings.entryEditTypeLabel} />
					<ChipGroup
						mode="edit"
						selectionMode="single-select"
						options={typeOptions}
						selectedValues={typeSelection}
						onSelectionChange={onTypeSelectionChange}
						accessibilityLabel={strings.entryEditTypeLabel}
					/>
				</View>
				{/* 2.3 §5 — Origin: the component-owned adaptive re-key cascade. */}
				<View style={styles.section}>
					<SectionLabel label={strings.entryEditOriginLabel} />
					<ChipGroup
						mode="edit"
						selectionMode="adaptive-single-select"
						adaptiveKey={form.type}
						options={originOptions}
						selectedValues={form.originSelection}
						onSelectionChange={onOriginSelectionChange}
						onResetAnnouncement={onOriginResetAnnouncement}
						accessibilityLabel={strings.entryEditOriginLabel}
					/>
				</View>
				{/* 2.3 §6 — the read-only logged date: ONE non-interactive merged
				    element; visible byte-identical, SR = the not-editable
				    composition; keyboard focus order skips it. */}
				<Text accessible accessibilityLabel={form.loggedSpoken} style={styles.loggedDate}>
					{form.loggedVisible}
				</Text>
				{/* Each stage owns its selections. Unknown IDs survive unrelated edits. */}
				<View onLayout={journalScroll.notesLayout} style={styles.section}>
					<SectionLabel label={strings.journalHeading} />
					<Journal
						reveal={journalScroll.reveal}
						journal={form.journal}
						onJournalChange={(key, journal) => {
							touchedKeysRef.current = new Set(touchedKeysRef.current).add(key);
							const original = loadedFormRef.current?.journal[key];
							// A restored empty list and a null column both display as
							// unanswered. Reversing a toggle retains the original bytes.
							const next =
								journal[key] === null && Array.isArray(original) && original.length === 0
									? original
									: journal[key];
							setForm((previous) =>
								previous
									? { ...previous, journal: { ...previous.journal, [key]: next } }
									: previous,
							);
						}}
						testID="edit-flow-flavor-picker"
						selectedValues={form.flavorSelection}
						onSelectionChange={onFlavorSelectionChange}
						onCaskLensChange={onCaskLensChange}
					/>
					{retiredFlavorsNote === null ? null : (
						// The read-only retired-flavor note (2026-11-01 founder
						// ruling): stored ids the lexicon no longer offers are
						// HELD verbatim and shown — reviewable, still saved.
						<Text testID="edit-flow-retired-flavors" style={styles.retiredFlavorsNote}>
							{retiredFlavorsNote}
						</Text>
					)}
				</View>
				{/* 2.3 §8 — How intense: three edit-mode rows; hollow unset, zero
				    is a value; a type re-key never touches intensity. */}
				<View onLayout={journalScroll.intensityLayout} style={styles.section}>
					<Disclosure
						reveal={journalScroll.revealIntensity}
						id="journal-intensity"
						title={strings.entryDetailIntensityLabel}
						summary={
							intensityCount
								? strings.journalIntensityCount.replace("{count}", String(intensityCount))
								: ""
						}
					>
						{SLIDER_AXES.map(({ key, left, right }) => (
							<BipolarSlider
								key={key}
								mode="edit"
								value={form[key]}
								leftLabel={left}
								rightLabel={right}
								accessibilityLabel={strings.logIntensityAxis
									.replace("{left}", left)
									.replace("{right}", right)}
								getValueText={(value) => sliderValueText(value, left, right)}
								onValueChange={(value) => onSliderValueChange(key, value)}
							/>
						))}
					</Disclosure>
				</View>
				{/* 2.3 §9 — My notes: multiline, line breaks preserved, NO placeholder. */}
				<View style={styles.section}>
					<SectionLabel label={strings.entryDetailNotesLabel} />
					<TextInput
						accessibilityLabel={strings.entryDetailNotesLabel}
						multiline
						style={[styles.field, styles.fieldMultiline]}
						value={form.notesValue}
						onChangeText={onNotesChange}
					/>
				</View>
				{/* 2.3 §10 — Details: "Price paid" label left, free-form currency
				    as entered, empty valid. */}
				<View style={styles.section}>
					<SectionLabel label={strings.entryDetailDetailsLabel} />
					<Text style={styles.fieldLabel}>{strings.entryDetailPricePaidLabel}</Text>
					<TextInput
						accessibilityLabel={strings.entryDetailPricePaidLabel}
						keyboardType="numbers-and-punctuation"
						style={styles.field}
						value={form.priceValue}
						onChangeText={onPriceChange}
					/>
				</View>
			</ScrollView>
			{/* 2.3 §11 — the pinned single-action Save bar (4.8 FR-25):
				    full-width, NEVER disabled — a zero-diff save is the harmless
				    no-op — SR label = visible label, one merged accessibility
				    element (component-owned house rule), last in reading order.
				    The ActionBar stays AUTO-HEIGHT outside the only scroll, last
				    in the avoidance frame. Giving the bar a flex share would
				    leave unused space below Save and halve the form viewport. */}
			<ActionBar
				actions={[
					{
						key: "save",
						label: strings.entryEditSaveAction,
						onPress: onSavePress,
					},
				]}
			/>
		</KeyboardAvoidingView>
	);
}

const styles = StyleSheet.create({
	content: {
		paddingHorizontal: spacing["space-md"],
		paddingTop: spacing["space-lg"],
		paddingBottom: spacing["space-2xl"],
		gap: spacing["space-lg"],
	},
	section: {
		alignItems: "stretch",
		gap: spacing["space-sm"],
	},
	field: {
		minHeight: tapTargetMin,
		backgroundColor: colors.bgSurface,
		borderColor: colors.borderHairline,
		borderWidth: 1,
		borderRadius: spacing["space-xs"],
		paddingHorizontal: spacing["space-sm"],
		color: colors.textPrimary,
		fontSize: typeScale["text-md"],
	},
	fieldMultiline: {
		textAlignVertical: "top",
		paddingVertical: spacing["space-2xs"],
	},
	fieldLabel: {
		fontSize: typeScale["text-sm"],
		color: colors.textMuted,
	},
	loggedDate: {
		fontSize: typeScale["text-sm"],
		color: colors.textMuted,
	},
	// 2026-11-01 party-review amendment: the retired-flavor note line — quiet
	// display furniture (the loggedDate muted-text precedent), token-only.
	retiredFlavorsNote: {
		marginTop: spacing["space-xs"],
		fontSize: typeScale["text-sm"],
		color: colors.textMuted,
	},
});
