import { defaultSetting } from "../../../src/extensions/youtube/defaultSettings";
import { LOGO_PLAY_BUTTON_SELECTOR } from "../../../src/extensions/youtube/categories/selectors";
import { type Driver, expect, sleep, waitFor } from "../driver";
import { setUserSetting } from "../storage";
import { log } from "../../../utils/shared/logger";
import { openSettings, openYoutube, SIDEBAR_ITEM_SELECTOR, shot } from "./shared";

const SETTINGS_NAV_SETTLE_MS = 400;
const LOGO_SYNC_SETTINGS = ["EnableTopLeftIconSyncTheme", "EnableTopLeftIconFollowVideoTheme"];

async function clickSidebarItem(driver: Driver, index: number): Promise<string> {
	return driver.evaluate<string>(`(() => {
		const item = document.querySelectorAll('${SIDEBAR_ITEM_SELECTOR}')[${index}];
		item.click();
		return item.textContent.trim();
	})()`);
}

export async function settingsNav(driver: Driver): Promise<string[]> {
	await openSettings(driver);
	const count = await driver.evaluate<number>(`document.querySelectorAll('${SIDEBAR_ITEM_SELECTOR}').length`);
	expect(count > 0, "the settings sidebar has nav items");

	const files: string[] = [];
	for (let index = 0; index < count; index++) {
		const label = await clickSidebarItem(driver, index);
		await sleep(SETTINGS_NAV_SETTLE_MS);
		const name = `settings-${index + 1}`;
		await shot(driver, name);
		log.info(`settings-nav: ${index + 1}/${count} "${label}" -> ${name}.png`);
		files.push(`${name}.png`);
	}
	return files;
}

export async function logoSync(driver: Driver): Promise<string[]> {
	await openYoutube(driver);
	const playSelector = JSON.stringify(LOGO_PLAY_BUTTON_SELECTOR);
	for (const settingId of LOGO_SYNC_SETTINGS) {
		if (!(settingId in defaultSetting.currentSettings)) {
			log.info(`logo-sync: skipped ${settingId} (not in the default settings)`);
			continue;
		}
		for (const value of [true, false]) {
			await setUserSetting(driver, settingId, value);
			await waitFor(() => driver.evaluate<boolean>(`!!document.querySelector(${playSelector})`), {
				label: "logo play button",
			});
			const fill = await driver.evaluate<string>(`getComputedStyle(document.querySelector(${playSelector})).fill`);
			log.info(`logo-sync: ${settingId}=${value} play fill ${fill}`);
		}
	}
	return [];
}
