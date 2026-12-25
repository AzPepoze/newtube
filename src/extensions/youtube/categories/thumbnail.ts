import { type Category } from "@settings/types/styleshiftTypes";
import { settingsUi } from "@ui/settings/settingsApi";
import YoutubeThumbnailPreview from "@ui/components/youtube/views/YoutubeThumbnailPreview.svelte";
import {
	THUMBNAIL_LIVE_BADGE_SELECTOR,
	THUMBNAIL_PROGRESS_BAR_SELECTOR,
	THUMBNAIL_SELECTOR,
	THUMBNAIL_TIME_BADGE_CONTAINER_SELECTOR,
	THUMBNAIL_TIME_HOST_SELECTOR,
	THUMBNAIL_TIME_INNER_HOST_SELECTOR,
	THUMBNAIL_TIME_PILL_SELECTOR,
	THUMBNAIL_TIME_RENDERER_HOST_SELECTOR,
	THUMBNAIL_TIME_RENDERER_SELECTOR,
	THUMBNAIL_TIME_SELECTORS,
	THUMBNAIL_TIME_TEXT_SELECTOR,
	THUMBNAIL_TIME_WRAPPER_SELECTOR,
	THUMBNAIL_WATCHED_PROGRESS_SEGMENT_SELECTOR,
	THUMBNAIL_WATCHED_PROGRESS_SELECTORS,
	joinSelectors,
	scopeSelectors,
} from "./selectors";

const THUMBNAIL_TIME_HOVER_HOST_SELECTOR = scopeSelectors(
	"yt-thumbnail-view-model:hover",
	THUMBNAIL_TIME_HOST_SELECTOR,
);
const THUMBNAIL_TIME_WIDTH_HOST_SELECTOR = `${THUMBNAIL_TIME_RENDERER_SELECTOR}, ${THUMBNAIL_TIME_WRAPPER_SELECTOR}`;
const THUMBNAIL_TIME_HOST_RESET_CSS = `
	${THUMBNAIL_TIME_HOST_SELECTOR} {
		background-color: transparent !important;
		border: 0 !important;
		box-shadow: none !important;
	}
	${THUMBNAIL_TIME_RENDERER_HOST_SELECTOR} {
		padding: 0 !important;
	}
	${THUMBNAIL_TIME_INNER_HOST_SELECTOR} {
		width: 100% !important;
	}
`;

const THUMBNAIL_BOTTOM_ROW_CENTERED_CSS = `
	${THUMBNAIL_PROGRESS_BAR_SELECTOR} {
		position: absolute !important;
		left: 0 !important;
		right: 0 !important;
		bottom: 0 !important;
		width: auto !important;
		margin: 0 !important;
	}
	${THUMBNAIL_TIME_BADGE_CONTAINER_SELECTOR} {
		flex: 1 1 100% !important;
	}
`;

function timestampWidthCss(hostWidth: string, pillWidth: string): string {
	return `
		${THUMBNAIL_TIME_WIDTH_HOST_SELECTOR} {
			width: ${hostWidth} !important;
			max-width: none !important;
		}
		${THUMBNAIL_TIME_PILL_SELECTOR} {
			width: ${pillWidth} !important;
			max-width: none !important;
		}
	`;
}

const THUMBNAIL_TIME_FULL_WIDTH_CSS = `
	${scopeSelectors(":root", joinSelectors(THUMBNAIL_TIME_WIDTH_HOST_SELECTOR, THUMBNAIL_TIME_BADGE_CONTAINER_SELECTOR))} {
		left: 0 !important;
		right: 0 !important;
		bottom: var(--nt-timestamp-bottom-gap, 0px) !important;
		width: 100% !important;
		max-width: none !important;
		transform: none !important;
		margin: 0 !important;
		padding-left: 0 !important;
		padding-right: 0 !important;
	}
	:root ${THUMBNAIL_TIME_INNER_HOST_SELECTOR} {
		margin: 0 !important;
	}
	${THUMBNAIL_TIME_PILL_SELECTOR}, badge-shape${THUMBNAIL_LIVE_BADGE_SELECTOR} {
		display: flex !important;
		align-items: center !important;
		justify-content: center !important;
		gap: 4px !important;
		width: 100% !important;
		max-width: none !important;
		margin: 0 !important;
		text-align: center !important;
	}
	:is(${THUMBNAIL_TIME_PILL_SELECTOR}, badge-shape${THUMBNAIL_LIVE_BADGE_SELECTOR}) .ytBadgeShapeIcon {
		margin: 0 !important;
	}
	${THUMBNAIL_TIME_TEXT_SELECTOR} {
		width: auto !important;
		text-align: center !important;
	}
	${THUMBNAIL_BOTTOM_ROW_CENTERED_CSS}
`;

