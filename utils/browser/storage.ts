/// <reference types="bun" />
import { type Driver } from "./driver";
import { EXTERNAL_STORAGE_KEYS } from "../../src/core/storage/storageKeys";

// ============================
// Config
// ============================

/** Storage key for YouTube. Same value as STORE_TARGET_SITES[0] in src/extensions/youtube/constants.ts. */
const STORAGE_DOMAIN = "youtube.com";

// ============================
// Helpers
// ============================

/** True for root keys like developerMode, which the extension stores next to currentSettings (saveToStorage). */
export function isRootKey(settingId: string): boolean {
	return EXTERNAL_STORAGE_KEYS.includes(settingId);
}

/** Script that reads the stored value of one setting or root key, the same way the extension does. */
function readSettingScript(settingId: string): string {
	const location = isRootKey(settingId)
		? `stored?.[${JSON.stringify(settingId)}]`
		: `stored?.currentSettings?.[${JSON.stringify(settingId)}]`;
	return `(async () => {
		const key = ${JSON.stringify(STORAGE_DOMAIN)};
		const stored = (await chrome.storage.local.get(key))[key];
		return ${location} ?? null;
	})()`;
}

/**
 * Script that writes several settings into the same storage shape the extension uses (saveToStorage):
 * root keys go to data[key], the rest to currentSettings[id] with activeTheme = "custom".
 */
function writeSettingsScript(settings: Record<string, unknown>): string {
	const rootSettings = Object.fromEntries(Object.entries(settings).filter(([id]) => isRootKey(id)));
	const userSettings = Object.fromEntries(Object.entries(settings).filter(([id]) => !isRootKey(id)));
	const hasUserSettings = Object.keys(userSettings).length > 0;
	return `(async () => {
		const key = ${JSON.stringify(STORAGE_DOMAIN)};
		const data = (await chrome.storage.local.get(key))[key] ?? {};
		Object.assign(data, ${JSON.stringify(rootSettings)});
		if (${hasUserSettings}) {
			data.currentSettings = { ...(data.currentSettings ?? {}), ...${JSON.stringify(userSettings)} };
			data.activeTheme = "custom";
		}
		await chrome.storage.local.set({ [key]: data });
		return true;
	})()`;
}

// ============================
// Main logic
// ============================

/** Reads a setting (or root key) from the extension storage. Chromium only for now (see Driver.extensionEvaluate). */
export async function getUserSetting(driver: Driver, settingId: string): Promise<unknown> {
	return driver.extensionEvaluate(readSettingScript(settingId));
}

/** Writes several settings in one storage write, then reloads the page once so they are applied. */
export async function setUserSettings(driver: Driver, settings: Record<string, unknown>): Promise<void> {
	await driver.extensionEvaluate(writeSettingsScript(settings));
	await driver.reload();
}

/** Writes a setting like the extension does, then reloads the page so the new value is applied. */
export async function setUserSetting(driver: Driver, settingId: string, value: unknown): Promise<void> {
	await setUserSettings(driver, { [settingId]: value });
}
