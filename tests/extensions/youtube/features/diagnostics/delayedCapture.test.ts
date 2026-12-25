// @ts-nocheck -- Bun's test globals are not part of the extension TypeScript program.
import { afterEach, beforeEach, expect, mock, test } from "bun:test";

const events = [];
let storedDelay = null;
const originalSetTimeout = globalThis.setTimeout;
const originalRequestAnimationFrame = globalThis.requestAnimationFrame;

mock.module("@core/storage/manager", () => ({
	EXTERNAL_STORAGE_KEYS: [],
	cachedStorageData: {},
	wipeAllExtensionStorage: async () => {},
	getUserSetting: async () => {},
	getRootValue: async () => {},
	persistCachedDataToStorage: async () => {},
	saveAddOnStyleShiftItems: async () => {},
	saveToStorage: async () => {},
	saveUserSetting: async () => {},
	saveRootValue: async () => {},
	initializeStorageConnection: async () => {},
	suppressStoragePersistence: async () => {},
	ALLOWED_STORAGE_KEYS: ["currentSettings", "addOnStyleShiftItems"],
	getFromStorage: async () => storedDelay,
}));

mock.module("@core/shared/notifications", () => ({
	createError: async () => {},
	createWarning: async () => {},
	createSuccess: async () => {},
	createNotification: async ({ content }) => {
		events.push(`toast:${content}`);
		return {
			setContent: (text) => events.push(`toast:${text}`),
			close: async () => events.push("toast:closed"),
		};
	},
}));

mock.module("@extensions/youtube/features/diagnostics/export", () => ({
	openShareReport: async () => events.push("openShareReport"),
}));

const { captureDiagnosticsAfterDelay } = await import("@extensions/youtube/features/diagnostics/delayedCapture");

function stubTimersAndFrames() {
	globalThis.setTimeout = (callback, waitMs) => {
		events.push(`wait:${waitMs}`);
		queueMicrotask(callback);
		return 0;
	};
	globalThis.requestAnimationFrame = (callback) => {
		events.push("frame");
		queueMicrotask(callback);
		return 0;
	};
}

beforeEach(() => {
	events.length = 0;
	storedDelay = null;
	stubTimersAndFrames();
});

afterEach(() => {
	globalThis.setTimeout = originalSetTimeout;
	globalThis.requestAnimationFrame = originalRequestAnimationFrame;
});

test("delay 0 opens the share report at once with no countdown", async () => {
	storedDelay = 0;
	await captureDiagnosticsAfterDelay();
	expect(events).toEqual(["openShareReport"]);
});

test("delay 3 counts down, closes the toast, waits a frame, then opens the report", async () => {
	storedDelay = 3;
	await captureDiagnosticsAfterDelay();
	expect(events).toEqual([
		"toast:Snapshot in 3...",
		"wait:1000",
		"toast:Snapshot in 2...",
		"wait:1000",
		"toast:Snapshot in 1...",
		"wait:1000",
		"toast:closed",
		"frame",
		"openShareReport",
	]);
});

test("a fractional delay rounds the shown seconds up", async () => {
	storedDelay = 2.5;
	await captureDiagnosticsAfterDelay();
	expect(events).toEqual([
		"toast:Snapshot in 3...",
		"wait:1000",
		"toast:Snapshot in 2...",
		"wait:1000",
		"toast:Snapshot in 1...",
		"wait:500",
		"toast:closed",
		"frame",
		"openShareReport",
	]);
});

test("a missing setting uses the 3 second default", async () => {
	storedDelay = null;
	await captureDiagnosticsAfterDelay();
	expect(events[0]).toBe("toast:Snapshot in 3...");
});

test("a second call during the countdown is ignored", async () => {
	storedDelay = 1;
	const first = captureDiagnosticsAfterDelay();
	const second = captureDiagnosticsAfterDelay();
	await Promise.all([first, second]);
	expect(events.filter((event) => event === "openShareReport")).toHaveLength(1);
	expect(events.filter((event) => event.startsWith("toast:Snapshot in 1")).length).toBe(1);
});

test("a call after the countdown finishes runs again", async () => {
	storedDelay = 0;
	await captureDiagnosticsAfterDelay();
	await captureDiagnosticsAfterDelay();
	expect(events).toEqual(["openShareReport", "openShareReport"]);
});
