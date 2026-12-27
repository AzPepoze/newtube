// @ts-nocheck -- Bun's test globals are not part of the extension TypeScript program.
import { describe, expect, test } from "bun:test";
import {
	consoleFromBidi,
	consoleFromCdp,
	formatConsoleLine,
	isErrorLine,
	parseConsoleText,
} from "../../../utils/browser/console";

const line = (level, text) => ({ time: 0, target: "page", level, text });

describe("isErrorLine", () => {
	test("counts error and exception levels", () => {
		expect(isErrorLine(line("error", "boom"))).toBe(true);
		expect(isErrorLine(line("exception", "boom"))).toBe(true);
	});

	test("counts any level whose text has the logger's [ERROR] tag", () => {
		expect(isErrorLine(line("log", "[ERROR] [STORAGE] Failed to save data:"))).toBe(true);
	});

	test("ignores warnings and plain logs without the tag", () => {
		expect(isErrorLine(line("warning", "careful"))).toBe(false);
		expect(isErrorLine(line("log", "[INFO] [UI] ready"))).toBe(false);
	});

	test("ignores the report-only CSP notice even at error level", () => {
		const notice = "Content-Security-Policy: (Report-Only policy) blocked something";
		expect(isErrorLine(line("error", notice))).toBe(false);
		expect(isErrorLine(line("error", "Content-Security-Policy: blocked something"))).toBe(true);
	});
});

describe("formatConsoleLine", () => {
	test("prints time, level, target and text on one line", () => {
		const formatted = formatConsoleLine({ time: 0, target: "abc", level: "error", text: "x" });
		expect(formatted).toBe("1970-01-01T00:00:00.000Z [error] abc x");
	});
});

describe("parseConsoleText", () => {
	test("reads JSON lines and skips blank or broken ones", () => {
		const text = [
			JSON.stringify(line("error", "one")),
			"",
			"not json",
			JSON.stringify({ time: 1 }),
			JSON.stringify(line("log", "two")),
			"",
		].join("\n");

		expect(parseConsoleText(text)).toEqual([line("error", "one"), line("log", "two")]);
	});
});

describe("consoleFromCdp", () => {
	test("joins console arguments, keeping strings as they are", () => {
		const params = {
			type: "error",
			timestamp: 5,
			args: [
				{ type: "string", value: "[ERROR] [STORAGE] Failed to save data:" },
				{ type: "object", description: "Error: quota" },
				{ type: "number", value: 3 },
			],
		};

		expect(consoleFromCdp("Runtime.consoleAPICalled", params, "page-1")).toEqual({
			time: 5,
			target: "page-1",
			level: "error",
			text: "[ERROR] [STORAGE] Failed to save data: Error: quota 3",
		});
	});

	test("maps thrown exceptions to the exception level", () => {
		const params = { timestamp: 7, exceptionDetails: { text: "Uncaught", exception: { description: "TypeError: x" } } };

		expect(consoleFromCdp("Runtime.exceptionThrown", params, "page-1")).toEqual({
			time: 7,
			target: "page-1",
			level: "exception",
			text: "TypeError: x",
		});
	});

	test("maps Log.entryAdded entries and ignores other events", () => {
		const params = { entry: { level: "warning", text: "slow", timestamp: 9 } };

		expect(consoleFromCdp("Log.entryAdded", params, "page-1")).toEqual({
			time: 9,
			target: "page-1",
			level: "warning",
			text: "slow",
		});
		expect(consoleFromCdp("Network.requestWillBeSent", {}, "page-1")).toBeNull();
	});
});

describe("consoleFromBidi", () => {
	test("maps log.entryAdded and ignores other events", () => {
		const params = { level: "error", text: "[ERROR] [STORAGE] Failed", timestamp: 11 };

		expect(consoleFromBidi("log.entryAdded", params, "ctx")).toEqual({
			time: 11,
			target: "ctx",
			level: "error",
			text: "[ERROR] [STORAGE] Failed",
		});
		expect(consoleFromBidi("browsingContext.load", {}, "ctx")).toBeNull();
	});
});
