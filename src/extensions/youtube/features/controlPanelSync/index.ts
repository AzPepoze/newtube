import { getFromStorage } from "@core/storage/manager";
import { registerSettingListener } from "@settings/engine/functions";
import { getVideoElement, onYoutubeNavigate } from "../../modules/youtube";
import {
	calculateChapterProgress,
	calculateProgressRatio,
	formatElapsedTime,
	type BufferedRange,
	type ChapterSegment,
} from "./calculations";

const VIDEO_EVENTS = [
	"timeupdate",
	"seeking",
	"seeked",
	"loadedmetadata",
	"durationchange",
	"progress",
	"waiting",
	"canplay",
	"emptied",
	"play",
	"playing",
	"pause",
	"ended",
	"ratechange",
] as const;

type FrameVideo = HTMLVideoElement & {
	requestVideoFrameCallback?: (callback: (now: number, metadata: unknown) => void) => number;
	cancelVideoFrameCallback?: (handle: number) => void;
};

let initialized = false;
let active = false;
let loopRunning = false;
let boundVideo: HTMLVideoElement | null = null;
let playerObserver: MutationObserver | null = null;
let observedPlayer: Element | null = null;
let animationFrameHandle: number | null = null;
let frameCallbackHandle: number | null = null;
let navigationRetry: ReturnType<typeof setTimeout> | null = null;
let reconcileVersion = 0;
let rebindQueued = false;

function readBufferedRanges(video: HTMLVideoElement): BufferedRange[] {
	const ranges: BufferedRange[] = [];

	try {
		for (let index = 0; index < video.buffered.length; index++) {
			ranges.push({ start: video.buffered.start(index), end: video.buffered.end(index) });
		}
	} catch {
		return [];
	}

	return ranges;
}

function isLiveVideo(video: HTMLVideoElement): boolean {
	return !Number.isFinite(video.duration);
}

function isVisible(element: HTMLElement): boolean {
	return element.getClientRects().length > 0 && element.getBoundingClientRect().width > 0;
}

function findVisibleChrome(player: HTMLElement): HTMLElement | null {
	return Array.from(player.querySelectorAll<HTMLElement>(".ytp-chrome-bottom")).find(isVisible) ?? null;
}

function findVisibleProgressBar(chrome: HTMLElement): HTMLElement | null {
	return (
		Array.from(chrome.querySelectorAll<HTMLElement>(".ytp-progress-bar-container")).find(isVisible) ??
		chrome.querySelector<HTMLElement>(".ytp-progress-bar-container")
	);
}

function setText(element: HTMLElement, value: string): void {
	if (element.textContent !== value) element.textContent = value;
}

function setTransform(element: HTMLElement, value: string): void {
	if (element.style.transform !== value) element.style.transform = value;
}

function getBufferedRatio(video: HTMLVideoElement, bufferedRanges: BufferedRange[]): number {
	const currentRange = bufferedRanges.find(
		(range) => video.currentTime >= range.start && video.currentTime <= range.end,
	);
	const range = currentRange ?? bufferedRanges[bufferedRanges.length - 1];
	return range ? calculateProgressRatio(range.end, video.duration) : 0;
}

function updateControls(): void {
	const video = boundVideo;
	if (!active || !video?.isConnected) return;

	const player = video.closest<HTMLElement>(".html5-video-player") ?? document.getElementById("movie_player");
	if (!player || isLiveVideo(video)) return;

	// YouTube can keep a hidden mini-player control tree before the visible one.
	const chrome = findVisibleChrome(player);
	if (!chrome) return;

	const timeElement = chrome.querySelector<HTMLElement>(".ytp-time-current");
	if (timeElement) setText(timeElement, formatElapsedTime(video.currentTime));

	const progressBar = findVisibleProgressBar(chrome);
	if (!progressBar) return;

	const chapterContainer = progressBar.querySelector<HTMLElement>(".ytp-chapters-container");
	const track = chapterContainer ?? progressBar;
	const trackRect = track.getBoundingClientRect();
	if (!Number.isFinite(trackRect.width) || trackRect.width <= 0) return;

	const progressRatio = calculateProgressRatio(video.currentTime, video.duration);
	const scrubber = progressBar.querySelector<HTMLElement>(".ytp-scrubber-container");
	if (scrubber) setTransform(scrubber, `translateX(${progressRatio * trackRect.width}px)`);

	const bufferedRanges = readBufferedRanges(video);
	const overallPlayed = progressBar.querySelector<HTMLElement>(".ytp-play-progress");
	const overallBuffered = progressBar.querySelector<HTMLElement>(".ytp-load-progress");

	if (!chapterContainer) {
		if (overallPlayed) setTransform(overallPlayed, `scaleX(${progressRatio})`);
		if (overallBuffered) setTransform(overallBuffered, `scaleX(${getBufferedRatio(video, bufferedRanges)})`);
		return;
	}

	const chapterElements = Array.from(chapterContainer.children).filter(
		(element): element is HTMLElement => element instanceof HTMLElement,
	);
	const chapters: ChapterSegment[] = chapterElements.map((chapter) => {
		const rect = chapter.getBoundingClientRect();
		return { start: rect.left - trackRect.left, width: rect.width };
	});
	const progress = calculateChapterProgress({
		currentTime: video.currentTime,
		duration: video.duration,
		trackWidth: trackRect.width,
		chapters,
		bufferedRanges,
	});

	chapterElements.forEach((chapter, index) => {
		const played = chapter.querySelector<HTMLElement>(".ytp-play-progress");
		const buffered = chapter.querySelector<HTMLElement>(".ytp-load-progress");
		if (played) setTransform(played, `scaleX(${progress.played[index]})`);
		if (buffered) setTransform(buffered, `scaleX(${progress.buffered[index]})`);
	});
}

