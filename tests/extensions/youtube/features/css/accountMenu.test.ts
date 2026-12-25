// @ts-nocheck
import { expect, test } from "bun:test";
import { accountMenuCss, mainCss, mealbarPromoCss } from "../../../../../src/extensions/youtube/features/mainCss";
import { installDomStub } from "../../../../utils/domStub";

// ============================
// Config
// ============================

const BELOW_VIDEO_SETTING_ID = "EnableControlsBelowVideo";

installDomStub();
const { videoControlPanelCategory } =
	await import("../../../../../src/extensions/youtube/categories/videoControlPanel");

// ============================
// Helpers
// ============================

function belowVideoCss(): string {
	const setting = videoControlPanelCategory.settings.find((item) => item.id === BELOW_VIDEO_SETTING_ID);
	return setting.enableCss;
}

// ============================
// Main logic
// ============================

test("mainCss reskins the account menu popup and its items", () => {
	expect(mainCss).toContain("ytd-multi-page-menu-renderer {");
	expect(mainCss).toContain("border: 1px solid var(--nt-border-color);");
	expect(mainCss).toContain("yt-multi-page-menu-section-renderer {");
	expect(mainCss).toContain("border-color: var(--nt-border-color);");
	expect(mainCss).toContain("ytd-compact-link-renderer:hover");
	expect(mainCss).toContain("yt-list-item-view-model > div:hover");
	expect(mainCss).toContain("background: var(--nt-hover-bg);");
	expect(mainCss).toContain("border-radius: calc(var(--nt-border-radius) / 2);");
});

test("popups use a solid page background without blur", () => {
	expect(mainCss).toContain("background: var(--nt-popup-bg) !important;");
	expect(mainCss).toContain("--nt-popup-bg: rgb(from var(--nt-bg-main) r g b / 1);");
	expect(mainCss).toContain("backdrop-filter: none !important;");
	expect(accountMenuCss + mealbarPromoCss).not.toContain("backdrop-filter");
});

test("controls below video anchor the settings menu to the bottom-right corner", () => {
	expect(belowVideoCss()).toContain(".ytp-popup.ytp-settings-menu {");
	expect(belowVideoCss()).toContain("bottom: 12px !important;");
	expect(belowVideoCss()).toContain("right: 12px !important;");
	expect(belowVideoCss()).toContain("margin-bottom: 0 !important;");
});
