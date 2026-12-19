import { type Category } from "@settings/types/styleshiftTypes";
import { SIDEBAR_SELECTOR, WATCH_SIDEBAR_SELECTOR, joinSelectors } from "./selectors";

export const cleanupCategory: Category = {
	category: { icon: "layers_clear", label: "Cleanup" },
	selector: joinSelectors(SIDEBAR_SELECTOR, WATCH_SIDEBAR_SELECTOR),
	settings: [
		{
			type: "checkbox",
			id: "HideShortsEverywhere",
			name: "Hide Shorts",
			description: "Completely removes 'Shorts' from the sidebar, the home feed, and all recommended sections.",
			value: false,
			enableCss: `
                ytd-guide-entry-renderer:has(path[d^="M10 14.65v-5.3L15 12l-5 2.65"]),
                ytd-guide-entry-renderer:has(path[d^="m13.467 1.19-8 4.7"]),
                ytd-rich-shelf-renderer[is-shorts],
                ytd-reel-shelf-renderer {
                    display: none !important;
                }
            `,
		},
		{
			type: "subText",
			text: "Side menu items",
		},
		{
			type: "checkbox",
			id: "HideSidebarYourChannel",
			name: 'Hide "Your channel"',
			description: "Removes the link to your own channel from the left-hand navigation sidebar.",
			value: false,
			enableCss: `
                ytd-guide-renderer:not([fox-layout]) #section-items > ytd-guide-entry-renderer:nth-child(2) {
                    display: none !important;
                }
            `,
		},
		{
			type: "checkbox",
			id: "HideSidebarYourVideos",
			name: 'Hide "Your videos"',
			description: "Removes the link to your uploaded videos from the left-hand navigation sidebar.",
			value: false,
			enableCss: `
                ytd-guide-renderer:not([fox-layout]) #section-items > ytd-guide-entry-renderer:nth-child(4) {
                    display: none !important;
                }
            `,
		},
		{
			type: "checkbox",
			id: "HideSidebarExplore",
			name: 'Hide "Explore"',
			description: "Removes the 'Explore' section (Trending, Music, Gaming, etc.) from the sidebar.",
			value: false,
			enableCss: `
                ytd-guide-section-renderer:not(:has(ytd-guide-collapsible-section-entry-renderer)):has(path[d^="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2"]),
                ytd-guide-section-renderer:not(:has(ytd-guide-collapsible-section-entry-renderer)):has([href="/gaming"]),
                ytd-guide-section-renderer:not(:has(ytd-guide-collapsible-section-entry-renderer)):has([href="/playables"]),
                ytd-guide-section-renderer:not(:has(ytd-guide-collapsible-section-entry-renderer)):has([href="/channel_memberships"]),
                ytd-guide-section-renderer:not(:has(ytd-guide-collapsible-section-entry-renderer)):has([href="/channel/UC-9-kyTW8ZkZNDHQJ6FgpwQ"]),
                ytd-guide-renderer[fox-layout] ytd-guide-collapsible-section-entry-renderer:has([href="/premium"]) ytd-guide-entry-renderer:has([href="/gaming"]),
                ytd-guide-renderer[fox-layout] ytd-guide-collapsible-section-entry-renderer:has([href="/premium"]) ytd-guide-entry-renderer:has([href="/playables"]),
                ytd-guide-renderer[fox-layout] ytd-guide-collapsible-section-entry-renderer:has([href="/premium"]) ytd-guide-entry-renderer:has([href="/channel_memberships"]),
                ytd-guide-renderer[fox-layout] ytd-guide-collapsible-section-entry-renderer:has([href="/premium"]) ytd-guide-entry-renderer:has([href="/channel/UC-9-kyTW8ZkZNDHQJ6FgpwQ"]) {
                    display: none !important;
                }
            `,
		},
		{
			type: "checkbox",
			id: "HideSidebarMoreFromYouTube",
			name: 'Hide "More from YouTube"',
			description: "Removes the 'More from YouTube' section (Premium, Music, Kids) from the sidebar.",
			value: false,
			enableCss: `
                ytd-guide-section-renderer:not(:has(ytd-guide-collapsible-section-entry-renderer)):has([href="/premium"]),
                ytd-guide-section-renderer:not(:has(ytd-guide-collapsible-section-entry-renderer)):has([href="https://music.youtube.com/"]),
                ytd-guide-renderer[fox-layout] ytd-guide-collapsible-section-entry-renderer:has([href="/premium"]) ytd-guide-entry-renderer:has([href="/premium"]),
                ytd-guide-renderer[fox-layout] ytd-guide-collapsible-section-entry-renderer:has([href="/premium"]) ytd-guide-entry-renderer:has([href="https://music.youtube.com/"]),
                ytd-guide-renderer[fox-layout] ytd-guide-collapsible-section-entry-renderer:has([href="/premium"]) ytd-guide-entry-renderer:has([href^="https://www.youtubekids.com/"]),
                ytd-guide-renderer[fox-layout] ytd-guide-collapsible-section-entry-renderer:has([href="/premium"]) ytd-guide-entry-renderer:has([href="/labs"]) {
                    display: none !important;
                }
            `,
		},
		{
			type: "subText",
			text: "Channel pages",
		},
		{
			type: "checkbox",
			id: "RemoveChannelBannerBg",
			name: "Remove channel banner background",
			description: "Removes the background from the channel banner header.",
			value: true,
			enableCss: `
                #page-header-container.ytd-tabbed-page-header,
                yt-page-header-view-model {
                    background: transparent !important;
                }
            `,
		},
		{
			type: "checkbox",
			id: "EnhancementBetterChannelTabs",
			name: "Better channel tabs",
			description: "Applies rounded corners and inline margins to channel page tabs.",
			value: true,
			enableCss: `
                #tabs-container.ytd-tabbed-page-header {
                    border-radius: 10px !important;
                }
            `,
		},
		{
			type: "checkbox",
			id: "EnhancementBetterChannelName",
			name: "Better channel name",
			description: "Applies rounded corners to the channel name on the channel page.",
			value: true,
			enableCss: `
				.dynamicTextViewModelHost {
					border-radius: 10px;
				}
			`,
		},
	],
};
