// ============================
// Config
// ============================

export const PREVIEW_PLACEMENT = {
	preferredWidth: 380,
	minWidth: 240,
	gap: 12,
	margin: 12,
	sideOrder: ["right", "left", "below", "above"],
	visibleThreshold: 0.15,
	fadeMs: 150,
	followMs: 400,
	previewAspect: 16 / 9,
	topHeightRatio: 0.4,
	chromeMaxRatio: 0.5,
	cardMinWidth: 200,
} as const;

// ============================
// Types
// ============================

export type ViewportSize = { width: number; height: number };

export type Rect = { left: number; top: number; width: number; height: number };

export type FloatingSide = (typeof PREVIEW_PLACEMENT.sideOrder)[number];

export type FloatingPlacement = { side: FloatingSide; x: number; y: number; width: number; maxHeight: number };

export type FloatingPlacementInput = {
	windowRect: Rect;
	viewport: ViewportSize;
	preferred: { width: number };
	min: { width: number };
	chromeHeight: number;
	aspect?: number;
	gap?: number;
	margin?: number;
	order?: readonly FloatingSide[];
};

export type PreviewCardWidthInput = { availableWidth: number; maxHeight: number; chromeHeight: number; aspect: number };

// ============================
// Helpers
// ============================

function clamp(value: number, low: number, high: number): number {
	return Math.min(Math.max(value, low), high);
}

function isHorizontal(side: FloatingSide): boolean {
	return side === "right" || side === "left";
}

type SideInput = { chromeHeight: number; aspect: number; gap: number; margin: number };

/** Widest card width that still leaves room for its height on this side. */
function sideMaxWidth(side: FloatingSide, rect: Rect, viewport: ViewportSize, input: SideInput): number {
	const { margin, gap, aspect, chromeHeight } = input;
	const heightLimit = (viewport.height - margin * 2 - chromeHeight) * aspect;
	if (isHorizontal(side)) {
		const room = side === "right" ? viewport.width - margin - (rect.left + rect.width + gap) : rect.left - gap - margin;
		return Math.min(room, heightLimit);
	}
	const room = side === "below" ? viewport.height - margin - (rect.top + rect.height + gap) : rect.top - gap - margin;
	return Math.min(viewport.width - margin * 2, (room - chromeHeight) * aspect);
}

/** Places the card on one side at the given width, or returns null when it does not fit. */
function placeOnSide(
	side: FloatingSide,
	rect: Rect,
	viewport: ViewportSize,
	input: SideInput,
	width: number,
): FloatingPlacement | null {
	const { margin, gap, aspect, chromeHeight } = input;
	const height = width / aspect + chromeHeight;
	if (height > viewport.height - margin * 2 || width <= 0) return null;

	if (isHorizontal(side)) {
		const edgeRight = rect.left + rect.width + gap;
		const room = side === "right" ? viewport.width - margin - edgeRight : rect.left - gap - margin;
		if (width > room) return null;
		const x = side === "right" ? edgeRight : rect.left - gap - width;
		const y = clamp(rect.top, margin, viewport.height - margin - height);
		const maxHeight = Math.max(height, rect.top + rect.height - y);
		return { side, x, y, width, maxHeight };
	}

	const edgeBelow = rect.top + rect.height + gap;
	const room = side === "below" ? viewport.height - margin - edgeBelow : rect.top - gap - margin;
	if (height > room || width > viewport.width - margin * 2) return null;
	const y = side === "below" ? edgeBelow : rect.top - gap - height;
	const x = clamp(rect.left + rect.width / 2 - width / 2, margin, viewport.width - margin - width);
	return { side, x, y, width, maxHeight: room };
}

// ============================
// Main logic
// ============================

/**
 * Picks where the floating preview card goes next to the settings window.
 * Pass 1 tries every side at the preferred width. Pass 2 shrinks the card per side down to the minimum width.
 * Returns null when no side fits, so the caller can fall back to the in-list preview.
 */
export function pickFloatingPlacement(input: FloatingPlacementInput): FloatingPlacement | null {
	const { windowRect, viewport, preferred, min, chromeHeight } = input;
	const sideInput: SideInput = {
		chromeHeight,
		aspect: input.aspect ?? PREVIEW_PLACEMENT.previewAspect,
		gap: input.gap ?? PREVIEW_PLACEMENT.gap,
		margin: input.margin ?? PREVIEW_PLACEMENT.margin,
	};
	const order = input.order ?? PREVIEW_PLACEMENT.sideOrder;

	for (const side of order) {
		const placed = placeOnSide(side, windowRect, viewport, sideInput, preferred.width);
		if (placed) return placed;
	}

	for (const side of order) {
		const width = Math.min(preferred.width, sideMaxWidth(side, windowRect, viewport, sideInput));
		if (width < min.width) continue;
		const placed = placeOnSide(side, windowRect, viewport, sideInput, width);
		if (placed) return placed;
	}

	return null;
}

/** Side keeps the in-list fallback height: a share of the viewport height. */
export function previewMaxHeight(height: number): number {
	return height * PREVIEW_PLACEMENT.topHeightRatio;
}

/**
 * Widest card whose media fits the width, with the header and note (chrome) taken out of maxHeight.
 * Chrome is capped at a share of maxHeight, and the card is at least cardMinWidth unless the width is smaller.
 */
export function previewCardWidth({ availableWidth, maxHeight, chromeHeight, aspect }: PreviewCardWidthInput): number {
	const limit = Math.max(0, maxHeight);
	const chrome = Math.min(Math.max(0, chromeHeight), limit * PREVIEW_PLACEMENT.chromeMaxRatio);
	const fitWidth = Math.max(PREVIEW_PLACEMENT.cardMinWidth, (limit - chrome) * aspect);
	return Math.max(0, Math.min(availableWidth, fitWidth));
}
