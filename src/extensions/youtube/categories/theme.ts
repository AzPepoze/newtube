import { type Category } from "@settings/types/styleshiftTypes";
import { disableThemeByVideo, enableThemeByVideo } from "../features/theme";
import {
	COLOR_THEME_SELECTOR,
	THUMBNAIL_SELECTOR,
	SIDEBAR_SELECTOR,
	FONT_SELECTOR,
	SCROLLBAR_SELECTOR,
	joinSelectors,
} from "./selectors";
import { settingsUi } from "@ui/settings/settingsApi";
import FontManager from "../features/fonts/views/FontManager.svelte";

export const themeCategory: Category = {
	category: { icon: "palette", label: "Theme" },
	selector: joinSelectors(
		COLOR_THEME_SELECTOR,
		THUMBNAIL_SELECTOR,
		SIDEBAR_SELECTOR,
		FONT_SELECTOR,
		SCROLLBAR_SELECTOR,
	),
	settings: [
		{
			type: "subText",
			text: "YouTube",
		},
		{
			type: "checkbox",
			id: "EnableYouTubeDarkMode",
			name: "YouTube dark mode",
			description: "Keeps YouTube in its dark theme while StyleShift is enabled.",
			value: true,
		},
		{
			type: "subText",
			text: "Colors",
		},
		{
			type: "checkbox",
			id: "EnableThemeByVideo",
			name: "Color from video",
			description:
				"Automatically extracts the most prominent colors from the current video's thumbnail and applies them to your entire theme in real-time.",
			value: false,
			enableFunction: enableThemeByVideo,
			disableFunction: disableThemeByVideo,
		},
		{
			type: "checkbox",
			id: "EnableSolidThemeByVideo",
			name: "Solid video color background",
			description: "When using Dynamic Video Theme, this makes the background tint solid instead of semi-transparent.",
			value: false,
			hideWhenUnmet: true,
			require: { EnableThemeByVideo: true },
		},
		{
			type: "checkbox",
			id: "EnableStyleSync",
			name: "Match YouTube styles",
			description:
				"Forces YouTube's internal design system to use your custom colors. This ensures consistency in menus, buttons, and badges.",
			value: true,
			enableCss: `
                html,
                ytd-app,
                [watch-color-update] {
                    --ytd-chip-cloud-background: rgba(0,0,0,.3) !important;
                    --yt-spec-brand-background-primary: var(--nt-topbar-bg) !important;
                    --yt-spec-brand-background-solid: var(--nt-bg-main) !important;
                    --yt-spec-general-background-a: var(--nt-bg-main) !important;
                    --yt-spec-call-to-action: var(--nt-theme-color) !important;
                    --yt-spec-suggested-action: var(--nt-theme-accent) !important;
                    --yt-spec-badge-chip-background: var(--nt-theme-accent) !important;
                    --yt-spec-text-primary: var(--nt-text-primary) !important;
                    --yt-spec-text-secondary: var(--nt-text-secondary) !important;
                    --yt-spec-brand-button-background: var(--nt-theme-color) !important;
                    --yt-spec-static-brand-red: var(--nt-theme-color) !important;
                    --yt-spec-brand-icon-inactive: var(--nt-theme-color) !important;
                    --yt-spec-10-percelayer: var(--nt-theme-transparent) !important;
                    --yt-spec-general-background-b: transparent !important;
                    --yt-spec-wordmark-text: var(--nt-text-primary) !important;
                    --yt-spec-button-chip-background-hover: var(--nt-search-bg-hover) !important;
                    --yt-spec-text-primary-inverse: var(--nt-topbar-bg) !important;
                    --yt-spec-static-brand-white: var(--nt-text-primary) !important;
                    --yt-spec-base-background: var(--nt-topbar-bg) !important;
                    --yt-spec-raised-background: var(--nt-topbar-bg) !important;
                    --yt-spec-menu-background: var(--nt-topbar-bg) !important;
                    --yt-spec-static-overlay-text-primary: var(--nt-text-primary) !important;
                    --ytd-author-comment-badge-background-color: var(--nt-theme-transparent) !important;
                    --yt-spec-10-percent-layer: var(--nt-theme-transparent) !important;
                    --yt-spec-static-brand-black: var(--nt-text-primary) !important;
                    --yt-spec-additive-background: var(--nt-theme-transparent) !important;
                    --yt-spec-static-overlay-background-brand: var(--nt-theme-accent) !important;
                    --yt-spec-inverted-background: var(--nt-topbar-bg) !important;
                    --yt-spec-themed-blue: var(--nt-theme-color) !important;
                    --yt-live-chat-vem-background-color: var(--nt-topbar-bg) !important;
                    --ytmusic-background: transparent !important;
                    --yt-spec-themed-green: var(--nt-theme-color) !important;
					--yt-spec-outline: var(--nt-theme-transparent) !important;
					--yt-endpoint-hover-color: var(--nt-theme-color) !important;
                }
            `,
		},
		{
			type: "color",
			id: "MainThemeColor",
			name: "Main color",
			description: "The main color used for highlights, active buttons, and primary UI accents.",
			value: "#659affff",
			varCss: "--nt-theme-color",
		},
		{
			type: "color",
			id: "TransparentThemeColor",
			name: "Surface color",
			description: "A semi-transparent version of the theme color used for hover states and subtle backgrounds.",
			value: "#659aff33",
			varCss: "--nt-theme-transparent",
		},
		{
			type: "color",
			id: "ThemeAccentColor",
			name: "Detail color",
			description: "A secondary accent color used for smaller details like borders and inactive badges.",
			value: "#659aff66",
			varCss: "--nt-theme-accent",
		},
		{
			type: "subText",
			text: "Text",
		},
		{
			type: "color",
			id: "PrimaryTextColor",
			name: "Main text",
			description: "Sets the color for all main text, including video titles.",
			value: "#ffffffff",
			varCss: "--nt-text-primary",
			constantCss: `
                ytd-watch-flexy,
                #video-title,
                ytd-watch-metadata #title h1 yt-formatted-string,
                .ytLockupMetadataViewModelTitle,
                .shortsLockupViewModelHostOutsideMetadataTitle,
                .shortsLockupViewModelHostOutsideMetadataEndpoint,
                .ytAttributedStringLinkInheritColor,
                .ytSpecButtonShapeNextMono.ytSpecButtonShapeNextTonal,
                .ytSpecButtonShapeNextMono.ytSpecButtonShapeNextOutline,
                .ytSpecButtonShapeNextMono.ytSpecButtonShapeNextText,
                ytd-comments-header-renderer .count-text,
                ytd-playlist-panel-renderer .title,
                ytd-video-description-infocards-section-renderer #title,
                .ytd-video-primary-info-renderer,
                .ytd-video-secondary-info-renderer,
                ytd-watch-metadata {
                    color: var(--nt-text-primary) !important;
                }
            `,
		},
		{
			type: "color",
			id: "SecondaryTextColor",
			name: "Secondary text",
			description: "Sets the color for metadata, video descriptions, and comments.",
			value: "#c4c4c4ff",
			varCss: "--nt-text-secondary",
			constantCss: `
                #metadata-line,
                #metadata-line span,
                .ytd-video-meta-block,
                yt-content-metadata-view-model,
                .ytContentMetadataViewModelMetadataRow,
                .ytp-menuitem-content,
                #description-text,
                .ytd-comment-renderer,
                ytd-comment-view-model,
                .yt-formatted-string[is-empty] {
                    color: var(--nt-text-secondary) !important;
                }
            `,
		},
		{
			type: "color",
			id: "LinkTextColor",
			name: "Links",
			description: "The color applied to all clickable hyperlinks within YouTube.",
			value: "#5797ffff",
			varCss: "--nt-text-link",
			constantCss: `
                .yt-core-attributed-string__link,
                a.ytAttributedStringLinkInheritColor {
                    color: var(--nt-text-link) !important;
                }
            `,
		},
		{
			type: "color",
			id: "ChannelNameColor",
			name: "Channel names",
			description: "Specifically sets the color for channel names in the video owner section.",
			value: "#ffffffff",
			varCss: "--nt-text-channel",
			constantCss: `
                #channel-name .ytd-video-owner-renderer {
                    color: var(--nt-text-channel) !important;
                }
            `,
		},
		{
			type: "subText",
			text: "Hover and click",
		},
		{
			type: "color",
			id: "GlobalHoverBackgroundColor",
			name: "Hover background",
			description:
				"Sets the background color for most clickable elements when you hover over them, such as menu items and buttons.",
			value: "#659aff80",
			varCss: "--nt-hover-bg",
			constantCss: `
                .ytp-menuitem:hover,
				#endpoint.yt-simple-endpoint.ytd-guide-entry-renderer:hover
				{
                    background-color: var(--nt-hover-bg) !important;
                }
            `,
		},
		{
			type: "color",
			id: "PlaylistHoverBackgroundColor",
			name: "Playlist hover background",
			description: "Specific background color for video items within a playlist when hovered.",
			value: "#659aff80",
			varCss: "--nt-playlist-hover-bg",
			constantCss: `
                ytd-playlist-panel-video-renderer:hover {
                    background-color: var(--nt-playlist-hover-bg) !important;
                }
            `,
		},
		{
			type: "color",
			id: "GlobalHoverBorderColor",
			name: "Hover outline",
			description: "The color applied to outlines or shadows when you hover over an interactive element.",
			value: "#099DFFFF",
			varCss: "--nt-hover-color",
		},
		{
			type: "color",
			id: "GlobalClickBorderColor",
			name: "Click outline",
			description: "The temporary color flash for borders or shadows when you click on an element.",
			value: "#ffea00ff",
			varCss: "--nt-click-color",
		},
		{
			type: "subText",
			text: "Outlines and shadows",
		},
		{
			type: "dropdown",
			id: "GlobalStyleType",
			name: "Style",
			description:
				"Select the primary visual enhancement for YouTube elements. 'Outline' adds a solid border, 'Shadow' creates a glowing depth effect, and 'None' keeps it flat.",
			value: "Sha",
			options: [
				{
					label: "Outline",
					value: "Out",
					enableCss: `
                        :root {
                            --nt-global-outline: var(--nt-border-width, 1px) solid var(--nt-border-color, #099DFF80);
                            --nt-global-shadow: none;
                        }
                    `,
				},
				{
					label: "Shadow",
					value: "Sha",
					enableCss: `
                        :root {
                            --nt-global-outline: none;
                            --nt-global-shadow: 0 0 var(--nt-border-width, 8px) var(--nt-theme-shadow, var(--nt-border-color, #099DFF80));
                        }
                    `,
				},
				{
					label: "None",
					value: "None",
					enableCss: `
                        :root {
                            --nt-global-outline: none;
                            --nt-global-shadow: none;
                        }
                    `,
				},
			],
		},
		{
			type: "color",
			id: "GlobalBorderColor",
			name: "Outline color",
			description:
				"Sets the color of the global outlines. It is also used as a fallback for the shadow glow when no Shadow Color is set.",
			value: "#099DFF80",
			varCss: "--nt-border-color",
		},
		{
			type: "color",
			id: "ThemeShadowColor",
			name: "Shadow color",
			description: "Sets the color of the glow in Shadow mode. Only visible while 'Style Mode' is set to 'Shadow'.",
			value: "#659aff80",
			varCss: "--nt-theme-shadow",
			require: { GlobalStyleType: ["Sha"] },
		},
		{
			type: "numberSlide",
			id: "GlobalBorderSize",
			name: "Outline width",
			description: "Adjusts the thickness of borders or the spread distance of shadows.",
			value: 8,
			min: 1,
			max: 50,
			step: 1,
			varCss: "--nt-border-width",
		},
		{
			type: "numberSlide",
			id: "GlobalCornerRadius",
			name: "Corner rounding",
			description:
				"Controls the global roundness of thumbnails, buttons, and panels. Higher values create a more organic, bubbly look.",
			value: 10,
			min: 0,
			max: 100,
			step: 1,
			unit: "px",
			varCss: "--nt-border-radius",
		},
		{
			type: "subText",
			text: "Glass blur",
		},
		{
			type: "numberSlide",
			id: "GlobalBlurAmount",
			name: "Blur strength",
			description:
				"Adjusts the overall strength of the blur effect applied to various YouTube interface elements. Higher values create a more pronounced frosted-glass look.",
			value: 5,
			min: 0,
			max: 50,
			step: 1,
			varCss: "--nt-general-blur-amount",
		},
		{
			type: "dropdown",
			id: "BlurTargetSelection",
			name: "Blur applies to",
			description: "Choose which parts of the YouTube interface should have the blur effect applied to them.",
			value: "none",
			options: [
				{
					label: "Everything",
					value: "all",
					enableCss: `
                        #background.ytd-masthead,
                        ytd-multi-page-menu-renderer,
                        .ytp-popup,
                        .ytp-tooltip,
                        #guide-content,
                        ytd-mini-guide-renderer,
                        .sbddB,
                        .ytp-settings-menu,
                        #chips-wrapper
                        {
                            backdrop-filter: blur(var(--nt-general-blur-amount)) !important;
                        }
                    `,
				},
				{
					label: "Main Interfaces",
					value: "main",
					enableCss: `
                        #background.ytd-masthead,
                        #guide-content
                        {
                            backdrop-filter: blur(var(--nt-general-blur-amount)) !important;
                        }
                    `,
				},
				{
					label: "None",
					value: "none",
					enableCss: "",
				},
			],
		},
		{
			type: "subText",
			text: "Fonts",
		},
		{
			type: "custom",
			id: "FontManager",
			transparent: true,
			uiFunction: function (frame: HTMLElement) {
				settingsUi.renderComponent(FontManager, { setting: this }, frame);
			},
			constantCss: (value) => {
				if (!Array.isArray(value)) return "";
				const enabledFonts = value.filter(
					(f): f is { enabled: boolean; fontName: string; importUrl?: string } =>
						!!f && typeof f === "object" && !Array.isArray(f) && f.enabled === true && typeof f.fontName === "string",
				);
				if (enabledFonts.length === 0) return "";

				const uniqueUrls = [
					...new Set(
						enabledFonts
							.map((f) => f.importUrl)
							.filter((url): url is string => typeof url === "string" && url.trim().length > 0),
					),
				];
				const imports = uniqueUrls.length > 0 ? uniqueUrls.map((url) => `@import url('${url}');`).join("\n") : "";

				const fontStack = enabledFonts
					.map((f) =>
						f.fontName
							.split(",")
							.map((name) => {
								const trimmed = name.trim();
								return trimmed.startsWith("'") || trimmed.startsWith('"') ? trimmed : `'${trimmed}'`;
							})
							.join(", "),
					)
					.join(", ");

				return `
                    ${imports}
                    body,
                    #masthead,
                    .ytd-app,
                    button,
                    input,
                    textarea,
                    select,
                    * { 
                        font-family: ${fontStack}, Roboto, Arial, sans-serif !important; 
                    }
                `;
			},
		},
		{
			type: "subText",
			text: "Scrollbar",
		},
		{
			type: "dropdown",
			id: "ScrollbarWidthStandard",
			name: "Scrollbar width",
			description: "Adjusts the scrollbar width for Chromium-based browsers (Chrome, Edge, Opera).",
			value: "thin",
			options: [
				{ label: "Default", value: "auto", enableCss: `* { scrollbar-width: auto !important; }` },
				{ label: "Thin", value: "thin", enableCss: `* { scrollbar-width: thin !important; }` },
				{ label: "Hidden", value: "none", enableCss: `* { scrollbar-width: none !important; }` },
			],
		},
		{
			type: "color",
			id: "ScrollbarTrackColor",
			name: "Scrollbar track color",
			description: "Sets the background color of the scrollbar track (the area behind the scrolling handle).",
			value: "#00000000",
			varCss: "--nt-scrollbar-track-color",
			constantCss: `
                body::-webkit-scrollbar-track {
                    background: var(--nt-scrollbar-track-color, #00000000) !important;
                }
            `,
		},
	],
};
