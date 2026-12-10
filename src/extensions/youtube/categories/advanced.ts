import { type Category } from "@settings/types/styleshiftTypes";
import {
	accentIntegrationCss,
	animationsTransitionsCss,
	borderRadiusCss,
	playerEnhancementsCss,
	scrollbarCss,
	shadowsOutlinesCss,
	transparencyLayoutCss,
	uiCleanupCss,
	videoCenteringCss,
} from "../features/mainCss";
import { PLAYER_SELECTOR } from "./selectors";
import { destroyBlackToTransparent, setupBlackToTransparent } from "../features/video/blackToTransparent";
import { destroyAudioVisualizer, setupAudioVisualizer } from "../features/visualizer";

export const advancedCategory: Category = {
	category: { icon: "tune", label: "Advanced" },
	selector: PLAYER_SELECTOR,
	settings: [
		{
			type: "subText",
			text: "Style packs",
		},
		{
			type: "checkbox",
			id: "EnableTransparencyLayout",
			name: "Transparency & Layout",
			description: "Enables background transparency for various UI elements and general layout improvements.",
			value: true,
			enableCss: transparencyLayoutCss,
		},
		{
			type: "checkbox",
			id: "EnableVideoCentering",
			name: "Video Centering",
			description: "Centers the video player within the viewport. Essential for the NewTube experience.",
			value: true,
			enableCss: videoCenteringCss,
		},
		{
			type: "checkbox",
			id: "EnableModernScrollbars",
			name: "Modern Scrollbars",
			description: "Replaces default scrollbars with a custom thin design that matches your theme.",
			value: true,
			enableCss: scrollbarCss,
		},
		{
			type: "checkbox",
			id: "EnableShadowsOutlines",
			name: "Professional Shadows",
			description: "Adds subtle shadows and outlines to thumbnails, popups, and other UI components.",
			value: true,
			enableCss: shadowsOutlinesCss,
		},
		{
			type: "checkbox",
			id: "EnableBorderRadius",
			name: "Rounded Design",
			description: "Applies consistent rounding to corners of players, thumbnails, and menus.",
			value: true,
			enableCss: borderRadiusCss,
		},
		{
			type: "checkbox",
			id: "EnableAccentIntegration",
			name: "Accent Integration",
			description: "Ensures your custom theme colors apply to icons, progress bars, and selections.",
			value: true,
			enableCss: accentIntegrationCss,
		},
		{
			type: "checkbox",
			id: "EnableAnimationsTransitions",
			name: "Smooth Transitions",
			description: "Adds fluid transitions and micro-animations to buttons, icons, and menus.",
			value: true,
			enableCss: animationsTransitionsCss,
		},
		{
			type: "checkbox",
			id: "EnablePlayerEnhancements",
			name: "Player Enhancements",
			description: "Improves the video player UI with better controls, gradients, and end-screen tweaks.",
			value: true,
			enableCss: playerEnhancementsCss,
		},
		{
			type: "checkbox",
			id: "EnableUICleanup",
			name: "Interface Cleanup",
			description: "Removes clutter and fixes various styling inconsistencies across YouTube.",
			value: true,
			enableCss: uiCleanupCss,
		},
		{
			type: "subText",
			text: "Beta",
		},
		{
			type: "text",
			html: "Warning: These features are experimental and may not work as expected. A page reload is often required.",
		},
		{
			id: "EnableAppLightTheme",
			name: "Light Theme",
			description: "Switches the NewTube settings interface to a bright light theme.",
			type: "checkbox",
			value: false,
		},
		{
			type: "checkbox",
			id: "EnablePerformanceMode",
			name: "Performance Mode",
			description:
				"Disables all heavy visual effects like blurs, filters, transitions, and animations. Highly recommended for low-end PCs or to save battery.",
			value: false,
			enableCss: `
                * {
                    backdrop-filter: none !important;
                }
            `,
		},
		{
			type: "checkbox",
			id: "ExperimentalBlackToTransparent",
			name: "Black to Transparent",
			description:
				"Makes all black colors in the video perfectly transparent. This is great for videos with black backgrounds that you want to blend into your page background.",
			value: false,
			enableFunction: setupBlackToTransparent,
			disableFunction: destroyBlackToTransparent,
		},
		{
			type: "checkbox",
			id: "ExperimentalAudioVisualizer",
			name: "Audio Visualizer",
			description:
				"Displays a real-time reactive audio spectrum visualizer at the bottom of the player. It pulses and moves to the beat of the music.",
			value: false,
			enableFunction: setupAudioVisualizer,
			disableFunction: destroyAudioVisualizer,
		},
	],
};
