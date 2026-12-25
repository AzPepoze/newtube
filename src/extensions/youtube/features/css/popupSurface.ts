export const popupSurfaceCss = `
ytd-multi-page-menu-renderer,
yt-mealbar-promo-renderer {
	--nt-popup-bg: var(--nt-bg-main);
	background: var(--nt-popup-bg) !important;
}

@supports (color: rgb(from white r g b)) {
	ytd-multi-page-menu-renderer,
	yt-mealbar-promo-renderer {
		--nt-popup-bg: rgb(from var(--nt-bg-main) r g b / 1);
		backdrop-filter: none !important;
	}
}
`;
