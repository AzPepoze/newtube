import { defaultSetting } from "../../../src/extensions/youtube/defaultSettings";
import { type Driver, sleep, waitFor } from "../driver";
import { getUserSetting, setUserSettings } from "../storage";
import { secondsSince } from "../output";
import { log } from "../../../utils/shared/logger";
import { openYoutube, shot, watchVideo, waitForSettingsButton } from "./shared";

const GUIDE_HIDE_RULES_SCENARIO = "guide-hide-rules";
const GUIDE_HIDE_RULES_SETTINGS = [
	"HideSidebarExplore",
	"HideSidebarMoreFromYouTube",
	"HideShortsEverywhere",
	"HideSidebarYourChannel",
	"HideSidebarYourVideos",
] as const;
const GUIDE_HIDE_RULES_WATCH_URL = "https://www.youtube.com/watch?v=jNQXAC9IVRw";
const GUIDE_HIDE_RULES_HOME_SHOT = "guide-hide-rules-home";
const GUIDE_HIDE_RULES_WATCH_SHOT = "guide-hide-rules-watch";
const GUIDE_HOME_HREF = "/";
const GUIDE_SUBSCRIPTIONS_HREF = "/feed/subscriptions";
const GUIDE_HOME_SCOPE = "ytd-guide-renderer";
const GUIDE_WATCH_SCOPE = "tp-yt-app-drawer";
const GUIDE_OPEN_MAX_CLICKS = 3;
const GUIDE_CLICK_SETTLE_MS = 600;
const GUIDE_SHOT_SETTLE_MS = 800;
const GUIDE_CLICK_SCRIPT = `(() => {
	const button = document.getElementById('guide-button');
	if (!button) return false;
	button.click();
	return true;
})()`;

interface GuideEntrySample {
	found: boolean;
	width: number;
	height: number;
	visibility: string;
	display: string;
	sectionDisplay: string;
}

interface GuideEntriesSample {
	home: GuideEntrySample;
	subscriptions: GuideEntrySample;
}

function guideEntriesScript(scope: string): string {
	return `(() => {
		const describe = (href) => {
			const links = [...document.querySelectorAll(${JSON.stringify(scope)} + ' a')].filter(
				(link) => link.getAttribute('href') === href,
			);
			const candidates = links.map((link) => {
				const entry =
					link.closest('ytd-guide-entry-renderer, yt-guide-entry-renderer, ytd-mini-guide-entry-renderer') ?? link;
				const section = link.closest('ytd-guide-section-renderer');
				const rect = entry.getBoundingClientRect();
				return {
					found: true,
					width: rect.width,
					height: rect.height,
					visibility: getComputedStyle(entry).visibility,
					display: getComputedStyle(entry).display,
					sectionDisplay: section ? getComputedStyle(section).display : '',
				};
			});
			const visible = candidates.find(
				(candidate) =>
					candidate.width > 0 &&
					candidate.height > 0 &&
					candidate.visibility !== 'hidden' &&
					candidate.display !== 'none' &&
					candidate.sectionDisplay !== 'none',
			);
			return (
				visible ??
				candidates[0] ?? { found: false, width: 0, height: 0, visibility: '', display: '', sectionDisplay: '' }
			);
		};
		return {
			home: describe(${JSON.stringify(GUIDE_HOME_HREF)}),
			subscriptions: describe(${JSON.stringify(GUIDE_SUBSCRIPTIONS_HREF)}),
		};
	})()`;
}

function guideEntryHidden(sample: GuideEntrySample): boolean {
	return (
		!sample.found ||
		sample.width === 0 ||
		sample.height === 0 ||
		sample.visibility === "hidden" ||
		sample.display === "none" ||
		sample.sectionDisplay === "none"
	);
}

function guideEntryFailure(page: string, label: string, sample: GuideEntrySample): string {
	return `${GUIDE_HIDE_RULES_SCENARIO}: ${label} entry hidden on ${page} (found=${sample.found} width=${sample.width} height=${sample.height} visibility=${sample.visibility} display=${sample.display} sectionDisplay=${sample.sectionDisplay})`;
}

async function waitForGuideSection(driver: Driver, scope: string): Promise<void> {
	const selector = `${scope} ytd-guide-section-renderer a[href="${GUIDE_HOME_HREF}"]`;
	await waitFor(() => driver.evaluate<boolean>(`!!document.querySelector(${JSON.stringify(selector)})`), {
		label: `guide section with the Home link in ${scope}`,
	});
}

