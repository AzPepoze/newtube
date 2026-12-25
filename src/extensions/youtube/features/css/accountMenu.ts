export const accountMenuCss = `
ytd-multi-page-menu-renderer {
	--yt-spec-menu-background: var(--nt-topbar-bg) !important;
	background: var(--nt-topbar-bg) !important;
	backdrop-filter: blur(var(--nt-topbar-blur-amount, 10px)) !important;
	border-radius: var(--nt-border-radius);
	border: 1px solid var(--nt-border-color);
	box-shadow: 0 8px 24px var(--nt-theme-shadow);
	color: var(--nt-text-primary);
}

ytd-multi-page-menu-renderer ytd-compact-link-renderer yt-formatted-string,
ytd-multi-page-menu-renderer ytd-toggle-theme-compact-link-renderer yt-formatted-string,
ytd-multi-page-menu-renderer yt-list-item-view-model span[role="text"] {
	color: var(--nt-text-primary);
}

ytd-multi-page-menu-renderer ytd-compact-link-renderer yt-formatted-string + yt-formatted-string,
ytd-multi-page-menu-renderer yt-list-item-view-model yt-list-item-view-count-view-model,
ytd-multi-page-menu-renderer yt-list-item-view-model yt-list-item-like-count-view-model {
	color: var(--nt-text-secondary);
}

ytd-multi-page-menu-renderer yt-icon,
ytd-multi-page-menu-renderer yt-icon-shape,
ytd-multi-page-menu-renderer yt-list-item-view-model span[role="img"] {
	color: var(--nt-theme-color) !important;
	fill: var(--nt-theme-color) !important;
}

yt-multi-page-menu-section-renderer {
	border-color: var(--nt-border-color);
}

ytd-compact-link-renderer:hover,
yt-list-item-view-model > div:hover {
	background: var(--nt-hover-bg);
	border-radius: calc(var(--nt-border-radius) / 2);
}
`;
