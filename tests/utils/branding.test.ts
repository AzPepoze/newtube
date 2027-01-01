// @ts-nocheck
import { describe, expect, it } from "bun:test";
import { applyFirefoxCompatibility } from "../../utils/shared/branding";

describe("applyFirefoxCompatibility", () => {
	it("rewrites supported webkit slider, fill, and mask-box rules for Firefox", () => {
		const input = [
			".box { width: -webkit-fill-available; -webkit-mask-box-image: url(x.svg); }",
			"input::-webkit-slider-runnable-track { height: 6px; }",
			"input::-webkit-slider-thumb { box-shadow: -400px 0 0 400px #fff; width: 12px; }",
		].join("\n");

		const output = applyFirefoxCompatibility(input);

		expect(output).toContain("width: -moz-available;");
		expect(output).toContain("mask-image: url(x.svg);");
		expect(output).toContain("::-moz-range-track");
		expect(output).toContain("::-moz-range-thumb");
		expect(output).not.toContain("-400px 0 0 400px");
		expect(output).toContain("width: 12px;");
	});

	it("preserves nowrap and unrelated webkit rules instead of corrupting them", () => {
		const input = [
			".label { white-space: nowrap !important; flex-wrap: nowrap; }",
			".scroll::-webkit-scrollbar { width: 6px; }",
			".glass { -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }",
			".input { -webkit-appearance: none; appearance: none; }",
		].join("\n");

		const output = applyFirefoxCompatibility(input);

		expect(output).toBe(input);
	});
});
