import { colors, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
	type LayoutChangeEvent,
	type NativeScrollEvent,
	type NativeSyntheticEvent,
	Platform,
	Pressable,
	type ScrollView,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { collapseCustomFlavorText, isRetiredFlavorIdShape } from "../data/flavor-custom.ts";
import {
	defaultShortcuts,
	journalLabels,
	mouthfeelId,
	readShortcuts,
} from "../data/journal-shortcuts.ts";
import { createStoreQuery } from "../data/runtime-access.ts";
import { AFTERFEELS, type JournalNotes, LENGTHS } from "../journal.ts";
import { strings as s } from "../strings/en.ts";
import { FlavorPicker, type FlavorPickerProps, resolveFlavorTapTarget } from "./flavor-picker.tsx";

const target = resolveFlavorTapTarget(Platform.OS === "ios" ? "ios" : "android");
const stages = { nose: s.journalNose, palate: s.tabPalateLabel, finish: s.journalFinish };
type Stage = keyof typeof stages;
const noteLabel = (id: string) => journalLabels.get(id) ?? id;
const finishWords = {
	oily: s.journalOily,
	warming: s.journalWarming,
	drying: s.journalDrying,
	short: s.journalShort,
	medium: s.journalMedium,
	long: s.journalLong,
};
export function finishLabels(j: JournalNotes) {
	return [
		...(j.finish_afterfeel ?? []).map((id) => s.journalAfterfeel + " · " + finishWords[id]),
		...(j.finish_persistence ? [s.journalLength + " · " + finishWords[j.finish_persistence]] : []),
		...(j.finish_flavor_tags ?? []).map(noteLabel),
	];
}

// Reveal the full card only when a deliberate expansion would otherwise
// leave its controls below the pinned bar. Never scroll on restore or selection.
// Native layout gives each position relative to its immediate parent.
// Use the same content coordinates as ScrollView.scrollTo, even if the
// keyboard has shortened the viewport or the user has already scrolled.
export function useJournalScroll() {
	const scroll = useRef<ScrollView>(null);
	const pos = useRef({ height: 0, offset: 0, notes: 0, intensity: 0 });
	function reveal(top: number, height: number) {
		const view = pos.current;
		if (!view.height || (top >= view.offset && top + height <= view.offset + view.height)) return;
		const y = Math.max(0, top - spacing["space-xs"]);
		scroll.current?.scrollTo({ y, animated: false });
	}
	return {
		scroll,
		onLayout: (event: LayoutChangeEvent) => {
			pos.current.height = event.nativeEvent.layout.height;
		},
		onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
			pos.current.offset = event.nativeEvent.contentOffset.y;
		},
		notesLayout: (event: LayoutChangeEvent) => {
			pos.current.notes = event.nativeEvent.layout.y;
		},
		intensityLayout: (event: LayoutChangeEvent) => {
			pos.current.intensity = event.nativeEvent.layout.y;
		},
		reveal: (top: number, height: number) => reveal(pos.current.notes + top, height),
		revealIntensity: (top: number, height: number) => reveal(pos.current.intensity + top, height),
	};
}
export function Disclosure({
	id,
	title,
	summary,
	children,
	initial = false,
	reveal,
	onToggle,
	count,
}: {
	id: string;
	title: string;
	summary: string;
	children: ReactNode | ((requestReveal: () => void) => ReactNode);
	onToggle?: () => void;
	initial?: boolean;
	reveal: (top: number, height: number) => void;
	count?: number;
}) {
	const [open, setOpen] = useState(initial);

	const opening = useRef(false);
	const visible = open && count !== undefined ? (count ? String(count) : "") : summary;
	const spoken = open && count ? s.journalSelected.replace("{count}", String(count)) : summary;
	const name = spoken
		? s.journalSummary.replace("{stage}", title).replace("{summary}", () => spoken)
		: title;
	return (
		<View
			style={styles.card}
			onLayout={({ nativeEvent: { layout } }) => {
				if (opening.current && open) {
					opening.current = false;
					reveal(layout.y, layout.height);
				}
			}}
		>
			<Pressable
				testID={id}
				accessibilityLabel={name}
				accessibilityState={{ expanded: open }}
				accessibilityRole="button"
				onPress={() => {
					onToggle?.();
					opening.current = !open;
					setOpen(!open);
				}}
				style={({ pressed }) => [styles.heading, pressed && styles.pressed]}
			>
				<Text accessible={false} style={styles.title}>
					{title}
				</Text>
				<Text
					numberOfLines={open ? 1 : id === "journal-finish" ? undefined : 2}
					accessible={false}
					style={styles.summary}
				>
					{visible}
				</Text>
				<Text accessible={false} style={styles.arrow}>
					{open ? s.journalOpenGlyph : s.journalClosedGlyph}
				</Text>
			</Pressable>
			{open ? (
				<View style={styles.contents}>
					{typeof children === "function"
						? children(() => {
								opening.current = true;
							})
						: children}
				</View>
			) : null}
		</View>
	);
}

