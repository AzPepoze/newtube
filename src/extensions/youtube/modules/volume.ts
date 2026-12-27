import { executeScriptString } from "@core/runtime/controller";

// ============================
// Config
// ============================

const PLAYER_SELECTOR = ".html5-video-player";
const SET_VOLUME_EVENT = "StyleShift:SetVolume";

// Runs in the page's own world, the only place the player's setVolume() is visible.
const VOLUME_LISTENER_SCRIPT = `
(function listenForVolume() {
	if (window.__styleshiftVolumeListener) return;
	window.__styleshiftVolumeListener = true;
	window.addEventListener("${SET_VOLUME_EVENT}", function (event) {
		event.target.setVolume(event.detail);
	});
})();`;

// ============================
// Main logic
// ============================

/** Must run once before `setVolumePercent` has any effect. */
export async function installVolumeListener(): Promise<void> {
	await executeScriptString({ scriptContent: VOLUME_LISTENER_SCRIPT, shouldSanitize: false });
}

// YouTube lowers <video>.volume on loud videos, so its own slider holds the level the user picked.
export function readVolumePercent(video: HTMLVideoElement): number {
	const slider = video.closest(PLAYER_SELECTOR)?.querySelector(".ytp-volume-panel");
	const sliderValue = slider?.getAttribute("aria-valuenow");
	return Math.round(sliderValue ? Number(sliderValue) : video.volume * 100);
}

export function setVolumePercent(video: HTMLVideoElement, percent: number): void {
	const event = new CustomEvent(SET_VOLUME_EVENT, { bubbles: true, detail: Math.round(percent) });
	video.closest(PLAYER_SELECTOR)?.dispatchEvent(event);
}
