import { sleep } from "@/core/shared/utilities";
import { logger } from "@shared/logger";

// ============================
// Config
// ============================

const RECEIVER_MISSING_ERROR = "Receiving end does not exist";
// Background is not listening yet right after install or update (bugzilla 1474727).
const SEND_ATTEMPTS = 10;
const RETRY_INTERVAL_MS = 1000;

// ============================
// Helpers
// ============================

function errorText(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

function isReceiverMissing(error: unknown): boolean {
	return errorText(error).includes(RECEIVER_MISSING_ERROR);
}

// ============================
// Main logic
// ============================

/**
 * Sends a message to the background, retrying only while nobody is listening yet.
 * Never rejects: resolves to false when the send failed for good.
 */
export async function sendMessageToBackground(
	message: { Command: string } & Record<string, unknown>,
	wait: (delay: number) => Promise<void> = sleep,
): Promise<boolean> {
	for (let attempt = 1; ; attempt++) {
		try {
			await chrome.runtime.sendMessage(message);
			return true;
		} catch (error) {
			if (!isReceiverMissing(error)) {
				logger.error("runtime", `Message ${message.Command} to background failed:`, error);
				return false;
			}

			if (attempt >= SEND_ATTEMPTS) {
				logger.error("runtime", `Message ${message.Command} to background failed after ${attempt} tries:`, error);
				return false;
			}

			logger.warn("runtime", `Background not listening yet, retrying ${message.Command} in ${RETRY_INTERVAL_MS} ms`);
			await wait(RETRY_INTERVAL_MS);
		}
	}
}
