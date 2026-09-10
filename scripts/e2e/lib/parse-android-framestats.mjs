#!/usr/bin/env node
import { readFileSync } from "node:fs";

export function parseAndroidFramestats(text) {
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
	if (intendedVsyncIndex < 0) throw new Error("Android framestats lacks IntendedVsync");
	const rows = [];
	for (const line of lines.slice(headerIndex + 1)) {
		if (line === "---PROFILEDATA---") break;
		if (!/^\d+,/.test(line)) continue;
		const columns = line.split(",");
		const timestamp = Number(columns[intendedVsyncIndex]);
		if (!Number.isFinite(timestamp) || timestamp <= 0) {
			throw new Error("Android framestats contains an invalid IntendedVsync timestamp");
		}
		rows.push(timestamp);
	}
	if (rows.length !== rendered) {
		throw new Error(
			`Android framestats is incomplete: rendered=${rendered} profileRows=${rows.length}`,
		);
	}
	const frameDurationsMs = rows.slice(1).map((timestamp, index) => {
		const duration = (timestamp - rows[index]) / 1_000_000;
		if (!Number.isFinite(duration) || duration < 0) {
			throw new Error("Android framestats contains a non-physical frame interval");
		}
		return duration;
	});
	return { sourceFrameCount: rows.length, frameDurationsMs };
}

function fixture(rendered = 3, rows = [1_000_000_000, 1_016_666_666, 1_033_333_332]) {
	return `Total frames rendered: ${rendered}\n---PROFILEDATA---\nFlags,FrameTimelineVsyncId,IntendedVsync,Vsync,\n${rows.map((value, index) => `0,${index + 1},${value},${value},`).join("\n")}\n---PROFILEDATA---\n`;
}

if (process.argv[1]?.endsWith("parse-android-framestats.mjs")) {
	if (process.argv[2] === "--selftest") {
		const valid = parseAndroidFramestats(fixture());
		let truncatedRejected = false;
		try {
			parseAndroidFramestats(fixture(4));
		} catch (error) {
			truncatedRejected = String(error).includes("incomplete");
		}
		if (
			valid.sourceFrameCount !== 3 ||
			valid.frameDurationsMs.length !== 2 ||
			valid.frameDurationsMs.some((value) => value !== 16.666666) ||
			!truncatedRejected
		) {
			console.error("catalog-performance framestats selftest: FAIL");
			process.exit(1);
		}
		console.log("catalog-performance framestats selftest: PASS — complete=1 truncated-rejected=1");
		process.exit(0);
	}
	const input = process.argv[2] ? readFileSync(process.argv[2], "utf8") : readFileSync(0, "utf8");
	try {
		process.stdout.write(`${JSON.stringify(parseAndroidFramestats(input))}\n`);
	} catch (error) {
		console.error(`catalog-performance framestats: FAIL — ${String(error)}`);
		process.exit(1);
	}
}
