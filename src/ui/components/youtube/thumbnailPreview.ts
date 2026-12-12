import { toCssColor } from "./previewColors";

export type ThumbnailPreviewGlobalStyle = "Out" | "Sha" | "None";

export type ThumbnailPreviewSettings = {
	ThumbnailTimeCornerRadius?: number;
	ThumbnailTimeBackgroundColor?: string;
	ThumbnailTimeHeight?: number;
	ThumbnailTimeBottomGap?: number;
	ThumbnailTimeBorderEnabled?: boolean;
	ThumbnailTimeHideOnHover?: boolean;
	ThumbnailTimeCenterEnabled?: boolean;
	ThumbnailTimeWidth?: string;
	TimestampTextColor?: string;
	ThumbnailProgressColor?: string;
	ThumbnailProgressUseThemeColor?: boolean;
	ThumbnailLiveBadgeBackgroundColor?: string;
	ThumbnailLiveBadgeTextColor?: string;
	ThumbnailHoverOverlayEnabled?: boolean;
	ThumbnailHoverBorderColor?: string;
	ThumbnailClickBorderColor?: string;
	ThumbnailHoverBorderWidth?: number;
	EnableBorderRadius?: boolean;
	GlobalCornerRadius?: number;
	MainThemeColor?: string;
	GlobalStyleType?: ThumbnailPreviewGlobalStyle;
	GlobalBorderColor?: string;
	ThemeShadowColor?: string;
	GlobalBorderSize?: number;
};

/** A real YouTube thumbnail used as the sample in the settings preview. */
export const DEFAULT_THUMBNAIL_PREVIEW_IMAGE = "https://i.ytimg.com/vi/jNQXAC9IVRw/hqdefault.jpg";

export const THUMBNAIL_PREVIEW_SETTING_IDS = [
	"ThumbnailTimeCornerRadius",
	"ThumbnailTimeBackgroundColor",
	"ThumbnailTimeHeight",
	"ThumbnailTimeBottomGap",
	"ThumbnailTimeBorderEnabled",
	"ThumbnailTimeHideOnHover",
	"ThumbnailTimeCenterEnabled",
	"ThumbnailTimeWidth",
	"TimestampTextColor",
	"ThumbnailProgressColor",
	"ThumbnailProgressUseThemeColor",
	"ThumbnailLiveBadgeBackgroundColor",
	"ThumbnailLiveBadgeTextColor",
	"ThumbnailHoverOverlayEnabled",
	"ThumbnailHoverBorderColor",
	"ThumbnailClickBorderColor",
	"ThumbnailHoverBorderWidth",
	"EnableBorderRadius",
	"GlobalCornerRadius",
	"MainThemeColor",
	"GlobalStyleType",
	"GlobalBorderColor",
	"ThemeShadowColor",
	"GlobalBorderSize",
] as const;

export const DEFAULT_THUMBNAIL_PREVIEW_SETTINGS: Required<ThumbnailPreviewSettings> = {
	ThumbnailTimeCornerRadius: 10,
	ThumbnailTimeBackgroundColor: "#00000080",
	ThumbnailTimeHeight: 20,
	ThumbnailTimeBottomGap: 0,
	ThumbnailTimeBorderEnabled: true,
	ThumbnailTimeHideOnHover: true,
	ThumbnailTimeCenterEnabled: true,
	ThumbnailTimeWidth: "Auto",
	TimestampTextColor: "#ffffffff",
	ThumbnailProgressColor: "#ff0033ff",
	ThumbnailProgressUseThemeColor: true,
	ThumbnailLiveBadgeBackgroundColor: "#ff0033ff",
	ThumbnailLiveBadgeTextColor: "#ffffffff",
	ThumbnailHoverOverlayEnabled: true,
	ThumbnailHoverBorderColor: "#659affff",
	ThumbnailClickBorderColor: "#ffffffff",
	ThumbnailHoverBorderWidth: 1,
	EnableBorderRadius: true,
	GlobalCornerRadius: 10,
	MainThemeColor: "#ff0000ff",
	GlobalStyleType: "Sha",
	GlobalBorderColor: "#099DFF80",
	ThemeShadowColor: "#659aff80",
	GlobalBorderSize: 8,
};

export interface ResolvedThumbnailPreview {
	thumbnailRadius: number;
	timestamp: {
		height: number;
		radius: number;
		background: string;
		color: string;
		bottomGap: number;
		width: string;
		center: boolean;
		hideOnHover: boolean;
		border: string;
		shadow: string;
	};
	liveBadge: {
		background: string;
		color: string;
	};
	hover: {
		enabled: boolean;
		borderColor: string;
		borderWidth: number;
		clickColor: string;
	};
	progress: {
		useThemeColor: boolean;
		background: string;
	};
}

