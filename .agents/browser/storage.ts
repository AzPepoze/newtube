import type { Driver } from "./driver";
import { EXTERNAL_STORAGE_KEYS } from "../../src/core/storage/storageKeys";

// ============================
// Config
// ============================

// Same value as STORE_TARGET_SITES[0] in src/extensions/youtube/constants.ts.
const STORAGE_DOMAIN = "youtube.com";

// ============================
// Helpers
// ============================

export function isRootKey(settingId: string): boolean {
	return EXTERNAL_STORAGE_KEYS.includes(settingId);
}

function readSettingScript(settingId: string): string {
	const location = isRootKey(settingId)
		? `stored?.[${JSON.stringify(settingId)}]`
		: `stored?.currentSettings?.[${JSON.stringify(settingId)}]`;
	return `(async () => {
		const key = ${JSON.stringify(STORAGE_DOMAIN)};
		const stored = (await chrome.storage.local.get(key))[key];
		const value = ${location};
		return value ?? null;
	})()`;
}

// Same storage shape the extension writes (saveToStorage), so the page applies the values.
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

export async function getUserSetting(driver: Driver, settingId: string): Promise<unknown> {
	return driver.extensionEvaluate(readSettingScript(settingId));
}

export async function setUserSettings(driver: Driver, settings: Record<string, unknown>): Promise<void> {
	await driver.extensionEvaluate(writeSettingsScript(settings));
	await driver.reload();
}

export async function setUserSetting(driver: Driver, settingId: string, value: unknown): Promise<void> {
	await setUserSettings(driver, { [settingId]: value });
}
