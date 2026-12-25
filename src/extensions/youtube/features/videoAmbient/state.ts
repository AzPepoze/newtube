import { VideoBGRenderer } from "./renderer";

export interface LayoutRect {
	top: number;
	left: number;
	width: number;
	height: number;
	scrollY: number;
	scrollX: number;
}

export interface StaticCheck {
	previous: Uint8Array | null;
	streak: number;
}

export interface RuntimeStats {
	windowStart: number;
	captures: number;
	renders: number;
	busyMs: number;
	busySince: number | null;
	captureRate: number;
	renderRate: number;
	busyPercent: number;
}

export interface VideoBgState {
	enabled: boolean;
	container: HTMLDivElement | null;
	wrapper: HTMLDivElement | null;
	canvas: HTMLCanvasElement | null;
	worker: Worker | null;
	localRenderer: VideoBGRenderer | null;
	overlay: HTMLDivElement | null;

	animationFrame: number | null;
	videoFrameCallbackId: number | null;
	renderTimeout: number | null;
	layoutAnimationFrame: number | null;
	frameCount: number;
	lastTime: number;
	laggedFrames: number;
	isStatic: boolean;
	staticCheck: StaticCheck;
	isFadedIn: boolean;
	smallMode: boolean;
	lastRect: LayoutRect | null;
	navigateCleanup: (() => void) | null;
	fullscreenCleanup: (() => void) | null;
	smallModeCleanup: (() => void) | null;
	staticResetCleanup: (() => void) | null;

	debugContainer: HTMLDivElement | null;
	lastProcessTime: number;
	renderMethod: string;
	isProcessing: boolean;
	isCapturing: boolean;
	stats: RuntimeStats;
	droppedFrames: number;
	pendingBitmap: ImageBitmap | null;
	sessionId: number;
}

export function createRuntimeStats(now = performance.now()): RuntimeStats {
	return {
		windowStart: now,
		captures: 0,
		renders: 0,
		busyMs: 0,
		busySince: null,
		captureRate: 0,
		renderRate: 0,
		busyPercent: 0,
	};
}

export const state: VideoBgState = {
	enabled: false,
	container: null,
	wrapper: null,
	canvas: null,
	worker: null,
	localRenderer: null,
	overlay: null,
	animationFrame: null,
	videoFrameCallbackId: null,
	renderTimeout: null,
	layoutAnimationFrame: null,
	frameCount: 0,
	lastTime: 0,
	laggedFrames: 0,
	isStatic: false,
	staticCheck: { previous: null, streak: 0 },
	isFadedIn: false,
	smallMode: false,
	lastRect: null,
	navigateCleanup: null,
	fullscreenCleanup: null,
	smallModeCleanup: null,
	staticResetCleanup: null,

	debugContainer: null,
	lastProcessTime: 0,
	renderMethod: "Unknown",
	isProcessing: false,
	isCapturing: false,
	stats: createRuntimeStats(0),
	droppedFrames: 0,
	pendingBitmap: null,
	sessionId: 0,
};

export function resetRuntimeStats() {
	if (state.pendingBitmap) {
		state.pendingBitmap.close();
		state.pendingBitmap = null;
	}
	state.lastRect = null;
	state.isCapturing = false;
	state.isProcessing = false;
	state.frameCount = 0;
	state.droppedFrames = 0;
	state.laggedFrames = 0;
	resetStaticCheck();
	state.stats = createRuntimeStats();
}

export function resetStaticCheck() {
	state.isStatic = false;
	state.staticCheck = { previous: null, streak: 0 };
}
