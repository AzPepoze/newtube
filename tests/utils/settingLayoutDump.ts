import { installDomStub } from "./domStub";
import { installSvelteStub } from "./svelteStub";
import { collectSettingEntries, collectSettingIds, DUMP_MARKER } from "./settingTree";

installDomStub();
installSvelteStub();
const { getDefaultItems } = await import("../../src/extensions/youtube/buildInItems");

const items = getDefaultItems();
const payload = {
	ids: collectSettingIds(items),
	headers: items.filter((item) => item.isHeader).map((item) => item.label),
	categories: items.filter((item) => !item.isHeader).map((item) => item.category.label),
	entries: collectSettingEntries(items).map((entry) => ({
		categoryLabel: entry.categoryLabel,
		name: entry.name ?? null,
		id: entry.item.id ?? null,
		type: entry.item.type ?? null,
		require: entry.item.require ?? null,
		hideWhenUnmet: entry.item.hideWhenUnmet === true,
	})),
};
console.log(`${DUMP_MARKER}${JSON.stringify(payload)}`);
