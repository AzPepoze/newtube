import { type Category } from "@settings/types/styleshiftTypes";
import { accountMenuCss } from "../features/css/accountMenu";
import { mealbarPromoCss } from "../features/css/mealbarPromo";
import { popupSurfaceCss } from "../features/css/popupSurface";
import { SEARCH_SELECTOR, COLOR_THEME_SELECTOR, SIDEBAR_SELECTOR, joinSelectors } from "./selectors";

let topbarScrollHandler: (() => void) | null = null;

export const topBarCategory: Category = {
	category: { icon: "web_asset", label: "Top bar" },
	selector: joinSelectors(SEARCH_SELECTOR, COLOR_THEME_SELECTOR, SIDEBAR_SELECTOR),
	settings: [
		{
			type: "subText",
			text: "Bar",
		},
		{
			type: "checkbox",
			id: "EnableTopbarTransparency",
			hoverPreview: { selectors: ["#masthead #background.ytd-masthead"] },
			name: "See-through top bar",
			description:
				"Makes the top header bar transparent by default and applies your custom background color only when you begin to scroll down.",
			value: true,
			enableFunction: function () {
				const masthead = document.querySelector("#background.ytd-masthead") as HTMLElement;
				if (!masthead || topbarScrollHandler) return;

				topbarScrollHandler = () => {
					if (window.scrollY > 0) {
						masthead.classList.add("scrolled");
					} else {
						masthead.classList.remove("scrolled");
					}
				};

				window.addEventListener("scroll", topbarScrollHandler);
			},
			disableFunction: function () {
				if (topbarScrollHandler) {
					window.removeEventListener("scroll", topbarScrollHandler);
					topbarScrollHandler = null;
				}
				const masthead = document.querySelector("#background.ytd-masthead") as HTMLElement;
				if (masthead) masthead.classList.remove("scrolled");
			},
			enableCss: `
                #masthead #background.ytd-masthead {
                    transition: all 0.3s;
                }

                #masthead #background.ytd-masthead:not(.scrolled) {
					background-color: transparent !important;
					backdrop-filter: blur(0px) !important;
					box-shadow: none !important;
					border: none !important;
				}


                #masthead #background.ytd-masthead.scrolled {
                    background-color: var(--nt-topbar-bg, #00000080) !important;
                }
            `,
		},
		{
			type: "numberSlide",
			id: "TopbarBlurAmount",
			hoverPreview: { selectors: ["#masthead #background.ytd-masthead"] },
			name: "Top bar blur",
			description: "Blurs what is behind the top bar.",
			value: 10,
			min: 0,
			max: 50,
			step: 1,
			varCss: "--nt-topbar-blur-amount",
			constantCss: `
                #masthead #background.ytd-masthead {
                    backdrop-filter: blur(var(--nt-topbar-blur-amount, 10px)) !important;
                }
            `,
		},
		{
			type: "color",
			id: "TopbarBackgroundColor",
			hoverPreview: { selectors: ["#masthead #background.ytd-masthead"] },
			name: "Top bar color",
			description:
				"Customizes the background color of the top header. Best used with 'See-through top bar' for a smooth transition while scrolling.",
			value: "#00000080",
			varCss: "--nt-topbar-bg",
			constantCss: popupSurfaceCss + accountMenuCss + mealbarPromoCss,
		},
		{
			type: "checkbox",
			id: "EnableTopbarBorder",
			hoverPreview: { selectors: ["#masthead #background.ytd-masthead"] },
			name: "Top bar outline",
			description: "Applies your global outline or shadow settings to the bottom of the top navigation bar.",
			value: true,
			enableCss: `
                #background.ytd-masthead {
                    box-shadow: var(--nt-global-shadow) !important;
                    border-bottom: var(--nt-global-outline) !important;
                }
            `,
		},
		{
			type: "subText",
			text: "Search",
		},
		{
			type: "checkbox",
			id: "EnableEnhancedSearchStyle",
			hoverPreview: { selectors: [".ytSearchboxComponentInputBox", ".ytSearchboxComponentSearchButton"] },
			name: "Styled search box",
			description:
				"Adds a sleek slide-in and fade animation when the search bar is focused, enhancing the overall feel of the header.",
			value: true,
			enableCss: `
                .ytSearchboxComponentInputBox {
					border: none !important;
				}

				.ytSearchboxComponentSearchButton {
					border-radius: var(--nt-border-radius);
				}
            `,
		},
		{
			type: "color",
			id: "SearchSuggestionHoverColor",
			hoverPreview: { selectors: [".ytSuggestionComponentSuggestion", "ytd-searchbox-spt .sbsb_c > li"] },
			name: "Suggestion hover color",
			description: "Sets the background highlight color when navigating through the search suggestion dropdown menu.",
			value: "#ffffffff",
			varCss: "--nt-search-bg-hover",
			constantCss: `
                .ytSuggestionComponentSuggestion:hover,
                .ytSuggestionComponentSuggestion[aria-selected="true"],
                .ytSuggestionComponentSuggestion [aria-selected="true"],
                ytd-searchbox-spt .sbsb_c > li:hover,
                ytd-searchbox-spt .sbsb_c > li[aria-selected="true"],
                ytd-searchbox-spt .sbsb_c > li.selected {
                    background-color: var(--nt-search-bg-hover) !important;
                }
            `,
		},
		{
			type: "subText",
			text: "Filter chips",
		},
		{
			type: "color",
			id: "ChipsBarBackgroundColor",
			hoverPreview: { selectors: ["#chips-wrapper.ytd-feed-filter-chip-bar-renderer"] },
			name: "Chips bar color",
			description:
				"Changes the background color of the horizontal category list (the 'chips') found at the top of the home and search feeds.",
			value: "#00000080",
			varCss: "--nt-chips-bg",
			constantCss: `
                #chips-wrapper.ytd-feed-filter-chip-bar-renderer {
                    background-color: var(--nt-chips-bg) !important;
                }
            `,
		},
		{
			type: "checkbox",
			id: "EnableChipsBarBorder",
			hoverPreview: { selectors: ["#chips-wrapper.ytd-feed-filter-chip-bar-renderer"] },
			name: "Chips bar outline",
			description: "Adds global outlines or shadows to the horizontal category chips bar.",
			value: false,
			enableCss: `
                #chips-wrapper.ytd-feed-filter-chip-bar-renderer {
                    box-shadow: var(--nt-global-shadow) !important;
                    border-bottom: var(--nt-global-outline) !important;
                }
            `,
		},
		{
			type: "subText",
			text: "Side menu",
		},
		{
			type: "color",
			id: "SidebarBackgroundColor",
			name: "Side menu color",
			description: "Customizes the background color of the left-hand navigation menu.",
			value: "#00000000",
			varCss: "--nt-sidebar-bg",
			constantCss: `
                #guide-content,
                #guide-inner-content.ytd-app,
                #guide-renderer,
                ytd-guide-renderer,
                ytd-mini-guide-renderer {
                    background: var(--nt-sidebar-bg) !important;
                }
            `,
		},
		{
			type: "checkbox",
			id: "EnableFloatSidebar",
			name: "Floating menu",
			description: "Make the sidebar float, container like.",
			value: true,
			enableCss: `
				#guide[position="left"],
				#guide[position=""] {
					left: 10px;
					bottom: 10px;
				}

				#guide[position="left"] > div,
				#guide[position=""] > div {
					height: 100%;
					border-radius: var(--nt-sidebar-roundness);
					overflow: hidden;
				}
			`,
		},
		{
			type: "numberSlide",
			id: "SidebarRound",
			name: "Side menu corner rounding",
			description: "Adjust the roundness of the sidebar corners.",
			min: 0,
			max: 100,
			step: 1,
			value: 10,
			varCss: "--nt-sidebar-roundness",
		},
		{
			type: "checkbox",
			id: "EnableSidebarBlur",
			name: "Side menu blur",
			description: "Add a blur effect to the sidebar.",
			value: false,
			enableCss: `
				#guide[position="left"],
				#guide[position=""] {
					backdrop-filter: blur(10px);
				}
			`,
		},
	],
};