function readSetting<K extends keyof ThumbnailPreviewSettings>(
	settings: ThumbnailPreviewSettings | null | undefined,
	key: K,
): NonNullable<ThumbnailPreviewSettings[K]> {
	return (settings?.[key] ?? DEFAULT_THUMBNAIL_PREVIEW_SETTINGS[key]) as NonNullable<ThumbnailPreviewSettings[K]>;
}

/**
 * Resolves the stored thumbnail settings into concrete CSS values for the preview.
 * It deliberately mirrors the selectors and geometry used on the live YouTube page.
 */
export function resolveThumbnailPreview(settings?: ThumbnailPreviewSettings | null): ResolvedThumbnailPreview {
	const mainThemeColor = readSetting(settings, "MainThemeColor");
	const progressUseThemeColor = readSetting(settings, "ThumbnailProgressUseThemeColor");
	const timeWidth = readSetting(settings, "ThumbnailTimeWidth");
	const borderSize = readSetting(settings, "GlobalBorderSize");
	const borderColor = toCssColor(readSetting(settings, "GlobalBorderColor"));
	const shadowColor = toCssColor(readSetting(settings, "ThemeShadowColor") ?? borderColor);
	const borderEnabled = readSetting(settings, "ThumbnailTimeBorderEnabled");
	const globalStyle = readSetting(settings, "GlobalStyleType");

	return {
		thumbnailRadius: readSetting(settings, "EnableBorderRadius") ? readSetting(settings, "GlobalCornerRadius") : 12,
		timestamp: {
			height: readSetting(settings, "ThumbnailTimeHeight"),
			radius: readSetting(settings, "ThumbnailTimeCornerRadius"),
			background: toCssColor(readSetting(settings, "ThumbnailTimeBackgroundColor")),
			color: toCssColor(readSetting(settings, "TimestampTextColor")),
			bottomGap: readSetting(settings, "ThumbnailTimeBottomGap"),
			width: timeWidth === "Auto" ? "auto" : `${timeWidth}%`,
			center: readSetting(settings, "ThumbnailTimeCenterEnabled"),
			hideOnHover: readSetting(settings, "ThumbnailTimeHideOnHover"),
			border: borderEnabled && globalStyle === "Out" ? `${borderSize}px solid ${borderColor}` : "none",
			shadow: borderEnabled && globalStyle === "Sha" ? `0 0 ${borderSize}px ${shadowColor}` : "none",
		},
		liveBadge: {
			background: toCssColor(readSetting(settings, "ThumbnailLiveBadgeBackgroundColor")),
			color: toCssColor(readSetting(settings, "ThumbnailLiveBadgeTextColor")),
		},
		hover: {
			enabled: readSetting(settings, "ThumbnailHoverOverlayEnabled"),
			borderColor: toCssColor(readSetting(settings, "ThumbnailHoverBorderColor")),
			borderWidth: readSetting(settings, "ThumbnailHoverBorderWidth"),
			clickColor: toCssColor(readSetting(settings, "ThumbnailClickBorderColor")),
		},
		progress: {
			useThemeColor: progressUseThemeColor,
			background: progressUseThemeColor
				? toCssColor(mainThemeColor)
				: toCssColor(readSetting(settings, "ThumbnailProgressColor")),
		},
	};
}

export type ThumbnailPreviewCard = {
	id: string;
	label: string;
	badge: string;
	markup: string;
	stacked: boolean;
};

const DEFAULT_BADGE_CLASS =
	"ytBadgeShapeHost ytBadgeShapeThumbnailDefault ytBadgeShapeThumbnailBadge ytBadgeShapeModern ytBadgeShapeTypography";
const LIVE_BADGE_CLASS =
	"ytBadgeShapeHost ytBadgeShapeThumbnailLive ytBadgeShapeThumbnailBadge ytBadgeShapeModern ytBadgeShapeTypography";
const PROGRESS_BAR_MARKUP = `<yt-thumbnail-overlay-progress-bar-view-model class="ytThumbnailOverlayProgressBarHost ytThumbnailOverlayProgressBarHostMedium"><div class="ytThumbnailOverlayProgressBarHostProgressBar"><div class="ytThumbnailOverlayProgressBarHostProgressBarLeftSegment ytThumbnailOverlayProgressBarHostProgressBarSegment ytThumbnailOverlayProgressBarHostProgressBarInactiveSegment" style="width: 0%;"></div><div class="ytThumbnailOverlayProgressBarHostProgressBarContainer" style="width: 38%;"><div class="ytThumbnailOverlayProgressBarHostProgressBarSegment ytThumbnailOverlayProgressBarHostWatchedProgressBarSegment ytThumbnailOverlayProgressBarHostProgressBarActiveSegment"></div></div><div class="ytThumbnailOverlayProgressBarHostProgressBarRightSegment ytThumbnailOverlayProgressBarHostProgressBarSegment ytThumbnailOverlayProgressBarHostProgressBarInactiveSegment"></div></div></yt-thumbnail-overlay-progress-bar-view-model>`;

