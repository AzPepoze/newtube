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
