import { mkdirSync } from "fs";
import path from "path";
import { type Driver, clickTextScript, sleep, waitFor } from "../driver";
import { type BrowserName } from "../launch-shared";
import { ROOT } from "../../../utils/shared/paths";

const FIRST_RUN_PROMPT_TIMEOUT_MS = 8000;
const FIRST_RUN_SETTLE_MS = 800;

export const SHOTS_DIR = path.join(ROOT, "out/shots");
export const YOUTUBE_URL = "https://www.youtube.com/";
// A long, public, non-live video that stays up.
export const STABLE_VIDEO_URL = "https://www.youtube.com/watch?v=aqz-KE-bpKQ";
// Suffix only: the build renames the styleshift- class prefix to the configured name.
export const SIDEBAR_ITEM_SELECTOR = '[class*="sidebar-item-wrapper"]';
const FIRST_RUN_ANSWERS: [prompt: string, answer: string][] = [
	["Do you have a moment?", "Nope"],
	["Do you want to start the tutorial?", "Cancel"],
];

export function shotsDir(browser: BrowserName): string {
	return path.join(SHOTS_DIR, browser);
}

export async function shot(driver: Driver, name: string): Promise<void> {
	const dir = shotsDir(driver.browser);
	mkdirSync(dir, { recursive: true });
	await driver.screenshot(path.join(dir, `${name}.png`));
}

// Whitespace is ignored on both sides, because headings are split into one element per letter.
export function pageHasTextScript(text: string): string {
	const compact = text.replace(/\s+/g, "");
	return `document.body.innerText.replace(/\\s+/g, '').includes(${JSON.stringify(compact)})`;
}

export async function waitForText(driver: Driver, text: string): Promise<void> {
	await waitFor(() => driver.evaluate<boolean>(pageHasTextScript(text)), { label: `text "${text}"` });
}

export async function clickText(driver: Driver, text: string): Promise<void> {
	await waitFor(() => driver.evaluate<boolean>(clickTextScript(text)), { label: `"${text}" to click` });
}

export async function waitForSettingsButton(driver: Driver): Promise<void> {
	await waitFor(() => driver.evaluate<boolean>("!!document.getElementById('NEWTUBESET')"), {
		label: "StyleShift button on YouTube",
	});
}

export async function openYoutube(driver: Driver): Promise<void> {
	await driver.goto(YOUTUBE_URL);
	await waitForSettingsButton(driver);
}

export async function waitForVideo(driver: Driver): Promise<void> {
	await waitFor(() => driver.evaluate<boolean>("!!document.querySelector('video')"), { label: "video element" });
}

async function dismissFirstRunPrompts(driver: Driver): Promise<void> {
	for (const [prompt, answer] of FIRST_RUN_ANSWERS) {
		const appeared = await waitFor(() => driver.evaluate<boolean>(pageHasTextScript(prompt)), {
			label: prompt,
			timeoutMs: FIRST_RUN_PROMPT_TIMEOUT_MS,
		}).then(
			() => true,
			() => false,
		);
		if (appeared) {
			await clickText(driver, answer);
			await sleep(FIRST_RUN_SETTLE_MS);
		}
	}
}

export async function watchVideo(driver: Driver, url: string): Promise<void> {
	await driver.goto(url);
	await waitForVideo(driver);
	await dismissFirstRunPrompts(driver);
}

export async function openSettings(driver: Driver): Promise<void> {
	await openYoutube(driver);
	await dismissFirstRunPrompts(driver);
	await driver.evaluate("document.getElementById('NEWTUBESET').click(), true");
	await waitFor(() => driver.evaluate<boolean>(`!!document.querySelector('${SIDEBAR_ITEM_SELECTOR}')`), {
		label: "settings window",
	});
}
