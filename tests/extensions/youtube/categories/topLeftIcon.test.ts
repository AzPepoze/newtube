// @ts-nocheck
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { currentLookSettings } from "../../../../src/extensions/youtube/defaultSettings";

const topLeftIconSource = readFileSync(
	join(import.meta.dir, "../../../../src/extensions/youtube/categories/topLeftIcon.ts"),
	"utf8",
);

const ATTRIBUTE = "data-nt-logo-keep-own-color";
const OWN_COLOR_FILL = "fill: var(--nt-theme-color-base, var(--nt-theme-color, #FF0000)) !important;";
const VIDEO_COLOR_FILL = "fill: var(--nt-theme-color, #FF0000) !important;";

test("follow setting defaults to on", () => {
	expect(currentLookSettings.EnableTopLeftIconFollowVideoTheme).toBe(true);
});

test("follow setting is a checkbox gated on Sync Logo Color", () => {
	expect(topLeftIconSource).toContain('id: "EnableTopLeftIconFollowVideoTheme"');
	expect(topLeftIconSource).toContain("require: { EnableTopLeftIconSyncTheme: true }");
});

test("follow on keeps the per-video fill and does not set the keep-own-color attribute", () => {
	expect(topLeftIconSource).toContain(`enableFunction: () => setLogoKeepsOwnColor(false)`);
	expect(topLeftIconSource).toContain(VIDEO_COLOR_FILL);
});

test("follow off sets the attribute that enables the saved theme color rule", () => {
	expect(topLeftIconSource).toContain(`disableFunction: () => setLogoKeepsOwnColor(true)`);
	expect(topLeftIconSource).toContain(`toggleAttribute(LOGO_KEEP_OWN_COLOR_ATTRIBUTE, keep)`);
	expect(topLeftIconSource).toContain(`html[\${LOGO_KEEP_OWN_COLOR_ATTRIBUTE}] :is(\${LOGO_PLAY_BUTTON_SELECTOR})`);
	expect(topLeftIconSource).toContain(OWN_COLOR_FILL);
});
