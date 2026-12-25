export const mealbarPromoCss = `
yt-mealbar-promo-renderer {
	background: var(--nt-topbar-bg) !important;
	backdrop-filter: blur(var(--nt-topbar-blur-amount, 10px));
	border-radius: var(--nt-border-radius);
	border: 1px solid var(--nt-border-color);
	box-shadow: 0 8px 24px var(--nt-theme-shadow);
	overflow: hidden;
}

yt-mealbar-promo-renderer yt-formatted-string {
	color: var(--nt-text-secondary);
}

yt-mealbar-promo-renderer h2 yt-formatted-string {
	color: var(--nt-text-primary);
}

yt-mealbar-promo-renderer yt-button-shape a {
	background: var(--nt-theme-color) !important;
	color: var(--nt-text-primary) !important;
	border-radius: var(--nt-border-radius);
}

yt-mealbar-promo-renderer yt-button-shape button {
	background: var(--nt-hover-bg) !important;
	color: var(--nt-text-primary) !important;
	border-radius: var(--nt-border-radius);
}

yt-mealbar-promo-renderer yt-img-shadow img {
	border-radius: calc(var(--nt-border-radius) / 2);
}
`;
