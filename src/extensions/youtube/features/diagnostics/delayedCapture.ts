import { createNotification } from "@core/shared/notifications";
import { waitOneFrame } from "@core/shared/eventHelpers";
import { sleep } from "@core/shared/utilities";
import { getFromStorage } from "@core/storage/manager";
import {
	DIAGNOSTICS_COUNTDOWN_LABEL,
	DIAGNOSTICS_SNAPSHOT_DELAY_DEFAULT_SECONDS,
	DIAGNOSTICS_SNAPSHOT_DELAY_SETTING_ID,
} from "@extensions/youtube/constants";
import { logger } from "@shared/logger";

import { openShareReport } from "./export";

// ============================
// Config
// ============================

const MS_PER_SECOND = 1000;
const COUNTDOWN_TOAST_TITLE = "Diagnostics";
const COUNTDOWN_TOAST_ICON = "photo_camera";
const COUNTDOWN_TOAST_NO_TIMEOUT = -1;

// ============================
// State
// ============================

let isCountdownRunning = false;

// ============================
// Helpers
// ============================

async function readDelaySeconds(): Promise<number> {
	const storedDelay = await getFromStorage(DIAGNOSTICS_SNAPSHOT_DELAY_SETTING_ID);
	return typeof storedDelay === "number" ? storedDelay : DIAGNOSTICS_SNAPSHOT_DELAY_DEFAULT_SECONDS;
}

function formatCountdownText(remainingMs: number): string {
	const remainingSeconds = Math.ceil(remainingMs / MS_PER_SECOND);
	return `${DIAGNOSTICS_COUNTDOWN_LABEL} ${remainingSeconds}...`;
}

async function showCountdownToast(delayMs: number) {
	return createNotification({
		icon: COUNTDOWN_TOAST_ICON,
		title: COUNTDOWN_TOAST_TITLE,
		content: formatCountdownText(delayMs),
		timeout: COUNTDOWN_TOAST_NO_TIMEOUT,
	});
}

async function runCountdown(delayMs: number): Promise<void> {
	const toast = await showCountdownToast(delayMs);
	let remainingMs = delayMs;
	while (remainingMs > 0) {
		const waitMs = Math.min(MS_PER_SECOND, remainingMs);
		await sleep(waitMs);
		remainingMs -= waitMs;
		if (remainingMs > 0) toast.setContent(formatCountdownText(remainingMs));
	}
	await toast.close();
	await waitOneFrame();
}

// ============================
// Main logic
// ============================

async function captureOnce(): Promise<void> {
	const delayMs = (await readDelaySeconds()) * MS_PER_SECOND;
	logger.info("diagnostics", `Diagnostics snapshot delay: ${delayMs} ms`);
	if (delayMs > 0) await runCountdown(delayMs);
	await openShareReport();
}

// ============================
// Entry point
// ============================

/**
 * Takes a diagnostics snapshot after the delay in the snapshot delay setting, showing a countdown toast.
 * A second call while the countdown runs is ignored.
 *
 * @returns {Promise<void>} Resolves after the share report page has been asked to open.
 *
 * @example
 * await captureDiagnosticsAfterDelay();
 * // result: a countdown toast, then the share report opens
 */
export async function captureDiagnosticsAfterDelay(): Promise<void> {
	if (isCountdownRunning) return;
	isCountdownRunning = true;
	try {
		await captureOnce();
	} finally {
		isCountdownRunning = false;
	}
}
