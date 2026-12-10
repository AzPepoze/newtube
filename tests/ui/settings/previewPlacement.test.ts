// @ts-nocheck
import { describe, expect, test } from "bun:test";
import { PREVIEW_PLACEMENT, pickPreviewPlacement, previewMaxHeight } from "../../../src/ui/settings/previewPlacement";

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
