// @ts-nocheck -- Bun's test globals are not part of the extension TypeScript program.
import { expect, test } from "bun:test";
import { summarizeYoutubeFlags } from "@extensions/youtube/features/diagnostics/youtubeFlags";

test("keeps only flags whose value is true, sorted", () => {
	const summary = summarizeYoutubeFlags(
		{ zeta: true, alpha: false, mid: true, count: 1, text: "true", nothing: null, beta: true },
		"2.20260101.00.00",
	);
	expect(summary).toEqual({
		clientVersion: "2.20260101.00.00",
		flagCount: 3,
		enabledFlags: ["beta", "mid", "zeta"],
	});
});

test("returns an empty list and a null version when the page sent nothing", () => {
	expect(summarizeYoutubeFlags(null, undefined)).toEqual({
		clientVersion: null,
		flagCount: 0,
		enabledFlags: [],
	});
	expect(summarizeYoutubeFlags("not-an-object", 42)).toEqual({
		clientVersion: null,
		flagCount: 0,
		enabledFlags: [],
	});
});
