import { type Driver, expect, hasTextScript, sleep, waitFor } from "../driver";
import { setUserSetting } from "../storage";
import { log } from "../../../utils/shared/logger";
import { clickText, openSettings, shot } from "./shared";
import { openThemeManager } from "./themes";

const DIALOG_SETTLE_MS = 600;
const OUTRO_SAMPLE_MS = 900;
const OUTRO_SAMPLE_INTERVAL_MS = 15;
const SLOW_FRAME_MS = 34;
const FADE_LOW_OPACITY = 0.02;
const FADE_HIGH_OPACITY = 0.98;
const MIN_DISTINCT_OPACITIES = 3;
const MIN_FADE_STEPS = 3;
const GLASS_SETTING = "EnableSettingsBackgroundBlur";

interface DialogCloseSample {
	classes: string;
	filter: string;
	fadeSteps: number;
	distinct: number;
	overlayGone: boolean;
	medianGap: number;
	maxGap: number;
	slow: string[];
	error?: string;
}

function searchSettingsScript(text: string): string {
	return `(() => {
		const input = document.querySelector('[class*="search-input"]');
		if (!input) return false;
		const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
		setValue.call(input, ${JSON.stringify(text)});
		input.dispatchEvent(new InputEvent('input', { bubbles: true }));
		return true;
	})()`;
}

function clickSettingSwitchScript(id: string): string {
	return `(() => {
		const frame = document.getElementById(${JSON.stringify(id)});
		if (!frame) return false;
		const box = frame.querySelector('input[type="checkbox"]');
		if (!box) return false;
		box.click();
		return true;
	})()`;
}

function findDialogScript(): string {
	return `const modal = document.querySelector('[class*="-modal-content"]');
		if (!modal) return { error: 'no dialog' };
		const cancel = [...modal.querySelectorAll('*')]
			.filter((el) => el.textContent.trim() === 'Cancel' && el.getClientRects().length > 0)
			.at(-1);
		const backdrop = document.querySelector('[class*="-modal-backdrop"]');
		if (!backdrop || !cancel) return { error: 'dialog is incomplete' };
		const classes = backdrop.className;
		const filter = getComputedStyle(backdrop).backdropFilter;`;
}

function watchFramesScript(): string {
	return `const frames = [];
		let stop = false;
		const onFrame = () => {
			frames.push(performance.now());
			if (!stop) requestAnimationFrame(onFrame);
		};
		requestAnimationFrame(onFrame);`;
}

function clickAndSampleScript(): string {
	return `const clickAt = performance.now();
		cancel.click();
		const samples = [];
		const start = performance.now();
		while (performance.now() - start < ${OUTRO_SAMPLE_MS}) {
			const node = document.querySelector('[class*="-modal-backdrop"]');
			samples.push(node ? Number(getComputedStyle(node).opacity) : -1);
			await new Promise((resolve) => setTimeout(resolve, ${OUTRO_SAMPLE_INTERVAL_MS}));
		}
		stop = true;`;
}

function frameReportScript(): string {
	return `const slow = frames
			.slice(1)
			.map((time, index) => ({ gap: time - frames[index], at: Math.round(time - clickAt) }))
			.filter((frame) => frame.gap > ${SLOW_FRAME_MS})
			.map((frame) => frame.at + 'ms:' + Math.round(frame.gap) + 'ms');
		const gaps = frames.slice(1).map((time, index) => time - frames[index]).sort((a, b) => a - b);
		return {
			classes,
			filter,
			fadeSteps: samples.filter((opacity) => opacity > ${FADE_LOW_OPACITY} && opacity < ${FADE_HIGH_OPACITY}).length,
			distinct: new Set(samples).size,
			overlayGone: !document.querySelector('[class*="-modal-overlay"]'),
			medianGap: gaps.at(Math.floor(gaps.length / 2)),
			maxGap: gaps.at(-1),
			slow,
		};`;
}

function closeDialogScript(): string {
	return `(async () => {
		${findDialogScript()}
		${watchFramesScript()}
		${clickAndSampleScript()}
		${frameReportScript()}
	})()`;
}

async function closeSavePrompt(driver: Driver, shotName: string): Promise<DialogCloseSample> {
	await clickText(driver, "Save");
	await waitFor(() => driver.evaluate<boolean>("!!document.querySelector('[class*=\"-modal-content\"]')"), {
		label: "Save prompt",
	});
	// Let the intro finish so the sample only sees the outro.
	await sleep(DIALOG_SETTLE_MS);
	await shot(driver, shotName);
	const sample = await driver.evaluate<DialogCloseSample>(closeDialogScript());
	if (sample.error) throw new Error(`dialog check failed: ${sample.error}`);
	log.info(
		`dialog close: blur=${sample.filter} fadeSteps=${sample.fadeSteps} overlayGone=${sample.overlayGone} frame=${sample.medianGap?.toFixed(1)}ms (max ${sample.maxGap?.toFixed(1)}ms) slow=${sample.slow?.join(", ") || "none"}`,
	);
	expect(sample.distinct > MIN_DISTINCT_OPACITIES, "the backdrop fades instead of popping");
	expect(sample.fadeSteps >= MIN_FADE_STEPS, "backdrop opacity has intermediate values during the outro");
	expect(sample.overlayGone, "the dialog leaves the DOM after closing");
	return sample;
}

export async function dialog(driver: Driver): Promise<string[]> {
	// Glass UI is on by default. It is turned off after a first load, so the extension's setup does not overwrite it.
	await openSettings(driver);
	await setUserSetting(driver, GLASS_SETTING, false);
	await openSettings(driver);
	await openThemeManager(driver);
	await waitFor(() => driver.evaluate<boolean>(hasTextScript("Save")), { label: "Save button" });

	const opaque = await closeSavePrompt(driver, "dialog-opaque");
	expect(opaque.classes.includes("no-blur"), "an opaque theme skips the dialog backdrop blur");

	await waitFor(() => driver.evaluate<boolean>(searchSettingsScript("Glass UI")), { label: "settings search" });
	await waitFor(() => driver.evaluate<boolean>(clickSettingSwitchScript(GLASS_SETTING)), {
		label: "Glass UI switch",
	});
	await sleep(DIALOG_SETTLE_MS);
	const glass = await closeSavePrompt(driver, "dialog-glass");
	expect(!glass.classes.includes("no-blur"), "a glass theme blurs the dialog backdrop");
	expect(glass.filter.includes("blur("), `the backdrop has a blur filter (${glass.filter})`);

	return ["dialog-opaque.png", "dialog-glass.png"];
}
