// @ts-nocheck
import { expect, test } from "bun:test";
import { currentLookSettings, defaultSetting } from "../../../src/extensions/youtube/defaultSettings";
import { normalYoutubeSettings } from "../../../src/extensions/youtube/presets/normalYoutube";

test("fresh install starts on the StyleShift defaults", () => {
	expect(defaultSetting.currentSettings).toEqual(currentLookSettings);
});

test("no Normal YouTube value overrides the fresh install defaults", () => {
	for (const [key, normalValue] of Object.entries(normalYoutubeSettings)) {
		if (currentLookSettings[key] === normalValue) continue;
		expect(defaultSetting.currentSettings[key]).toBe(currentLookSettings[key]);
	}
});
