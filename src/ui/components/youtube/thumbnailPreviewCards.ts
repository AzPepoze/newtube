// ============================
// Types
// ============================

export type ThumbnailPreviewCard = {
	id: string;
	label: string;
	badge: string;
	markup: string;
};

// ============================
// Config
// ============================

/** Watched share of the progress bar in the preview, in percent. */
export const PREVIEW_PROGRESS_PERCENT = 38;

// ============================
// Data
// ============================

/**
 * YouTube's real thumbnail markup, copied verbatim (tracking attributes and ids removed).
 * Placeholders: {{image}} thumbnail URL, {{badge}} badge text, {{progress}} watched percent.
 * Preview cards in display order. Add a new thumbnail type by adding one entry here.
 */
export const THUMBNAIL_PREVIEW_CARDS: readonly ThumbnailPreviewCard[] = [
	{
		id: "video",
		label: "Video",
		badge: "1:24",
		markup: `<yt-thumbnail-view-model class="ytThumbnailViewModelHost ytThumbnailViewModelAspectRatio16By9 ytThumbnailViewModelLarge"><div class="ytThumbnailViewModelImage"><img class="ytCoreImageHost ytCoreImageFillParentHeight ytCoreImageFillParentWidth ytCoreImageContentModeScaleAspectFill ytCoreImageLoaded" alt="" src="{{image}}"></div><yt-thumbnail-bottom-overlay-view-model class="ytThumbnailBottomOverlayViewModelHost"><yt-thumbnail-overlay-progress-bar-view-model class="ytThumbnailOverlayProgressBarHost ytThumbnailOverlayProgressBarHostLarge"><div class="ytThumbnailOverlayProgressBarHostWatchedProgressBar ytThumbnailOverlayProgressBarHostUseLegacyBar"><div class="ytThumbnailOverlayProgressBarHostWatchedProgressBarSegment" style="width: {{progress}}%;"></div></div></yt-thumbnail-overlay-progress-bar-view-model><div class="ytThumbnailBottomOverlayViewModelBadgeContainer ytThumbnailBottomOverlayViewModelBadgeContainerLarge"><yt-thumbnail-badge-view-model class="ytThumbnailBadgeViewModelHost ytThumbnailBottomOverlayViewModelBadge"><badge-shape class="ytBadgeShapeHost ytBadgeShapeThumbnailDefault ytBadgeShapeThumbnailBadge ytBadgeShapeModern ytBadgeShapeTypography" role="img" aria-label="{{badge}}"><div class="ytBadgeShapeIcon" aria-hidden="true"><span class="yt-icon-shape ytSpecIconShapeHost"><div style="width: 12px; height: 12px; display: block; fill: currentcolor;"><svg xmlns="http://www.w3.org/2000/svg" height="12" viewBox="0 0 12 12" width="12" focusable="false" aria-hidden="true" style="pointer-events: none; display: inherit; width: 100%; height: 100%;"><path d="M5.5 1.383V6.88a2.25 2.25 0 101 1.871V4.6l2.743 1.647a.5.5 0 00.757-.43V3.485a.5.5 0 00-.243-.429l-3.5-2.1a.5.5 0 00-.757.427Z"></path></svg></div></span></div><div class="ytBadgeShapeText" aria-hidden="true">{{badge}}</div></badge-shape></yt-thumbnail-badge-view-model></div></yt-thumbnail-bottom-overlay-view-model></yt-thumbnail-view-model>`,
	},
	{
		id: "live",
		label: "Live",
		badge: "LIVE",
		markup: `<yt-thumbnail-view-model class="ytThumbnailViewModelHost ytThumbnailViewModelAspectRatio16By9 ytThumbnailViewModelLarge"><div class="ytThumbnailViewModelImage"><img class="ytCoreImageHost ytCoreImageFillParentHeight ytCoreImageFillParentWidth ytCoreImageContentModeScaleAspectFill ytCoreImageLoaded" alt="" src="{{image}}"></div><yt-thumbnail-bottom-overlay-view-model class="ytThumbnailBottomOverlayViewModelHost"><div class="ytThumbnailBottomOverlayViewModelBadgeContainer ytThumbnailBottomOverlayViewModelBadgeContainerLarge"><yt-thumbnail-badge-view-model class="ytThumbnailBadgeViewModelHost ytThumbnailBottomOverlayViewModelBadge"><badge-shape class="ytBadgeShapeHost ytBadgeShapeThumbnailLive ytBadgeShapeThumbnailBadge ytBadgeShapeModern ytBadgeShapeTypography" role="img" aria-label="{{badge}}"><div class="ytBadgeShapeText" aria-hidden="true">{{badge}}</div></badge-shape></yt-thumbnail-badge-view-model></div></yt-thumbnail-bottom-overlay-view-model></yt-thumbnail-view-model>`,
	},
	{
		id: "music",
		label: "Music",
		badge: "Mix",
		markup: `<yt-collection-thumbnail-view-model aria-hidden="true" class="ytCollectionThumbnailViewModelHost"><yt-collections-stack class="ytCollectionsStackHost ytCollectionsStackHostTop"><div><div class="ytCollectionsStackCollectionStack2" style="background-color: rgb(140, 140, 140);"></div><div class="ytCollectionsStackCollectionStack1 ytCollectionsStackCollectionStack1Large" style="background-color: rgb(140, 140, 140);"></div><yt-thumbnail-view-model class="ytThumbnailViewModelHost ytCollectionThumbnailViewModelHostHasStacks ytThumbnailViewModelAspectRatio16By9 ytThumbnailViewModelLarge"><div class="ytThumbnailViewModelImage"><img class="ytCoreImageHost ytCoreImageFillParentHeight ytCoreImageFillParentWidth ytCoreImageContentModeScaleAspectFill ytCoreImageLoaded" alt="" src="{{image}}"></div><yt-thumbnail-overlay-badge-view-model class="ytThumbnailOverlayBadgeViewModelHost ytThumbnailOverlayBadgeViewModelBottomEnd ytThumbnailOverlayBadgeViewModelLarge"><yt-thumbnail-badge-view-model class="ytThumbnailBadgeViewModelHost ytThumbnailOverlayBadgeViewModelBadge"><badge-shape class="ytBadgeShapeHost ytBadgeShapeThumbnailDefault ytBadgeShapeThumbnailBadge ytBadgeShapeModern ytBadgeShapeTypography" style="background-color: rgba(51, 51, 51, 0.8);"><div class="ytBadgeShapeIcon"><span class="yt-icon-shape ytSpecIconShapeHost"><div style="width: 24px; height: 24px; display: block; fill: currentcolor;"><svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" focusable="false" aria-hidden="true" style="pointer-events: none; display: inherit; width: 100%; height: 100%;"><path d="M3 3.657v16.689a1 1 0 001.466.883L8 19.369V4.632l-3.534-1.86A1 1 0 003 3.657ZM14 7.79l-4-2.105v12.631l4-2.106V7.79ZM22 12l-6-3.157v6.315L22 12Z"></path></svg></div></span></div><div class="ytBadgeShapeText">{{badge}}</div></badge-shape></yt-thumbnail-badge-view-model></yt-thumbnail-overlay-badge-view-model></yt-thumbnail-view-model></div></yt-collections-stack></yt-collection-thumbnail-view-model>`,
	},
	{
		id: "playlist",
		label: "Playlist",
		badge: "54 videos",
		markup: `<yt-collection-thumbnail-view-model aria-hidden="true" class="ytCollectionThumbnailViewModelHost"><yt-collections-stack class="ytCollectionsStackHost ytCollectionsStackHostTop"><div><div class="ytCollectionsStackCollectionStack2" style="background-color: rgb(147, 131, 118);"></div><div class="ytCollectionsStackCollectionStack1 ytCollectionsStackCollectionStack1Large" style="background-color: rgb(147, 131, 118);"></div><yt-thumbnail-view-model class="ytThumbnailViewModelHost ytCollectionThumbnailViewModelHostHasStacks ytThumbnailViewModelAspectRatio16By9 ytThumbnailViewModelLarge"><div class="ytThumbnailViewModelImage"><img class="ytCoreImageHost ytCoreImageFillParentHeight ytCoreImageFillParentWidth ytCoreImageContentModeScaleAspectFill ytCoreImageLoaded" alt="" src="{{image}}"></div><yt-thumbnail-overlay-badge-view-model class="ytThumbnailOverlayBadgeViewModelHost ytThumbnailOverlayBadgeViewModelBottomEnd ytThumbnailOverlayBadgeViewModelLarge"><yt-thumbnail-badge-view-model class="ytThumbnailBadgeViewModelHost ytThumbnailOverlayBadgeViewModelBadge"><badge-shape class="ytBadgeShapeHost ytBadgeShapeThumbnailDefault ytBadgeShapeThumbnailBadge ytBadgeShapeModern ytBadgeShapeTypography" style="background-color: rgba(51, 30, 14, 0.8);"><div class="ytBadgeShapeIcon"><span class="yt-icon-shape ytSpecIconShapeHost"><div style="width: 12px; height: 12px; display: block; fill: currentcolor;"><svg xmlns="http://www.w3.org/2000/svg" height="12" viewBox="0 0 12 12" width="12" focusable="false" aria-hidden="true" style="pointer-events: none; display: inherit; width: 100%; height: 100%;"><path d="M8 7.697a.25.25 0 01.38-.213l2.87 1.766-2.87 1.766a.25.25 0 01-.38-.213V7.697ZM7 9.5H2a.5.5 0 010-1h5v1Zm3-4a.5.5 0 010 1H2a.5.5 0 010-1h8Zm0-3a.5.5 0 010 1H2a.5.5 0 010-1h8Z"></path></svg></div></span></div><div class="ytBadgeShapeText">{{badge}}</div></badge-shape></yt-thumbnail-badge-view-model></yt-thumbnail-overlay-badge-view-model></yt-thumbnail-view-model></div></yt-collections-stack></yt-collection-thumbnail-view-model>`,
	},
];

// ============================
// Helpers
// ============================

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function escapeHtml(value: string): string {
	return value.replace(/[&<>"']/g, (char) => ESCAPES[char]);
}

/** Fills the placeholders of a card's markup with the preview image and the card's badge. */
export function renderThumbnailPreviewMarkup(card: ThumbnailPreviewCard, image: string): string {
	return card.markup
		.replaceAll("{{image}}", escapeHtml(image))
		.replaceAll("{{badge}}", escapeHtml(card.badge))
		.replaceAll("{{progress}}", String(PREVIEW_PROGRESS_PERCENT));
}
