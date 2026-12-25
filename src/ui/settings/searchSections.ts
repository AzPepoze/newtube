import type { Category, SeparateCategory } from "@settings/types/styleshiftTypes";

function isHeader(item: Category | SeparateCategory): item is SeparateCategory {
	return "isHeader" in item;
}

/**
 * Drops headers that have no category between them and the next header or the end.
 */
export function dropEmptyHeaders<T extends Category | SeparateCategory>(items: T[]): T[] {
	const result: T[] = [];
	let pendingHeader: T | null = null;

	for (const item of items) {
		if (isHeader(item)) {
			pendingHeader = item;
			continue;
		}
		if (pendingHeader !== null) {
			result.push(pendingHeader);
			pendingHeader = null;
		}
		result.push(item);
	}
	return result;
}
