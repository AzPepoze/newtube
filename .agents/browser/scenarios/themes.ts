import { PRESET_THEMES } from "../../../src/extensions/youtube/presets/index";
import { type Driver, expect, sleep, waitFor } from "../driver";
import { openSettings, pageHasTextScript, shot } from "./shared";

const THEME_CARDS_SETTLE_MS = 1500;
const MOCK_COUNT_SCRIPT = "document.querySelectorAll('.preview-area .preview .stage').length";

// The row's click handler sits on the innermost "Themes" label, not on the row itself.
export function clickThemesRowScript(): string {
	return `(() => {
		const row = document.getElementById('OpenThemeManagerButton');
		if (!row) return false;
		const label = [...row.querySelectorAll('*')].filter((el) => el.children.length === 0 && el.textContent.trim() === 'Themes').at(-1);
		if (!label) return false;
		label.click();
		return true;
	})()`;
}

export async function openThemeManager(driver: Driver): Promise<void> {
	await waitFor(() => driver.evaluate<boolean>("!!document.getElementById('OpenThemeManagerButton')"), {
		label: "Themes row in settings",
	});
	await waitFor(() => driver.evaluate<boolean>(clickThemesRowScript()), { label: "Themes row in settings" });
}

export async function themes(driver: Driver): Promise<string[]> {
	await openSettings(driver);
	await openThemeManager(driver);

	await waitFor(() => driver.evaluate<boolean>(`${MOCK_COUNT_SCRIPT} >= ${PRESET_THEMES.length}`), {
		label: "Theme Manager cards",
	});
	await sleep(THEME_CARDS_SETTLE_MS);
	await shot(driver, "themes-installed");

	for (const preset of PRESET_THEMES) {
		expect(await driver.evaluate<boolean>(pageHasTextScript(preset.themeName)), `preset "${preset.themeName}" listed`);
	}
	const mocks = await driver.evaluate<number>(MOCK_COUNT_SCRIPT);
	expect(mocks >= PRESET_THEMES.length, `every preset card renders the YouTube mock (found ${mocks})`);
	return ["themes-installed.png"];
}