function scheduleFrame(): void {
	if (!active || !loopRunning) return;

	const video = boundVideo as FrameVideo | null;
	if (!video) {
		stopLoop();
		return;
	}

	if (typeof video.requestVideoFrameCallback === "function") {
		frameCallbackHandle = video.requestVideoFrameCallback(() => {
			frameCallbackHandle = null;
			onFrame();
		});
		return;
	}

	animationFrameHandle = requestAnimationFrame(() => {
		animationFrameHandle = null;
		onFrame();
	});
}

function onFrame(): void {
	if (!active || !loopRunning) return;

	updateControls();

	const video = boundVideo;
	if (!video || video.paused || video.ended || document.hidden) {
		stopLoop();
		return;
	}

	scheduleFrame();
}

function startLoop(): void {
	if (!active || loopRunning) return;

	const video = boundVideo;
	if (!video || video.paused || video.ended) return;

	loopRunning = true;
	scheduleFrame();
}

function stopLoop(): void {
	loopRunning = false;

	if (frameCallbackHandle !== null) {
		(boundVideo as FrameVideo | null)?.cancelVideoFrameCallback?.(frameCallbackHandle);
		frameCallbackHandle = null;
	}

	if (animationFrameHandle !== null) {
		cancelAnimationFrame(animationFrameHandle);
		animationFrameHandle = null;
	}
}

function handleVideoEvent(event: Event): void {
	if (event.type === "play" || event.type === "playing") {
		updateControls();
		startLoop();
		return;
	}

	if (event.type === "pause" || event.type === "ended" || event.type === "emptied") {
		updateControls();
		stopLoop();
		return;
	}

	updateControls();
}

function unbindVideo(): void {
	stopLoop();
	if (!boundVideo) return;
	VIDEO_EVENTS.forEach((eventName) => boundVideo?.removeEventListener(eventName, handleVideoEvent));
	boundVideo = null;
}

function bindVideo(video: HTMLVideoElement | null): void {
	if (video === boundVideo) {
		updateControls();
		startLoop();
		return;
	}

	unbindVideo();
	if (!video || !active) return;

	boundVideo = video;
	VIDEO_EVENTS.forEach((eventName) => video.addEventListener(eventName, handleVideoEvent));
	updateControls();
	startLoop();
}

function queueRebind(): void {
	if (!active || rebindQueued) return;
	rebindQueued = true;
	queueMicrotask(async () => {
		rebindQueued = false;
		if (!active) return;
		const video = await getVideoElement();
		bindVideo(video);
		observePlayer(video);
	});
}

function mutationContainsVideo(mutation: MutationRecord): boolean {
	return [...Array.from(mutation.addedNodes), ...Array.from(mutation.removedNodes)].some((node) => {
		return node instanceof HTMLVideoElement || (node instanceof Element && node.querySelector("video"));
	});
}

function observePlayer(video: HTMLVideoElement | null): void {
	// Falls back to the page so a player that loads after the extension is still picked up.
	const player = video?.closest("#movie_player") ?? document.getElementById("movie_player") ?? document.body;
	if (player === observedPlayer) return;

	playerObserver?.disconnect();
	playerObserver = null;
	observedPlayer = player;
	if (!player || !active) return;

	playerObserver = new MutationObserver((mutations) => {
		if (mutations.some(mutationContainsVideo)) queueRebind();
	});
	playerObserver.observe(player, { childList: true, subtree: true });
}

function disable(): void {
	active = false;
	reconcileVersion++;
	unbindVideo();
	playerObserver?.disconnect();
	playerObserver = null;
	observedPlayer = null;
}

async function reconcile(): Promise<void> {
	const version = ++reconcileVersion;
	const [extensionEnabled, autohideEnabled] = await Promise.all([
		getFromStorage("enableExtension"),
		getFromStorage("EnableControlPanelAutohide"),
	]);

	if (version !== reconcileVersion) return;
	if (extensionEnabled !== true || autohideEnabled !== false) {
		disable();
		return;
	}

	active = true;
	const video = await getVideoElement();
	if (version !== reconcileVersion || !active) return;
	bindVideo(video);
	observePlayer(video);
}

export function initControlPanelSync(): void {
	if (initialized) return;
	initialized = true;

	registerSettingListener("EnableControlPanelAutohide", reconcile, true);
	registerSettingListener("enableExtension", reconcile, true);
	onYoutubeNavigate(() => {
		unbindVideo();
		observedPlayer = null;
		void reconcile();

		if (navigationRetry) clearTimeout(navigationRetry);
		navigationRetry = setTimeout(() => {
			navigationRetry = null;
			void reconcile();
		}, 500);
	});
	document.addEventListener("visibilitychange", () => {
		if (document.hidden) {
			stopLoop();
			return;
		}
		startLoop();
	});
	void reconcile();
}