async function checkGuideEntries(driver: Driver, page: string, scope: string): Promise<string[]> {
	const sample = await driver.evaluate<GuideEntriesSample>(guideEntriesScript(scope));
	const failures: string[] = [];
	if (guideEntryHidden(sample.home)) failures.push(guideEntryFailure(page, "Home", sample.home));
	if (guideEntryHidden(sample.subscriptions))
		failures.push(guideEntryFailure(page, "Subscriptions", sample.subscriptions));
	log.info(
		failures.length === 0
			? `${GUIDE_HIDE_RULES_SCENARIO}: ${page} PASS`
			: `${GUIDE_HIDE_RULES_SCENARIO}: ${page} FAIL ${failures.join("; ")}`,
	);
	return failures;
}

async function clickGuideButton(driver: Driver): Promise<void> {
	await waitFor(() => driver.evaluate<boolean>(GUIDE_CLICK_SCRIPT), { label: "#guide-button" });
}

async function openFullGuide(driver: Driver): Promise<void> {
	const isOpen = () =>
		driver.evaluate<boolean>(
			`document.querySelector('ytd-app')?.hasAttribute('guide-persistent-and-visible') ?? false`,
		);
	for (let click = 0; click < GUIDE_OPEN_MAX_CLICKS; click++) {
		if (await isOpen()) return;
		await clickGuideButton(driver);
		await sleep(GUIDE_CLICK_SETTLE_MS);
	}
	await waitFor(isOpen, { label: "full guide (guide-persistent-and-visible)" });
}

async function openGuideDrawer(driver: Driver): Promise<void> {
	await clickGuideButton(driver);
	await waitFor(
		() => driver.evaluate<boolean>(`document.querySelector('tp-yt-app-drawer')?.hasAttribute('opened') ?? false`),
		{ label: "guide drawer (tp-yt-app-drawer opened)" },
	);
}

async function enableHideRules(driver: Driver, previous: Record<string, unknown>): Promise<void> {
	for (const settingId of GUIDE_HIDE_RULES_SETTINGS) {
		const stored = await getUserSetting(driver, settingId);
		previous[settingId] = stored ?? defaultSetting.currentSettings[settingId] ?? false;
	}
	const enabled: Record<string, unknown> = {};
	for (const settingId of GUIDE_HIDE_RULES_SETTINGS) enabled[settingId] = true;
	await setUserSettings(driver, enabled);
}

async function checkHomeGuide(driver: Driver): Promise<string[]> {
	await openFullGuide(driver);
	await waitForGuideSection(driver, GUIDE_HOME_SCOPE);
	await sleep(GUIDE_SHOT_SETTLE_MS);
	await shot(driver, GUIDE_HIDE_RULES_HOME_SHOT);
	return checkGuideEntries(driver, "home", GUIDE_HOME_SCOPE);
}

async function checkWatchGuide(driver: Driver): Promise<string[]> {
	await watchVideo(driver, GUIDE_HIDE_RULES_WATCH_URL);
	await waitForSettingsButton(driver);
	await openGuideDrawer(driver);
	await waitForGuideSection(driver, GUIDE_WATCH_SCOPE);
	await sleep(GUIDE_SHOT_SETTLE_MS);
	await shot(driver, GUIDE_HIDE_RULES_WATCH_SHOT);
	return checkGuideEntries(driver, "watch", GUIDE_WATCH_SCOPE);
}

// A section-level hide rule would blank the whole sidebar, because YouTube can put every entry in one section.
export async function guideHideRules(driver: Driver): Promise<string[]> {
	const started = performance.now();
	const previous: Record<string, unknown> = {};
	const failures: string[] = [];
	try {
		await openYoutube(driver);
		await enableHideRules(driver, previous);
		await waitForSettingsButton(driver);
		failures.push(...(await checkHomeGuide(driver)));
		failures.push(...(await checkWatchGuide(driver)));
	} finally {
		if (Object.keys(previous).length > 0) await setUserSettings(driver, previous);
	}
	log.info(`${GUIDE_HIDE_RULES_SCENARIO}: total ${secondsSince(started).toFixed(1)}s`);
	if (failures.length > 0) throw new Error(failures[0]);
	return [`${GUIDE_HIDE_RULES_HOME_SHOT}.png`, `${GUIDE_HIDE_RULES_WATCH_SHOT}.png`];
}
