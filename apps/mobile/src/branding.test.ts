import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

const PKG = join(import.meta.dirname, "..");
const appJson = JSON.parse(readFileSync(join(PKG, "app.json"), "utf8"));

function readPng(relativePath: string) {
	const bytes = readFileSync(join(PKG, relativePath));
	assert.equal(bytes.subarray(1, 4).toString("ascii"), "PNG", `${relativePath}: PNG signature`);
	return {
		width: bytes.readUInt32BE(16),
		height: bytes.readUInt32BE(20),
		colorType: bytes[25],
	};
}

describe("application branding", () => {
	test("Expo binds the opaque icon, adaptive/themed Android icons, and transient native splash", () => {
		assert.equal(appJson.expo.icon, "./assets/images/icon.png");
		assert.deepEqual(appJson.expo.android.adaptiveIcon, {
			foregroundImage: "./assets/images/adaptive-icon.png",
			monochromeImage: "./assets/images/monochrome-icon.png",
			backgroundColor: "#14100D",
		});
		const splash = appJson.expo.plugins.find(
			(entry: unknown) => Array.isArray(entry) && entry[0] === "expo-splash-screen",
		);
		assert.deepEqual(splash?.[1], {
			backgroundColor: "#14100D",
			image: "./assets/images/splash-icon.png",
			imageWidth: 260,
			resizeMode: "contain",
		});
		const rootLayout = readFileSync(join(PKG, "app/_layout.tsx"), "utf8");
		assert.doesNotMatch(
			rootLayout,
			/preventAutoHideAsync|hideAsync/,
			"FR-1: no JS-held launch wall",
		);
	});

	test("all native image inputs are 1024px PNGs with the required alpha contract", () => {
		for (const name of ["icon", "adaptive-icon", "monochrome-icon", "splash-icon"]) {
			const png = readPng(`assets/images/${name}.png`);
			assert.equal(png.width, 1024, `${name}: width`);
			assert.equal(png.height, 1024, `${name}: height`);
			assert.equal(png.colorType, name === "icon" ? 2 : 6, `${name}: color type`);
		}
	});
});
