const CONTROL_BAR_SELECTOR = ".ytp-chrome-bottom";
const PLAYER_SELECTOR = ".html5-video-player";
const AUTOHIDE_SELECTOR = ".ytp-autohide";

interface FreezeState {
	bar: HTMLElement;
	frozenWidth: string;
	previousWidth: string;
	previousPriority: string;
	pointerIds: Set<number>;
}

let initialized = false;
let freeze: FreezeState | null = null;
let releaseTimer: ReturnType<typeof setTimeout> | null = null;

function isWidthTransitionRunning(bar: HTMLElement): boolean {
	return bar.getAnimations().some((animation) => {
		if (animation.playState !== "running") return false;
		return animation instanceof CSSTransition && animation.transitionProperty === "width";
	});
}

function isAutohide(player: HTMLElement, bar: HTMLElement): boolean {
	return player.classList.contains("ytp-autohide") || bar.closest(AUTOHIDE_SELECTOR) !== null;
}

function shouldFreeze(bar: HTMLElement, player: HTMLElement): boolean {
	return isAutohide(player, bar) || isWidthTransitionRunning(bar);
}

function findControlBar(target: EventTarget | null): HTMLElement | null {
	if (!(target instanceof Element)) return null;
	return target.closest<HTMLElement>(CONTROL_BAR_SELECTOR);
}

function getUsedWidth(bar: HTMLElement): string | null {
	const pixels = Number.parseFloat(window.getComputedStyle(bar).width);
	if (!Number.isFinite(pixels) || pixels < 0) return null;
	return `${pixels}px`;
}

function cancelReleaseTimer(): void {
	if (releaseTimer === null) return;
	clearTimeout(releaseTimer);
	releaseTimer = null;
}

function restoreWidth(state: FreezeState): void {
	const bar = state.bar;
	const currentWidth = bar.style.getPropertyValue("width");
	const currentPriority = bar.style.getPropertyPriority("width");
	if (currentWidth !== state.frozenWidth || currentPriority !== "important") return;
	if (state.previousWidth) {
		bar.style.setProperty("width", state.previousWidth, state.previousPriority);
		return;
	}
	bar.style.removeProperty("width");
}

function releaseFreeze(): void {
	cancelReleaseTimer();
	if (!freeze) return;
	const state = freeze;
	freeze = null;
	restoreWidth(state);
}

function scheduleRelease(): void {
	cancelReleaseTimer();
	releaseTimer = setTimeout(() => {
		releaseTimer = null;
		if (freeze && freeze.pointerIds.size === 0) releaseFreeze();
	}, 0);
}

function freezeAtCurrentWidth(bar: HTMLElement, pointerId: number): void {
	cancelReleaseTimer();
	if (freeze) {
		if (freeze.bar === bar) {
			freeze.pointerIds.add(pointerId);
			return;
		}
		releaseFreeze();
	}

	const width = getUsedWidth(bar);
	if (!width) return;

	freeze = {
		bar,
		frozenWidth: width,
		previousWidth: bar.style.getPropertyValue("width"),
		previousPriority: bar.style.getPropertyPriority("width"),
		pointerIds: new Set([pointerId]),
	};
	bar.style.setProperty("width", width, "important");
}

function handlePointerDown(event: PointerEvent): void {
	const bar = findControlBar(event.target);
	if (!bar) return;
	const player = bar.closest<HTMLElement>(PLAYER_SELECTOR);
	if (!player) return;
	if (!shouldFreeze(bar, player)) return;
	freezeAtCurrentWidth(bar, event.pointerId);
}

function handlePointerEnd(event: PointerEvent): void {
	if (!freeze || !freeze.pointerIds.delete(event.pointerId)) return;
	if (freeze.pointerIds.size > 0) return;
	scheduleRelease();
}

function handleBlur(): void {
	if (!freeze) return;
	freeze.pointerIds.clear();
	releaseFreeze();
}

export function initControlPanelClickGuard(): void {
	if (initialized) return;
	initialized = true;

	window.addEventListener("pointerdown", handlePointerDown, true);
	window.addEventListener("pointerup", handlePointerEnd, true);
	window.addEventListener("pointercancel", handlePointerEnd, true);
	window.addEventListener("blur", handleBlur);
}
