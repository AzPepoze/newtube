import { logger } from "@shared/logger";
import { settings } from "./settings";
import { type RuntimeStats, resetStaticCheck, type StaticCheck, state } from "./state";

import { VideoBGRenderer } from "./renderer";

// ============================
// Config
// ============================
export const STATIC_SAMPLE_INTERVAL = 30;
export const STATIC_CAPTURE_INTERVAL = 10;
export const PAUSED_CAPTURE_INTERVAL = 60;
const STATIC_SAMPLE_WIDTH = 32;
const STATIC_SAMPLE_HEIGHT = 18;
const STATIC_DIFF_LIMIT = 2;
const STATIC_CLEAR_DIFF = 1;
const STATIC_STREAK_NEEDED = 4;
const STATIC_RESET_EVENTS = ["seeked", "play", "pause", "loadeddata"] as const;
const STATS_WINDOW_MS = 1000;

// ============================
// Helpers
// ============================
export function lumaMeanAbsDiff(a: Uint8Array, b: Uint8Array): number {
	const count = Math.min(a.length, b.length);
	if (count === 0) return 0;
	let sum = 0;
	for (let i = 0; i < count; i++) sum += Math.abs(a[i] - b[i]);
	return sum / count;
}

export function isStaticStreak(streak: number): boolean {
	return streak >= STATIC_STREAK_NEEDED;
}

export function stepStaticCheck(check: StaticCheck, luma: Uint8Array): StaticCheck {
	if (!check.previous) return { previous: luma, streak: 0 };
	const diff = lumaMeanAbsDiff(check.previous, luma);
	if (isStaticStreak(check.streak)) {
		const streak = diff >= STATIC_CLEAR_DIFF ? 0 : STATIC_STREAK_NEEDED;
		return { previous: luma, streak };
	}
	const next = diff < STATIC_DIFF_LIMIT ? check.streak + 1 : 0;
	return { previous: luma, streak: Math.min(next, STATIC_STREAK_NEEDED) };
}

export function getCaptureInterval(isStatic: boolean): number {
	return isStatic ? STATIC_CAPTURE_INTERVAL : PAUSED_CAPTURE_INTERVAL;
}

export function shouldSampleStatic(isStatic: boolean, frameCount: number): boolean {
	return isStatic || frameCount % STATIC_SAMPLE_INTERVAL === 0;
}

export function bindStaticResetListeners(video: HTMLVideoElement | null): () => void {
	if (!video) return () => {};
	const onReset = () => resetStaticCheck();
	for (const type of STATIC_RESET_EVENTS) video.addEventListener(type, onReset);
	return () => {
		for (const type of STATIC_RESET_EVENTS) video.removeEventListener(type, onReset);
	};
}

let sampleCanvas: OffscreenCanvas | null = null;

function readLuma(bitmap: ImageBitmap): Uint8Array | null {
	sampleCanvas ??= new OffscreenCanvas(STATIC_SAMPLE_WIDTH, STATIC_SAMPLE_HEIGHT);
	const ctx = sampleCanvas.getContext("2d", { willReadFrequently: true });
	if (!ctx) return null;
	ctx.drawImage(bitmap, 0, 0, STATIC_SAMPLE_WIDTH, STATIC_SAMPLE_HEIGHT);
	const rgba = ctx.getImageData(0, 0, STATIC_SAMPLE_WIDTH, STATIC_SAMPLE_HEIGHT).data;
	const luma = new Uint8Array(STATIC_SAMPLE_WIDTH * STATIC_SAMPLE_HEIGHT);
	for (let i = 0, p = 0; i < luma.length; i++, p += 4) {
		luma[i] = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2];
	}
	return luma;
}

export function sampleStatic(bitmap: ImageBitmap) {
	const luma = readLuma(bitmap);
	if (!luma) return;
	state.staticCheck = stepStaticCheck(state.staticCheck, luma);
	state.isStatic = isStaticStreak(state.staticCheck.streak);
}

export function setCapturing(active: boolean, now: number) {
	if (active === state.isCapturing) return;
	const stats = state.stats;
	if (active) {
		stats.busySince = now;
	} else if (stats.busySince !== null) {
		stats.busyMs += now - stats.busySince;
		stats.busySince = null;
	}
	state.isCapturing = active;
}

export function rollStatsWindow(stats: RuntimeStats, now: number) {
	const elapsed = now - stats.windowStart;
	if (elapsed < STATS_WINDOW_MS) return;
	const busyNow = stats.busySince === null ? 0 : now - stats.busySince;
	stats.captureRate = (stats.captures * 1000) / elapsed;
	stats.renderRate = (stats.renders * 1000) / elapsed;
	stats.busyPercent = ((stats.busyMs + busyNow) / elapsed) * 100;
	stats.windowStart = now;
	stats.captures = 0;
	stats.renders = 0;
	stats.busyMs = 0;
	if (stats.busySince !== null) stats.busySince = now;
}

// ============================
// Renderer
// ============================
export function createAmbientCanvas(): HTMLCanvasElement {
	if (state.canvas && state.canvas.parentNode) {
		state.canvas.remove();
	}
	const canvas = document.createElement("canvas");
	canvas.id = "newtube-blur-bg";
	canvas.style.position = "absolute";
	canvas.style.zIndex = "0";
	canvas.width = 128;
	canvas.height = 72;
	canvas.style.filter = `brightness(${settings.brightness}) contrast(${settings.contrast})`;
	state.canvas = canvas;
	if (state.wrapper) {
		state.wrapper.prepend(canvas);
	}
	return canvas;
}

export function initLocalRenderer() {
	if (!state.canvas || state.canvas.parentNode === null) {
		createAmbientCanvas();
	}
	if (!state.localRenderer && state.canvas) {
		state.localRenderer = new VideoBGRenderer();
		state.localRenderer.init(state.canvas, {
			blur: settings.blur,
			quality: settings.quality,
			smooth: settings.smooth,
			engine: settings.engine as any,
		});
	}
}

export function fallbackToLocalRenderer() {
	if (state.localRenderer) return;
	logger.info("video-ambient", "Falling back to local main-thread renderer...");

	if (state.worker) {
		state.worker.terminate();
		state.worker = null;
	}
	state.isProcessing = false;

	createAmbientCanvas();
	state.localRenderer = new VideoBGRenderer();
	state.localRenderer.init(state.canvas, {
		blur: settings.blur,
		quality: settings.quality,
		smooth: settings.smooth,
		engine: settings.engine as any,
	});
}

export function sendToWorker(bitmap: ImageBitmap) {
	if (!state.enabled) {
		bitmap.close();
		return;
	}

	state.isProcessing = true;
	state.stats.renders++;
	if (state.worker && settings.worker) {
		const currentWorker = state.worker;
		setTimeout(() => {
			if (state.isProcessing && state.worker === currentWorker) {
				logger.warn("video-ambient", "Worker render timed out (1000ms). Falling back to main thread.");
				fallbackToLocalRenderer();
			}
		}, 1000);

		state.worker.postMessage({ type: "render", data: { bitmap } }, [bitmap]);
	} else {
		if (!state.localRenderer) {
			fallbackToLocalRenderer();
		}
		state.localRenderer?.render(bitmap);
		state.isProcessing = false;
		if (state.pendingBitmap) {
			const next = state.pendingBitmap;
			state.pendingBitmap = null;
			sendToWorker(next);
		}
	}
}