function Choice({
	id,
	stage,
	label,
	selected,
	onPress,
	half = false,
	category,
}: {
	id: string;
	stage: Stage;
	label: string;
	selected: boolean;
	onPress: () => void;
	half?: boolean;
	category?: string;
}) {
	return (
		<Pressable
			testID={id}
			accessibilityRole="button"
			accessibilityLabel={s.journalChoice
				.replace("{stage}", category ? stages[stage] + ", " + category : stages[stage])
				.replace("{note}", () => label)}
			accessibilityState={{ selected }}
			onPress={onPress}
			style={({ pressed }) => [
				styles.choice,
				half && styles.half,
				selected && styles.selected,
				pressed && styles.pressed,
			]}
		>
			{selected ? (
				<Text accessible={false} style={styles.check}>
					{s.flavorTileCheckmark}
				</Text>
			) : null}
			<Text accessible={false} style={[styles.label, selected && styles.checked]}>
				{label}
			</Text>
		</Pressable>
	);
}

interface JournalProps extends FlavorPickerProps {
	reveal: (top: number, height: number) => void;
	testID: string;
	onCaskLensChange: (caskId: string | null) => void;
	journal: JournalNotes;
	onJournalChange: (key: keyof JournalNotes, notes: JournalNotes) => void;
}
function toggle<T>(values: readonly T[] | null, item: T) {
	const next = values?.includes(item)
		? values.filter((v) => v !== item)
		: [...(values ?? []), item];
	return next.length ? next : null;
}

