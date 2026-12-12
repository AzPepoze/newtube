// @ts-nocheck
import { expect, test } from "bun:test";
import {
	DEFAULT_THUMBNAIL_PREVIEW_IMAGE,
	DEFAULT_THUMBNAIL_PREVIEW_SETTINGS,
	THUMBNAIL_PREVIEW_CARDS,
	THUMBNAIL_PREVIEW_SETTING_IDS,
	resolveThumbnailPreview,
} from "../../../../src/ui/components/youtube/thumbnailPreview";
import { currentLookSettings } from "../../../../src/extensions/youtube/defaultSettings";
import {
	THUMBNAIL_TIME_BADGE_CONTAINER_SELECTORS,
	THUMBNAIL_TIME_WRAPPER_SELECTOR,
} from "../../../../src/extensions/youtube/categories/selectors";

test("uses the requested starter thumbnail", () => {
	expect(DEFAULT_THUMBNAIL_PREVIEW_IMAGE).toBe("https://i.ytimg.com/vi/jNQXAC9IVRw/hqdefault.jpg");
});

test("resolves the default timestamp geometry and colors", () => {
	const preview = resolveThumbnailPreview();

	expect(preview.timestamp.height).toBe(20);
	expect(preview.timestamp.radius).toBe(10);
	expect(preview.timestamp.background).toBe("rgba(0, 0, 0, 0.502)");
	expect(preview.timestamp.color).toBe("rgba(255, 255, 255, 1.000)");
	expect(preview.timestamp.bottomGap).toBe(0);
	expect(preview.timestamp.width).toBe("auto");
	expect(preview.timestamp.center).toBe(true);
	expect(preview.thumbnailRadius).toBe(10);
});

test("resolves the timestamp width percentage", () => {
	expect(resolveThumbnailPreview({ ThumbnailTimeWidth: "Auto" }).timestamp.width).toBe("auto");
	expect(resolveThumbnailPreview({ ThumbnailTimeWidth: "50" }).timestamp.width).toBe("50%");
	expect(resolveThumbnailPreview({ ThumbnailTimeWidth: "100" }).timestamp.width).toBe("100%");
});

test("uses the stored timestamp color", () => {
	const preview = resolveThumbnailPreview({
		TimestampTextColor: "#112233ff",
		MainThemeColor: "#cba6f7ff",
	});

	expect(preview.timestamp.color).toBe("rgba(17, 34, 51, 1.000)");
});

test("uses the main theme color for the watched progress bar", () => {
	const preview = resolveThumbnailPreview({
		ThumbnailProgressUseThemeColor: true,
		MainThemeColor: "#cba6f7ff",
	});

	expect(preview.progress.useThemeColor).toBe(true);
	expect(preview.progress.background).toBe("rgba(203, 166, 247, 1.000)");
});

test("uses the custom watched progress color when theme color is off", () => {
	const preview = resolveThumbnailPreview({
		ThumbnailProgressUseThemeColor: false,
		ThumbnailProgressColor: "#112233ff",
		MainThemeColor: "#cba6f7ff",
	});

	expect(preview.progress.useThemeColor).toBe(false);
	expect(preview.progress.background).toBe("rgba(17, 34, 51, 1.000)");
});

test("applies the bottom gap and center flag independently", () => {
	const preview = resolveThumbnailPreview({
		ThumbnailTimeBottomGap: 12,
		ThumbnailTimeCenterEnabled: false,
	});

	expect(preview.timestamp.bottomGap).toBe(12);
	expect(preview.timestamp.center).toBe(false);
});

test("mirrors the global outline mode on the timestamp", () => {
	const preview = resolveThumbnailPreview({
		ThumbnailTimeBorderEnabled: true,
		GlobalStyleType: "Out",
		GlobalBorderSize: 2,
		GlobalBorderColor: "#ff0000ff",
	});

	expect(preview.timestamp.border).toBe("2px solid rgba(255, 0, 0, 1.000)");
	expect(preview.timestamp.shadow).toBe("none");
});

test("mirrors the global shadow mode on the timestamp", () => {
	const preview = resolveThumbnailPreview({
		ThumbnailTimeBorderEnabled: true,
		GlobalStyleType: "Sha",
		GlobalBorderSize: 5,
		ThemeShadowColor: "#00ff00ff",
	});

	expect(preview.timestamp.border).toBe("none");
	expect(preview.timestamp.shadow).toBe("0 0 5px rgba(0, 255, 0, 1.000)");
});

test("removes the timestamp border when the setting is off", () => {
	const preview = resolveThumbnailPreview({
		ThumbnailTimeBorderEnabled: false,
		GlobalStyleType: "Out",
		GlobalBorderSize: 2,
	});

	expect(preview.timestamp.border).toBe("none");
	expect(preview.timestamp.shadow).toBe("none");
});

test("turns off the thumbnail hover styling when disabled", () => {
	const preview = resolveThumbnailPreview({
		ThumbnailHoverOverlayEnabled: false,
		ThumbnailHoverBorderColor: "#123456ff",
	});

	expect(preview.hover.enabled).toBe(false);
	expect(preview.hover.borderColor).toBe("rgba(18, 52, 86, 1.000)");
});

test("uses stock corners when global border radius is off", () => {
	expect(resolveThumbnailPreview({ EnableBorderRadius: false, GlobalCornerRadius: 30 }).thumbnailRadius).toBe(12);
	expect(resolveThumbnailPreview({ EnableBorderRadius: true, GlobalCornerRadius: 30 }).thumbnailRadius).toBe(30);
});

test("every preview setting id has a default", () => {
	const missing = THUMBNAIL_PREVIEW_SETTING_IDS.filter((id) => !Object.hasOwn(DEFAULT_THUMBNAIL_PREVIEW_SETTINGS, id));

	expect(missing).toEqual([]);
});

test("every preview setting id is part of the stored look", () => {
	const missing = THUMBNAIL_PREVIEW_SETTING_IDS.filter((id) => !Object.hasOwn(currentLookSettings, id));

	expect(missing).toEqual([]);
});

test("preview cards are video, live, music and playlist in order", () => {
	expect(THUMBNAIL_PREVIEW_CARDS.map((card) => card.id)).toEqual(["video", "live", "music", "playlist"]);
});

test("every preview card has a label, badge and overlay markup", () => {
	for (const card of THUMBNAIL_PREVIEW_CARDS) {
		expect(card.label.length).toBeGreaterThan(0);
		expect(card.badge.length).toBeGreaterThan(0);
		expect(card.markup).toContain(card.badge);
	}
});

test("the shared badge container list covers video and music/playlist overlays", () => {
	expect(THUMBNAIL_TIME_BADGE_CONTAINER_SELECTORS).toContain(
		"yt-thumbnail-bottom-overlay-view-model .ytThumbnailBottomOverlayViewModelBadgeContainer",
	);
	expect(THUMBNAIL_TIME_BADGE_CONTAINER_SELECTORS).toContain("yt-thumbnail-overlay-badge-view-model");
});

test("the shared wrapper selector covers the music/playlist badge wrapper", () => {
	expect(THUMBNAIL_TIME_WRAPPER_SELECTOR).toContain(
		"yt-thumbnail-overlay-badge-view-model > yt-thumbnail-badge-view-model",
	);
});
