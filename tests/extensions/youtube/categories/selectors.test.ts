// @ts-nocheck
import { expect, test } from "bun:test";
import { scopeSelectors, splitTopLevelSelectors } from "../../../../src/extensions/youtube/categories/selectors";

test("splitTopLevelSelectors splits on top-level commas and trims items", () => {
	expect(splitTopLevelSelectors(" a ,b,   c d ")).toEqual(["a", "b", "c d"]);
});

test("splitTopLevelSelectors keeps commas inside :is(), :not() and :has()", () => {
	expect(splitTopLevelSelectors(":is(.a, .b) x, :not(.c, .d) y")).toEqual([":is(.a, .b) x", ":not(.c, .d) y"]);
	expect(splitTopLevelSelectors("p:has(:is(a, b)), q")).toEqual(["p:has(:is(a, b))", "q"]);
});

test("splitTopLevelSelectors keeps commas inside attribute values", () => {
	expect(splitTopLevelSelectors('[data-x="a,b"], c')).toEqual(['[data-x="a,b"]', "c"]);
});

test("splitTopLevelSelectors ignores empty items", () => {
	expect(splitTopLevelSelectors("")).toEqual([]);
	expect(splitTopLevelSelectors("a,, b,")).toEqual(["a", "b"]);
});

test("scopeSelectors prefixes every top-level item", () => {
	expect(scopeSelectors("p q", "a, b")).toBe("p q a, p q b");
});

test("scopeSelectors appends the suffix to every item", () => {
	expect(scopeSelectors("p", "a, b", ":hover")).toBe("p a:hover, p b:hover");
	expect(scopeSelectors("", "a, b", " .child")).toBe("a .child, b .child");
});

test("scopeSelectors with an empty prefix returns the items without leading spaces", () => {
	expect(scopeSelectors("", "a, b")).toBe("a, b");
});

test("scopeSelectors keeps nested :is() lists intact", () => {
	expect(scopeSelectors("p", ":is(.a, .b), c")).toBe("p :is(.a, .b), p c");
	expect(scopeSelectors("p", ":is(:is(.a, .b), .c), d", ":hover")).toBe("p :is(:is(.a, .b), .c):hover, p d:hover");
});

test("scopeSelectors normalizes whitespace around items", () => {
	expect(scopeSelectors("p", "\n  a,\n  b  \n")).toBe("p a, p b");
});
