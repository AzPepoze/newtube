// @ts-nocheck
import { describe, expect, test } from "bun:test";
import {
	PREVIEW_PLACEMENT,
	pickPreviewPlacement,
	previewCardWidth,
	previewMaxHeight,
} from "../../../src/ui/settings/previewPlacement";

describe("pickPreviewPlacement", () => {
	test("wide viewports use the side column", () => {
		expect(pickPreviewPlacement({ width: 1200, height: 800 })).toBe("side");
		expect(pickPreviewPlacement({ width: 1200, height: 300 })).toBe("side");
	});

	test("narrow tall viewports put the preview on top", () => {
		expect(pickPreviewPlacement({ width: 500, height: 900 })).toBe("top");
	});

	test("narrow short viewports put the preview at the bottom", () => {
		expect(pickPreviewPlacement({ width: 500, height: 400 })).toBe("bottom");
	});

	test("width edge: 899 is narrow, 900 is side", () => {
		expect(pickPreviewPlacement({ width: 899, height: 800 })).toBe("top");
		expect(pickPreviewPlacement({ width: 900, height: 800 })).toBe("side");
	});

	test("height edge: 599 is bottom, 600 is top", () => {
		expect(pickPreviewPlacement({ width: 500, height: 599 })).toBe("bottom");
		expect(pickPreviewPlacement({ width: 500, height: 600 })).toBe("top");
	});
});

describe("previewMaxHeight", () => {
	test("side keeps the gap above and below", () => {
		expect(previewMaxHeight("side", 800)).toBe(800 - 2 * PREVIEW_PLACEMENT.gap);
	});

	test("side never goes negative", () => {
		expect(previewMaxHeight("side", 10)).toBe(0);
	});

	test("top takes 40% of the height", () => {
		expect(previewMaxHeight("top", 1000)).toBeCloseTo(400);
	});

	test("bottom takes 35% of the height", () => {
		expect(previewMaxHeight("bottom", 1000)).toBeCloseTo(350);
	});
});

describe("previewCardWidth", () => {
	test("fits the available width when the height allows more", () => {
		expect(previewCardWidth({ availableWidth: 500, maxHeight: 400, chromeHeight: 0, aspect: 16 / 9 })).toBe(500);
	});

	test("is limited by maxHeight times aspect when the width is wide", () => {
		expect(previewCardWidth({ availableWidth: 1000, maxHeight: 180, chromeHeight: 0, aspect: 16 / 9 })).toBeCloseTo(
			320,
		);
	});

	test("side column caps at the column width", () => {
		expect(
			previewCardWidth({
				availableWidth: PREVIEW_PLACEMENT.sideColumnWidth,
				maxHeight: 800,
				chromeHeight: 0,
				aspect: 16 / 9,
			}),
		).toBe(PREVIEW_PLACEMENT.sideColumnWidth);
	});

	test("chrome height comes out of maxHeight before the width is taken", () => {
		expect(previewCardWidth({ availableWidth: 1000, maxHeight: 260, chromeHeight: 80, aspect: 16 / 9 })).toBeCloseTo(
			320,
		);
	});

	test("chrome is capped at half of maxHeight", () => {
		expect(previewCardWidth({ availableWidth: 1000, maxHeight: 300, chromeHeight: 1000, aspect: 16 / 9 })).toBeCloseTo(
			(300 - 150) * (16 / 9),
		);
	});

	test("card is never narrower than 200px when the width allows it", () => {
		expect(previewCardWidth({ availableWidth: 1000, maxHeight: 50, chromeHeight: 0, aspect: 16 / 9 })).toBe(
			PREVIEW_PLACEMENT.cardMinWidth,
		);
		expect(previewCardWidth({ availableWidth: 1000, maxHeight: -10, chromeHeight: 0, aspect: 16 / 9 })).toBe(
			PREVIEW_PLACEMENT.cardMinWidth,
		);
	});

	test("the 200px minimum still yields to a narrower available width", () => {
		expect(previewCardWidth({ availableWidth: 150, maxHeight: 50, chromeHeight: 0, aspect: 16 / 9 })).toBe(150);
	});

	test("never goes negative", () => {
		expect(previewCardWidth({ availableWidth: -5, maxHeight: 100, chromeHeight: 0, aspect: 16 / 9 })).toBe(0);
	});
});
