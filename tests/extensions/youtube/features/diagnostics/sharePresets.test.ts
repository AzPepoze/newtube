// @ts-nocheck
import { describe, expect, test } from "bun:test";

import { DEFAULT_EXPOSURE } from "@extensions/youtube/features/diagnostics/exposure";
import { SHARE_PRESETS, matchPreset } from "@extensions/youtube/features/diagnostics/sharePresets";

const presetById = (id) => SHARE_PRESETS.find((preset) => preset.id === id);

describe("SHARE_PRESETS", () => {
	test("every preset covers every exposure key", () => {
		for (const preset of SHARE_PRESETS) {
			expect(Object.keys(preset.values).sort()).toEqual(Object.keys(DEFAULT_EXPOSURE).sort());
		}
	});

	test("Share all turns every toggle on", () => {
		expect(Object.values(presetById("all").values).every(Boolean)).toBe(true);
	});

	test("None turns every toggle off", () => {
		expect(Object.values(presetById("none").values).some(Boolean)).toBe(false);
	});

	test("Private hides personal content and icon fonts, and keeps the rest on", () => {
		const values = presetById("private").values;
		const hidden = ["text", "names", "images", "video", "links", "alt", "fonts"];
		for (const key of hidden) expect(values[key]).toBe(false);
		for (const key of Object.keys(values).filter((key) => !hidden.includes(key))) expect(values[key]).toBe(true);
	});

	test("Settings only keeps settings, css, browser and youtube on", () => {
		const values = presetById("settings").values;
		const on = Object.keys(values)
			.filter((key) => values[key])
			.sort();
		expect(on).toEqual(["browser", "css", "settings", "youtube"]);
	});

	test("labels are Private, Settings, All and None, in that order", () => {
		expect(SHARE_PRESETS.map((preset) => preset.label)).toEqual(["Private", "Settings", "All", "None"]);
	});

	test("Private is the only recommended preset", () => {
		expect(SHARE_PRESETS.filter((preset) => preset.recommended).map((preset) => preset.id)).toEqual(["private"]);
	});
});

describe("matchPreset", () => {
	test("returns the id of each preset for its own values", () => {
		for (const preset of SHARE_PRESETS) expect(matchPreset(preset.values)).toBe(preset.id);
	});

	test("returns null when a single toggle differs from every preset", () => {
		const values = { ...presetById("private").values, text: true };
		expect(matchPreset(values)).toBeNull();
	});

	test("ignores key order", () => {
		const reversed = Object.fromEntries(Object.entries(presetById("none").values).reverse());
		expect(matchPreset(reversed)).toBe("none");
	});

	test("the default share options match the Private preset", () => {
		expect(matchPreset(DEFAULT_EXPOSURE)).toBe("private");
	});
});
