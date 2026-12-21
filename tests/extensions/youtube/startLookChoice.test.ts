// @ts-nocheck
import { beforeEach, expect, mock, test } from "bun:test";

const applyCalls = [];

mock.module("@core/theme/manager", () => ({
	applyTheme: async (id, name, targetDomain) => {
		applyCalls.push([id, name, targetDomain]);
		return true;
	},
}));
mock.module("@core/theme/importer", () => ({ importPresetToSettings: async () => {} }));
mock.module("@ui/window/windowFactory", () => ({
	createStyleShiftWindow: async () => ({ contentElement: {} }),
	showUserConfirmation: async () => true,
}));
mock.module("@ui/settings/settingsApi", () => ({ settingsUi: { renderComponent: () => {} } }));
mock.module("@ui/themes/themeManagerService", () => ({ showThemeManager: async () => {} }));
mock.module("../../../src/extensions/youtube/views/StartLookChoice.svelte", () => ({ default: {} }));

const { startFromScratch } = await import("../../../src/extensions/youtube/startLookChoice");

beforeEach(() => {
	applyCalls.length = 0;
});

test("start from scratch applies the Normal YouTube preset through the Theme Manager apply path", async () => {
	const applied = await startFromScratch();

	expect(applied).toBe(true);
	expect(applyCalls).toEqual([["preset-normal-youtube", "Normal YouTube", "EXTENSION"]]);
});
