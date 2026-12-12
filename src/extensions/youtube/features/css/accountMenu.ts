export const accountMenuCss = `
ytd-multi-page-menu-renderer {
	background: var(--nt-topbar-bg);
	border-radius: var(--nt-border-radius);
	border: 1px solid rgba(255, 255, 255, 0.08);
}

yt-multi-page-menu-section-renderer {
	border-color: rgba(255, 255, 255, 0.08);
}

ytd-compact-link-renderer:hover,
yt-list-item-view-model > div:hover {
	background: var(--nt-hover-bg);
	border-radius: calc(var(--nt-border-radius) / 2);
}
`;
