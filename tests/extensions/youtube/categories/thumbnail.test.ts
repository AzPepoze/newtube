// @ts-nocheck
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
	THUMBNAIL_TIME_BADGE_SELECTOR,
	THUMBNAIL_TIME_TEXT_SELECTOR,
} from "../../../../src/extensions/youtube/categories/selectors";
import { currentLookSettings } from "../../../../src/extensions/youtube/defaultSettings";

const thumbnailSource = readFileSync(
	join(import.meta.dir, "../../../../src/extensions/youtube/categories/thumbnail.ts"),
	"utf8",
);

test("timestamp styles target the visible badge instead of the overlay hosts", () => {
	expect(thumbnailSource).toContain("height: max(var(--nt-timestamp-height, 20px), 14px)");
	expect(thumbnailSource).toContain("border-radius: var(--nt-timestamp-radius");
	expect(thumbnailSource).toContain("background-color: var(--nt-timestamp-bg");
	expect(thumbnailSource).not.toContain("ytd-thumbnail-overlay-bottom-panel-renderer");
});

test("timestamp selectors cover legacy, current and wiz badge variants", () => {
	expect(THUMBNAIL_TIME_BADGE_SELECTOR).toContain("ytd-thumbnail-overlay-time-status-renderer");
	expect(THUMBNAIL_TIME_BADGE_SELECTOR).toContain("ytBadgeShapeThumbnailDefault");
	expect(THUMBNAIL_TIME_BADGE_SELECTOR).toContain("ytBadgeShapeThumbnailDefaultRedesign");
	expect(THUMBNAIL_TIME_BADGE_SELECTOR).toContain("badge-shape-wiz--thumbnail-default");
	expect(THUMBNAIL_TIME_TEXT_SELECTOR).toContain(".ytBadgeShapeText");
	expect(THUMBNAIL_TIME_TEXT_SELECTOR).toContain(".badge-shape-wiz__text");
});

test("timestamp position and watched progress defaults exist", () => {
	expect(currentLookSettings.ThumbnailTimeBottomGap).toBe(0);
	expect(currentLookSettings.ThumbnailTimeWidth).toBe("Auto");
	expect(currentLookSettings.ThumbnailProgressColor).toBe("#ff0033ff");
	expect(currentLookSettings.ThumbnailProgressUseThemeColor).toBe(true);
});

test("timestamp bottom gap and watched progress theme settings are wired", () => {
	expect(thumbnailSource).toContain("TimestampTextColor");
	expect(thumbnailSource).toContain("ThumbnailTimeBottomGap");
	expect(thumbnailSource).toContain("--nt-timestamp-bottom-gap");
	expect(thumbnailSource).toContain("ThumbnailTimeWidth");
	expect(thumbnailSource).toContain("width: 100% !important");
	expect(thumbnailSource).toContain("transition: opacity .2s ease-out");
	expect(thumbnailSource).toContain("ThumbnailProgressUseThemeColor");
	expect(thumbnailSource).toContain("ThumbnailProgressColor");
	expect(thumbnailSource).toContain("THUMBNAIL_WATCHED_PROGRESS_SEGMENT_SELECTOR");
	expect(thumbnailSource).toContain("--nt-thumbnail-progress-color");
	expect(thumbnailSource).toContain("--nt-theme-color");
	expect(thumbnailSource).not.toContain("ThumbnailTimeUseThemeColor");
});
