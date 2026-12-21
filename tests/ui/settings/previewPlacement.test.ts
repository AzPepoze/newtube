// @ts-nocheck
import { describe, expect, test } from "bun:test";
import {
	PREVIEW_PLACEMENT,
	pickFloatingPlacement,
	previewCardWidth,
	previewMaxHeight,
} from "../../../src/ui/settings/previewPlacement";

const VIEWPORT = { width: 1600, height: 900 };
const CHROME = 80;
const WINDOW = { left: 500, top: 200, width: 600, height: 500 };

function place(overrides = {}) {
	return pickFloatingPlacement({
		windowRect: WINDOW,
		viewport: VIEWPORT,
		preferred: { width: 380 },
		min: { width: 240 },
		chromeHeight: CHROME,
		...overrides,
	});
}

describe("pickFloatingPlacement height", () => {
	test("side card is capped at the settings window bottom edge", () => {
		expect(place().maxHeight).toBe(WINDOW.top + WINDOW.height - 200);
	});
});

describe("pickFloatingPlacement sides", () => {
	test("right is used first when it fits at the preferred width", () => {
		expect(place()).toMatchObject({ side: "right", x: 500 + 600, y: 200, width: 380 });
	});

	test("left is used when right has no room", () => {
		const windowRect = { left: 1000, top: 200, width: 500, height: 500 };
		expect(place({ windowRect })).toMatchObject({ side: "left", x: 1000 - 380, y: 200, width: 380 });
	});

	test("below is used when both horizontal sides are too narrow", () => {
		const windowRect = { left: 300, top: 100, width: 1000, height: 400 };
		const viewport = { width: 1300, height: 900 };
		const result = place({ windowRect, viewport });
		expect(result.side).toBe("below");
		expect(result.y).toBe(100 + 400);
		expect(result.x).toBe(300 + 500 - 190);
	});

	test("above is used when only the top has room", () => {
		const windowRect = { left: 300, top: 420, width: 1000, height: 460 };
		const viewport = { width: 1300, height: 900 };
		const result = place({ windowRect, viewport });
		expect(result.side).toBe("above");
		expect(result.y).toBe(420 - (380 / (16 / 9) + CHROME));
		expect(result.x).toBe(300 + 500 - 190);
	});

	test("order option changes which side wins", () => {
		expect(place({ order: ["above", "right"] }).side).toBe("right");
		expect(place({ order: ["below", "above"] })).toBeNull();
		expect(place({ order: ["left", "right"] }).side).toBe("left");
	});
});

describe("pickFloatingPlacement flush edge", () => {
	const CARD_HEIGHT = 380 / (16 / 9) + CHROME;

	test("right card starts exactly at the window right edge", () => {
		expect(place().x).toBe(WINDOW.left + WINDOW.width);
	});

	test("left card ends exactly at the window left edge", () => {
		const windowRect = { left: 1000, top: 200, width: 500, height: 500 };
		const result = place({ windowRect });
		expect(result.x + result.width).toBe(windowRect.left);
	});

	test("below card starts exactly at the window bottom edge", () => {
		const windowRect = { left: 300, top: 100, width: 1000, height: 400 };
		expect(place({ windowRect, viewport: { width: 1300, height: 900 } }).y).toBe(windowRect.top + windowRect.height);
	});

	test("above card ends exactly at the window top edge", () => {
		const windowRect = { left: 300, top: 420, width: 1000, height: 460 };
		expect(place({ windowRect, viewport: { width: 1300, height: 900 } }).y + CARD_HEIGHT).toBe(windowRect.top);
	});
});

describe("pickFloatingPlacement shrinking", () => {
	test("shrinks the right side to its room when no side fits at 380px", () => {
		const windowRect = { left: 300, top: 200, width: 800, height: 500 };
		const viewport = { width: 1400, height: 900 };
		expect(place({ windowRect, viewport })).toMatchObject({ side: "right", x: 1100, y: 200, width: 288 });
	});

	test("does not shrink below the minimum width", () => {
		const windowRect = { left: 100, top: 200, width: 1000, height: 500 };
		const viewport = { width: 1200, height: 900 };
		expect(place({ windowRect, viewport })).toBeNull();
	});

	test("a side that only fits at a width between min and preferred is used", () => {
		const windowRect = { left: 200, top: 200, width: 600, height: 500 };
		const viewport = { width: 1074, height: 900 };
		const result = place({ windowRect, viewport });
		expect(result.side).toBe("right");
		expect(result.width).toBe(262);
	});

	test("vertical sides shrink by height and viewport width", () => {
		const windowRect = { left: 0, top: 274, width: 1600, height: 380 };
		const viewport = { width: 1600, height: 900 };
		const result = place({ windowRect, viewport, order: ["above"] });
		expect(result.side).toBe("above");
		expect(result.width).toBeCloseTo(323.56, 1);
		expect(result.y).toBeCloseTo(12);
	});
});

describe("pickFloatingPlacement clamping", () => {
	test("right side card is clamped inside the bottom margin", () => {
		const windowRect = { left: 100, top: 700, width: 400, height: 150 };
		const result = place({ windowRect, viewport: { width: 1600, height: 900 } });
		expect(result.side).toBe("right");
		expect(result.y).toBeLessThanOrEqual(900 - 12 - (380 / (16 / 9) + CHROME));
	});

	test("left side card is clamped inside the top margin", () => {
		const windowRect = { left: 1000, top: -40, width: 500, height: 500 };
		const result = place({ windowRect });
		expect(result.side).toBe("left");
		expect(result.y).toBe(12);
	});

	test("below card is clamped horizontally inside the left margin", () => {
		const windowRect = { left: -100, top: 100, width: 300, height: 300 };
		const viewport = { width: 300, height: 900 };
		const result = place({ windowRect, viewport, preferred: { width: 240 }, min: { width: 240 } });
		expect(result.side).toBe("below");
		expect(result.x).toBe(12);
	});

	test("below card is clamped horizontally inside the right margin", () => {
		const windowRect = { left: 1300, top: 100, width: 300, height: 300 };
		const viewport = { width: 1600, height: 900 };
		const result = place({ windowRect, viewport, order: ["below"] });
		expect(result.x).toBe(1600 - 12 - result.width);
	});
});

describe("pickFloatingPlacement null fallback", () => {
	test("returns null when no side has room at the minimum width", () => {
		const windowRect = { left: 0, top: 0, width: 1600, height: 900 };
		expect(place({ windowRect })).toBeNull();
	});

	test("returns null when the viewport is shorter than the card", () => {
		expect(place({ viewport: { width: 1600, height: 200 } })).toBeNull();
	});
});

describe("PREVIEW_PLACEMENT", () => {
	test("exposes the documented defaults", () => {
		expect(PREVIEW_PLACEMENT.preferredWidth).toBe(380);
		expect(PREVIEW_PLACEMENT.minWidth).toBe(240);
		expect(PREVIEW_PLACEMENT.gap).toBe(12);
		expect(PREVIEW_PLACEMENT.margin).toBe(12);
		expect(PREVIEW_PLACEMENT.sideOrder).toEqual(["right", "left", "below", "above"]);
	});
});

describe("previewMaxHeight", () => {
	test("top takes 40% of the height", () => {
		expect(previewMaxHeight(1000)).toBeCloseTo(400);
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
	});

	test("never goes negative", () => {
		expect(previewCardWidth({ availableWidth: -5, maxHeight: 100, chromeHeight: 0, aspect: 16 / 9 })).toBe(0);
	});
});
