// ============================
// Types
// ============================

export const DUMP_MARKER = "SETTING_LAYOUT_JSON:";
export const CSS_DUMP_MARKER = "SETTING_CSS_JSON:";

export type SettingEntry = { categoryLabel: string; name?: string; item: Record<string, unknown> };

// ============================
// Helpers
// ============================

const NESTED_KEYS = ["settings", "children", "items"];
const CSS_KEY_PATTERN = /Css$/;

function cssStringsOf(record: Record<string, unknown>, out: string[]): void {
	for (const [key, value] of Object.entries(record)) {
		if (CSS_KEY_PATTERN.test(key) && typeof value === "string") out.push(value);
	}
	if (!Array.isArray(record.options)) return;
	for (const option of record.options) {
		if (option && typeof option === "object") cssStringsOf(option as Record<string, unknown>, out);
	}
}

function walkCss(items: unknown[], out: string[]): void {
	for (const item of items) {
		if (!item || typeof item !== "object") continue;
		const record = item as Record<string, unknown>;
		cssStringsOf(record, out);
		for (const key of NESTED_KEYS) {
			if (Array.isArray(record[key])) walkCss(record[key] as unknown[], out);
		}
	}
}

function walkItems(items: unknown[], categoryLabel: string, out: SettingEntry[]): void {
	for (const item of items) {
		if (!item || typeof item !== "object") continue;
		const record = item as Record<string, unknown>;
		if (record.type !== "subText" && record.type !== "group" && record.isHeader !== true) {
			out.push({ categoryLabel, name: record.name as string | undefined, item: record });
		}
		for (const key of NESTED_KEYS) {
			if (Array.isArray(record[key])) walkItems(record[key] as unknown[], categoryLabel, out);
		}
	}
}

// ============================
// Main logic
// ============================

export function collectSettingEntries(sidebarItems: unknown[]): SettingEntry[] {
	const out: SettingEntry[] = [];
	for (const entry of sidebarItems) {
		const record = entry as Record<string, unknown>;
		if (record.isHeader === true) continue;
		const categoryLabel = (record.category as { label: string }).label;
		walkItems((record.settings as unknown[]) ?? [], categoryLabel, out);
	}
	return out;
}

export function collectSettingCss(sidebarItems: unknown[]): string[] {
	const out: string[] = [];
	for (const entry of sidebarItems) {
		const record = entry as Record<string, unknown>;
		if (record.isHeader === true) continue;
		cssStringsOf(record, out);
		walkCss((record.settings as unknown[]) ?? [], out);
	}
	return out;
}

export function collectSettingIds(sidebarItems: unknown[]): string[] {
	const ids = collectSettingEntries(sidebarItems)
		.map((entry) => entry.item.id)
		.filter((id): id is string => typeof id === "string");
	return [...new Set(ids)].sort();
}
