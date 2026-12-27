// @ts-nocheck -- Bun's test globals are not part of the extension TypeScript program.
import { describe, expect, test } from "bun:test";
import { FrameReader, encodeFrame, extensionScript, parseExtensionResult } from "../../../utils/browser/firefox-rdp";
import { debuggerPortFromArgv } from "../../../utils/browser/firefox";

const decoder = new TextDecoder();

/** Feeds the bytes to a reader in pieces of `size` bytes and returns every packet it produced. */
function readInPieces(bytes: Uint8Array, size: number): unknown[] {
	const reader = new FrameReader();
	const packets: unknown[] = [];
	for (let start = 0; start < bytes.length; start += size) {
		packets.push(...reader.push(bytes.slice(start, start + size)));
	}
	return packets;
}

describe("encodeFrame", () => {
	test("prefixes the JSON with its length in UTF-8 bytes", () => {
		const frame = decoder.decode(encodeFrame({ to: "root", type: "listAddons" }));

		expect(frame).toBe('33:{"to":"root","type":"listAddons"}');
	});

	test("counts multibyte characters as several bytes", () => {
		const packet = { text: "é😀" };
		const body = JSON.stringify(packet);
		const bytes = new TextEncoder().encode(body).length;

		expect(bytes).toBeGreaterThan(body.length);
		expect(decoder.decode(encodeFrame(packet)).startsWith(`${bytes}:`)).toBe(true);
	});
});

describe("FrameReader", () => {
	const packets = [
		{ from: "root", applicationType: "browser" },
		{ to: "actor1", type: "listAddons" },
		{ from: "actor1", text: "héllo 😀 wörld", n: 42 },
	];
	const bytes = packets.reduce((all, packet) => {
		const frame = encodeFrame(packet);
		const joined = new Uint8Array(all.length + frame.length);
		joined.set(all, 0);
		joined.set(frame, all.length);
		return joined;
	}, new Uint8Array(0));

	test("reads several packets that arrive in one chunk", () => {
		expect(new FrameReader().push(bytes)).toEqual(packets);
	});

	test("keeps a packet whose body arrives in later chunks", () => {
		const reader = new FrameReader();
		const first = reader.push(bytes.slice(0, 10));
		const rest = reader.push(bytes.slice(10));

		expect(first).toEqual([]);
		expect(rest).toEqual(packets);
	});

	test("reads the same packets when the bytes come one at a time", () => {
		expect(readInPieces(bytes, 1)).toEqual(packets);
	});

	test("reads the same packets for every split size, including splits inside multibyte characters", () => {
		for (let size = 2; size <= 13; size++) {
			expect(readInPieces(bytes, size)).toEqual(packets);
		}
	});

	test("rejects a frame whose length prefix is not a number", () => {
		expect(() => new FrameReader().push(new TextEncoder().encode('x:{"a":1}'))).toThrow("broken frame header");
	});
});

describe("extension script results", () => {
	test("wraps the expression so a value comes back as JSON text", () => {
		const script = extensionScript("chrome.storage.local.get('k')");

		expect(script).toContain("JSON.stringify({ value: await (chrome.storage.local.get('k')) })");
		expect(script).toContain("JSON.stringify({ error:");
	});

	test("returns the value of a successful script", () => {
		expect(parseExtensionResult('{"value":{"currentSettings":{"A":true}}}')).toEqual({ currentSettings: { A: true } });
	});

	test("returns undefined when the value is undefined, as the Chromium driver does", () => {
		expect(parseExtensionResult("{}")).toBeUndefined();
	});

	test("throws with the script's message on a failed script", () => {
		expect(() => parseExtensionResult('{"error":"storage is locked"}')).toThrow(
			"Extension script failed: storage is locked",
		);
	});
});

describe("debuggerPortFromArgv", () => {
	test("reads the port after -start-debugger-server", () => {
		const argv = [
			"/usr/lib/firefox/firefox",
			"-start-debugger-server",
			"39611",
			"-foreground",
			"--remote-debugging-port=41327",
		];

		expect(debuggerPortFromArgv(argv)).toBe(39611);
	});

	test("returns null without the flag or with a port that is not a number", () => {
		expect(debuggerPortFromArgv(["firefox", "--remote-debugging-port=41327"])).toBeNull();
		expect(debuggerPortFromArgv(["firefox", "-start-debugger-server"])).toBeNull();
		expect(debuggerPortFromArgv(["firefox", "-start-debugger-server", "abc"])).toBeNull();
	});
});
