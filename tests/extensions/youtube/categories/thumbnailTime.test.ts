// @ts-nocheck
import { expect, test } from "bun:test";
import { CSS_DUMP_MARKER } from "../../../utils/settingTree";
import {
	splitTopLevelSelectors,
	THUMBNAIL_PROGRESS_BAR_SELECTOR,
	THUMBNAIL_TIME_BADGE_CONTAINER_SELECTOR,
	THUMBNAIL_TIME_PILL_SELECTOR,
} from "../../../../src/extensions/youtube/categories/selectors";

// ============================
// Config
// ============================

const DUMP_SCRIPT = `${import.meta.dir}/../../../utils/settingCssDump.ts`;
const RULE_PATTERN = /([^{}]+)\{([^{}]*)\}/g;
const BACKGROUND_PATTERN = /(^|;|\s)background-color\s*:/;
const FULL_WIDTH_PATTERN = /left:\s*0 !important;\s*right:\s*0 !important;/;
const PROGRESS_PIN_PATTERN =
	/position:\s*absolute !important;[\s\S]*?left:\s*0 !important;[\s\S]*?right:\s*0 !important;[\s\S]*?bottom:\s*0 !important;/;
const PILL_ITEMS = splitTopLevelSelectors(THUMBNAIL_TIME_PILL_SELECTOR);

// ============================
// Helpers
// ============================

function loadCssStrings() {
	const run = Bun.spawnSync([process.execPath, DUMP_SCRIPT], { stdout: "pipe", stderr: "pipe" });
	const line = run.stdout
		.toString()
		.split("\n")
		.find((text) => text.startsWith(CSS_DUMP_MARKER));
	if (run.exitCode !== 0 || !line) throw new Error(`css dump failed: ${run.stderr.toString()}`);
	return JSON.parse(line.slice(CSS_DUMP_MARKER.length));
}

function rulesMatching(cssStrings: string[], declarationPattern: RegExp): string[] {
	const found: string[] = [];
	for (const css of cssStrings) {
		for (const match of css.matchAll(RULE_PATTERN)) {
			const [, selector, body] = match;
			if (declarationPattern.test(body)) found.push(selector);
		}
	}
	return found;
}

// ============================
// Main logic
// ============================

const cssStrings = loadCssStrings();

test("no background rule paints both the time host and the time pill", () => {
	const mixed = rulesMatching(cssStrings, BACKGROUND_PATTERN).filter((selector) => {
		const items = splitTopLevelSelectors(selector);
		const pillCount = items.filter((item) => PILL_ITEMS.includes(item)).length;
		return pillCount > 0 && pillCount < items.length;
	});
	expect(mixed).toEqual([]);
});

test("the time pill gets exactly one background rule", () => {
	const pillRules = rulesMatching(cssStrings, BACKGROUND_PATTERN).filter((selector) =>
		splitTopLevelSelectors(selector).some((item) => PILL_ITEMS.includes(item)),
	);
	expect(pillRules.length).toBe(1);
});

test("the Full time width option spans both thumbnail edges with the pill filling the host", () => {
	const fullRules = cssStrings.filter((css) => css.includes(":root") && FULL_WIDTH_PATTERN.test(css));
	expect(fullRules.length).toBe(1);
	expect(fullRules[0]).toMatch(/width:\s*100% !important;/);
	expect(fullRules[0]).toContain(THUMBNAIL_TIME_PILL_SELECTOR);
});

test("the Full width rule flushes the shared bottom containers and the time host to both edges", () => {
	const fullRules = cssStrings.filter((css) => css.includes(":root") && FULL_WIDTH_PATTERN.test(css));
	expect(fullRules.length).toBe(1);
	expect(fullRules[0]).toContain(THUMBNAIL_TIME_BADGE_CONTAINER_SELECTOR.split(", ")[0]);
	expect(fullRules[0]).toMatch(/bottom:\s*var\(--nt-timestamp-bottom-gap, 0px\) !important;/);
});

test("the Full width rule centers the live badge and drops the icon margin", () => {
	const fullRules = cssStrings.filter((css) => css.includes(":root") && FULL_WIDTH_PATTERN.test(css));
	expect(fullRules[0]).toContain("ytBadgeShapeThumbnailLive");
	expect(fullRules[0]).toMatch(/\.ytBadgeShapeIcon \{\s*margin: 0 !important;/);
});

test("centered and Full width time pin the progress bar to the bottom and stretch the badge row", () => {
	const bottomRowRules = cssStrings.filter((css) => css.includes(`${THUMBNAIL_PROGRESS_BAR_SELECTOR} {`));
	expect(bottomRowRules.length).toBe(2);

	for (const css of bottomRowRules) {
		expect(css).toMatch(PROGRESS_PIN_PATTERN);
		expect(css).toMatch(/margin:\s*0 !important;/);
		expect(css).toMatch(
			new RegExp(`${THUMBNAIL_TIME_BADGE_CONTAINER_SELECTOR.split(", ")[0]}[^{]*\\{[^}]*flex:\\s*1 1 100% !important;`),
		);
	}

	expect(bottomRowRules.some((css) => css.includes("left: 50% !important"))).toBe(true);
	expect(bottomRowRules.some((css) => css.includes(":root") && FULL_WIDTH_PATTERN.test(css))).toBe(true);
});
