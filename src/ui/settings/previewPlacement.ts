// ============================
// Config
// ============================

export const PREVIEW_PLACEMENT = {
	sideMinWidth: 900,
	topMinHeight: 600,
	sideColumnWidth: 380,
	gap: 12,
	heightRatio: { top: 0.4, bottom: 0.35 },
	previewAspect: 16 / 9,
	chromeMaxRatio: 0.5,
	cardMinWidth: 200,
} as const;

// ============================
// Types
// ============================

export type PreviewPlacement = "side" | "top" | "bottom";

export type ViewportSize = { width: number; height: number };

export type PreviewCardWidthInput = { availableWidth: number; maxHeight: number; chromeHeight: number; aspect: number };

// ============================
// Main logic
// ============================

/** Wide viewports get a side column; narrow tall ones get the top; narrow short ones get the bottom. */
export function pickPreviewPlacement({ width, height }: ViewportSize): PreviewPlacement {
	if (width >= PREVIEW_PLACEMENT.sideMinWidth) return "side";
	if (height >= PREVIEW_PLACEMENT.topMinHeight) return "top";
	return "bottom";
}

/** Side keeps a gap above and below; top and bottom take a share of the viewport height. */
export function previewMaxHeight(placement: PreviewPlacement, height: number): number {
	if (placement === "side") return Math.max(0, height - PREVIEW_PLACEMENT.gap * 2);
	return height * PREVIEW_PLACEMENT.heightRatio[placement];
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