/** Bottom badge (duration or LIVE) with the watched progress bar, as YouTube renders video thumbnails. */
function bottomBadgeMarkup(badgeClass: string, label: string): string {
	return `<yt-thumbnail-bottom-overlay-view-model class="ytThumbnailBottomOverlayViewModelHost"><div class="ytThumbnailBottomOverlayViewModelBadgeContainer ytThumbnailBottomOverlayViewModelBadgeContainerLarge"><yt-thumbnail-badge-view-model class="ytThumbnailBadgeViewModelHost ytThumbnailBottomOverlayViewModelBadge"><badge-shape class="${badgeClass}"><div class="ytBadgeShapeText">${label}</div></badge-shape></yt-thumbnail-badge-view-model></div></yt-thumbnail-bottom-overlay-view-model>${PROGRESS_BAR_MARKUP}`;
}

/** Captured from a YouTube mix search result (overlay only). */
const MUSIC_OVERLAY_MARKUP = `<yt-thumbnail-overlay-badge-view-model class="ytThumbnailOverlayBadgeViewModelHost ytThumbnailOverlayBadgeViewModelBottomEnd ytThumbnailOverlayBadgeViewModelLarge"><yt-thumbnail-badge-view-model class="ytThumbnailBadgeViewModelHost ytThumbnailOverlayBadgeViewModelBadge"><badge-shape class="ytBadgeShapeHost ytBadgeShapeThumbnailDefault ytBadgeShapeThumbnailBadge ytBadgeShapeModern ytBadgeShapeTypography" style="background-color: rgba(51, 51, 51, 0.8);"><div class="ytBadgeShapeIcon"><span class="yt-icon-shape ytSpecIconShapeHost"><div style="width: 24px; height: 24px; display: block; fill: currentcolor;"><svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" focusable="false" aria-hidden="true" style="pointer-events: none; display: inherit; width: 100%; height: 100%;"><path d="M3 3.657v16.689a1 1 0 001.466.883L8 19.369V4.632l-3.534-1.86A1 1 0 003 3.657ZM14 7.79l-4-2.105v12.631l4-2.106V7.79ZM22 12l-6-3.157v6.315L22 12Z"></path></svg></div></span></div><div class="ytBadgeShapeText">Mix</div></badge-shape></yt-thumbnail-badge-view-model></yt-thumbnail-overlay-badge-view-model>`;

/** Captured from a YouTube playlist search result (overlay only). */
const PLAYLIST_OVERLAY_MARKUP = `<yt-thumbnail-overlay-badge-view-model class="ytThumbnailOverlayBadgeViewModelHost ytThumbnailOverlayBadgeViewModelBottomEnd ytThumbnailOverlayBadgeViewModelLarge"><yt-thumbnail-badge-view-model class="ytThumbnailBadgeViewModelHost ytThumbnailOverlayBadgeViewModelBadge"><badge-shape class="ytBadgeShapeHost ytBadgeShapeThumbnailDefault ytBadgeShapeThumbnailBadge ytBadgeShapeModern ytBadgeShapeTypography" style="background-color: rgba(51, 30, 14, 0.8);"><div class="ytBadgeShapeIcon"><span class="yt-icon-shape ytSpecIconShapeHost"><div style="width: 12px; height: 12px; display: block; fill: currentcolor;"><svg xmlns="http://www.w3.org/2000/svg" height="12" viewBox="0 0 12 12" width="12" focusable="false" aria-hidden="true" style="pointer-events: none; display: inherit; width: 100%; height: 100%;"><path d="M8 7.697a.25.25 0 01.38-.213l2.87 1.766-2.87 1.766a.25.25 0 01-.38-.213V7.697ZM7 9.5H2a.5.5 0 010-1h5v1Zm3-4a.5.5 0 010 1H2a.5.5 0 010-1h8Zm0-3a.5.5 0 010 1H2a.5.5 0 010-1h8Z"></path></svg></div></span></div><div class="ytBadgeShapeText">54 videos</div></badge-shape></yt-thumbnail-badge-view-model></yt-thumbnail-overlay-badge-view-model>`;

/** Preview cards in display order. Add a new thumbnail type by adding one entry here. */
export const THUMBNAIL_PREVIEW_CARDS: readonly ThumbnailPreviewCard[] = [
	{
		id: "video",
		label: "Video",
		badge: "1:24",
		markup: bottomBadgeMarkup(DEFAULT_BADGE_CLASS, "1:24"),
		stacked: false,
	},
	{ id: "live", label: "Live", badge: "LIVE", markup: bottomBadgeMarkup(LIVE_BADGE_CLASS, "LIVE"), stacked: false },
	{ id: "music", label: "Music", badge: "Mix", markup: MUSIC_OVERLAY_MARKUP, stacked: true },
	{ id: "playlist", label: "Playlist", badge: "54 videos", markup: PLAYLIST_OVERLAY_MARKUP, stacked: true },
];
