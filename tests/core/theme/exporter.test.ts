// @ts-nocheck -- Bun's test globals are not part of the extension TypeScript program.
import { beforeEach, expect, test } from "bun:test";
import { downloadedFiles, installThemeZipMocks } from "../../utils/themeZipMocks";

installThemeZipMocks();

const { exportThemeAsZip } = await import("../../../src/core/theme/exporter");
const { parseStyleShiftZip } = await import("../../../src/core/shared/importExport");

const themeData = {
	currentSettings: {
		DarkMode: true,
		AccentColor: "#ff0000",
		FontSize: 14,
	},
	addOnStyleShiftItems: [
		{
			category: { icon: "palette", label: "My Custom Category" },
			rainbow: false,
			selector: "",
			settings: [
				{
					type: "checkbox",
					id: "CustomToggle",
					name: "Custom toggle",
					value: true,
					enableCss: ".custom-toggle { color: red; }",
				},
				{
					type: "button",
					id: "CustomButton",
					name: "Custom button",
					value: false,
					clickFunction: "() => { console.log('clicked'); }",
				},
			],
		},
	],
};

beforeEach(() => {
	downloadedFiles.length = 0;
});

test("ZIP export then import returns the same settings and custom code", async () => {
	await exportThemeAsZip("My Theme", structuredClone(themeData));
	expect(downloadedFiles.map((file) => file.name)).toEqual(["My Theme.zip"]);

	const imported = await parseStyleShiftZip(downloadedFiles[0].blob);

	expect(imported.currentSettings).toEqual(themeData.currentSettings);
	expect(imported.addOnStyleShiftItems).toEqual(themeData.addOnStyleShiftItems);
});
