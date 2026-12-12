// @ts-nocheck
import { expect, test } from "bun:test";

const { resetRuntimeStats, state } = await import("../../../../../src/extensions/youtube/features/videoAmbient/state");

test("resetRuntimeStats zeroes every counter and closes the pending bitmap", () => {
	let closed = false;
	state.pendingBitmap = { close: () => (closed = true) };
	state.frameCount = 500;
	state.droppedFrames = 7;
	state.laggedFrames = 3;
	state.isStatic = true;
	state.isProcessing = true;
	state.isCapturing = true;
	state.lastRect = { top: 1, left: 1, width: 1, height: 1, scrollY: 1, scrollX: 1 };
	state.staticCheck = { previous: new Uint8Array(4), streak: 9 };
	state.stats = {
		windowStart: 0,
		captures: 5,
		renders: 6,
		busyMs: 700,
		busySince: 10,
		captureRate: 5,
		renderRate: 6,
		busyPercent: 70,
	};

	resetRuntimeStats();

	expect(closed).toBe(true);
	expect(state.pendingBitmap).toBeNull();
	expect(state.frameCount).toBe(0);
	expect(state.droppedFrames).toBe(0);
	expect(state.laggedFrames).toBe(0);
	expect(state.isStatic).toBe(false);
	expect(state.isProcessing).toBe(false);
	expect(state.isCapturing).toBe(false);
	expect(state.lastRect).toBeNull();
	expect(state.staticCheck).toEqual({ previous: null, streak: 0 });
	expect(state.stats.captures).toBe(0);
	expect(state.stats.renders).toBe(0);
	expect(state.stats.busyMs).toBe(0);
	expect(state.stats.busySince).toBeNull();
	expect(state.stats.captureRate).toBe(0);
	expect(state.stats.renderRate).toBe(0);
	expect(state.stats.busyPercent).toBe(0);
});
