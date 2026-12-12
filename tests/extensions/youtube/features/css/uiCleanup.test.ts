// @ts-nocheck
import { expect, test } from "bun:test";
import { uiCleanupCss } from "../../../../../src/extensions/youtube/features/css/uiCleanup";

// ============================
// Main logic
// ============================

test("uiCleanup themes the new-markup outline button (Sign in) like the old markup", () => {
	expect(uiCleanupCss).toContain(".ytSpecButtonShapeNextOutline:hover,\n#reply-button-end button:hover,");
	expect(uiCleanupCss).toContain(".yt-spec-button-shape-next--outline:hover,\n.ytSpecButtonShapeNextOutline:hover,");
	expect(uiCleanupCss).toContain(".yt-spec-button-shape-next--outline,\n.ytSpecButtonShapeNextOutline,");
});
