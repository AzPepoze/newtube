// @ts-nocheck
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DUMP_MARKER } from "../../utils/settingTree";

// ============================
// Config
// ============================

const DUMP_SCRIPT = join(import.meta.dir, "../../utils/settingLayoutDump.ts");
const FIXTURE_IDS = JSON.parse(readFileSync(join(import.meta.dir, "../../fixtures/settingIds.json"), "utf8"));
const SIDEBAR_HEADERS = ["Look", "Page", "Watch page", "More"];
const CATEGORY_ORDER = [
	"Theme",
	"Background",
	"Motion",
	"Top bar",
	"Logo",
	"Thumbnails",
	"Video player",
	"Player controls",
	"Subtitles",
	"Ambient light",
	"Layout",
	"Cleanup",
	"Advanced",
];
const CAPITAL_ALLOWLIST = new Set(["YouTube", "Shorts", "X", "Y", "GPU", "CSS"]);

// ============================
// Helpers
// ============================

function loadLayout() {
	const run = Bun.spawnSync([process.execPath, DUMP_SCRIPT], { stdout: "pipe", stderr: "pipe" });
	const line = run.stdout
		.toString()
		.split("\n")
		.find((text) => text.startsWith(DUMP_MARKER));
	if (run.exitCode !== 0 || !line) throw new Error(`layout dump failed: ${run.stderr.toString()}`);
	return JSON.parse(line.slice(DUMP_MARKER.length));
}

function unquotedWords(label: string): string[] {
	return label
		.replace(/"[^"]*"/g, "")
		.split(/\s+/)
		.filter(Boolean);
}

function isSentenceCase(label: string): boolean {
	if (/[a-z]/.test(label.charAt(0))) return false;
	return unquotedWords(label)
		.slice(1)
		.map((word) => word.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, ""))
		.filter((word) => /^[A-Z]/.test(word))
		.every((word) => CAPITAL_ALLOWLIST.has(word));
}

// ============================
// Main logic
// ============================

const layout = loadLayout();

describe("settings layout", () => {
	test("collected setting ids equal the fixture", () => {
		expect(layout.ids).toEqual(FIXTURE_IDS);
	});

	test("setting names and category labels are sentence case", () => {
		const names = layout.entries.map((entry) => entry.name).filter(Boolean);
		const offenders = [...layout.categories, ...names].filter((label) => !isSentenceCase(label));
		expect(offenders).toEqual([]);
	});

	test("no duplicate setting name within one category", () => {
		const duplicates = [];
		for (const category of CATEGORY_ORDER) {
			const names = layout.entries
				.filter((entry) => entry.categoryLabel === category && entry.name)
				.map((entry) => entry.name);
			const repeated = names.filter((name, index) => names.indexOf(name) !== index);
			duplicates.push(...repeated.map((name) => `${category}: ${name}`));
		}
		expect(duplicates).toEqual([]);
	});

	test("settings gated only by same-category switches hide when unmet", () => {
		const switches = new Set(
			layout.entries.filter((entry) => entry.type === "checkbox").map((entry) => `${entry.categoryLabel}::${entry.id}`),
		);
		const offenders = layout.entries
			.filter((entry) => entry.require && !entry.hideWhenUnmet)
			.filter((entry) => {
				const keys = Object.keys(entry.require);
				return keys.length > 0 && keys.every((key) => switches.has(`${entry.categoryLabel}::${key}`));
			})
			.map((entry) => `${entry.categoryLabel}: ${entry.id}`);
		expect(offenders).toEqual([]);
	});

	test("sidebar headers and category order match the layout map", () => {
		expect(layout.headers).toEqual(SIDEBAR_HEADERS);
		expect(layout.categories).toEqual(CATEGORY_ORDER);
	});
});