function StageNotes({
	stage,
	shortcuts,
	browse,
	onBrowse,
	selectedValues: palate,
	onSelectionChange,
	onCaskLensChange,
	journal: j,
	onJournalChange,
	testID,
}: JournalProps & {
	stage: Stage;
	shortcuts: readonly string[];
	browse: boolean;
	onBrowse: () => void;
}) {
	const key = stage === "nose" ? "nose_flavor_tags" : "finish_flavor_tags";
	const values = stage === "palate" ? palate : (j[key] ?? []);
	function change(next: string[]) {
		if (stage === "palate") onSelectionChange(next);
		else onJournalChange(key, { ...j, [key]: next.length ? next : null });
	}
	// Recompute reuse when a stage reopens. A Palate tap must never
	// remove rows in an already-open Nose card above the user's finger.
	const [reuse] = useState(() =>
		stage === "palate"
			? []
			: [
					...new Set(
						palate.filter(
							(id) => journalLabels.has(id) || (!isRetiredFlavorIdShape(id) && !!id.trim()),
						),
					),
				],
	);
	const picks =
		stage === "palate"
			? shortcuts
			: reuse.length
				? reuse
				: stage === "nose"
					? shortcuts.filter((id) => id !== mouthfeelId)
					: [];
	// Index custom text once using the same fold as the finder. Preserve
	// original spelling for storage and removal, even for legacy variants.
	const customKey = (id: string) => collapseCustomFlavorText(id).toLowerCase();
	const exact = new Set(values);
	const custom = new Map(
		values.filter((id) => !isRetiredFlavorIdShape(id)).map((id) => [customKey(id), id]),
	);
	const held = (id: string) =>
		exact.has(id) ? id : isRetiredFlavorIdShape(id) ? undefined : custom.get(customKey(id));
	const represented = new Set(picks.map(held));
	const other = values.filter(
		(id) => !represented.has(id) && (journalLabels.has(id) || !isRetiredFlavorIdShape(id)),
	);
	const retired =
		stage === "palate"
			? []
			: values.filter((id) => isRetiredFlavorIdShape(id) && !journalLabels.has(id));
	const action = browse ? s.journalClose : s.journalBrowse;
	return (
		<>
			{stage === "finish" ? (
				<>
					<Text style={styles.caption}>{s.journalAfterfeel}</Text>
					<View style={styles.row}>
						{AFTERFEELS.map((feel) => (
							<Choice
								key={feel}
								id={"journal-" + feel}
								stage={stage}
								category={s.journalAfterfeel}
								label={finishWords[feel]}
								selected={!!j.finish_afterfeel?.includes(feel)}
								onPress={() =>
									onJournalChange("finish_afterfeel", {
										...j,
										finish_afterfeel: toggle(j.finish_afterfeel, feel),
									})
								}
							/>
						))}
					</View>
					<Text style={styles.caption}>{s.journalLength}</Text>
					<View style={styles.row}>
						{LENGTHS.map((length) => (
							<Choice
								key={length}
								id={"journal-" + length}
								stage={stage}
								category={s.journalLength}
								label={finishWords[length]}
								selected={j.finish_persistence === length}
								onPress={() =>
									onJournalChange("finish_persistence", {
										...j,
										finish_persistence: j.finish_persistence === length ? null : length,
									})
								}
							/>
						))}
					</View>
				</>
			) : null}
			{!browse && picks.length > 0 ? (
				<Text style={styles.caption}>
					{reuse.length ? s.journalFromPalate : s.journalShortcuts}
				</Text>
			) : null}
			{!browse ? (
				<View style={styles.row}>
					{[...new Set([...picks, ...other])].map((id, index) => {
						const selected = held(id);
						return (
							<Choice
								key={id}
								half
								stage={stage}
								id={"journal-" + stage + "-" + (journalLabels.has(id) ? id : index)}
								label={noteLabel(id)}
								selected={selected !== undefined}
								onPress={() =>
									change(
										selected === undefined
											? [...values, id]
											: values.filter((value) => value !== selected),
									)
								}
							/>
						);
					})}
				</View>
			) : null}
			{retired.length ? (
				<Text style={styles.caption}>
					{s.entryEditRetiredFlavorsNote.replace("{tags}", () => retired.join(", "))}
				</Text>
			) : null}
			<Pressable
				accessibilityRole="button"
				accessibilityState={{ expanded: browse }}
				accessibilityLabel={s.journalFinder
					.replace("{action}", action)
					.replace("{stage}", stages[stage])}
				testID={"journal-browse-" + stage}
				style={styles.finder}
				onPress={onBrowse}
			>
				<Text accessible={false} style={styles.link}>
					{action}
				</Text>
			</Pressable>
			{browse ? (
				<FlavorPicker
					testID={stage === "palate" ? testID : "journal-picker-" + stage}
					selectedValues={values}
					onSelectionChange={change}
					onCaskLensChange={onCaskLensChange}
				/>
			) : null}
		</>
	);
}

