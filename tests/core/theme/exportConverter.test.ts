// @ts-nocheck -- Bun's test globals are not part of the extension TypeScript program.
import { expect, test } from "bun:test";
import {
	convertToExportSetting,
	fromPersistedSetting,
	toPersistedSetting,
} from "../../../src/core/theme/exportConverter";

const canonicalSetting = {
	type: "checkbox",
	id: "TestSetting",
	name: "Test Setting",
	value: true,
};

test("accepts a canonical setting and round-trips it unchanged", () => {
	const persisted = toPersistedSetting(structuredClone(canonicalSetting));
	expect(fromPersistedSetting(persisted)).toEqual(canonicalSetting);
});

test.each(["Selector", "Highlight_color", "setup_"])(
	"rejects legacy field %s instead of exporting what import rejects",
	(legacyField) => {
		const setting = { ...structuredClone(canonicalSetting), nested: { [legacyField]: "legacy" } };
		expect(() => toPersistedSetting(setting)).toThrow("Migration required");
	},
);

test("convertToExportSetting splits executable CSS into its own file", async () => {
	const files = new Map();
	const setting = { ...structuredClone(canonicalSetting), enableCss: ".test { color: red; }" };

	const persisted = await convertToExportSetting(setting, async (fileName, fileData) => {
		files.set(fileName, fileData);
	});

	expect(files.get("enableCss.css")).toBe(".test { color: red; }");
	expect(persisted.enableCss).toBeUndefined();
	expect(persisted.id).toBe("TestSetting");
});
