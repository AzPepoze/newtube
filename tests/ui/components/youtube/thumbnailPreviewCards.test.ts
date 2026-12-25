// @ts-nocheck
import { expect, test } from "bun:test";
import {
	PREVIEW_PROGRESS_PERCENT,
	THUMBNAIL_PREVIEW_CARDS,
	renderThumbnailPreviewMarkup,
} from "../../../../src/ui/components/youtube/thumbnailPreviewCards";

const IMAGE = "https://i.ytimg.com/vi/jNQXAC9IVRw/hqdefault.jpg";

function cardById(id) {
	return THUMBNAIL_PREVIEW_CARDS.find((card) => card.id === id);
}

test("preview cards are video, live, music and playlist in order", () => {
	expect(THUMBNAIL_PREVIEW_CARDS.map((card) => card.id)).toEqual(["video", "live", "music", "playlist"]);
});

test("every card renders YouTube's thumbnail view model with the image and badge filled in", () => {
	for (const card of THUMBNAIL_PREVIEW_CARDS) {
		const markup = renderThumbnailPreviewMarkup(card, IMAGE);
		expect(markup).toContain("yt-thumbnail-view-model");
		expect(markup).toContain(`src="${IMAGE}"`);
		expect(markup).toContain(card.badge);
		expect(markup).not.toContain("{{");
	}
});

test("the video card keeps the bottom progress bar at the watched percent", () => {
	const markup = renderThumbnailPreviewMarkup(cardById("video"), IMAGE);
	expect(markup).toContain("<yt-thumbnail-overlay-progress-bar-view-model");
	expect(markup).toContain(`width: ${PREVIEW_PROGRESS_PERCENT}%;`);
});

test("the live card uses the live badge class and has no progress bar", () => {
	const markup = renderThumbnailPreviewMarkup(cardById("live"), IMAGE);
	expect(markup).toContain("ytBadgeShapeThumbnailLive");
	expect(markup).not.toContain("yt-thumbnail-overlay-progress-bar-view-model");
});

test("the music and playlist cards stack the thumbnail behind collection layers", () => {
	for (const id of ["music", "playlist"]) {
		const markup = renderThumbnailPreviewMarkup(cardById(id), IMAGE);
		expect(markup).toContain("yt-collection-thumbnail-view-model");
		expect(markup).toContain("ytCollectionsStackCollectionStack1");
	}
});

test("the image and badge values are escaped", () => {
	const card = { id: "x", label: "X", badge: "<b>&", markup: '<img src="{{image}}"><span>{{badge}}</span>' };
	expect(renderThumbnailPreviewMarkup(card, 'a"b&c')).toBe('<img src="a&quot;b&amp;c"><span>&lt;b&gt;&amp;</span>');
});

test("every card image is marked loaded so YouTube CSS shows it", () => {
	for (const card of THUMBNAIL_PREVIEW_CARDS) {
		expect(card.markup).toContain("ytCoreImageLoaded");
	}
});

test("the video and live cards have no badge icon", () => {
	for (const id of ["video", "live"]) {
		expect(renderThumbnailPreviewMarkup(cardById(id), IMAGE)).not.toContain("ytBadgeShapeIcon");
	}
});

test("the music and playlist cards keep their badge icon", () => {
	for (const id of ["music", "playlist"]) {
		expect(renderThumbnailPreviewMarkup(cardById(id), IMAGE)).toContain("ytBadgeShapeIcon");
	}
});