export const thumbnailCategory: Category = {
	category: { icon: "image_search", label: "Thumbnails" },
	selector: THUMBNAIL_SELECTOR,
	settings: [
		{
			type: "custom",
			id: "ThumbnailPreview",
			transparent: true,
			preview: true,
			hoverPreview: false,
			uiFunction: function (frame: HTMLElement) {
				const instance = settingsUi.mountComponent(YoutubeThumbnailPreview, { title: "Thumbnail Preview" }, frame);
				return () => settingsUi.unmount(instance);
			},
		},
		{
			type: "subText",
			text: "Time badge",
		},
		{
			type: "color",
			id: "TimestampTextColor",
			hoverPreview: { selectors: THUMBNAIL_TIME_SELECTORS },
			name: "Time color",
			description: "Sets the text color of the duration timestamp shown on video and playlist thumbnails.",
			value: "#ffffffff",
			varCss: "--nt-text-timestamp",
			constantCss: `
				${THUMBNAIL_TIME_PILL_SELECTOR},
				${THUMBNAIL_TIME_TEXT_SELECTOR} {
					color: var(--nt-text-timestamp, #ffffffff) !important;
				}
			`,
		},
		{
			type: "color",
			id: "ThumbnailTimeBackgroundColor",
			hoverPreview: { selectors: THUMBNAIL_TIME_SELECTORS },
			name: "Time background",
			description: "Sets the background color of the duration timestamp on video thumbnails.",
			value: "#00000080",
			varCss: "--nt-timestamp-bg",
			constantCss: `${THUMBNAIL_TIME_PILL_SELECTOR} { background-color: var(--nt-timestamp-bg, #00000080) !important; }`,
		},
		{
			type: "numberSlide",
			id: "ThumbnailTimeCornerRadius",
			hoverPreview: { selectors: THUMBNAIL_TIME_SELECTORS },
			name: "Time corner rounding",
			description: "Adjusts the corner roundness of the video duration timestamp on video and playlist thumbnails.",
			value: 10,
			min: 0,
			max: 30,
			step: 1,
			varCss: "--nt-timestamp-radius",
			constantCss: `${THUMBNAIL_TIME_PILL_SELECTOR} { border-radius: var(--nt-timestamp-radius, 10px) !important; }`,
		},
		{
			type: "numberSlide",
			id: "ThumbnailTimeHeight",
			hoverPreview: { selectors: THUMBNAIL_TIME_SELECTORS },
			name: "Time height",
			description: "Adjusts the height of the duration timestamp pill.",
			value: 20,
			min: 0,
			max: 100,
			step: 1,
			varCss: "--nt-timestamp-height",
			unit: "px",
			constantCss: `
				${THUMBNAIL_TIME_PILL_SELECTOR} {
					box-sizing: border-box !important;
					height: max(var(--nt-timestamp-height, 20px), 14px) !important;
					min-height: 0 !important;
					padding-top: 0 !important;
					padding-bottom: 0 !important;
					line-height: max(var(--nt-timestamp-height, 20px), 14px) !important;
				}
			`,
		},
		{
			type: "numberSlide",
			id: "ThumbnailTimeBottomGap",
			hoverPreview: { selectors: THUMBNAIL_TIME_SELECTORS },
			name: "Time bottom gap",
			description:
				"Sets the distance between the timestamp and the bottom edge of the thumbnail. Set it to 0 to sit flush at the bottom; the watched progress bar sits behind the timestamp.",
			value: 0,
			min: 0,
			max: 24,
			step: 1,
			varCss: "--nt-timestamp-bottom-gap",
			unit: "px",
			constantCss: `
				${THUMBNAIL_TIME_BADGE_CONTAINER_SELECTOR} {
					padding-bottom: var(--nt-timestamp-bottom-gap, 0px) !important;
				}
				${THUMBNAIL_TIME_RENDERER_SELECTOR} {
					bottom: var(--nt-timestamp-bottom-gap, 0px) !important;
				}
			`,
		},
		{
			type: "dropdown",
			id: "ThumbnailTimeWidth",
			hoverPreview: { selectors: THUMBNAIL_TIME_SELECTORS },
			name: "Time width",
			description:
				"Auto fits the pill to its text. Pick a percentage to stretch it across the available thumbnail width. Full spans the whole thumbnail width at the bottom.",
			value: "Auto",
			options: [
				{ label: "Auto", value: "Auto", enableCss: timestampWidthCss("auto", "auto") },
				{ label: "25%", value: "25", enableCss: timestampWidthCss("25%", "100%") },
				{ label: "50%", value: "50", enableCss: timestampWidthCss("50%", "100%") },
				{ label: "75%", value: "75", enableCss: timestampWidthCss("75%", "100%") },
				{ label: "Full", value: "100", enableCss: THUMBNAIL_TIME_FULL_WIDTH_CSS },
			],
			constantCss: `
				${THUMBNAIL_TIME_BADGE_CONTAINER_SELECTOR} {
					display: flex !important;
					align-items: flex-end !important;
					justify-content: flex-end !important;
					box-sizing: border-box !important;
					width: 100% !important;
				}
				${THUMBNAIL_TIME_HOST_RESET_CSS}
			`,
		},
		{
			type: "checkbox",
			id: "ThumbnailTimeBorderEnabled",
			hoverPreview: { selectors: THUMBNAIL_TIME_SELECTORS },
			name: "Time outline",
			description: "Applies borders or shadows to the thumbnail time indicator based on your global settings.",
			value: true,
			enableCss: `
				${THUMBNAIL_TIME_PILL_SELECTOR} {
					box-shadow: var(--nt-global-shadow) !important;
					border: var(--nt-global-outline) !important;
				}
			`,
		},
		{
			type: "checkbox",
			id: "ThumbnailTimeCenterEnabled",
			hoverPreview: { selectors: THUMBNAIL_TIME_SELECTORS },
			name: "Center the time",
			description:
				"Centers the duration timestamp and bottom panel on thumbnails instead of keeping them in the corner.",
			value: true,
			enableCss: `
				${THUMBNAIL_TIME_BADGE_CONTAINER_SELECTOR},
				${THUMBNAIL_TIME_WRAPPER_SELECTOR} {
					justify-content: center !important;
				}

				${THUMBNAIL_TIME_RENDERER_SELECTOR},
				${THUMBNAIL_TIME_PILL_SELECTOR} {
					justify-content: center !important;
					text-align: center !important;
				}

				${THUMBNAIL_TIME_INNER_HOST_SELECTOR} {
					display: flex !important;
					justify-content: center !important;
					margin-left: 0 !important;
				}

				${THUMBNAIL_TIME_RENDERER_SELECTOR} {
					left: 50% !important;
					transform: translateX(-50%) !important;
				}

				${THUMBNAIL_BOTTOM_ROW_CENTERED_CSS}
			`,
		},
		{
			type: "checkbox",
			id: "ThumbnailTimeHideOnHover",
			hoverPreview: { selectors: THUMBNAIL_TIME_SELECTORS },
			name: "Hide time on hover",
			description:
				"Automatically fades out the duration timestamp when you hover over a thumbnail, keeping the image clear.",
			value: true,
			enableCss: `
				${THUMBNAIL_TIME_HOST_SELECTOR} {
					transition: opacity .2s ease-out;
				}

				${THUMBNAIL_TIME_HOVER_HOST_SELECTOR} {
					opacity: 0 !important;
				}

				ytd-thumbnail:hover ${THUMBNAIL_TIME_RENDERER_SELECTOR} {
					opacity: 0 !important;
				}
			`,
		},
		{
			type: "subText",
			text: "Watched progress",
		},
		{
			type: "checkbox",
			id: "ThumbnailProgressUseThemeColor",
			hoverPreview: { selectors: THUMBNAIL_WATCHED_PROGRESS_SELECTORS },
			name: "Use theme color",
			description: "Uses your Primary Accent color for the watched progress bar, replacing the custom Progress Color.",
			value: true,
			enableCss: `
				:root {
					--nt-thumbnail-progress-color: var(--nt-theme-color) !important;
				}
			`,
		},
		{
			type: "color",
			id: "ThumbnailProgressColor",
			hoverPreview: { selectors: THUMBNAIL_WATCHED_PROGRESS_SELECTORS },
			name: "Progress color",
			description: "Sets the watched progress bar color. Ignored while Use Theme Color is on.",
			value: "#ff0033ff",
			varCss: "--nt-thumbnail-progress-color",
			constantCss: `
				${THUMBNAIL_WATCHED_PROGRESS_SEGMENT_SELECTOR} {
					background-color: var(--nt-thumbnail-progress-color, #ff0033ff) !important;
					background-image: none !important;
				}
			`,
		},
		{
			type: "subText",
			text: "Live badge",
		},
		{
			type: "color",
			id: "ThumbnailLiveBadgeBackgroundColor",
			hoverPreview: { selectors: [THUMBNAIL_LIVE_BADGE_SELECTOR] },
			name: "Live badge background",
			description: "Sets the background color of the LIVE badge shown on video thumbnails.",
			value: "#ff0033ff",
			varCss: "--nt-thumbnail-live-badge-bg",
			constantCss: `${THUMBNAIL_LIVE_BADGE_SELECTOR} { background-color: var(--nt-thumbnail-live-badge-bg, #ff0033ff) !important; }`,
		},
		{
			type: "color",
			id: "ThumbnailLiveBadgeTextColor",
			hoverPreview: { selectors: [THUMBNAIL_LIVE_BADGE_SELECTOR] },
			name: "Live badge text",
			description: "Sets the text color of the LIVE badge shown on video thumbnails.",
			value: "#ffffffff",
			varCss: "--nt-thumbnail-live-badge-text",
			constantCss: `${THUMBNAIL_LIVE_BADGE_SELECTOR} { color: var(--nt-thumbnail-live-badge-text, #ffffffff) !important; }`,
		},
		{
			type: "subText",
			text: "Hover",
		},
		{
			type: "checkbox",
			id: "ThumbnailHoverOverlayEnabled",
			hoverPreview: { selectors: ["ytd-thumbnail", "ytd-playlist-thumbnail", "yt-thumbnail-view-model"] },
			name: "Hover glow",
			description: "Adds a glowing border or shadow when you hover over a video or playlist thumbnail.",
			value: true,
			enableCss: `
                ytd-thumbnail:hover,
                ytd-playlist-thumbnail:hover,
                yt-thumbnail-view-model:hover {
                    outline: var(--nt-hover-border-width, 1px) solid var(--nt-hover-color) !important;
                    box-shadow: 0 0 15px var(--nt-hover-color) !important;
                }
                ytd-thumbnail:active,
                ytd-playlist-thumbnail:active,
                yt-thumbnail-view-model:active {
                    outline-color: var(--nt-click-color) !important;
                }
            `,
		},
		{
			type: "color",
			id: "ThumbnailHoverBorderColor",
			hoverPreview: { selectors: ["ytd-thumbnail", "ytd-playlist-thumbnail", "yt-thumbnail-view-model"] },
			name: "Hover glow color",
			description: "Sets the color of the glow and outline when a thumbnail is hovered.",
			value: "#659affff",
			varCss: "--nt-hover-color",
		},
		{
			type: "color",
			id: "ThumbnailClickBorderColor",
			hoverPreview: { selectors: ["ytd-thumbnail", "ytd-playlist-thumbnail", "yt-thumbnail-view-model"] },
			name: "Click glow color",
			description: "Sets the color of the border at the moment you click a thumbnail.",
			value: "#ffffffff",
			varCss: "--nt-click-color",
		},
		{
			type: "numberSlide",
			id: "ThumbnailHoverBorderWidth",
			hoverPreview: { selectors: ["ytd-thumbnail", "ytd-playlist-thumbnail", "yt-thumbnail-view-model"] },
			name: "Glow width",
			description: "Adjusts the thickness of the hover glow border.",
			value: 1,
			min: 0,
			max: 10,
			step: 1,
			varCss: "--nt-hover-border-width",
		},
		{
			type: "numberSlide",
			id: "ThumbnailHoverZoomScale",
			hoverPreview: { selectors: ["ytd-thumbnail", "ytd-playlist-thumbnail", "yt-thumbnail-view-model"] },
			name: "Hover zoom",
			description: "How much thumbnails grow on hover. 1 means no zoom.",
			value: 1,
			min: 1,
			max: 1.5,
			step: 0.005,
			varCss: "--nt-zoom-scale",
			constantCss: `
				ytd-thumbnail:not(.ytd-playlist-panel-video-renderer):hover,
				ytd-playlist-thumbnail:hover,
				yt-thumbnail-view-model:hover {
					transform: scale(var(--nt-zoom-scale, 1)) !important;
					z-index: 400;
				}
			`,
		},
		{
			type: "checkbox",
			id: "ThumbnailLoadAnimationEnabled",
			hoverPreview: { selectors: ["yt-lockup-view-model", "ytd-video-renderer"] },
			name: "Fade in on load",
			description: "Adds a smooth fade and lift effect when video thumbnails first appear on the page.",
			value: true,
			enableCss: `
				@keyframes thumbnailXLoadAnimation {
					from {
						opacity: 0;
						transform: translateY(20px);
					}
					to {
						opacity: 1;
						transform: translateY(0);
					}
				}

				yt-lockup-view-model,
				ytd-video-renderer {
					opacity: 0;
				}

                yt-lockup-view-model:has(.ytCoreImageLoaded),
				ytd-video-renderer:has(.ytCoreImageLoaded) {
                    animation: thumbnailXLoadAnimation 0.5s forwards;
				}
            `,
		},
	],
};
