// @ts-nocheck
import { expect, test } from "bun:test";
import { CSS_DUMP_MARKER } from "../../../utils/settingTree";
import { splitTopLevelSelectors } from "../../../../src/extensions/youtube/categories/selectors";

// ============================
// Config
// ============================

const DUMP_SCRIPT = `${import.meta.dir}/../../../utils/settingCssDump.ts`;
const HOVER_SCOPE_HOST = "yt-thumbnail-bottom-overlay-view-model";
const RULE_PATTERN = /([^{}]+)\{([^{}]*)\}/g;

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

function hiddenHoverRules(cssStrings: string[]): string[][] {
	const found: string[][] = [];
	for (const css of cssStrings) {
		for (const match of css.matchAll(RULE_PATTERN)) {
			const [, selector, body] = match;
			if (!selector.includes(HOVER_SCOPE_HOST) || !/opacity:\s*0\b/.test(body)) continue;
			found.push(splitTopLevelSelectors(selector));
		}
	}
	return found;
}

// ============================
// Main logic
// ============================

const cssStrings = loadCssStrings();

test("the category walk collects CSS from every category", () => {
	expect(cssStrings.length).toBeGreaterThan(50);
});

test("every item of the time-badge hover-hide rule is scoped to the hovered thumbnail", () => {
	const rules = hiddenHoverRules(cssStrings);
	expect(rules.length).toBeGreaterThan(0);
	for (const items of rules) {
		for (const item of items) expect(item).toContain(":hover");
	}
});
