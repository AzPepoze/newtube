// @ts-nocheck
import { expect, test } from "bun:test";
import {
	calculateChapterProgress,
	calculateProgressRatio,
	formatElapsedTime,
} from "../../../../../src/extensions/youtube/features/controlPanelSync/calculations";

test("formats elapsed time", () => {
	expect(formatElapsedTime(0)).toBe("0:00");
	expect(formatElapsedTime(59)).toBe("0:59");
	expect(formatElapsedTime(60)).toBe("1:00");
	expect(formatElapsedTime(3599)).toBe("59:59");
	expect(formatElapsedTime(3600)).toBe("1:00:00");
	expect(formatElapsedTime(3661)).toBe("1:01:01");
});

test("handles invalid elapsed time", () => {
	expect(formatElapsedTime(-5)).toBe("0:00");
	expect(formatElapsedTime(Number.NaN)).toBe("0:00");
	expect(formatElapsedTime(Number.POSITIVE_INFINITY)).toBe("0:00");
});

test("calculates and clamps the progress ratio", () => {
	expect(calculateProgressRatio(50, 100)).toBe(0.5);
	expect(calculateProgressRatio(-10, 100)).toBe(0);
	expect(calculateProgressRatio(150, 100)).toBe(1);
	expect(calculateProgressRatio(10, 0)).toBe(0);
	expect(calculateProgressRatio(10, Number.POSITIVE_INFINITY)).toBe(0);
});

test("calculates played and buffered chapter progress", () => {
	const progress = calculateChapterProgress({
		currentTime: 50,
		duration: 200,
		trackWidth: 200,
		chapters: [
			{ start: 0, width: 100 },
			{ start: 100, width: 100 },
		],
		bufferedRanges: [{ start: 0, end: 100 }],
	});

	expect(progress.played).toEqual([0.5, 0]);
	expect(progress.buffered).toEqual([1, 0]);
});

test("handles a buffered range that does not contain the current time", () => {
	const progress = calculateChapterProgress({
		currentTime: 150,
		duration: 200,
		trackWidth: 200,
		chapters: [{ start: 0, width: 200 }],
		bufferedRanges: [{ start: 0, end: 50 }],
	});

	expect(progress.played).toEqual([0.75]);
	expect(progress.buffered).toEqual([0]);
});

test("returns zero instead of NaN for zero-width chapters", () => {
	const progress = calculateChapterProgress({
		currentTime: 75,
		duration: 100,
		trackWidth: 100,
		chapters: [
			{ start: 0, width: 0 },
			{ start: 50, width: 50 },
		],
		bufferedRanges: [],
	});

	expect(progress.played).toEqual([0, 0.5]);
	expect(progress.buffered).toEqual([0, 0]);
	expect(progress.played.some(Number.isNaN)).toBe(false);
	expect(progress.buffered.some(Number.isNaN)).toBe(false);
});

test("handles an invalid track width and duration", () => {
	const progress = calculateChapterProgress({
		currentTime: 50,
		duration: 100,
		trackWidth: 0,
		chapters: [{ start: 0, width: 100 }],
		bufferedRanges: [{ start: 0, end: 50 }],
	});

	expect(progress.played).toEqual([0]);
	expect(progress.buffered).toEqual([0]);
});
