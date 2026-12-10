// @ts-nocheck
import { describe, expect, test } from "bun:test";
import {
	countVisibleItems,
	isGroupOpen,
	isPreviewSetting,
	splitFoldGroups,
} from "../../../src/ui/settings/settingFolds";

const sub = (text) => ({ type: "subText", text });
const check = (id) => ({ type: "checkbox", id, name: id });

describe("splitFoldGroups", () => {
	test("settings before the first subText form an unfolded lead group", () => {
		const a = check("a");
		const groups = splitFoldGroups([a, sub("One"), check("b")]);
		expect(groups.length).toBe(2);
		expect(groups[0].foldIndex).toBe(-1);
		expect(groups[0].header).toBeNull();
		expect(groups[0].items).toEqual([a]);
	});

	test("each subText starts a group that holds the settings after it", () => {
		const b = check("b");
		const c = check("c");
		const groups = splitFoldGroups([sub("One"), b, sub("Two"), c]);
		expect(groups.map((g) => g.foldIndex)).toEqual([0, 1]);
		expect(groups[0].header.text).toBe("One");
		expect(groups[0].items).toEqual([b]);
		expect(groups[1].header.text).toBe("Two");
		expect(groups[1].items).toEqual([c]);
	});

	test("no lead group when the list starts with a subText", () => {
		const groups = splitFoldGroups([sub("One"), check("b")]);
		expect(groups.length).toBe(1);
		expect(groups[0].foldIndex).toBe(0);
	});

	test("a subText with no settings still forms a group", () => {
		const groups = splitFoldGroups([sub("One"), sub("Two"), check("c")]);
		expect(groups.map((g) => g.items.length)).toEqual([0, 1]);
	});

	test("a list without subText has only the lead group", () => {
		const groups = splitFoldGroups([check("a"), check("b")]);
		expect(groups.length).toBe(1);
		expect(groups[0].foldIndex).toBe(-1);
		expect(groups[0].items.length).toBe(2);
	});

	test("an empty list has no groups", () => {
		expect(splitFoldGroups([])).toEqual([]);
	});

	test("group keys are unique", () => {
		const groups = splitFoldGroups([check("a"), sub("One"), sub("Two")]);
		expect(new Set(groups.map((g) => g.key)).size).toBe(groups.length);
	});
});

describe("countVisibleItems", () => {
	test("counts only items that pass the visibility check", () => {
		const items = [check("a"), check("b"), check("c")];
		expect(countVisibleItems(items, (s) => s.id !== "b")).toBe(2);
	});

	test("is zero for an empty group", () => {
		expect(countVisibleItems([], () => true)).toBe(0);
	});
});

describe("isGroupOpen", () => {
	test("the first group is open and the rest are closed by default", () => {
		expect(isGroupOpen(undefined, 0, false)).toBe(true);
		expect(isGroupOpen(undefined, 1, false)).toBe(false);
		expect(isGroupOpen(undefined, 4, false)).toBe(false);
	});

	test("a toggled group follows the toggle", () => {
		expect(isGroupOpen(false, 0, false)).toBe(false);
		expect(isGroupOpen(true, 3, false)).toBe(true);
	});

	test("the lead group is never folded", () => {
		expect(isGroupOpen(undefined, -1, false)).toBe(true);
		expect(isGroupOpen(false, -1, false)).toBe(true);
	});

	test("a search query forces every group open", () => {
		expect(isGroupOpen(false, 0, true)).toBe(true);
		expect(isGroupOpen(undefined, 2, true)).toBe(true);
	});
});

describe("isPreviewSetting", () => {
	test("a previewImage setting is a preview", () => {
		expect(isPreviewSetting({ type: "previewImage", id: "x" })).toBe(true);
	});

	test("a custom setting marked preview is a preview, found by flag not id", () => {
		expect(isPreviewSetting({ type: "custom", id: "Anything", preview: true })).toBe(true);
		expect(isPreviewSetting({ type: "custom", id: "ThumbnailPreview" })).toBe(false);
	});

	test("other settings are not previews", () => {
		expect(isPreviewSetting(check("a"))).toBe(false);
		expect(isPreviewSetting(sub("One"))).toBe(false);
	});
});
