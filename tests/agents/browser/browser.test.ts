// @ts-nocheck -- Bun's test globals are not part of the extension TypeScript program.
import { describe, expect, test } from "bun:test";
import { clickTextScript, hasTextScript, waitFor } from "../../../.agents/browser/driver";
import {
	browserOf,
	parseArgs,
	parseCases,
	parseFileList,
	parseSettingsObject,
	scenarioBrowsers,
	scenarioNames,
	splitSteps,
} from "../../../.agents/browser/args";
import { isRootKey } from "../../../.agents/browser/storage";
import { SCENARIOS } from "../../../.agents/browser/scenarios";
import path from "path";

describe("parseArgs", () => {
	test("leaves the browser unset by default and other commands use Chromium", () => {
		const options = parseArgs(["shot"]);

		expect(options.command).toBe("shot");
		expect(options.browser).toBeUndefined();
		expect(browserOf(options)).toBe("chromium");
		expect(options.url).toBe("https://www.youtube.com/");
		expect(options.out).toBeUndefined();
	});

	test("scenario runs on both browsers when --browser is not given", () => {
		expect(scenarioBrowsers(parseArgs(["scenario", "all"]))).toEqual(["chromium", "firefox"]);
		expect(scenarioBrowsers(parseArgs(["scenario", "home"]))).toEqual(["chromium", "firefox"]);
	});

	test("scenario runs on the one browser named by --browser", () => {
		expect(scenarioBrowsers(parseArgs(["scenario", "all", "--browser", "firefox"]))).toEqual(["firefox"]);
		expect(browserOf(parseArgs(["eval", "1", "--browser", "firefox"]))).toBe("firefox");
	});

	test("scenario names: one named scenario, or every scenario for all", () => {
		expect(scenarioNames("home")).toEqual(["home"]);
		expect(scenarioNames("all")).toEqual(Object.keys(SCENARIOS));
		expect(() => scenarioNames("toString")).toThrow('Unknown scenario "toString"');
		expect(() => scenarioNames(undefined)).toThrow("Unknown scenario");
	});

	test("reads --errors as a flag, not a positional word", () => {
		const options = parseArgs(["logs", "--errors"]);

		expect(options.command).toBe("logs");
		expect(options.errors).toBe(true);
		expect(options.positional).toEqual([]);
		expect(parseArgs(["logs"]).errors).toBe(false);
	});

	test("reads --browser, --url and --out wherever they appear", () => {
		const options = parseArgs([
			"scenario",
			"--browser",
			"firefox",
			"welcome",
			"--out",
			"a.png",
			"--url",
			"https://x.test/",
		]);

		expect(options.command).toBe("scenario");
		expect(options.positional).toEqual(["welcome"]);
		expect(options.browser).toBe("firefox");
		expect(options.out).toBe("a.png");
		expect(options.url).toBe("https://x.test/");
	});

	test("keeps every positional word for eval", () => {
		expect(parseArgs(["eval", "document.title", "+", "1"]).positional).toEqual(["document.title", "+", "1"]);
	});

	test("rejects an unknown browser", () => {
		expect(() => parseArgs(["shot", "--browser", "safari"])).toThrow('Unknown browser "safari"');
	});

	test("rejects a flag without a value", () => {
		expect(() => parseArgs(["shot", "--out"])).toThrow("--out needs a value");
	});
});

describe("parseArgs for sessions", () => {
	test("reads --port as a number", () => {
		expect(parseArgs(["start", "--port", "9333"]).port).toBe(9333);
		expect(parseArgs(["start"]).port).toBeUndefined();
	});

	test("rejects a port outside 1 to 65535", () => {
		expect(() => parseArgs(["start", "--port", "70000"])).toThrow("--port needs a number from 1 to 65535");
		expect(() => parseArgs(["start", "--port", "abc"])).toThrow("--port needs a number");
	});
});

describe("set-many and cases parsing", () => {
	test("parseSettingsObject accepts an object and rejects a list", () => {
		expect(parseSettingsObject('{"A":true}', "usage")).toEqual({ A: true });
		expect(() => parseSettingsObject("[1]", "usage")).toThrow("usage needs a JSON object");
	});

	test("parseCases accepts a non-empty list of objects", () => {
		expect(parseCases('[{"A":true},{"A":false}]')).toEqual([{ A: true }, { A: false }]);
		expect(() => parseCases("[]")).toThrow("usage: cases");
		expect(() => parseCases('[{"A":1}, 2]')).toThrow("every case must be a JSON object");
	});

	test("cases then measure splits into two steps", () => {
		expect(splitSteps(["cases", '[{"A":1}]', "then", "measure", "document.title"])).toEqual([
			["cases", '[{"A":1}]'],
			["measure", "document.title"],
		]);
	});
});

describe("waitFor", () => {
	test("resolves with the first truthy value", async () => {
		let calls = 0;
		const value = await waitFor(
			async () => {
				calls++;
				return calls >= 3 ? "ready" : false;
			},
			{ label: "ready", intervalMs: 1 },
		);

		expect(value).toBe("ready");
		expect(calls).toBe(3);
	});

	test("throws with the label after the timeout", async () => {
		await expect(waitFor(async () => false, { label: "never", timeoutMs: 20, intervalMs: 5 })).rejects.toThrow(
			"Timed out after 20ms waiting for never",
		);
	});
});

describe("page scripts", () => {
	test("click and check scripts embed the text as a JSON string", () => {
		const text = 'Uh.. "Yes"?';

		expect(clickTextScript(text)).toContain(JSON.stringify(text));
		expect(hasTextScript(text)).toContain(JSON.stringify(text));
	});
});

describe("parseFileList", () => {
	test("resolves each comma-separated path to an absolute path", () => {
		const files = parseFileList(`${__filename},${__dirname}`);

		expect(files).toEqual([path.resolve(__filename), path.resolve(__dirname)]);
		expect(files.every((file) => path.isAbsolute(file))).toBe(true);
	});

	test("fails on a missing file and on a missing argument", () => {
		expect(() => parseFileList(path.join(__dirname, "no-such-file.zip"))).toThrow("no such file");
		expect(() => parseFileList(undefined)).toThrow("usage: files");
	});
});

describe("root keys", () => {
	test("developerMode and themes are root keys, currentSettings ids are not", () => {
		expect(isRootKey("developerMode")).toBe(true);
		expect(isRootKey("themes")).toBe(true);
		expect(isRootKey("EnableControlPanelAutohide")).toBe(false);
	});
});
