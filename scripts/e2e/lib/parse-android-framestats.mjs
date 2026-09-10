#!/usr/bin/env node
import { readFileSync } from "node:fs";

export function parseNativeBoundaries(text) {
	const matches = [
		...text.matchAll(/^\s*(\d+\.\d+)\s+.*CATALOG_PERFORMANCE_NATIVE_(BEGIN|END)\s*$/gm),
	];
	const begins = matches.filter((match) => match[2] === "BEGIN");
	const ends = matches.filter((match) => match[2] === "END");
	if (begins.length !== 1 || ends.length !== 1) {
		throw new Error(`native boundary census is invalid: begin=${begins.length} end=${ends.length}`);
	}
	const startNs = Number(begins[0][1]) * 1_000_000_000;
	const endNs = Number(ends[0][1]) * 1_000_000_000;
	if (!Number.isFinite(startNs) || !Number.isFinite(endNs) || endNs <= startNs) {
		throw new Error("native momentum boundaries are invalid or reversed");
	}
	return { startNs, endNs };
}

export function parseAndroidFramestats(text, boundaries) {
	const lines = text.split(/\r?\n/);
	const renderedLine = lines.find((line) => /^Total frames rendered: \d+$/.test(line));
	const rendered = Number(renderedLine?.split(":", 2)[1]?.trim());
	const headerIndex = lines.findIndex((line) => line.startsWith("Flags,FrameTimelineVsyncId,"));
	if (!Number.isInteger(rendered) || rendered < 2 || headerIndex < 0) {
		throw new Error(
			"Android framestats lacks a usable rendered-frame census or PROFILEDATA header",
		);
	}
	const header = lines[headerIndex].split(",");
	const intendedVsyncIndex = header.indexOf("IntendedVsync");
	const frameCompletedIndex = header.indexOf("FrameCompleted");
	if (intendedVsyncIndex < 0 || frameCompletedIndex < 0)
		throw new Error("Android framestats lacks IntendedVsync or FrameCompleted");
	const rows = [];
	for (const line of lines.slice(headerIndex + 1)) {
		if (line === "---PROFILEDATA---") break;
		if (!/^\d+,/.test(line)) continue;
		const columns = line.split(",");
		const timestamp = Number(columns[intendedVsyncIndex]);
		const frameCompleted = Number(columns[frameCompletedIndex]);
		if (!Number.isFinite(timestamp) || timestamp <= 0) {
			throw new Error("Android framestats contains an invalid IntendedVsync timestamp");
		}
		rows.push({
			timestamp,
			complete: Number.isFinite(frameCompleted) && frameCompleted >= timestamp,
		});
	}
	const completeRows = rows.filter((row) => row.complete);
	const incompleteRows = rows.filter((row) => !row.complete);
	if (completeRows.length !== rendered || incompleteRows.length > 1) {
		throw new Error(
			`Android framestats is incomplete: rendered=${rendered} completedRows=${completeRows.length} inProgressRows=${incompleteRows.length}`,
		);
	}
	if (
		boundaries &&
		incompleteRows.some(
			(row) => row.timestamp >= boundaries.startNs && row.timestamp <= boundaries.endNs,
		)
	) {
		throw new Error("Android framestats contains an unfinished frame inside native momentum");
	}
	const measuredRows = boundaries
		? completeRows
				.map((row) => row.timestamp)
				.filter((timestamp) => timestamp >= boundaries.startNs && timestamp <= boundaries.endNs)
		: completeRows.map((row) => row.timestamp);
	if (measuredRows.length < 2) {
		throw new Error("Android framestats contains fewer than two frames inside native momentum");
	}
	const frameDurationsMs = measuredRows.slice(1).map((timestamp, index) => {
		const duration = (timestamp - measuredRows[index]) / 1_000_000;
		if (!Number.isFinite(duration) || duration < 0) {
			throw new Error("Android framestats contains a non-physical frame interval");
		}
		return duration;
	});
	return {
		capturedFrameCount: completeRows.length,
		sourceFrameCount: measuredRows.length,
		frameDurationsMs,
	};
}

function fixture(rendered = 3, rows = [1_000_000_000, 1_016_666_666, 1_033_333_332]) {
	return `Total frames rendered: ${rendered}\n---PROFILEDATA---\nFlags,FrameTimelineVsyncId,IntendedVsync,Vsync,FrameCompleted,\n${rows.map((value, index) => `0,${index + 1},${value},${value},${value + 1_000_000},`).join("\n")}\n---PROFILEDATA---\n`;
}

if (process.argv[1]?.endsWith("parse-android-framestats.mjs")) {
	if (process.argv[2] === "--selftest") {
		const valid = parseAndroidFramestats(fixture());
		const boundaries = parseNativeBoundaries(
			"  1.000 I ReactNativeJS: CATALOG_PERFORMANCE_NATIVE_BEGIN\n  1.034 I ReactNativeJS: CATALOG_PERFORMANCE_NATIVE_END\n",
		);
		const bounded = parseAndroidFramestats(fixture(), boundaries);
		let truncatedRejected = false;
		try {
			parseAndroidFramestats(fixture(4));
		} catch (error) {
			truncatedRejected = String(error).includes("incomplete");
		}
		const withTrailingCurrent = fixture().replace(
			/\n---PROFILEDATA---\n$/,
			"\n0,4,1050000000,1050000000,0,\n---PROFILEDATA---\n",
		);
		const trailingAccepted = parseAndroidFramestats(withTrailingCurrent).capturedFrameCount === 3;
		let measuredCurrentRejected = false;
		try {
			parseAndroidFramestats(
				fixture().replace(
					/\n---PROFILEDATA---\n$/,
					"\n0,4,1020000000,1020000000,0,\n---PROFILEDATA---\n",
				),
				boundaries,
			);
		} catch (error) {
			measuredCurrentRejected = String(error).includes("unfinished frame inside native momentum");
		}
		if (
			valid.sourceFrameCount !== 3 ||
			valid.frameDurationsMs.length !== 2 ||
			valid.frameDurationsMs.some((value) => value !== 16.666666) ||
			bounded.sourceFrameCount !== 3 ||
			!truncatedRejected ||
			!trailingAccepted ||
			!measuredCurrentRejected
		) {
			console.error("catalog-performance framestats selftest: FAIL");
			process.exit(1);
		}
		console.log(
			"catalog-performance framestats selftest: PASS — complete=1 bounded=1 truncated-rejected=1 trailing-current=1 measured-current-rejected=1",
		);
		process.exit(0);
	}
	const input = process.argv[2] ? readFileSync(process.argv[2], "utf8") : readFileSync(0, "utf8");
	const boundaries = process.argv[3]
		? parseNativeBoundaries(readFileSync(process.argv[3], "utf8"))
		: undefined;
	try {
		process.stdout.write(`${JSON.stringify(parseAndroidFramestats(input, boundaries))}\n`);
	} catch (error) {
		console.error(`catalog-performance framestats: FAIL — ${String(error)}`);
		process.exit(1);
	}
}
