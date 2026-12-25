// @ts-nocheck
import { afterEach, beforeEach, expect, mock, test } from "bun:test";

const applyCalls = [];
const windowCloses = [];
let applyResult = true;
let confirmResult = true;
let renderedProps = null;
let themeManagerOpens = [];

mock.module("@core/theme/manager", () => ({
	applyTheme: async (id, name, targetDomain) => {
		applyCalls.push([id, name, targetDomain]);
		return applyResult;
	},
}));
mock.module("@core/theme/importer", () => ({
	importPresetToSettings: async () => {
		applyCalls.push(["defaults"]);
	},
}));
mock.module("@ui/window/windowFactory", () => ({
	createStyleShiftWindow: async () => ({
		contentElement: { style: {} },
		closeWindowHandler: async () => {
			windowCloses.push(true);
		},
	}),
	showUserConfirmation: async () => confirmResult,
}));
mock.module("@ui/settings/settingsApi", () => ({
	settingsUi: {
		renderComponent: (_component, props) => {
			renderedProps = props;
		},
	},
}));
mock.module("@ui/themes/themeManagerService", () => ({
	showThemeManager: async (tab) => {
		themeManagerOpens.push(tab);
	},
}));
mock.module("../../../src/extensions/youtube/views/StartLookChoice.svelte", () => ({ default: {} }));

const { startFromScratch, showStartLookChoice } = await import("../../../src/extensions/youtube/startLookChoice");

async function flush() {
	await new Promise((resolve) => setTimeout(resolve, 0));
}

beforeEach(() => {
	globalThis.window = { innerWidth: 1280, innerHeight: 720 };
	applyCalls.length = 0;
	windowCloses.length = 0;
	themeManagerOpens.length = 0;
	applyResult = true;
	confirmResult = true;
	renderedProps = null;
});

afterEach(() => {
	delete globalThis.window;
});

test("start from scratch applies the Normal YouTube preset through the Theme Manager apply path", async () => {
	const applied = await startFromScratch();

	expect(applied).toBe(true);
	expect(applyCalls).toEqual([["preset-normal-youtube", "Normal YouTube", "EXTENSION"]]);
});

test("choice window closes after StyleShift defaults are applied", async () => {
	await showStartLookChoice();
	renderedProps.onDefaults();
	await flush();

	expect(applyCalls).toEqual([["defaults"]]);
	expect(windowCloses).toEqual([true]);
});

test("choice window stays open when the defaults confirm is cancelled", async () => {
	confirmResult = false;
	await showStartLookChoice();
	renderedProps.onDefaults();
	await flush();

	expect(applyCalls).toEqual([]);
	expect(windowCloses).toEqual([]);
});

test("choice window closes after start from scratch is applied", async () => {
	await showStartLookChoice();
	renderedProps.onFromScratch();
	await flush();

	expect(windowCloses).toEqual([true]);
});

test("choice window stays open when start from scratch is not applied", async () => {
	applyResult = false;
	await showStartLookChoice();
	renderedProps.onFromScratch();
	await flush();

	expect(windowCloses).toEqual([]);
});

test("choice window closes after pick a theme opens the Theme Manager", async () => {
	await showStartLookChoice();
	renderedProps.onPickTheme();
	await flush();

	expect(themeManagerOpens).toEqual(["installed"]);
	expect(windowCloses).toEqual([true]);
});
