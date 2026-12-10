import type { Setting } from "@settings/types/styleshiftTypes";

// ============================
// Types
// ============================

export type FoldHeaderState = {
	open: boolean;
	count: number;
	/** False while searching: groups stay open and the chevron is hidden. */
	interactive: boolean;
	onToggle: () => void;
};

export type FoldGroup<T> = {
	key: string;
	/** Position among the folded groups; -1 for settings before the first subText. */
	foldIndex: number;
	header: T | null;
	items: T[];
};

// ============================
// Main logic
// ============================

/** A setting that shows a live preview, rendered in the category's side column. */
export function isPreviewSetting(setting: Setting): boolean {
	return setting.type === "previewImage" || (setting.type === "custom" && setting.preview === true);
}

/** Splits settings into groups; each subText starts a folded group. Settings before the first subText are never folded. */
export function splitFoldGroups<T extends { type: string }>(settings: T[]): FoldGroup<T>[] {
	const groups: FoldGroup<T>[] = [];
	let current: FoldGroup<T> = { key: "lead", foldIndex: -1, header: null, items: [] };
	let foldIndex = 0;

	for (const setting of settings) {
		if (setting.type === "subText") {
			if (current.header || current.items.length > 0) groups.push(current);
			current = { key: `fold:${foldIndex}`, foldIndex, header: setting, items: [] };
			foldIndex++;
		} else {
			current.items.push(setting);
		}
	}

	if (current.header || current.items.length > 0) groups.push(current);
	return groups;
}

export function countVisibleItems<T>(items: T[], isVisible: (item: T) => boolean): number {
	return items.reduce((count, item) => (isVisible(item) ? count + 1 : count), 0);
}

/** Never folded: the leading group, or any group while searching. Otherwise the toggle, or the first group open by default. */
export function isGroupOpen(toggled: boolean | undefined, foldIndex: number, hasQuery: boolean): boolean {
	if (foldIndex < 0 || hasQuery) return true;
	if (toggled !== undefined) return toggled;
	return foldIndex === 0;
}
