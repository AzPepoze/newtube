export function classAliasSelector(...aliases: string[]): string {
	return `:is(${aliases.map((alias) => `.${alias}`).join(", ")})`;
}

export const LOCKUP_VIEW_MODEL_HOST_SELECTOR = classAliasSelector("yt-lockup-view-model", "ytLockupViewModelHost");
export const LOCKUP_VIEW_MODEL_HORIZONTAL_SELECTOR = classAliasSelector(
	"yt-lockup-view-model--horizontal",
	"ytLockupViewModelHorizontal",
);
export const THUMBNAIL_DEFAULT_BADGE_SELECTOR = classAliasSelector(
	"yt-badge-shape--thumbnail-default",
	"ytBadgeShapeThumbnailDefault",
	"ytBadgeShapeThumbnailDefaultRedesign",
	"badge-shape-wiz--thumbnail-default",
);
export const THUMBNAIL_LIVE_BADGE_SELECTOR = classAliasSelector(
	"yt-badge-shape--thumbnail-live",
	"ytBadgeShapeThumbnailLive",
	"badge-shape-wiz--thumbnail-live",
);
export const ICON_BADGE_SELECTOR = classAliasSelector("yt-spec-icon-badge-shape__badge", "ytSpecIconBadgeShapeBadge");
export const GUIDE_BADGE_SELECTOR = "yt-icon.guide-entry-badge";

export const PLAYER_SELECTOR = "#ytd-player";
export const WATCH_DETAILS_SELECTOR = "#below";
export const WATCH_SIDEBAR_SELECTOR = "#secondary";
export const TOP_LEFT_ICON_SELECTOR = "ytd-masthead ytd-topbar-logo-renderer";
export const LOGO_PLAY_BUTTON_SELECTOR = `
    #logo-icon svg > g:first-child > path:first-child,
    #logo-icon svg path[fill="#FF0033"],
    #logo-icon svg path[fill="#FF0000"]
`;
export const COLOR_THEME_SELECTOR = "ytd-app";
export const FONT_SELECTOR = "#video-title, ytd-watch-metadata #title h1 yt-formatted-string";
export const SCROLLBAR_SELECTOR = "ytd-app";
export const BACKGROUND_SELECTOR = "ytd-app";
export const SIDEBAR_SELECTOR = "#guide-content, ytd-mini-guide-renderer";
export const THUMBNAIL_SELECTOR = "ytd-playlist-thumbnail, yt-thumbnail-view-model";
export const THUMBNAIL_TIME_BADGE_SELECTOR = `ytd-thumbnail-overlay-time-status-renderer, badge-shape${THUMBNAIL_DEFAULT_BADGE_SELECTOR}`;
export const THUMBNAIL_TIME_TEXT_SELECTOR = `badge-shape${THUMBNAIL_DEFAULT_BADGE_SELECTOR} .ytBadgeShapeText, badge-shape${THUMBNAIL_DEFAULT_BADGE_SELECTOR} .badge-shape-wiz__text`;
export const THUMBNAIL_TIME_BADGE_CONTAINER_SELECTORS = [
	"yt-thumbnail-bottom-overlay-view-model .ytThumbnailBottomOverlayViewModelBadgeContainer",
	"yt-thumbnail-overlay-badge-view-model.ytThumbnailOverlayBadgeViewModelBottomEnd",
];
export const THUMBNAIL_TIME_BADGE_CONTAINER_SELECTOR = THUMBNAIL_TIME_BADGE_CONTAINER_SELECTORS.join(", ");
export const THUMBNAIL_TIME_RENDERER_SELECTOR = "ytd-thumbnail-overlay-time-status-renderer";
const THUMBNAIL_TIME_STATUS_SELECTOR = "#time-status, .ytdThumbnailOverlayTimeStatusRendererTimeStatus";
const THUMBNAIL_TIME_LEGACY_PILL_SELECTOR = `${THUMBNAIL_TIME_RENDERER_SELECTOR}:not(:has(badge-shape)) :is(${THUMBNAIL_TIME_STATUS_SELECTOR})`;
export const THUMBNAIL_TIME_PILL_SELECTOR = `badge-shape${THUMBNAIL_DEFAULT_BADGE_SELECTOR}, ${THUMBNAIL_TIME_LEGACY_PILL_SELECTOR}`;
export const THUMBNAIL_TIME_WRAPPER_SELECTOR = THUMBNAIL_TIME_BADGE_CONTAINER_SELECTORS.map(
	(container) => `${container} > yt-thumbnail-badge-view-model`,
).join(", ");
export const THUMBNAIL_TIME_INNER_HOST_SELECTOR = `${THUMBNAIL_TIME_RENDERER_SELECTOR} > div:not(${THUMBNAIL_TIME_STATUS_SELECTOR})`;
export const THUMBNAIL_TIME_RENDERER_HOST_SELECTOR = `${THUMBNAIL_TIME_RENDERER_SELECTOR}, ${THUMBNAIL_TIME_INNER_HOST_SELECTOR}`;
export const THUMBNAIL_TIME_HOST_SELECTOR = `${THUMBNAIL_TIME_RENDERER_HOST_SELECTOR}, ${THUMBNAIL_TIME_BADGE_CONTAINER_SELECTOR}, ${THUMBNAIL_TIME_WRAPPER_SELECTOR}`;
export const THUMBNAIL_TIME_SELECTORS = [THUMBNAIL_TIME_BADGE_SELECTOR];
export const THUMBNAIL_PROGRESS_BAR_SELECTOR = "yt-thumbnail-overlay-progress-bar-view-model";
export const THUMBNAIL_WATCHED_PROGRESS_SELECTORS = [
	THUMBNAIL_PROGRESS_BAR_SELECTOR,
	"ytd-thumbnail-overlay-resume-playback-renderer",
];
export const THUMBNAIL_WATCHED_PROGRESS_SEGMENT_SELECTOR =
	".ytThumbnailOverlayProgressBarHostWatchedProgressBarSegment, ytd-thumbnail-overlay-resume-playback-renderer #progress";
export const SEARCH_SELECTOR = "ytd-masthead yt-searchbox, ytd-masthead ytd-searchbox";

export function joinSelectors(...selectors: string[]): string {
	return [...new Set(selectors)].join(", ");
}

const OPENERS = "([";
const CLOSERS = ")]";

export function splitTopLevelSelectors(list: string): string[] {
	const items: string[] = [];
	let depth = 0;
	let quote = "";
	let start = 0;
	for (let index = 0; index < list.length; index++) {
		const char = list[index];
		if (quote) {
			if (char === quote) quote = "";
		} else if (char === '"' || char === "'") {
			quote = char;
		} else if (OPENERS.includes(char)) {
			depth++;
		} else if (CLOSERS.includes(char)) {
			depth = Math.max(0, depth - 1);
		} else if (char === "," && depth === 0) {
			items.push(list.slice(start, index).trim());
			start = index + 1;
		}
	}
	items.push(list.slice(start).trim());
	return items.filter(Boolean);
}

export function scopeSelectors(prefix: string, list: string, suffix = ""): string {
	const scope = prefix ? `${prefix} ` : "";
	return splitTopLevelSelectors(list)
		.map((item) => `${scope}${item}${suffix}`)
		.join(", ");
}
export const primaryContainer = "ytd-watch-flexy #primary.ytd-watch-flexy";
export const primaryInnerContainer = "ytd-watch-flexy #primary-inner.ytd-watch-flexy";
export const secondaryContainer = "ytd-watch-flexy #secondary.ytd-watch-flexy";
export const secondaryInnerContainer = "ytd-watch-flexy #secondary-inner.ytd-watch-flexy";
