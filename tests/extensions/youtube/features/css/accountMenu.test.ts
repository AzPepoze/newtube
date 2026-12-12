// @ts-nocheck
import { expect, test } from "bun:test";
import { mainCss } from "../../../../../src/extensions/youtube/features/mainCss";

test("mainCss reskins the account menu popup and its items", () => {
	expect(mainCss).toContain("ytd-multi-page-menu-renderer {");
	expect(mainCss).toContain("background: var(--nt-topbar-bg);");
	expect(mainCss).toContain("border: 1px solid rgba(255, 255, 255, 0.08);");
	expect(mainCss).toContain("yt-multi-page-menu-section-renderer {");
	expect(mainCss).toContain("border-color: rgba(255, 255, 255, 0.08);");
	expect(mainCss).toContain("ytd-compact-link-renderer:hover");
	expect(mainCss).toContain("yt-list-item-view-model > div:hover");
	expect(mainCss).toContain("background: var(--nt-hover-bg);");
	expect(mainCss).toContain("border-radius: calc(var(--nt-border-radius) / 2);");
});
