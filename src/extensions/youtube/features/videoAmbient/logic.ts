import { getVideoElement } from "@extensions/youtube/modules/youtube";
import { shouldFeatureShow } from "../helpers";
import {
	getCaptureInterval,
	rollStatsWindow,
	sampleStatic,
	sendToWorker,
	setCapturing,
	shouldSampleStatic,
} from "./helpers";
import { disableVideoAmbient } from "./lifecycle";
import { settings } from "./settings";
import { state } from "./state";
import { fadeIn, fadeOut, updateDebugInfo, updateLayout } from "./ui";

export function handleLagMonitoring(frameTime: number, disableCallback: () => void) {
	if (document.hidden) return;
	const isSlow = frameTime > 100 || state.lastProcessTime > 120;
	const isHealthy = frameTime < 30 && state.lastProcessTime < 60;

	if (isHealthy) {
		state.laggedFrames = 0;
		return;
	}

	if (isSlow && !state.isStatic && state.frameCount > 60) {
		state.laggedFrames++;
		if (state.laggedFrames > 10) {
			const LAG_WARNING_MESSAGE = `NEWTUBE : I see that you so laggy.
(I guess it cause by Video Ambient)
                
Solution to fix this laggy:
1.Try enable "Use hardware acceleration when available" in your browser setting.
2.If your graphic card is quite poor try change Video Ambient to renders by CPU.
3.Try decrease quality of Video Ambient

Are you want to disable Video Ambient?
(You can turn it back on later)`;
			if (confirm(LAG_WARNING_MESSAGE)) {
				disableCallback();
			}
			state.laggedFrames = 0;
		}
	} else if (state.laggedFrames > 0) {
		state.laggedFrames--;
	}
}

export const render = async () => {
	const mySession = state.sessionId;
	if (!state.enabled || !state.canvas) return;

	const video = await getVideoElement();
	if (!video || !state.enabled || state.sessionId !== mySession) {
		if (state.enabled && state.sessionId === mySession) {
			state.animationFrame = requestAnimationFrame(render);
		}
		return;
	}

	// Prefer video frame callbacks; otherwise update at 30 fps.
	if ("requestVideoFrameCallback" in video) {
		state.renderMethod = "videoFrameCallback";
		state.videoFrameCallbackId = video.requestVideoFrameCallback(() => {
			if (state.enabled && state.sessionId === mySession) render();
		});
	} else {
		state.renderMethod = "30fps";
		state.renderTimeout = setTimeout(() => {
			state.animationFrame = requestAnimationFrame(() => {
				if (state.enabled && state.sessionId === mySession) render();
			});
		}, 33) as any;
	}

	const shouldShow = shouldFeatureShow(settings.disableFullscreen, settings.stick);
	if (!shouldShow) {
		if (state.isFadedIn) fadeOut();
		return;
	}

	if (!state.isFadedIn) fadeIn();

	const now = performance.now();
	if (state.lastTime === 0) state.lastTime = now;
	const frameTime = now - state.lastTime;
	state.lastTime = now;
	state.frameCount++;
	rollStatsWindow(state.stats, now);

	if (settings.checkLag) handleLagMonitoring(frameTime, disableVideoAmbient);
	updateDebugInfo(video, frameTime);

	if (video.readyState < 2 || video.videoWidth === 0) return;

	if (state.isCapturing) {
		state.droppedFrames++;
		return;
	}

	const isPaused = video.paused || video.ended;
	if ((state.isStatic || isPaused) && state.frameCount % getCaptureInterval(state.isStatic) !== 0) return;

	// Keep async capture outside the video frame callback.
	(async () => {
		if (!state.enabled) return;
		const processStart = performance.now();
		setCapturing(true, processStart);
		try {
			// Capture at the source size to avoid resizing.
			const bitmap = await createImageBitmap(video);
			const processEnd = performance.now();
			state.lastProcessTime = processEnd - processStart;
			setCapturing(false, processEnd);
			state.stats.captures++;

			if (shouldSampleStatic(state.isStatic, state.frameCount)) sampleStatic(bitmap);

			if (state.isProcessing) {
				if (state.pendingBitmap) {
					state.pendingBitmap.close();
					state.droppedFrames++;
					if (settings.checkLag) state.laggedFrames++;
				}
				state.pendingBitmap = bitmap;
				return;
			}

			sendToWorker(bitmap);
		} catch (_e) {
			setCapturing(false, performance.now());
			state.droppedFrames++;
		}
	})();
};

export const updatePositionLoop = async () => {
	const mySession = state.sessionId;
	if (!state.enabled || state.sessionId !== mySession) return;

	const video = await getVideoElement();
	if (video && !state.smallMode) {
		updateLayout(video);
	}

	state.layoutAnimationFrame = requestAnimationFrame(() => {
		if (state.enabled && state.sessionId === mySession) {
			updatePositionLoop();
		}
	});
};
