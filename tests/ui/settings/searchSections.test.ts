// @ts-nocheck -- Bun's test globals are not part of the extension TypeScript program.
import { expect, test } from "bun:test";
import { dropEmptyHeaders } from "../../../src/ui/settings/searchSections";

function header(label) {
	return { isHeader: true, label };
}

function category(name) {
	return { category: name, settings: [] };
}

function labels(items) {
	return items.map((item) => ("isHeader" in item ? `#${item.label}` : item.category));
}

test("keeps headers followed by categories", () => {
	const items = [header("First"), category("A"), header("Second"), category("B")];
	expect(labels(dropEmptyHeaders(items))).toEqual(["#First", "A", "#Second", "B"]);
});

test("drops leading, middle and trailing empty headers", () => {
	const items = [header("Top"), header("Middle"), category("A"), header("Bottom")];
	expect(labels(dropEmptyHeaders(items))).toEqual(["#Middle", "A"]);
});

test("keeps only the header directly before a category run", () => {
	const items = [
		header("One"),
		header("Two"),
		header("Three"),
		category("A"),
		header("Four"),
		header("Five"),
		category("B"),
	];
	expect(labels(dropEmptyHeaders(items))).toEqual(["#Three", "A", "#Five", "B"]);
});

test("returns an empty list when only headers remain", () => {
	const items = [header("One"), header("Two")];
	expect(dropEmptyHeaders(items)).toEqual([]);
});

test("passes through items without headers in order", () => {
	const items = [category("A"), category("B"), category("C")];
	expect(dropEmptyHeaders(items)).toEqual(items);
});

test("preserves category identity and order", () => {
	const first = category("A");
	const second = category("B");
	const third = category("C");
	const result = dropEmptyHeaders([category("X"), header("Kept"), third, first, second, header("Dropped")]);
	expect(result[0]).toEqual(category("X"));
	expect(result[1]).toEqual(header("Kept"));
	expect(result.slice(2)).toEqual([third, first, second]);
	expect(result[2]).toBe(third);
	expect(result[3]).toBe(first);
	expect(result[4]).toBe(second);
});
