// @ts-nocheck -- Bun's test globals are not part of the extension TypeScript program.
import { expect, test } from "bun:test";
import JSZip from "jszip";
import { installThemeZipMocks } from "../../utils/themeZipMocks";

installThemeZipMocks();

const { parseStyleShiftZip } = await import("../../../src/core/shared/importExport");

async function zipFile(files: Record<string, string>, name = "broken.zip") {
	const zip = new JSZip();
	for (const [path, content] of Object.entries(files)) zip.file(path, content);
	return new File([await zip.generateAsync({ type: "uint8array" })], name, { type: "application/zip" });
}

test("rejects bytes that are not a ZIP archive with a readable message", async () => {
	const file = new File([new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 200, 201])], "broken.zip");
	await expect(parseStyleShiftZip(file)).rejects.toThrow(/^Could not read "broken\.zip" as a ZIP file: /);
});

test("rejects an archive with neither currentSettings.json nor addOnStyleShiftItems", async () => {
	const file = await zipFile({ "readme.txt": "not a theme" });
	await expect(parseStyleShiftZip(file)).rejects.toThrow(
		'"broken.zip" is not a NewTube theme archive: no currentSettings.json or addOnStyleShiftItems were found.',
	);
});

test("rejects currentSettings.json that is not valid JSON, naming the file and the parser error", async () => {
	const file = await zipFile({ "currentSettings.json": "{bad" });
	await expect(parseStyleShiftZip(file)).rejects.toThrow(/^"currentSettings\.json" is not valid JSON: \S/);
});

test("rejects a category config.json that is not valid JSON, naming the file and the parser error", async () => {
	const file = await zipFile({ "addOnStyleShiftItems/Cat/config.json": "{bad" });
	await expect(parseStyleShiftZip(file)).rejects.toThrow(
		/^"addOnStyleShiftItems\/Cat\/config\.json" is not valid JSON: \S/,
	);
});
