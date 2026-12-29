import { colors, platformConstants, spacing } from "@forgetfuldrinker/design-tokens";
import { VERDICTS, type Verdict } from "@forgetfuldrinker/domain";
import {
	BipolarSlider,
	ChipGroup,
	DrillInHeader,
	QuietError,
	SectionLabel,
	VerdictSelector,
} from "@forgetfuldrinker/ui-native";
import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
	AccessibilityInfo,
	Alert,
	AppState,
	BackHandler,
	findNodeHandle,
	Keyboard,
	KeyboardAvoidingView,
	Platform,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	Vibration,
	View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
	cancelAccessibilityFocus,
	requestAccessibilityFocus,
} from "../../modules/project015-accessibility-focus/index.ts";
import { TypeFeedbackBoundary } from "../../modules/project015-type-feedback/index.tsx";
import { createBackupSnapshotReader } from "../../src/data/backup-read.ts";
import type { DraftRuntime } from "../../src/data/connection.ts";
import { getDistilleriesForType } from "../../src/data/distillery-options.ts";
import {
	type DraftCaptureState,
	deriveRestoredExpansion,
	hasDraftUserContent,
	parseDraftPayload,
	serializeDraftPayload,
} from "../../src/data/draft-payload.ts";
import { readDraftRow } from "../../src/data/draft-read.ts";
import { readOwnDistilleryNames } from "../../src/data/entry-distillery-read.ts";
import { readOwnExpressions } from "../../src/data/entry-expression-read.ts";
import {
	createEntrySaveRuntime,
	type EntrySaveInput,
	type EntrySaveRuntime,
} from "../../src/data/entry-write.ts";
import { mintEntryUuidAsync } from "../../src/data/key.ts";
import {
	getOriginOptionsForType,
	getPreselectedOriginForType,
	originIdFromLabel,
} from "../../src/data/origin-options.ts";
import { createStoreQuery, getStoreRuntime } from "../../src/data/runtime-access.ts";
import { EMPTY_JOURNAL, JOURNAL_COLUMNS, type JournalNotes } from "../../src/journal.ts";
import { createAnnouncementSerializer } from "../../src/log/announcement-serializer.ts";
import { DistilleryPicker } from "../../src/log/distillery-picker.tsx";
import {
	ExpressionAutocompleteRow,
	ExpressionInput,
	narrowExpressionSuggestions,
} from "../../src/log/expression-autocomplete.tsx";
import { composeCaskLensAnnouncement } from "../../src/log/flavor-picker.tsx";
import { createIntensityState, projectIntensity } from "../../src/log/intensity-state.ts";
import { Disclosure, Journal, useJournalScroll } from "../../src/log/journal.tsx";
import {
	createTypeAnnouncementHandoff,
	type TypeAnnouncementActivation,
} from "../../src/log/type-announcement-handoff.ts";
import { decideExitAction } from "../../src/navigation/exit-destination.ts";
import {
	createAutoSnapshotEnqueuer,
	createPersistedReferenceFilePort,
} from "../../src/services/backup/auto-snapshot.ts";
import {
	readRecordOwnedSnapshotMeta,
	serializeSnapshot,
} from "../../src/services/backup/serializer.ts";
import { strings } from "../../src/strings/en.ts";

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

// ─── Story 3.9: verdict-as-save (FR-8/NFR-8/UX-DR2) ───
// The shared selector is copy-free: the locked words come from the domain
// vocabulary, the icons are the locked NFR-8 set, and the SR labels are the
// additive string keys — the screen owns every user-facing word.
const VERDICT_ICONS: Record<Verdict, string> = {
	Disliked: "👎",
	Fine: "😐",
	Liked: "👍",
	Loved: "⭐",
};

const VERDICT_SAVE_LABELS: Record<Verdict, string> = {
	Disliked: strings.logVerdictSaveDisliked,
	Fine: strings.logVerdictSaveFine,
	Liked: strings.logVerdictSaveLiked,
	Loved: strings.logVerdictSaveLoved,
};

const VERDICT_SELECTOR_OPTIONS = VERDICTS.map((verdict) => ({
	value: verdict,
	word: verdict,
	icon: VERDICT_ICONS[verdict],
	accessibilityLabel: VERDICT_SAVE_LABELS[verdict],
}));

/** The haptic tick on the save gesture (RN core Vibration — zero new dependency). */
const SAVE_TICK_MS = 10;

interface LogFlowDependencyState {
	distilleryFilterKey: string | null;
}

interface LogNewScreenProps {
	onDependencyStateChange?: (state: LogFlowDependencyState) => void;
}

// Shared across capture mounts for this JS runtime/native-module lifetime.
let nextOpenerFocusRequestId = 0;
// A remount in the middle of a save must read after its commit or recovery.
// The key scopes that ordering to the originating store, never another user.
const settlingSaves = new WeakMap<DraftRuntime, Promise<void>>();

