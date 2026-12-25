import { importPresetToSettings } from "@core/theme/importer";
import { applyTheme as applyThemeManager } from "@core/theme/manager";
import { settingsUi } from "@ui/settings/settingsApi";
import { showThemeManager } from "@ui/themes/themeManagerService";
import { createStyleShiftWindow, showUserConfirmation } from "@ui/window/windowFactory";
import { defaultSetting } from "./defaultSettings";
import { PRESET_THEMES } from "./presets";
import StartLookChoice from "./views/StartLookChoice.svelte";

const START_CHOICE_WINDOW_TITLE = "Choose how to start";
const START_CHOICE_MAX_WIDTH_PX = 900;
const START_CHOICE_MAX_HEIGHT_PX = 560;
const START_CHOICE_VIEWPORT_RATIO = 0.92;
const START_CHOICE_WINDOW_PADDING = "20px";
const NORMAL_YOUTUBE_THEME_ID = "preset-normal-youtube";

/** Applies the StyleShift defaults after the user confirms. */
export async function applyStyleShiftDefaults(): Promise<boolean> {
	const confirmed = await showUserConfirmation("Apply StyleShift defaults to YouTube?", "Apply Look");
	if (!confirmed) return false;

	await importPresetToSettings(defaultSetting, true, defaultSetting.themeName);
	return true;
}

/** Applies the Normal YouTube preset through the same path as the Theme Manager. */
export async function startFromScratch(): Promise<boolean> {
	const preset = PRESET_THEMES.find((item) => item.themeId === NORMAL_YOUTUBE_THEME_ID);
	if (!preset) return false;

	return applyThemeManager(preset.themeId, preset.themeName, "EXTENSION");
}

/** Opens the Theme Manager on the installed themes. */
export function pickATheme(): void {
	void showThemeManager("installed");
}

/** Pixel size that fits the viewport. The window needs numbers, so it can be centred. */
function startChoiceWindowSize(): { width: string; height: string } {
	const width = Math.min(START_CHOICE_MAX_WIDTH_PX, window.innerWidth * START_CHOICE_VIEWPORT_RATIO);
	const height = Math.min(START_CHOICE_MAX_HEIGHT_PX, window.innerHeight * START_CHOICE_VIEWPORT_RATIO);
	return { width: `${width}px`, height: `${height}px` };
}

/** Runs an apply step and closes the window only when it reports success (the user confirmed). */
async function applyThenClose(apply: () => Promise<boolean>, close: () => Promise<void>): Promise<void> {
	if (await apply()) await close();
}

/** Opens the "Choose how to start" choice in its own window, centred. */
export async function showStartLookChoice(): Promise<void> {
	const size = startChoiceWindowSize();
	const choiceWindow = await createStyleShiftWindow({
		title: START_CHOICE_WINDOW_TITLE,
		width: size.width,
		height: size.height,
		center: true,
	});
	choiceWindow.contentElement.style.padding = START_CHOICE_WINDOW_PADDING;

	const close = () => choiceWindow.closeWindowHandler();

	settingsUi.renderComponent(
		StartLookChoice,
		{
			onDefaults: () => void applyThenClose(applyStyleShiftDefaults, close),
			onFromScratch: () => void applyThenClose(startFromScratch, close),
			onPickTheme: () => {
				pickATheme();
				void close();
			},
		},
		choiceWindow.contentElement,
	);
}