export function Journal(props: JournalProps) {
	const [shortcuts, setShortcuts] = useState(defaultShortcuts);
	const [finder, setFinder] = useState<Stage | null>(null);
	const touched = useRef(false);
	const freeze = () => {
		touched.current = true;
	};
	const stackTop = useRef(0);
	useEffect(() => {
		let live = true;
		void readShortcuts(createStoreQuery()).then(
			(next) => {
				if (live && !touched.current && next.some((id, i) => id !== defaultShortcuts[i]))
					setShortcuts(next);
			},
			() => {
				/* Optional history. Keep the stable starter grid on a read failure. */
			},
		);
		return () => {
			live = false;
		};
	}, []);
	const { journal: j, selectedValues: palate } = props;
	const summaries = {
		nose: (j.nose_flavor_tags ?? []).map(noteLabel),
		palate: palate.map(noteLabel),
		finish: finishLabels(j),
	};
	return (
		<View
			style={styles.stack}
			onLayout={(event) => {
				stackTop.current = event.nativeEvent.layout.y;
			}}
			onTouchStart={freeze}
		>
			{(["nose", "palate", "finish"] as const).map((stage) => (
				<Disclosure
					key={stage}
					id={"journal-" + stage}
					initial={stage === "palate"}
					reveal={(top, height) => props.reveal(stackTop.current + top, height)}
					title={stages[stage]}
					onToggle={() => {
						freeze();
						if (finder === stage) setFinder(null);
					}}
					count={summaries[stage].length}
					summary={
						stage === "finish" && summaries.finish.length > 5
							? [
									...finishLabels({ ...j, finish_flavor_tags: null }),
									s.journalSelected.replace("{count}", String(j.finish_flavor_tags?.length ?? 0)),
								].join(", ")
							: summaries[stage].join(", ")
					}
				>
					{(requestReveal) => (
						<StageNotes
							{...props}
							stage={stage}
							shortcuts={shortcuts}
							onSelectionChange={(values) => {
								freeze();
								props.onSelectionChange(values);
							}}
							onJournalChange={(key, notes) => {
								freeze();
								props.onJournalChange(key, notes);
							}}
							browse={finder === stage}
							onBrowse={() => {
								freeze();
								if (finder !== stage) requestReveal();
								setFinder(finder === stage ? null : stage);
							}}
						/>
					)}
				</Disclosure>
			))}
		</View>
	);
}

const styles = StyleSheet.create({
	stack: { gap: spacing["space-xs"] },
	card: {
		backgroundColor: colors.bgSurface,
		borderRadius: spacing["space-md"],
		borderColor: colors.borderHairline,
		borderWidth: StyleSheet.hairlineWidth,
		overflow: "hidden",
	},
	heading: {
		minHeight: target,
		minWidth: target,
		flexDirection: "row",
		alignItems: "center",
		paddingHorizontal: spacing["space-md"],
		paddingVertical: spacing["space-sm"],
		gap: spacing["space-sm"],
	},
	title: {
		fontSize: typeScale["text-md"],
		color: colors.textPrimary,
		fontWeight: "600",
		flexShrink: 1,
	},
	summary: { color: colors.textMuted, textAlign: "right", fontSize: typeScale["text-sm"], flex: 1 },
	arrow: { color: colors.textMuted, fontSize: typeScale["text-lg"] },
	contents: {
		gap: spacing["space-xs"],
		paddingHorizontal: spacing["space-sm"],
		paddingBottom: spacing["space-sm"],
	},
	row: {
		flexDirection: "row",
		flexWrap: "wrap",
		justifyContent: "space-between",
		gap: spacing["space-xs"],
	},
	caption: {
		color: colors.textMuted,
		marginHorizontal: spacing["space-xs"],
		fontSize: typeScale["text-sm"],
		marginBottom: spacing["space-xs"],
	},
	choice: {
		backgroundColor: colors.bgRaised,
		minHeight: target,
		minWidth: target,
		flexGrow: 1,
		flexBasis: "29%",
		maxWidth: "100%",
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		paddingVertical: spacing["space-sm"],
		paddingHorizontal: spacing["space-xs"],
		gap: spacing["space-2xs"],
		borderRadius: spacing["space-sm"],
		borderWidth: StyleSheet.hairlineWidth,
		borderColor: colors.borderHairline,
	},
	half: { flexBasis: "47%", maxWidth: "49%" },
	selected: { backgroundColor: colors.accent, borderColor: colors.accent },
	pressed: { opacity: 0.75 },
	label: {
		flexShrink: 1,
		fontSize: typeScale["text-md"],
		fontWeight: "500",
		color: colors.textPrimary,
		textAlign: "center",
	},
	checked: { color: colors.onAccent },
	check: { fontSize: typeScale["text-md"], color: colors.onAccent, fontWeight: "700" },
	finder: { minHeight: target, minWidth: target, alignItems: "center", justifyContent: "center" },
	link: {
		fontSize: typeScale["text-md"],
		color: colors.textPrimary,
		fontWeight: "500",
		textDecorationLine: "underline",
	},
});
