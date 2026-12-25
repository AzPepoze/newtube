import { checkAndUpdateTheme, initWebsiteIntegration } from "@core/theme/storeIntegration";
import { validateOrigin } from "@core/theme/manager";
import { enableSettingsButton } from "./features/newtubeSettingsButton";
import { initControlPanelSync } from "./features/controlPanelSync";
import { initControlPanelClickGuard } from "./features/controlPanelClickGuard";
import { checkAndShowWelcome } from "./welcome";
import { OPTIONAL_EXTERNAL_STORAGE_KEYS } from "@core/storage/storageKeys";

/**
 * Checks if the extension logic should run on this URL.
 * Prevents injecting heavy features into the NewTube theme store itself.
 */
export function shouldEnableExtension(): boolean {
	const origin = window.location.origin;
	if (validateOrigin(origin)) {
		initWebsiteIntegration();
		return false;
	}
	return true;
}

/**
 * Main application bootstrap logic.
 * This is called by the StyleShift core after it has initialized.
 */
export async function appBootstrap() {
	enableSettingsButton();
	initControlPanelSync();
	initControlPanelClickGuard();
	await checkAndShowWelcome();
	await checkAndUpdateTheme();
}

/**
 * Provides optional external storage keys to the StyleShift storage manager.
 */
export function getOptionalExternalStorageKeys(): string[] {
	return OPTIONAL_EXTERNAL_STORAGE_KEYS;
}
