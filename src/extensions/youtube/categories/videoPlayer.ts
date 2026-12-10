import { IS_FIREFOX } from "@core/index";
import { type Category } from "@settings/types/styleshiftTypes";
import { disableVideoAnimations, setupVideoAnimations } from "../features/video/animations";
import { setupAutoTheater } from "../features/video/general";
import { disableAutoPip, enableAutoExitPip, enableAutoPip } from "../features/video/pip";
import { PLAYER_SELECTOR } from "./selectors";
import { disableFlyout, enableFlyout } from "../features/flyout/flyout";
import { settingsUi } from "@ui/settings/settingsApi";
import BlackBarVisualOptions from "@controls/BlackBarVisualOptions.svelte";
import {
	disableRemoveBlackBars,
	enableRemoveBlackBars,
	updateRemoveBlackBarsSettings,
} from "../features/removeBlackBars/main";

export const videoPlayerCategory: Category = {
	category: { icon: "play_circle", label: "Video player" },
	selector: PLAYER_SELECTOR,
	settings: [
		{
			type: "subText",
			text: "Player",
		},
		{
			type: "numberSlide",
			id: "VideoPlayerCornerRadius",
			name: "Player corner rounding",
			description:
				"Controls how rounded the corners of the main video player are. Higher values create a softer, more modern look.",
			value: 20,
			min: 0,
			max: 60,
			step: 1,
			varCss: "--nt-player-radius",
			constantCss: `
				.html5-video-player {
					border-radius: var(--nt-player-radius, 20px) !important;
				}
				#movie_player .ytp-cued-thumbnail-overlay {
					border-radius: var(--nt-player-radius, 20px) !important;
				}
			`,
		},
		{
			type: "checkbox",
			id: "EnableEnhancedVideoAnimations",
			name: "Enhanced player look",
			description:
				"Replaces standard YouTube volume and play/pause indicators with modern, high-quality animated versions.",
			value: true,
			enableFunction: setupVideoAnimations,
			disableFunction: disableVideoAnimations,
			enableCss: `
				.newtube-vol-indicator {
					position: absolute;
					top: -10%;
					left: 50%;
					transform: translateX(-50%);
					background: rgba(0, 0, 0, 0.6);
					color: white;
					padding: 10px 20px;
					border-radius: 20px;
					font-size: 24px;
					font-weight: bold;
					opacity: 0;
					transition: opacity 0.3s, top 0.3s;
					pointer-events: none;
					z-index: 50;
					backdrop-filter: blur(5px);
					box-shadow: 0 0 10px rgba(255, 255, 255, 0.2);
				}
				.newtube-vol-indicator.show {
					opacity: 1;
					top: 10px;
				}

				/* Youtube Bezel (Play/Pause/Seek arrows) Customization */
				.ytp-bezel-text-wrapper {
					display: none !important;
				}
				.ytp-bezel {
					background: rgba(0, 0, 0, 0.7) !important;
					border-radius: 50% !important;
					backdrop-filter: blur(4px);
					box-shadow: 0 0 20px rgba(255, 255, 255, 0.1);
				}
				.ytp-bezel-icon {
					fill: white !important;
				}
			`,
		},
		{
			type: "subText",
			text: "Theater mode",
		},
		{
			type: "checkbox",
			id: "EnableAutoTheaterMode",
			name: "Start in theater mode",
			description:
				"Automatically switches the player to 'Theater Mode' every time you open a new video for a larger viewing area.",
			value: false,
			enableFunction: setupAutoTheater,
		},
		{
			type: "checkbox",
			id: "EnableFullTheaterMode",
			name: "Full-height theater",
			description: "Extends theater mode to fill the entire height of your window, hiding the header until you scroll.",
			value: false,
			enableCss: `
				ytd-watch-flexy[theater]:not([fullscreen]) #full-bleed-container.ytd-watch-flexy {
					height: calc(100vh - 56px) !important;
					max-height: unset !important;
				}
			`,
		},
		{
			type: "checkbox",
			id: "HideTheaterModeBackground",
			name: "Clear theater background",
			description:
				"Removes the default black background that appears behind the video player when YouTube is in theater mode.",
			value: true,
			enableCss: `
                #full-bleed-container:has(div.html5-video-player:not(.ytp-fullscreen)) {
                    background-color: transparent !important;
                }
            `,
		},
		{
			type: "subText",
			text: "Picture-in-picture",
		},
		{
			type: "checkbox",
			id: "EnableAutoPictureInPicture",
			name: "Auto picture-in-picture",
			description:
				"Automatically shrinks the video into a small floating window when you switch browser tabs.\n\nNote: Need to click somewhere on the page after back to the tab to make the Auto PiP work.\n(Security limitations sorry for inconvenience.)",
			value: false,
			enableFunction: enableAutoPip,
			disableFunction: disableAutoPip,
			lock: {
				condition: IS_FIREFOX,
				message: "Picture-in-Picture functionality has security limitations in Firefox, I can't do anything I'm sorry.",
			},
		},
		{
			type: "checkbox",
			id: "EnableAutoExitPictureInPicture",
			name: "Auto exit picture-in-picture",
			description: "Automatically restores the video to the main page as soon as you return to the tab.",
			value: false,
			enableFunction: enableAutoExitPip,
			disableFunction: disableAutoPip,
			lock: {
				condition: IS_FIREFOX,
				message: "Picture-in-Picture functionality has security limitations in Firefox, I can't do anything I'm sorry.",
			},
		},
		{
			type: "checkbox",
			id: "EnhancementFlyoutPlayer",
			name: "Flyout player",
			description:
				"Attaches a small, persistent version of the video player to the corner of your screen when you scroll down to read comments. Keeps the video visible at all times.",
			value: true,
			enableFunction: enableFlyout,
			disableFunction: disableFlyout,
			enableCss: `
				#player-container {
					z-index: 2000 !important;
				}
      		`,
		},
		{
			type: "subText",
			text: "End screen",
		},
		{
			type: "color",
			id: "EndScreenVideoHoverColor",
			hoverPreview: { selectors: ["#ytd-player .ytp-videowall-still-info-content"] },
			name: "End screen hover color",
			description: "The highlight color that appears when hovering over suggested videos at the end of a playback.",
			value: "#00000050",
			varCss: "--nt-endscreen-hover-bg",
			constantCss: `
      .ytp-videowall-still:hover .ytp-videowall-still-info-content {
        background: var(--nt-endscreen-hover-bg, #00000050) !important;
      }
    `,
		},
		{
			type: "color",
			id: "EndScreenOverlayColor",
			name: "End screen overlay color",
			description: "The background color applied to the endscreen video grid.",
			value: "#00000080",
			varCss: "--nt-endscreen-bg",
		},
		{
			type: "subText",
			text: "Black bars",
		},
		{
			type: "checkbox",
			id: "RemoveBlackBars",
			name: "Remove black bars",
			description: "Automatically detects and crops out black bars from videos to fill your screen better.",
			value: false,
			enableFunction: enableRemoveBlackBars,
			disableFunction: disableRemoveBlackBars,
		},
		{
			type: "custom",
			id: "RemoveBlackBarsMode",
			name: "Crop direction",
			description:
				"Choose whether to remove vertical (top/bottom), horizontal (left/right - experimental), or both black bars.",
			value: "vertical",
			hideWhenUnmet: true,
			require: { RemoveBlackBars: true },
			uiFunction: function (frame: HTMLElement) {
				settingsUi.renderComponent(BlackBarVisualOptions, { setting: this }, frame);
			},
		},
		{
			type: "checkbox",
			id: "RemoveBlackBarsUltrawide",
			name: "Fit ultrawide",
			description:
				"Optimizes the cropping logic specifically for ultrawide (21:9) monitors and videos, ensuring they fill the player correctly without stretching.",
			value: true,
			updateFunction: updateRemoveBlackBarsSettings,
			hideWhenUnmet: true,
			require: { RemoveBlackBars: true },
		},
		{
			type: "checkbox",
			id: "RemoveBlackBarsDisableFullscreen",
			name: "Off in fullscreen",
			description:
				"Automatically disables the black bar removal feature when the video player is in fullscreen mode. This can help prevent visual artifacts on some displays.",
			value: true,
			updateFunction: updateRemoveBlackBarsSettings,
			hideWhenUnmet: true,
			require: { RemoveBlackBars: true },
		},
		{
			type: "checkbox",
			id: "RemoveBlackBarsWorker",
			name: "Run in background thread",
			description:
				"Offloads the video analysis to a separate background thread. This prevents the main interface from stuttering or lagging during complex frame analysis.",
			value: true,
			updateFunction: updateRemoveBlackBarsSettings,
			hideWhenUnmet: true,
			require: { RemoveBlackBars: true },
		},
		{
			type: "checkbox",
			id: "RemoveBlackBarsLazyCheck",
			name: "Pixel budget",
			description:
				"Limits the number of pixels analyzed in each frame. Spreads the detection process over multiple frames to prevent CPU spikes and interface lag.",
			value: true,
			updateFunction: updateRemoveBlackBarsSettings,
			hideWhenUnmet: true,
			require: { RemoveBlackBars: true },
		},
		{
			type: "numberSlide",
			id: "RemoveBlackBarsLazyAmount",
			name: "Pixel budget amount",
			description:
				"The maximum number of pixels to check per frame. Lower values are lighter on the CPU but take more frames (drops) to complete a full scan.",
			value: 50,
			min: 50,
			max: 10000,
			step: 50,
			updateFunction: updateRemoveBlackBarsSettings,
			hideWhenUnmet: true,
			require: { RemoveBlackBars: true },
		},
		{
			type: "checkbox",
			id: "RemoveBlackBarsDebugCanvas",
			name: "Show debug canvas",
			description:
				"Visualizes the analysis process by showing a small canvas in the corner. Green lines indicate where the black bars were detected and cropped.",
			value: false,
			updateFunction: updateRemoveBlackBarsSettings,
			hideWhenUnmet: true,
			require: { RemoveBlackBars: true },
		},
		{
			type: "checkbox",
			id: "RemoveBlackBarsDebugInfo",
			name: "Show debug info",
			description:
				"Displays real-time technical statistics such as analysis latency, frame drops, and detection coordinates directly over the video player.",
			value: false,
			updateFunction: updateRemoveBlackBarsSettings,
			hideWhenUnmet: true,
			require: { RemoveBlackBars: true },
		},
	],
};
