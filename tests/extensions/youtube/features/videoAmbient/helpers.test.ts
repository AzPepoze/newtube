// @ts-nocheck
import { expect, mock, test } from "bun:test";

mock.module("@shared/logger", () => ({
	logger: { info() {}, warn() {}, debug() {}, error() {} },
}));
mock.module("../../../../../src/extensions/youtube/features/videoAmbient/settings", () => ({
	settings: { brightness: 1, contrast: 1, worker: false, engine: "CPU", blur: 0, quality: 1, smooth: false },
}));

const { getCaptureInterval, isStaticStreak, lumaMeanAbsDiff, shouldSampleStatic, stepStaticCheck } =
	await import("../../../../../src/extensions/youtube/features/videoAmbient/helpers");

const frameA = new Uint8Array([10, 20, 30, 40]);
const frameB = new Uint8Array([200, 20, 30, 40]);

const flat = new Uint8Array(10).fill(100);
const meanDiff12 = new Uint8Array([102, 102, 102, 102, 102, 102, 100, 100, 100, 100]);
const meanDiff05 = new Uint8Array([101, 101, 101, 101, 101, 100, 100, 100, 100, 100]);

function runChecks(frames) {
	let check = { previous: null, streak: 0 };
	for (const frame of frames) check = stepStaticCheck(check, frame);
	return check;
}

test("lumaMeanAbsDiff averages absolute per-pixel differences", () => {
	expect(lumaMeanAbsDiff(frameA, frameA)).toBe(0);
	expect(lumaMeanAbsDiff(frameA, frameB)).toBe(190 / 4);
});

test("identical samples become static after 4 checks, not before", () => {
	const afterThree = runChecks([frameA, frameA, frameA, frameA]);
	expect(afterThree.streak).toBe(3);
	expect(isStaticStreak(afterThree.streak)).toBe(false);

	const afterFour = runChecks([frameA, frameA, frameA, frameA, frameA]);
	expect(afterFour.streak).toBe(4);
	expect(isStaticStreak(afterFour.streak)).toBe(true);
});

test("static frames reach static after 4 checks in a row", () => {
	const check = runChecks([flat, flat, flat, flat, flat]);
	expect(isStaticStreak(check.streak)).toBe(true);
});

test("changing samples never become static", () => {
	const check = runChecks([frameA, frameB, frameA, frameB, frameA, frameB]);
	expect(check.streak).toBe(0);
	expect(isStaticStreak(check.streak)).toBe(false);
});

test("one changed sample after a static run clears the static state", () => {
	const staticRun = runChecks([frameA, frameA, frameA, frameA, frameA]);
	expect(isStaticStreak(staticRun.streak)).toBe(true);

	const cleared = stepStaticCheck(staticRun, frameB);
	expect(cleared.streak).toBe(0);
	expect(isStaticStreak(cleared.streak)).toBe(false);
});

test("a mean diff of 1.2 clears static on the next sample", () => {
	const staticRun = runChecks([flat, flat, flat, flat, flat]);
	expect(lumaMeanAbsDiff(flat, meanDiff12)).toBe(1.2);

	const cleared = stepStaticCheck(staticRun, meanDiff12);
	expect(isStaticStreak(cleared.streak)).toBe(false);
});

test("noise with a mean diff of 0.5 keeps static", () => {
	const staticRun = runChecks([flat, flat, flat, flat, flat]);
	expect(lumaMeanAbsDiff(flat, meanDiff05)).toBe(0.5);

	const kept = stepStaticCheck(staticRun, meanDiff05);
	expect(isStaticStreak(kept.streak)).toBe(true);
});

test("capture interval is 10 frames while static and 60 otherwise", () => {
	expect(getCaptureInterval(true)).toBe(10);
	expect(getCaptureInterval(false)).toBe(60);
});

test("static state samples every capture, otherwise every 30 frames", () => {
	expect(shouldSampleStatic(true, 7)).toBe(true);
	expect(shouldSampleStatic(false, 7)).toBe(false);
	expect(shouldSampleStatic(false, 30)).toBe(true);
});
