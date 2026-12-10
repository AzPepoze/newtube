import { type Category } from "@settings/types/styleshiftTypes";
import {
	WATCH_DETAILS_SELECTOR,
	WATCH_SIDEBAR_SELECTOR,
	primaryContainer,
	primaryInnerContainer,
	secondaryContainer,
	secondaryInnerContainer,
	joinSelectors,
} from "./selectors";
import { disableAutoShowChatReplay, setupAutoShowChatReplay } from "../features/video/chat";

export const watchLayoutCategory: Category = {
	category: { icon: "view_quilt", label: "Layout" },
	selector: joinSelectors(WATCH_DETAILS_SELECTOR, WATCH_SIDEBAR_SELECTOR),
	settings: [
		{
			type: "subText",
			text: "Title and spacing",
		},
		{
			type: "checkbox",
			id: "CenterVideoTitleNormal",
			name: "Center title",
			description: "Aligns the video title and description to the center of the page when in default view.",
			value: true,
			enableCss: `
				#title.ytd-watch-metadata,
				#container.ytd-video-primary-info-renderer {
					display: flex;
					flex-direction: column;
					align-items: center;
					margin-block: 30px;
				}
				ytd-watch-metadata.ytd-watch-flexy {
					display: flex;
					flex-direction: column;
				}
				h1.ytd-watch-metadata {
					text-align: center;
				}
			`,
		},
		{
			type: "checkbox",
			id: "CenterVideoTitleTheater",
			name: "Center title in theater",
			description: "Centers the video title overlay specifically when watching in theater or fullscreen mode.",
			value: true,
			enableCss: `
				.ytp-big-mode .ytp-title-text {
					text-align: center;
				}
    		`,
		},
		{
			type: "numberSlide",
			id: "SpaceBelowVideoPlayer",
			name: "Space below player",
			description: "Adds extra vertical space below the video player before the details and comments start.",
			value: 0,
			min: 0,
			max: 200,
			step: 5,
			varCss: "--nt-video-bottom-space",
			constantCss: `
				#below {
					margin-top: var(--nt-video-bottom-space, 0px) !important;
				}
    		`,
		},
		{
			type: "subText",
			text: "Playlist",
		},
		{
			type: "numberSlide",
			id: "PlaylistPanelMaxHeightNormal",
			name: "Playlist height",
			description: "Sets the maximum height of the playlist sidebar in standard viewing mode.",
			value: 600,
			min: 200,
			max: 2000,
			step: 10,
			varCss: "--nt-playlist-height-normal",
			constantCss: `
				#items.ytd-playlist-panel-renderer,
				#container.ytd-playlist-panel-renderer,
				ytd-playlist-panel-renderer#playlist {
					max-height: var(--nt-playlist-height-normal, 600px) !important;
				}
    		`,
		},
		{
			type: "numberSlide",
			id: "PlaylistPanelMaxHeightTheater",
			name: "Playlist height in theater",
			description: "Sets the maximum height of the playlist sidebar when watching in theater mode.",
			value: 800,
			min: 200,
			max: 2000,
			step: 10,
			varCss: "--nt-playlist-height-theater",
			constantCss: `
				ytd-watch-flexy[theater] #items.ytd-playlist-panel-renderer,
				ytd-watch-flexy[theater] #container.ytd-playlist-panel-renderer,
				ytd-watch-flexy[theater] ytd-playlist-panel-renderer#playlist {
					max-height: var(--nt-playlist-height-theater, 800px) !important;
				}
    		`,
		},
		{
			type: "subText",
			text: "Recommendations column",
		},
		{
			type: "checkbox",
			id: "EnhancementSwapLayout",
			name: "Put recommendations on the left",
			description:
				"Swaps the positions of the video player and the sidebar (recommendations/chat). Moves the sidebar to the left and the video to the right.",
			value: false,
			enableCss: `
                ytd-watch-flexy:not([fullscreen]):not([is-single-column]) #columns {
                    display: flex !important;
                    flex-direction: row-reverse !important;
                }
                ytd-watch-flexy:not([fullscreen]):not([is-single-column]) #primary.ytd-watch-flexy {
                    margin-right: 0 !important;
                    margin-left: 24px !important;
                }
            `,
		},
		{
			type: "checkbox",
			id: "EnhancementIndependentScroll",
			name: "Scroll recommendations separately",
			description: "Allows you to scroll through the sidebar and video player independently.",
			value: false,
			enableCss: `
                ytd-watch-flexy:not([is-single-column]) #columns {
                    height: calc(100vh - 56px) !important;
                    overflow: hidden !important;
                }

                ytd-watch-flexy:not([is-single-column]) #primary.ytd-watch-flexy {
                    height: 100% !important;
                    overflow-y: auto !important;
                    padding-right: 10px !important;
                    scrollbar-width: thin;
					transform: translateZ(0);
                }

                ytd-watch-flexy:not([is-single-column]) #secondary.ytd-watch-flexy {
                    height: 100% !important;
                    overflow-y: auto !important;
                    scrollbar-width: thin;
					transform: translateZ(0);
                }
            `,
		},
		{
			type: "checkbox",
			id: "EnhancementIndependentScrollFadeBorder",
			name: "Fade edges while scrolling",
			description: "Adds a fade effect to the top and bottom of the sidebar when Independent Scroll is enabled.",
			value: true,
			enableCss: `
				:root {
					--newtube-fade-border: linear-gradient(to bottom, transparent, black 20px, black 95%, transparent);
				}

				${secondaryContainer},
				${primaryContainer} {
					mask-image: var(--newtube-fade-border) !important;
					-webkit-mask-image: var(--newtube-fade-border) !important;
				}
			`,
			hideWhenUnmet: true,
			require: {
				EnhancementIndependentScroll: true,
			},
		},
		{
			type: "conditionSetting",
			id: "EnhancementIndependentScrollLayout-Video-Side",
			name: "Separate scroll layout: video, recommendations",
			condition: {
				EnhancementSwapLayout: false,
				EnhancementIndependentScroll: true,
			},
			enableCss: `
				${primaryContainer} {
					direction: rtl;
					padding: 10px !important;
					margin: 0px !important;
				}
				${primaryInnerContainer} {
					direction: ltr;
				}
			`,
		},
		{
			type: "conditionSetting",
			id: "EnhancementIndependentScrollLayout-Side-Video",
			name: "Separate scroll layout: recommendations, video",
			condition: {
				EnhancementSwapLayout: true,
				EnhancementIndependentScroll: true,
			},
			enableCss: `
				${secondaryContainer} {
					direction: rtl;
					padding: 10px !important;
					margin: 0px !important;
				}
				${secondaryInnerContainer} {
					direction: ltr;
				}
				${primaryContainer} {
					margin: 0px !important;
				}
			`,
		},
		{
			type: "subText",
			text: "Chat",
		},
		{
			type: "checkbox",
			id: "EnhancementAutoChatReplay",
			name: "Auto-open chat replay",
			description:
				"Automatically enables and expands the 'Chat Replay' window for premiered videos and past livestreams.",
			value: false,
			enableFunction: setupAutoShowChatReplay,
			disableFunction: disableAutoShowChatReplay,
		},
	],
};