export default function LogNewScreen({ onDependencyStateChange }: LogNewScreenProps = {}) {
	const [selectedType, setSelectedType] = useState<string | null>(null);
	const [selectedOrigin, setSelectedOrigin] = useState<string[]>([]);
	const journalScroll = useJournalScroll();
	const [journal, setJournal] = useState<JournalNotes>(EMPTY_JOURNAL);
	const [selectedFlavors, setSelectedFlavors] = useState<string[]>([]);
	const [intensity, setIntensity] = useState(createIntensityState);
	const intensityFields = projectIntensity(intensity);
	const answered = Object.values(intensity).filter((value) => value !== null).length;
	const intensitySummary = answered
		? strings.journalIntensityCount.replace("{count}", String(answered))
		: "";
	const [distilleryFilterKey, setDistilleryFilterKey] = useState<string | null>(null);
	const [typesExpanded, setTypesExpanded] = useState(false);
	// Story 3.2 picker state (supersedes the renderless seam as the picker contract;
	// the seam is retained unchanged as the Story 3.1 dependency-observer surface).
	const [ownDistilleries, setOwnDistilleries] = useState<readonly string[]>([]);
	const [pickerOpen, setPickerOpen] = useState(false);
	const distilleryOpenerRef = useRef<View | null>(null);
	const distilleryOverlayRef = useRef<View | null>(null);
	const dismissedPickerTagRef = useRef<number | null>(null);
	// The Back handler is registered once (no re-subscription per picker state);
	// it reads the CURRENT sheet state through this ref.
	const pickerOpenRef = useRef(pickerOpen);
	pickerOpenRef.current = pickerOpen;
	const previouslyPickerOpenRef = useRef(false);
	const focusScreenActiveRef = useRef(false);
	const pendingOpenerFocusRef = useRef<number | null>(null);
	const cancelPendingOpenerFocus = useCallback(() => {
		const requestId = pendingOpenerFocusRef.current;
		pendingOpenerFocusRef.current = null;
		if (requestId !== null) {
			void cancelAccessibilityFocus(requestId).catch(() => undefined);
		}
	}, []);
	useEffect(() => {
		const closed = previouslyPickerOpenRef.current && !pickerOpen;
		previouslyPickerOpenRef.current = pickerOpen;
		const opener = distilleryOpenerRef.current;
		if (
			Platform.OS !== "android" ||
			!closed ||
			!focusScreenActiveRef.current ||
			pickerOpenRef.current ||
			opener === null ||
			distilleryOpenerRef.current !== opener
		) {
			return;
		}
		const pickerTag = dismissedPickerTagRef.current;
		dismissedPickerTagRef.current = null;
		if (pickerTag === null) return;
		const tag = findNodeHandle(opener);
		if (tag === null || !Number.isInteger(tag) || tag <= 0) return;
		// React closure is only dispatch permission. Native removal/layout and all
		// original eligibility guards must precede the sole focus action.
		const requestId = ++nextOpenerFocusRequestId;
		pendingOpenerFocusRef.current = requestId;
		void requestAccessibilityFocus(tag, requestId, pickerTag)
			.catch(() => "native-error" as const)
			.then((outcome) => {
				if (pendingOpenerFocusRef.current !== requestId) return;
				switch (outcome) {
					case "action-accepted":
					case "already-focused":
					case "cancelled":
					case "superseded":
						pendingOpenerFocusRef.current = null;
						break;
					case "accessibility-inactive":
					case "target-missing":
					case "target-not-ready":
					case "action-rejected":
					case "native-unavailable":
					case "native-error":
						// Terminal failure closes native ownership; never retry or speak.
						cancelPendingOpenerFocus();
				}
			});
		return cancelPendingOpenerFocus;
	}, [pickerOpen, cancelPendingOpenerFocus]);
	const [selectedDistillery, setSelectedDistillery] = useState<string | null>(null);
	const [distilleryFilterText, setDistilleryFilterText] = useState("");
	const [otherActive, setOtherActive] = useState(false);
	const [otherText, setOtherText] = useState("");
	// Story 3.3 own-catalog expression autocomplete state: the census refreshes on
	// every focus landing; `expressionActive` turns true on first keystroke and
	// false on the cascade reset, so the row surfaces only against real input
	// intent and never survives a type re-key/deselect (R-3.3-01).
	const [ownExpressions, setOwnExpressions] = useState<readonly string[]>([]);
	const ownCensusEpochRef = useRef(0);
	const suggestionAnnouncementArmedRef = useRef(false);
	const [expressionText, setExpressionText] = useState("");
	const [expressionActive, setExpressionActive] = useState(false);
	// Story 3.9: verdict-as-save state — the saved morph lives on the tapped
	// button, the failure arm is the page's ONLY error surface, and
	// prefers-reduced-motion degrades the morph to an instant swap (UX-DR4).
	const [savedVerdict, setSavedVerdict] = useState<Verdict | null>(null);
	const [saving, setSaving] = useState(false);
	const [saveFailed, setSaveFailed] = useState(false);
	const [reduceMotion, setReduceMotion] = useState(false);
	const saveRuntimeRef = useRef<EntrySaveRuntime | null>(null);
	const saveBusyRef = useRef(false);
	const savedVerdictRef = useRef<Verdict | null>(null);
	savedVerdictRef.current = savedVerdict;
	const dependencyObserver = useRef(onDependencyStateChange);
	// Advisory remediation ADV-3.4-02 (A11Y-3.4-01): EVERY announcement from this
	// screen routes through ONE page-local serializer (re-key copy, reset
	// enumeration, 3.3 first-appearance, 3.2 sheet-open, 3.4 seed) so a
	// synchronously-fired pair can no longer be eaten by platform articulation —
	// the first copy fires immediately and the rest flush one at a time with an
	// inter-utterance gap, preserving push order. The instance is fresh per
	// mount (no module-level sticky timing state) and unmount cleanup cancels
	// the pending timer and any queued message.
	const announcer = useMemo(() => createAnnouncementSerializer(), []);
	useEffect(() => {
		return () => announcer.cancel();
	}, [announcer]);
	// Type copy waits for committed state AND the activated control's native
	// selected/click forwarding boundary. The local reservation is not TTS ack.
	const [typeAnnouncementBatch, setTypeAnnouncementBatch] = useState<{
		activation: TypeAnnouncementActivation | null;
		messages: string[];
	} | null>(null);
	const typeAnnouncementHandoff = useRef<ReturnType<typeof createTypeAnnouncementHandoff> | null>(
		null,
	);
	useEffect(() => {
		if (Platform.OS !== "android") return;
		const owner = createTypeAnnouncementHandoff((message, isEligible) =>
			announcer.announce(message, isEligible),
		);
		typeAnnouncementHandoff.current = owner;
		let live = true;
		let revision = 0;
		const subscription = AccessibilityInfo.addEventListener("screenReaderChanged", (enabled) => {
			revision += 1;
			owner.setEnabled(enabled);
		});
		const initialRevision = revision;
		void AccessibilityInfo.isScreenReaderEnabled()
			.then((enabled) => {
				if (live && revision === initialRevision) owner.setEnabled(enabled);
			})
			.catch(() => {
				// Unknown initial status cannot authorize retained speech. A later
				// real reader-state event can enable future intents; no time fallback.
				if (live && revision === initialRevision) owner.setEnabled(false);
			});
		return () => {
			live = false;
			owner.cancel();
			subscription?.remove();
			if (typeAnnouncementHandoff.current === owner) typeAnnouncementHandoff.current = null;
		};
	}, [announcer]);
	useEffect(() => {
		if (Platform.OS === "android" && typeAnnouncementBatch !== null) {
			typeAnnouncementHandoff.current?.commit(
				typeAnnouncementBatch.activation,
				typeAnnouncementBatch.messages,
			);
		}
	}, [typeAnnouncementBatch]);
	// Cask-complete flavors (2026-10-31): the ONE composed SR announcement per
	// cask-lens activation commit — null→cask AND cask→cask alike (the
	// 2026-11-01 audit: a lens switch must announce the newly shown lens too).
	// Lens clears, tile taps, search, and renders never announce; the utterance
	// names the cask + its resolved signature labels through the frozen template.
	const activeCaskPrev = useRef<string | null>(null);
	const handleCaskLensChange = useCallback(
		(caskId: string | null) => {
			if (caskId !== null && activeCaskPrev.current !== caskId) {
				announcer.announce(composeCaskLensAnnouncement(caskId));
			}
			activeCaskPrev.current = caskId;
		},
		[announcer],
	);
	const originOptions = selectedType
		? getOriginOptionsForType(selectedType).map((label) => ({
				id: originIdFromLabel(label),
				label,
			}))
		: [];
	const primaryTypeOptions = PRIMARY_TYPES.map((option) =>
		option.id === "other" ? { ...option, expanded: typesExpanded } : option,
	);

	useEffect(() => {
		dependencyObserver.current = onDependencyStateChange;
	}, [onDependencyStateChange]);

	useEffect(() => {
		dependencyObserver.current?.({ distilleryFilterKey });
	}, [distilleryFilterKey]);

	// Both own-record censuses derive from CURRENT entries truth on every focus
	// landing. Obsolete rows are unselectable immediately at that boundary, never
	// left on screen while the replacement reads are pending. A blur cancels its
	// landing and the epoch suppresses older responses. Failed reads retain their
	// established empty/settled behavior; no form or draft state is touched.
	useFocusEffect(
		useCallback(() => {
			focusScreenActiveRef.current = true;
			let cancelled = false;
			const epoch = ++ownCensusEpochRef.current;
			const isCurrent = () => !cancelled && ownCensusEpochRef.current === epoch;
			suggestionAnnouncementArmedRef.current = false;
			setOwnDistilleries([]);
			setOwnExpressions([]);
			void readOwnDistilleryNames(createStoreQuery()).then(
				(names) => {
					if (isCurrent()) setOwnDistilleries(names);
				},
				() => {
					if (isCurrent()) setOwnDistilleries([]);
				},
			);
			void readOwnExpressions(createStoreQuery()).then(
				(expressions) => {
					if (isCurrent()) setOwnExpressions(expressions);
				},
				() => {
					if (isCurrent()) setOwnExpressions([]);
				},
			);
			return () => {
				cancelled = true;
				focusScreenActiveRef.current = false;
				cancelPendingOpenerFocus();
			};
		}, [cancelPendingOpenerFocus]),
	);

	// Type cascade owns the picker reset (re-key AND deselect, visible and immediate):
	// selection, Other text/path, narrowing text, and the open sheet all clear in the
	// same transition as Origin, keying off the SAME type state so no stale corpus,
	// filter, or selection can survive a re-key (F-7-5/F-7-9 contract retained).
	// Orphaned-keyboard fix (2026-11-12 device defect): the sheet's Other path owns the
	// keyboard, and EVERY close path unmounts that input. Without this the IME lingered
	// with no focused target, covering the form and the pinned verdict bar — a tap on the
	// save gesture typed into the keyboard instead (reproduced on the owned AVD).
	const closeDistilleryPicker = useCallback(() => {
		const overlay = distilleryOverlayRef.current;
		const pickerTag =
			Platform.OS === "android" && focusScreenActiveRef.current && overlay !== null
				? findNodeHandle(overlay)
				: null;
		dismissedPickerTagRef.current =
			pickerTag !== null && Number.isInteger(pickerTag) && pickerTag > 0 ? pickerTag : null;
		Keyboard.dismiss();
		pickerOpenRef.current = false;
		setPickerOpen(false);
	}, []);

	const resetDistilleryPicker = () => {
		closeDistilleryPicker();
		setSelectedDistillery(null);
		setDistilleryFilterText("");
		setOtherActive(false);
		setOtherText("");
	};

	// Story 3.3: expression participates in the SAME dependent reset — the
	// entered value and any visible suggestion row clear in one transition
	// (re-key AND deselect), consistent with the distillery reset contract.
	const resetExpression = () => {
		setExpressionText("");
		setExpressionActive(false);
	};
	const handleExpressionChange = (next: string) => {
		if (saveBusyRef.current || savedVerdictRef.current !== null) return;
		suggestionAnnouncementArmedRef.current = true;
		markTouched("expression");
		setExpressionText(next);
		setExpressionActive(true);
	};
	// CR-3.8-02 remediation: a suggestion-row select is draft user content on the
	// SAME touched-field footing as typing — the tapped value wins the restore
	// race exactly like keystrokes do (the field is marked touched either way).
	const handleExpressionSuggestionSelect = (next: string) => {
		markTouched("expression");
		setExpressionText(next);
	};
	const expressionSuggestions = expressionActive
		? narrowExpressionSuggestions(ownExpressions, expressionText)
		: [];
	const suggestionsVisible = !pickerOpen && expressionSuggestions.length > 0;
	const suggestionsVisiblePrev = useRef(false);
	// Remediation wave 1 (A11Y-3.3-02): user-driven activation/narrowing announces
	// a hidden→visible materialization through the house channel. A census refresh
	// can change the same visibility, but is never announcement intent by itself.
	useEffect(() => {
		if (
			suggestionsVisible &&
			!suggestionsVisiblePrev.current &&
			suggestionAnnouncementArmedRef.current
		) {
			suggestionAnnouncementArmedRef.current = false;
			announcer.announce(strings.logExpressionSuggestionsAnnouncement);
		}
		suggestionsVisiblePrev.current = suggestionsVisible;
	}, [suggestionsVisible, announcer]);

	// ─── Story 3.8: draft continuity & discard (FR-9/FR-10, AD-4) ───
	// The projected payload covers user-entered values only (omit-when-unset,
	// fixed key order); dirtiness is the payload content predicate — never
	// presentational state (sheet, filter, expansion are not draft data).
	// The visible/saved value is trimmed (2026-11-04 defect fix): a custom maker
	// typed with surrounding whitespace used to persist verbatim and later
	// resurface as a visually identical own-record pin beside the clean name.
	const distilleryValue = otherActive ? otherText.trim() : (selectedDistillery ?? "").trim();
	const draftState: DraftCaptureState = {
		type: selectedType,
		origin: selectedOrigin[0] ?? null,
		flavors: selectedFlavors,
		journal,
		intensity,
		distillery: distilleryValue,
		expression: expressionText,
	};
	const draftPayload = serializeDraftPayload(draftState);
	const isDirty = hasDraftUserContent(draftState);
	// Fields the user has acted on since mount; the restore applies verbatim
	// only where the user has not (input landing before the async read wins).
	const touchedFieldsRef = useRef<Set<string>>(new Set());
	const [draftPhase, setDraftPhase] = useState<"reading" | "failed" | "ready">("reading");
	const draftReady = draftPhase === "ready";
	const draftReadyRef = useRef(draftReady);
	draftReadyRef.current = draftReady;
	const pendingVerdict = useRef<Verdict | null>(null);
	const markTouched = (...fields: string[]) => {
		if (draftPhase === "failed" && pendingVerdict.current === null) setDraftPhase("reading");
		for (const field of fields) touchedFieldsRef.current.add(field);
	};
	const isDirtyRef = useRef(isDirty);
	isDirtyRef.current = isDirty;
	// The last payload the schedule path accounted for. The all-unset payload is
	// pre-accounted so mounting never writes; a pure restore pre-accounts its
	// payload (byte-identical to the stored row — never re-written).
	const accountedPayloadRef = useRef("{}");
	const draftRuntimeRef = useRef<DraftRuntime | null>(null);
	const discardRequestedRef = useRef(false);
	const backHandlerActiveRef = useRef(true);
	// The verdict bar is pinned page chrome (outside any ActionBar), so it owns its
	// own bottom safe-area inset: without it the verdict words sat under the
	// gesture pill on the device (visually clipped, and a system-swipe hot zone).
	const insets = useSafeAreaInsets();

	// One runtime capture per mount (pre-boot renders resolve to a fresh form);
	// each mount begins a draft session, re-arming the seam after a previous
	// session's Discard (CR-3.8-01 remediation — suppression is session-scoped);
	// the write-failure observer registration preserves the silent, counted
	// channel — never a user-visible error (NFR-9).
	useEffect(() => {
		const draft = getStoreRuntime()?.draft ?? null;
		draftRuntimeRef.current = draft;
		draft?.setWriteErrorObserver(() => undefined);
		return () => {
			draft?.setWriteErrorObserver(null);
		};
	}, []);

	// Persist-on-interaction: every user-value change schedules the serialized
	// payload through the existing ≤500 ms trailing-edge scheduler; identical
	// payloads never re-schedule and the last payload wins (2.3 pins).
	useEffect(() => {
		if (!draftReady || discardRequestedRef.current || draftPayload === accountedPayloadRef.current)
			return;
		accountedPayloadRef.current = draftPayload;
		draftRuntimeRef.current?.scheduleWrite(draftPayload);
	}, [draftPayload, draftReady]);

	// Restore on mount, retrying a failed read only on interaction. Apply verbatim and silently
	// (no preselection, no cascade resets, no announcements). Fields the user
	// already acted on are skipped — user input wins over the stale restore.
	useEffect(() => {
		if (draftPhase !== "reading") return;
		let cancelled = false;
		const readForSession = async () => {
			const draft = draftRuntimeRef.current;
			const prior = draft && settlingSaves.get(draft);
			if (prior) await prior;
			if (cancelled || discardRequestedRef.current) return null;
			draft?.beginDraftSession();
			return readDraftRow(createStoreQuery());
		};
		void readForSession().then(
			(row) => {
				if (cancelled || discardRequestedRef.current) return;
				if (row === null) {
					setDraftPhase("ready");
					return;
				}
				const parsed = parseDraftPayload(row.draftEntry);
				const touched = touchedFieldsRef.current;
				const expansion = deriveRestoredExpansion(parsed);
				// Compare the merged form with what was actually read. Clearing
				// the final choice while waiting must replace a nonempty draft,
				// even though the current payload matches the initial "{}".
				accountedPayloadRef.current = serializeDraftPayload({
					...parsed,
					distillery: parsed.distillery.trim(),
				});
				if (!touched.has("type")) {
					setSelectedType(parsed.type);
					setDistilleryFilterKey(parsed.type);
					setTypesExpanded(expansion.typesExpanded);
				}
				// Origin/distillery/expression are type-dependent outcomes: a user
				// type transition owns them (preselection seed / cascade reset), so
				// the stale restore never overwrites that outcome.
				if (!touched.has("type") && !touched.has("origin")) {
					setSelectedOrigin(parsed.origin === null ? [] : [parsed.origin]);
				}
				const restored = parsed.journal;
				if (restored) {
					setJournal((current) => {
						const merged = { ...current };
						for (const key of JOURNAL_COLUMNS)
							if (!touched.has(key)) Object.assign(merged, { [key]: restored[key] });
						return merged;
					});
				}
				if (!touched.has("flavors")) {
					setSelectedFlavors([...parsed.flavors]);
				}
				if (!touched.has("intensity")) {
					setIntensity({
						sweetDry: parsed.intensity.sweetDry ?? null,
						lightFull: parsed.intensity.lightFull ?? null,
						smoothPunchy: parsed.intensity.smoothPunchy ?? null,
					});
				}
				if (!touched.has("type") && !touched.has("distillery")) {
					setSelectedDistillery(parsed.distillery === "" ? null : parsed.distillery);
				}
				if (!touched.has("type") && !touched.has("expression")) {
					setExpressionText(parsed.expression);
				}
				setDraftPhase("ready");
			},
			() => {
				if (cancelled || discardRequestedRef.current) return;
				// A failed read never proves an empty draft. Keep the form usable
				// and quiet until a save needs to be explicitly retried.
				setDraftPhase("failed");
				if (pendingVerdict.current !== null) {
					setSaveFailed(true);
					announcer.announce(strings.errorEntryWriteLog);
				}
			},
		);
		return () => {
			cancelled = true;
		};
	}, [draftPhase, announcer]);

	// Story 3.8: draft continuity & discard — the save seam composes on the SAME
	// runtime pieces (AD-14: one long-lived connection, one single-writer queue).
	// The screen builds its save runtime beside the draft runtime; the
	// composition-root failure channel stays silent, observed, counted.
	// Story 7.2 (FR-42): the capture save is the FIRST wired real-save source —
	// the mirrored 3.9 hook hands each committed save to the backup enqueue
	// adapter (THE process-level snapshot-writer instance; eligibility re-read
	// from persisted meta AT the event). The wiring is strictly post-commit and
	// fire-and-forget: the save path never awaits or fails because of backup
	// work (FR-43), and the automation renders nothing (zero UI, zero copy).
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
		const save = createEntrySaveRuntime({
			database: runtime.database,
			writeQueue: runtime.writeQueue,
			draft: runtime.draft,
			uuid: mintEntryUuidAsync,
			onRealSave: autoSnapshot.onRealSave,
		});
		save.setSaveErrorObserver(() => undefined);
		saveRuntimeRef.current = save;
		return () => {
			save.setSaveErrorObserver(null);
			saveRuntimeRef.current = null;
		};
	}, []);

	// Reduced motion (UX-DR4/NFR-12): resolve prefers-reduced-motion through the
	// RN accessibility API and track changes; a rejecting platform query (pre-boot
	// environments) never raises — the morph falls back to the animated arm.
	useEffect(() => {
		let cancelled = false;
		void AccessibilityInfo.isReduceMotionEnabled().then(
			(enabled) => {
				if (!cancelled) setReduceMotion(enabled);
			},
			() => {
				if (!cancelled) setReduceMotion(false);
			},
		);
		const subscription = AccessibilityInfo.addEventListener(
			"reduceMotionChanged",
			(enabled: boolean) => {
				setReduceMotion(enabled);
			},
		);
		return () => {
			cancelled = true;
			subscription.remove();
		};
	}, []);

	// Boundary flush on app background.
	useEffect(() => {
		const subscription = AppState.addEventListener("change", (nextAppState) => {
			if (nextAppState === "background") getStoreRuntime()?.draft.flushWrite();
		});
		return () => {
			subscription.remove();
		};
	}, []);

	// Boundary flush on navigation-away unmount — navigation alone NEVER clears
	// the row; after an explicit Discard the seam is suppressed (and this gate
	// keeps the flush suppressed too).
	useEffect(() => {
		return () => {
			if (!discardRequestedRef.current) draftRuntimeRef.current?.flushWrite();
		};
	}, []);

	// FR-10 exit: one helper for both cancel paths (the empty-draft ✕ and the
	// dirty confirmation's Discard). The flow is the navigation ROOT on a
	// first-ever open and on a draft resume, where a bare back() has nothing to
	// pop and only produces expo-router's "GO_BACK was not handled" warning —
	// the user stayed trapped on the form. History present ⇒ back (unchanged
	// exit); root ⇒ replace with the home Catalog surface (the launch table's
	// own non-resume destination). `=== true` normalizes at the page boundary so
	// the exit itself can never throw: any non-true history answer takes the
	// replace arm, which always leaves the flow.
	const exitLogFlow = useCallback(() => {
		const action = decideExitAction(router.canGoBack() === true);
		if (action.kind === "back") {
			router.back();
			return;
		}
		router.replace(action.destination);
	}, []);

	const discardAndExit = useCallback(() => {
		discardRequestedRef.current = true;
		pendingVerdict.current = null;
		if (draftReadyRef.current) draftRuntimeRef.current?.discardDraft();
		exitLogFlow();
	}, [exitLogFlow]);

	// Sheet dismissal without a selection (scrim tap / Android Back): closes the
	// sheet and keeps every entered value — it is not an exit and never writes.
	// Declared BEFORE the Back handler that consults it.
	const dismissDistilleryPicker = closeDistilleryPicker;

	const showDiscardConfirmation = useCallback(() => {
		Alert.alert(strings.logDiscardConfirmTitle, undefined, [
			{ text: strings.logDiscardKeepAction, style: "cancel" },
			{ text: strings.logDiscardDiscardAction, style: "destructive", onPress: discardAndExit },
		]);
	}, [discardAndExit]);

	// Both OS back paths gate the same arms: empty exits immediately (default
	// back), dirty consumes the event and shows the frozen confirmation. The open
	// distillery sheet is the FIRST consumer: Back dismisses the sheet only, and
	// never reaches the exit gate (device defect — Back used to fall through to a
	// discard prompt while the sheet was open).
	useEffect(() => {
		const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
			if (pickerOpenRef.current) {
				dismissDistilleryPicker();
				return true;
			}
			if (!backHandlerActiveRef.current) return false;
			if (!isDirtyRef.current) return false;
			showDiscardConfirmation();
			return true;
		});
		return () => {
			backHandlerActiveRef.current = false;
			subscription.remove();
		};
	}, [showDiscardConfirmation, dismissDistilleryPicker]);

	const requestExit = () => {
		if (isDirty) {
			showDiscardConfirmation();
			return;
		}
		exitLogFlow();
	};

	// ─── Story 3.9: verdict tap IS the save (FR-8; AD-4) ───
	// One gesture: haptic tick → atomic local write (entry INSERT + draft
	// DELETE in ONE transaction through the single-writer queue) → ✓ Saved
	// morph on the tapped button → catalog. Never blocked by validation; the
	// save is never gated on backup health or network (AD-4).
	const composeSaveInput = (verdict: Verdict): EntrySaveInput => {
		// Free-text identity facts are trimmed at the write boundary (2026-11-04):
		// a padded custom maker and a whitespace-only bottling used to persist
		// verbatim, resurfacing as visually identical pins / an empty-looking
		// bottling on later screens. Distillery already arrives trimmed.
		const expression = expressionText.trim();
		return {
			// Unset-type decision (remediation OB-8): a verdict-only tap with no type
			// records the sanctioned nonblank "other" type id — never a blank value
			// the 4.1 read-time naming contract would reject (its nonblank typeLabel
			// precondition); a selected type persists verbatim.
			type: selectedType ?? "other",
			origin: selectedOrigin[0] ?? null,
			distillery: distilleryValue === "" ? null : distilleryValue,
			expression: expression === "" ? null : expression,
			flavorTags: [...selectedFlavors],
			journal,
			sliders: {
				sweetDry: intensityFields.sliderSweetDry,
				lightFull: intensityFields.sliderLightFull,
				smoothPunchy: intensityFields.sliderSmoothPunchy,
			},
			verdict,
		};
	};

	// Pinned sequence (AGENTS.md 3.9): morph(4) → navigate(5). Navigation gates
	// on the tapped button's morph settle (the spring completion callback);
	// under prefers-reduced-motion the swap is instant and settlement follows
	// one owned frame opportunity, not a native paint acknowledgement. Discard wins
	// (remediation OB-6): the completion path never fires post-discard, and no
	// morph settle navigates after it either.
	const handleMorphSettled = () => {
		if (discardRequestedRef.current) return;
		// Land on the catalog surface: the new entry carries the newest
		// activity_at, so 4.1's ordering places it at top (arrival-at-top only;
		// AD-12/AD-13 — parents re-read on return). REPLACE, not navigate: the
		// finished capture form must LEAVE the stack — a saved form kept mounted
		// below the catalog kept its dirty draft alive and its hardware-Back
		// handler intercepted Back on every later screen (the device-reported
		// "discard prompt on Entry Detail after saving"). The save already
		// cleared the draft row, so nothing is abandoned here.
		router.replace("/(tabs)/catalog");
	};

	const completeSave = (verdict: Verdict) => {
		saveBusyRef.current = false;
		if (discardRequestedRef.current) return;
		setSaveFailed(false);
		setSavedVerdict(verdict);
		// One save-confirmation announcement through the house serializer
		// (remediation OB-3) — outcome-distinct from the failure arm's frozen
		// error copy, so every reachable outcome of the save gesture is spoken.
		announcer.announce(strings.logVerdictSavedMorph);
	};

	const attemptSave = async (verdict: Verdict, retry = false) => {
		const save = saveRuntimeRef.current;
		if (save === null || saveBusyRef.current || savedVerdictRef.current !== null) return;
		saveBusyRef.current = true;
		setSaving(true);
		Keyboard.dismiss();
		if (!retry) Vibration.vibrate(SAVE_TICK_MS);
		try {
			const runtime = getStoreRuntime();
			const writing = save.saveEntry(composeSaveInput(verdict), {
				isCancelled: () => discardRequestedRef.current,
			});
			if (runtime) {
				// Failure requeues the interrupted draft before rejecting. Wait
				// for that queued write only when starting a new capture.
				const settled = writing.catch(() => runtime.writeQueue.enqueue(async () => {}));
				settlingSaves.set(runtime.draft, settled);
				void settled.then(() => {
					if (settlingSaves.get(runtime.draft) === settled) settlingSaves.delete(runtime.draft);
				});
			}
			await writing;
		} catch {
			saveBusyRef.current = false;
			if (discardRequestedRef.current || saveRuntimeRef.current !== save) return;
			setSaving(false);
			setSaveFailed(true);
			// The failure is SPOKEN, not only visible (remediation OB-2): one
			// serialized announcement carrying the frozen errorEntryWriteLog copy.
			announcer.announce(strings.errorEntryWriteLog);
			return;
		}
		if (saveRuntimeRef.current === save) completeSave(verdict);
	};

	const retryHeldSave = async () => {
		if (draftPhase === "failed" && pendingVerdict.current !== null) {
			setDraftPhase("reading");
			return;
		}
		// The failure is inline, so every field remains editable. Keep the
		// failed verdict and compose the retry from the visible selections.
		const held = saveRuntimeRef.current?.heldEntry();
		if (held) await attemptSave(held.verdict, true);
	};

	// A verdict can arrive before the first draft read. Wait for the merged
	// render before composing its atomic insert and draft deletion. First
	// gesture wins. Discard and unmount cannot flush this intent later.
	const saveWhenReady = useRef(attemptSave);
	saveWhenReady.current = attemptSave;
	useEffect(() => {
		if (!draftReady || pendingVerdict.current === null) return;
		const verdict = pendingVerdict.current;
		pendingVerdict.current = null;
		if (!discardRequestedRef.current) void saveWhenReady.current(verdict);
	}, [draftReady]);
	const handleVerdictSelect = (value: string) => {
		if (!draftReady) {
			pendingVerdict.current ??= value as Verdict;
			if (draftPhase === "failed") setDraftPhase("reading");
			return;
		}
		void attemptSave(value as Verdict);
	};

	const updateType = (nextValues: string[]) => {
		const nextType = nextValues[0] ?? null;
		const typeChanged = selectedType !== nextType;
		// Re-key (and deselect) is the ONLY transition that destroys dependent
		// values. A FIRST selection (null → type) invalidates nothing: there is no
		// prior type/corpus, and the entered distillery/expression are valid stored
		// facts either way. The page previously reused the re-key reset here, so
		// choosing a Spirit Type AFTER entering a custom maker (Other → "Dingle")
		// silently wiped the brand the user had just typed (2026-11-04 founder
		// defect report). First selection now preserves the entered values and
		// only clears the stale corpus FILTER (its options just changed).
		const resetDependencies = selectedType !== null && typeChanged;
		// Draft touched-fields: the type transition owns its dependent outcomes —
		// a re-key/deselect cascade resets Origin/distillery/expression, and a
		// preselection seed owns Origin — so the stale restore never overwrites
		// them; a first selection destroyed nothing and leaves them restorable.
		markTouched("type");
		if (resetDependencies) markTouched("origin", "distillery", "expression");
		// Story 3.4 (FR-5/FR-24): the type re-key clears the origin selection
		// visibly in the same transition, seeds the founder-pinned pre-selected
		// country for irish/japanese/canadian as a REAL changeable selected chip,
		// and announces the frozen re-key copy exactly once per transition that
		// cleared a selected origin — additive to the reset enumeration below
		// (chip taps and no-clear transitions never fire it).
		const clearedSelectedOrigin = typeChanged && selectedOrigin.length > 0;
		const preselectedOrigin = nextType === null ? null : getPreselectedOriginForType(nextType);
		setSelectedType(nextType);
		if (preselectedOrigin !== null) markTouched("origin");
		setSelectedOrigin(preselectedOrigin === null ? [] : [originIdFromLabel(preselectedOrigin)]);
		setDistilleryFilterKey(nextType);
		const announcements: string[] = [];
		if (clearedSelectedOrigin) {
			announcements.push(strings.logOriginRekeyAnnouncement);
		}
		if (resetDependencies) {
			resetDistilleryPicker();
			resetExpression();
		} else if (typeChanged) {
			// First selection: keep the value and the Other path, drop the stale
			// narrowing text (the corpus it filtered no longer applies) and any
			// open sheet.
			closeDistilleryPicker();
			setDistilleryFilterText("");
		}
		if (nextType === "other") setTypesExpanded(true);
		if (nextType === null) setTypesExpanded(false);
		if (resetDependencies) {
			announcements.push(strings.logTypeDependentResetAnnouncement);
		}
		// Advisory remediation ADV-3.4-03 (A11Y-3.4-02): a seeded preselection on
		// the otherwise-SILENT path (e.g. first-ever null→irish) names itself
		// through the serializer, composed at the call site from approved frozen
		// copies only — `${logOriginLabel}: <adapter label>` (no new copy). On
		// transitions that already announce (re-key with a cleared origin, any
		// reset enumeration) the seed is SUPPRESSED — the paired copy already
		// covers origin context; never triple-announce.
		if (preselectedOrigin !== null && typeChanged && !clearedSelectedOrigin && !resetDependencies) {
			announcements.push(`${strings.logOriginLabel}: ${preselectedOrigin}`);
		}
		if (announcements.length > 0) {
			if (Platform.OS === "android") {
				const activatedLabel = [...PRIMARY_TYPES, ...EXPANDED_TYPES].find(
					(option) => option.id === (nextType ?? selectedType),
				)?.label;
				if (activatedLabel !== undefined)
					setTypeAnnouncementBatch({
						activation: typeAnnouncementHandoff.current?.begin(activatedLabel) ?? null,
						messages: announcements,
					});
			} else for (const message of announcements) announcer.announce(message);
		}
	};

	const distilleryTapTarget =
		Platform.OS === "android"
			? platformConstants.tapTarget.minDp
			: platformConstants.tapTarget.minPt;
	// accessibilityViewIsModal is iOS-only. Android must exclude ALL background
	// subtrees, leaving the picker outside each exclusion boundary.
	const backgroundAccessibility =
		Platform.OS === "android" && pickerOpen ? "no-hide-descendants" : undefined;
	const distilleryFieldText = distilleryValue;
	// Remediation wave 1 (A11Y-3.2-01/CR-3.2-03): the field's SR label conveys the
	// CURRENT selection through the 3.1 chip-group read-mode <base>: <value> concat
	// convention — never hidden behind an unchanging label.
	const distilleryFieldLabel = strings.logDistilleryFieldLabel.concat(
		distilleryFieldText === "" ? "" : `: ${distilleryFieldText}`,
	);
	// Remediation wave 1 (A11Y-3.2-04 static arm): opening the sheet announces its
	// presence through the house announcement channel (same pattern as the 3.1
	// type-dependent reset). Android focus returns to the field after closing;
	// actual TalkBack traversal and speech still require candidate verification.
	const toggleDistilleryPicker = () => {
		if (pickerOpen) {
			closeDistilleryPicker();
			return;
		}
		cancelPendingOpenerFocus();
		dismissedPickerTagRef.current = null;
		pickerOpenRef.current = true;
		announcer.announce(strings.logDistillerySheetOpenedAnnouncement);
		setPickerOpen(true);
	};
	const handleDistillerySelect = (name: string) => {
		markTouched("distillery");
		setSelectedDistillery(name);
		setOtherActive(false);
		setOtherText("");
		closeDistilleryPicker();
		setDistilleryFilterText("");
	};

	return (
		<View testID="log-flow-scaffold" className="flex-1 bg-bg-base" style={styles.root}>
			{/* Story 3.8 (FR-10): the iOS interactive swipe-pop must not bypass the
			discard confirmation — the screen disables the pop gesture; the ✕ and the
			Android hardware back are the gated exits. */}
			<Stack.Screen options={{ gestureEnabled: false }} />
			<View importantForAccessibility={backgroundAccessibility}>
				<DrillInHeader
					exit={{
						kind: "cancel",
						accessibilityLabel: strings.logDiscardEntryActionLabel,
						onPress: requestExit,
					}}
					title={strings.logActionLabel}
				/>
			</View>
			<KeyboardAvoidingView
				testID="log-flow-keyboard-viewport"
				behavior={Platform.OS === "ios" ? "padding" : "height"}
				style={styles.keyboardViewport}
			>
				{/* The capture body scrolls inside its own region so the distillery sheet
				    can overlay ONLY this region: the pinned verdict bar below stays
				    tappable in every picker state (device defect: the sheet used to
				    paint over the bar, so a verdict tap landed on a sheet row). */}
				<View
					style={styles.body}
					pointerEvents={saving ? "none" : "auto"}
					accessibilityElementsHidden={saving}
					importantForAccessibility={saving ? "no-hide-descendants" : "auto"}
				>
					<ScrollView
						ref={journalScroll.scroll}
						onScroll={journalScroll.onScroll}
						scrollEventThrottle={16}
						testID="log-flow-scroll"
						importantForAccessibility={backgroundAccessibility}
						style={styles.scroll}
						contentContainerStyle={styles.content}
						// 2026-11-01 party finding (UX review): a tile tap while the
						// flavor search keyboard is open was SWALLOWED by the RN
						// default (`never`) — the tap only dismissed the keyboard and
						// the user had to tap twice. `handled` lands the tap on the
						// pressed control immediately (the picker's cask strip
						// already rode this seam; the distillery-sheet precedent).
						keyboardShouldPersistTaps="handled"
					>
						<View style={styles.section}>
							<SectionLabel label={strings.logTypeLabel} testID="log-flow-type-label" />
							<TypeFeedbackBoundary
								testID="log-flow-type-feedback"
								onFeedback={({ nativeEvent }) =>
									typeAnnouncementHandoff.current?.feedback(nativeEvent)
								}
							>
								<ChipGroup
									mode="single-select"
									options={
										typesExpanded ? [...primaryTypeOptions, ...EXPANDED_TYPES] : primaryTypeOptions
									}
									selectedValues={selectedType ? [selectedType] : []}
									onSelectionChange={updateType}
									accessibilityLabel={strings.logTypeLabel}
									testID="log-flow-type-chips"
								/>
							</TypeFeedbackBoundary>
						</View>

						<View testID="log-flow-distillery-section" style={styles.section}>
							<SectionLabel label={strings.logDistilleryLabel} testID="log-flow-distillery-label" />
							<Pressable
								testID="log-flow-distillery-field"
								ref={distilleryOpenerRef}
								accessibilityRole="button"
								accessible
								accessibilityLabel={distilleryFieldLabel}
								accessibilityState={{ expanded: pickerOpen }}
								style={[
									styles.field,
									{ minHeight: distilleryTapTarget, minWidth: distilleryTapTarget },
								]}
								onPress={toggleDistilleryPicker}
							>
								<Text
									style={distilleryFieldText === "" ? styles.fieldPlaceholder : styles.fieldValue}
								>
									{distilleryFieldText === ""
										? strings.logDistilleryPlaceholder
										: distilleryFieldText}
								</Text>
							</Pressable>
						</View>

						<View testID="log-flow-expression-section" style={styles.section}>
							<ExpressionInput value={expressionText} onValueChange={handleExpressionChange} />
						</View>

						<View
							testID="log-flow-origin-section"
							style={[styles.section, selectedType === null && styles.disabledSection]}
						>
							<SectionLabel label={strings.logOriginLabel} testID="log-flow-origin-label" />
							<ChipGroup
								mode="adaptive-single-select"
								options={originOptions}
								selectedValues={selectedOrigin}
								onSelectionChange={(nextValues) => {
									markTouched("origin");
									setSelectedOrigin(nextValues);
								}}
								disabled={selectedType === null}
								accessibilityLabel={strings.logOriginLabel}
								testID="log-flow-origin-chips"
							/>
						</View>

						<View testID="log-flow-flavors" style={styles.section}>
							<SectionLabel label={strings.journalHeading} />
							<Journal
								reveal={journalScroll.reveal}
								journal={journal}
								onJournalChange={(key, next) => {
									markTouched(key);
									setJournal((previous) => ({ ...previous, [key]: next[key] }));
								}}
								testID="log-flow-flavor-chips"
								selectedValues={selectedFlavors}
								onSelectionChange={(nextValues) => {
									markTouched("flavors");
									setSelectedFlavors(nextValues);
								}}
								onCaskLensChange={handleCaskLensChange}
							/>
						</View>
						<View testID="log-flow-intensity" style={styles.intensitySection}>
							<Disclosure
								reveal={journalScroll.reveal}
								id="journal-intensity"
								title={strings.logIntensityLabel}
								summary={intensitySummary}
							>
								{(
									[
										[
											"sweetDry",
											"sliderSweetDry",
											"sweet-dry",
											strings.logIntensitySweet,
											strings.logIntensityDry,
										],
										[
											"lightFull",
											"sliderLightFull",
											"light-full",
											strings.logIntensityLight,
											strings.logIntensityFull,
										],
										[
											"smoothPunchy",
											"sliderSmoothPunchy",
											"smooth-punchy",
											strings.logIntensitySmooth,
											strings.logIntensityPunchy,
										],
									] as const
								).map(([axis, field, id, left, right]) => (
									<BipolarSlider
										key={axis}
										mode="capture"
										value={intensityFields[field]}
										leftLabel={left}
										rightLabel={right}
										accessibilityLabel={strings.logIntensityAxis
											.replace("{left}", left)
											.replace("{right}", right)}
										getValueText={(value) =>
											value === null
												? strings.logIntensityUnanswered
												: value === 0
													? left
													: value === 1
														? right
														: value === 0.5
															? strings.logIntensityMidway
																	.replace("{left}", left)
																	.replace("{right}", right)
															: strings.logIntensityCloser.replace(
																	"{pole}",
																	value < 0.5 ? left : right,
																)
										}
										onValueChange={(value) => {
											markTouched("intensity");
											setIntensity((previous) => ({ ...previous, [axis]: value }));
										}}
										testID={`log-flow-slider-${id}`}
									/>
								))}
							</Disclosure>
						</View>
					</ScrollView>

					{pickerOpen ? (
						<DistilleryPicker
							overlayRef={distilleryOverlayRef}
							bundledNames={selectedType ? getDistilleriesForType(selectedType) : []}
							ownNames={ownDistilleries}
							filterText={distilleryFilterText}
							onFilterChange={setDistilleryFilterText}
							onSelect={handleDistillerySelect}
							onDismiss={dismissDistilleryPicker}
							selectedName={otherActive ? null : selectedDistillery}
							otherActive={otherActive}
							otherText={otherText}
							onOtherActivate={() => {
								markTouched("distillery");
								// The Other row is a toggle (its selected state already
								// conveys mode): a re-tap leaves the custom path and brings
								// the filter field back, so a mis-tap never traps the sheet
								// without search (2026-11-04 defect fix). The typed text is
								// retained and returns on the next activation.
								if (otherActive) {
									Keyboard.dismiss();
									setOtherActive(false);
									return;
								}
								setOtherActive(true);
								// Exactly one free-form field: the custom-maker input
								// replaces the filter, so stale narrowing text must not
								// survive with no visible control.
								setDistilleryFilterText("");
								// Seed from the current value so a resumed custom maker
								// (draft restore) is editable instead of blanked.
								setOtherText((current) =>
									current.trim() === "" ? (selectedDistillery ?? "").trim() : current,
								);
							}}
							onOtherChange={(text) => {
								if (saveBusyRef.current || savedVerdictRef.current !== null) return;
								markTouched("distillery");
								setOtherText(text);
							}}
						/>
					) : null}
				</View>

				{/* Story 3.3 own-catalog autocomplete row: mounted ONLY when narrowed
			suggestions exist and the distillery sheet is closed (hidden-when-empty is
			an unmount — zero dead UI). Normal-flow sibling directly ABOVE the pinned
			verdict bar (2026-11-28 build-23 overlap fix: it used to be an absolute
			bottom overlay that painted over the save controls in both keyboard
			states), so it can never collide with the bar. */}
				{suggestionsVisible && !saving ? (
					<ExpressionAutocompleteRow
						suggestions={expressionSuggestions}
						onSelect={handleExpressionSuggestionSelect}
					/>
				) : null}

				{/* Story 3.9: the pinned verdict bar — chrome flush below the scroll
				(hairline separator). No Save button, no confirmation, no summary: the
				tapped verdict IS the whole save (FR-8). The inline Quiet Error is the
				page's ONLY error arm (FR-12); the 3.8 discard arms stay available. */}
				<View
					testID="log-flow-verdict-bar"
					importantForAccessibility={backgroundAccessibility}
					style={[styles.verdictBar, { paddingBottom: insets.bottom }]}
				>
					{saveFailed ? (
						<QuietError
							variant="inline"
							message={strings.errorEntryWriteLog}
							action={{ label: strings.logEntryWriteRetryAction, onPress: retryHeldSave }}
							testID="log-flow-write-failure"
						/>
					) : null}
					<VerdictSelector
						mode="capture"
						options={VERDICT_SELECTOR_OPTIONS}
						value={null}
						onSelect={handleVerdictSelect}
						savedValue={savedVerdict}
						savedLabel={strings.logVerdictSavedMorph}
						savedAnimated={!reduceMotion}
						onSavedMorphSettled={handleMorphSettled}
						testID="log-flow-verdict-selector"
					/>
				</View>
			</KeyboardAvoidingView>
		</View>
	);
}

