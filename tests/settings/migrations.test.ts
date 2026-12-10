// @ts-nocheck -- Bun's test globals are not part of the extension TypeScript program.
import { describe, expect, test } from "bun:test";
import { applySettingMoves } from "../../src/settings/migrations";

const DEFAULT_BUTTON_GROUP = "#5bbdff20";

describe("applySettingMoves", () => {
	test("copies the old overlay color when the button group color is the default", () => {
		const result = applySettingMoves({
			ThemeOverlayColor: "#112233aa",
			ControlPanelButtonGroupColor: DEFAULT_BUTTON_GROUP,
		});
		expect(result.ControlPanelButtonGroupColor).toBe("#112233aa");
	});

	test("copies the old overlay color when the button group color is absent", () => {
		const result = applySettingMoves({ ThemeOverlayColor: "#112233aa" });
		expect(result.ControlPanelButtonGroupColor).toBe("#112233aa");
	});

	test("keeps the user's custom button group color", () => {
		const result = applySettingMoves({
			ThemeOverlayColor: "#112233aa",
			ControlPanelButtonGroupColor: "#ff0000ff",
		});
		expect(result.ControlPanelButtonGroupColor).toBe("#ff0000ff");
	});

	test("removes the old key in every case", () => {
		const custom = applySettingMoves({
			ThemeOverlayColor: "#112233aa",
			ControlPanelButtonGroupColor: "#ff0000ff",
		});
		const copied = applySettingMoves({ ThemeOverlayColor: "#112233aa" });
		expect("ThemeOverlayColor" in custom).toBe(false);
		expect("ThemeOverlayColor" in copied).toBe(false);
	});

	test("is a no-op when the old key is absent", () => {
		const input = { ControlPanelButtonGroupColor: "#ff0000ff", OtherSetting: 1 };
		const result = applySettingMoves(input);
		expect(result).toEqual(input);
	});

	test("does not mutate the input object", () => {
		const input = { ThemeOverlayColor: "#112233aa" };
		applySettingMoves(input);
		expect(input).toEqual({ ThemeOverlayColor: "#112233aa" });
	});
});
