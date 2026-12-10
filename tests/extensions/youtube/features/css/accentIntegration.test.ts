// @ts-nocheck
import { expect, test } from "bun:test";
import { accentIntegrationCss } from "../../../../../src/extensions/youtube/features/css/accentIntegration";

test("themes the current and legacy notification count badges", () => {
	expect(accentIntegrationCss).toContain(".ytSpecIconBadgeShapeBadge");
	expect(accentIntegrationCss).toContain(".yt-spec-icon-badge-shape__badge");
	expect(accentIntegrationCss).toContain("background-color: var(--nt-theme-color)");
	expect(accentIntegrationCss).toContain("color: var(--nt-bg-main)");
});

test("themes the guide notification badge", () => {
	expect(accentIntegrationCss).toContain("ytd-guide-entry-renderer yt-icon.guide-entry-badge");
	expect(accentIntegrationCss).toContain("ytd-mini-guide-entry-renderer yt-icon.guide-entry-badge");
	expect(accentIntegrationCss).toContain("fill: var(--nt-theme-color)");
});
