import path from "path";
import { type Driver, sleep, waitFor } from "../driver";
import { setUserSetting } from "../storage";
import { log } from "../../../utils/shared/logger";
import { shot, shotsDir, STABLE_VIDEO_URL, waitForVideo, watchVideo } from "./shared";

const CLOCK_WAIT_MS = 5000;
const PLAY_TIMEOUT_MS = 20000;
const PLAY_RETRY_INTERVAL_MS = 500;
const MIN_VIDEO_ADVANCE_SECONDS = 1;

// The player can pause itself right after load, so playing is retried until the clock moves.
const PLAY_VIDEO_SCRIPT = `(async () => {
	const video = document.querySelector('video');
	if (!video) return false;
	video.muted = true;
	if (video.paused) await video.play().catch(() => {});
	return !video.paused && video.currentTime > 0;
})()`;

const READ_CLOCK_SCRIPT = `(() => {
	const video = document.querySelector('video');
	return {
		display: document.querySelector('.ytp-time-current')?.textContent?.trim() ?? '',
		time: video ? video.currentTime : -1,
	};
})()`;

interface ClockReading {
	display: string;
	time: number;
}

interface ClockWindow {
	start: ClockReading;
	end: ClockReading;
}

async function measureClock(driver: Driver, waitMs: number): Promise<ClockWindow> {
	const start = await driver.evaluate<ClockReading>(READ_CLOCK_SCRIPT);
	await sleep(waitMs);
	const end = await driver.evaluate<ClockReading>(READ_CLOCK_SCRIPT);
	return { start, end };
}

function videoAdvanced(window: ClockWindow): boolean {
	return window.end.time - window.start.time >= MIN_VIDEO_ADVANCE_SECONDS;
}

export async function timestamp(driver: Driver): Promise<string[]> {
	await watchVideo(driver, STABLE_VIDEO_URL);
	await setUserSetting(driver, "EnableControlPanelAutohide", false);
	await waitForVideo(driver);
	await waitFor(() => driver.evaluate<boolean>(PLAY_VIDEO_SCRIPT), {
		label: "the video to play (muted play is retried until the clock moves)",
		timeoutMs: PLAY_TIMEOUT_MS,
		intervalMs: PLAY_RETRY_INTERVAL_MS,
	});

	let window = await measureClock(driver, CLOCK_WAIT_MS);
	if (!videoAdvanced(window)) {
		await driver.evaluate(PLAY_VIDEO_SCRIPT);
		window = await measureClock(driver, CLOCK_WAIT_MS);
	}
	await shot(driver, "timestamp");

	const { start, end } = window;
	const file = path.join(shotsDir(driver.browser), "timestamp.png");
	const summary = `video ${start.time.toFixed(1)}s -> ${end.time.toFixed(1)}s, display "${start.display}" -> "${end.display}" after ${CLOCK_WAIT_MS}ms. Screenshot: ${file}`;
	if (!videoAdvanced(window)) throw new Error(`INCONCLUSIVE: the video did not play after a retry. ${summary}`);
	if (start.display === end.display)
		throw new Error(`FAIL-DISPLAY: video time advanced but .ytp-time-current did not. ${summary}`);
	log.info(`timestamp: PASS. ${summary}`);
	return ["timestamp.png"];
}
