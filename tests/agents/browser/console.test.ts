// @ts-nocheck -- Bun's test globals are not part of the extension TypeScript program.
import { describe, expect, test } from "bun:test";
import {
	consoleFromBidi,
	consoleFromCdp,
	corsBlockedUrl,
	formatConsoleLine,
	IGNORED_REQUEST_HOSTS,
	isErrorLine,
	parseConsoleText,
} from "../../../.agents/browser/console";

const line = (level, text) => ({ time: 0, target: "page", level, text });
const request = (url, text = "Failed to load resource: net::ERR_FAILED") => ({ ...line("error", text), url });
const corsText = (url) =>
	`Cross-Origin Request Blocked: The Same Origin Policy disallows reading the remote resource at ${url}. (Reason: CORS header ‘Access-Control-Allow-Origin’ missing). Status code: 200.`;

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

	test("ignores failed requests to each ignored host and its subdomains", () => {
		for (const domain of IGNORED_REQUEST_HOSTS) {
			expect(isErrorLine(request(`https://${domain}/x.js`))).toBe(false);
			expect(isErrorLine(request(`https://static.${domain}/x.js`))).toBe(false);
		}
	});

	test("ignores a CORS-blocked googlevideo request, as Firefox reports it", () => {
		const url = "https://rr2---sn-test.googlevideo.com/videoplayback?itag=18&ei=x";
		expect(isErrorLine({ ...line("error", corsText(url)), url })).toBe(false);
	});

	test("fails a look-alike host that only ends with an ignored name", () => {
		expect(isErrorLine(request("https://notyoutube.com/x.js"))).toBe(true);
		expect(isErrorLine(request("https://youtube.com.evil.example/x.js"))).toBe(true);
	});

	test("fails failed requests to other hosts", () => {
		expect(isErrorLine(request("https://fonts.googleapis.com/css2?family=Roboto"))).toBe(true);
		expect(isErrorLine(request("https://cdn.wallpapersafari.com/74/55/4dgN3G.jpg"))).toBe(true);
		expect(isErrorLine(request("moz-extension://00000000-0000-0000-0000-000000000000/theme.png"))).toBe(true);
	});

	test("fails a failed request whose address does not parse", () => {
		expect(isErrorLine(request("not a url"))).toBe(true);
	});

	test("fails a logger [ERROR] line even when it carries a YouTube address", () => {
		const url = "https://www.youtube.com/api/stats";
		expect(isErrorLine({ ...line("error", "[ERROR] [STORAGE] Failed to save data:"), url })).toBe(true);
	});

	test("fails exceptions and non-request errors that mention YouTube", () => {
		expect(isErrorLine(line("exception", "TypeError: x at youtube.com"))).toBe(true);
		expect(isErrorLine(line("error", "Failed to load https://www.youtube.com/watch"))).toBe(true);
	});
});

describe("formatConsoleLine", () => {
	test("prints time, level, target and text on one line", () => {
		const formatted = formatConsoleLine({ time: 0, target: "abc", level: "error", text: "x" });
		expect(formatted).toBe("1970-01-01T00:00:00.000Z [error] abc x");
	});

	test("names the address of a failed request", () => {
		const formatted = formatConsoleLine({ time: 0, target: "abc", level: "error", text: "x", url: "https://a.test/y" });
		expect(formatted).toBe("1970-01-01T00:00:00.000Z [error] abc x (https://a.test/y)");
	});
});

describe("corsBlockedUrl", () => {
	test("reads the address from a CORS-blocked text", () => {
		expect(corsBlockedUrl(corsText("https://example.com/"))).toBe("https://example.com/");
		expect(corsBlockedUrl(corsText("https://r1.googlevideo.com/videoplayback?a=1&b=2"))).toBe(
			"https://r1.googlevideo.com/videoplayback?a=1&b=2",
		);
	});

	test("returns undefined for other text", () => {
		expect(corsBlockedUrl("Cross-Origin Request Blocked: no address here")).toBeUndefined();
		expect(corsBlockedUrl("Failed to load https://example.com/")).toBeUndefined();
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

	test("takes the address from a failed network entry", () => {
		const params = {
			entry: {
				source: "network",
				level: "error",
				text: "Failed to load resource",
				timestamp: 4,
				url: "https://a.test/x",
			},
		};

		expect(consoleFromCdp("Log.entryAdded", params, "page-1")).toEqual({
			time: 4,
			target: "page-1",
			level: "error",
			text: "Failed to load resource",
			url: "https://a.test/x",
		});
	});

	test("leaves the address off entries that are not network entries", () => {
		const params = { entry: { source: "javascript", level: "error", text: "boom", url: "https://a.test/x" } };

		expect(consoleFromCdp("Log.entryAdded", params, "page-1")).not.toHaveProperty("url");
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

	test("takes the address from a CORS-blocked request text", () => {
		const url = "https://r1.googlevideo.com/videoplayback?itag=18";
		const params = { level: "error", text: corsText(url), timestamp: 12 };

		expect(consoleFromBidi("log.entryAdded", params, "ctx")).toEqual({
			time: 12,
			target: "ctx",
			level: "error",
			text: corsText(url),
			url,
		});
	});
});
