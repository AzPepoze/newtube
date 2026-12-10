/// <reference types="bun" />
import { type Driver } from "./driver";

// ============================
// Config
// ============================

/** Storage key for YouTube. Same value as STORE_TARGET_SITES[0] in src/extensions/youtube/constants.ts. */
const STORAGE_DOMAIN = "youtube.com";

// ============================
// Helpers
// ============================

/** Script that reads the stored value of one setting, or null, the same way getUserSetting does. */
function readSettingScript(settingId: string): string {
	return `(async () => {
		const key = ${JSON.stringify(STORAGE_DOMAIN)};
		const stored = (await chrome.storage.local.get(key))[key];
		return stored?.currentSettings?.[${JSON.stringify(settingId)}] ?? null;
	})()`;
}

/**
 * Script that writes one setting into the same storage shape saveUserSetting uses
 * (src/core/storage/manager.ts): currentSettings[id] = value and activeTheme = "custom".
 */
function writeSettingScript(settingId: string, value: unknown): string {
	return `(async () => {
		const key = ${JSON.stringify(STORAGE_DOMAIN)};
		const data = (await chrome.storage.local.get(key))[key] ?? {};
		data.currentSettings = { ...(data.currentSettings ?? {}), [${JSON.stringify(settingId)}]: ${JSON.stringify(value)} };
		data.activeTheme = "custom";
		await chrome.storage.local.set({ [key]: data });
		return data.currentSettings[${JSON.stringify(settingId)}];
	})()`;
}

// ============================
// Main logic
// ============================

/** Reads a setting from the extension storage. Chromium only for now (see Driver.extensionEvaluate). */
export async function getUserSetting(driver: Driver, settingId: string): Promise<unknown> {
	return driver.extensionEvaluate(readSettingScript(settingId));
}

/** Writes a setting like the extension does, then reloads the page so the new value is applied. */
export async function setUserSetting(driver: Driver, settingId: string, value: unknown): Promise<void> {
	await driver.extensionEvaluate(writeSettingScript(settingId, value));
	await driver.reload();
}