const styles = StyleSheet.create({
	root: {
		backgroundColor: colors.bgBase,
	},
	// The capture body owns the flexible region; the pinned verdict bar sits
	// below it, so the distillery sheet can overlay this region only and never
	// the save gesture.
	keyboardViewport: {
		flex: 1,
	},
	body: {
		flex: 1,
	},
	scroll: {
		flex: 1,
	},
	content: {
		paddingHorizontal: spacing["space-md"],
		paddingVertical: spacing["space-sm"],
		gap: spacing["space-sm"],
	},
	intensitySection: { gap: spacing["space-md"] },
	section: { gap: 0 },
	field: {
		justifyContent: "center",
		paddingHorizontal: spacing["space-sm"],
		backgroundColor: colors.bgSurface,
		borderColor: colors.borderHairline,
		borderWidth: 1,
		borderRadius: spacing["space-xs"],
	},
	fieldValue: {
		color: colors.textPrimary,
	},
	fieldPlaceholder: {
		color: colors.textMuted,
	},
	disabledSection: {
		opacity: 0.5,
	},
	verdictBar: {
		borderTopWidth: 1,
		borderTopColor: colors.borderHairline,
		backgroundColor: colors.bgBase,
		paddingVertical: spacing["space-2xs"],
		gap: spacing["space-2xs"],
	},
});
