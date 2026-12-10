<script lang="ts">
	import type { Category, Setting } from "@settings/types/styleshiftTypes";
	import Title from "@base/Title.svelte";
	import { getCategoryParts } from "@ui/window/utils";
	import SettingRenderer from "@renderers/setting/SettingRenderer.svelte";
	import SettingsGroup from "@base/SettingsGroup.svelte";
	import AddSettingButton from "../developer/AddSettingButton.svelte";
	import { settingKeys } from "@ui/settings/listKeys";
	import { addDropTarget, removeDropTarget } from "@ui/settings/reorder";
	import { countVisibleItems, isGroupOpen, splitFoldGroups } from "@ui/settings/settingFolds";
	import { SvelteSet } from "svelte/reactivity";

	let {
		category,
		searchQuery = "",
		isDeveloperMode = false,
	}: {
		category: Category;
		searchQuery?: string;
		isDeveloperMode?: boolean;
	} = $props();

	const hasQuery = $derived(searchQuery.trim() !== "");
	const parts = $derived(getCategoryParts(category.category));
	const groups = $derived(splitFoldGroups(category.settings));
	// Reset each time the category mounts; the open state is not persisted.
	let toggledGroups = $state<Record<number, boolean>>({});
	// Settings hidden by unmet requirements are reported by their SettingRenderer.
	const visibleSettings = new SvelteSet<Setting>();

	function setVisibility(setting: Setting, visible: boolean) {
		if (visible) visibleSettings.add(setting);
		else visibleSettings.delete(setting);
	}

	function isVisibleSetting(setting: Setting) {
		return visibleSettings.has(setting);
	}

	/** Lets a setting be dropped on a category's list, so empty categories can receive settings. */
	function categoryDropZone(node: HTMLElement, target: Category) {
		const parent = node.parentElement!;
		addDropTarget(node, parent, target, "categoryList");
		return {
			update: (next: Category) => addDropTarget(node, parent, next, "categoryList"),
			destroy: () => removeDropTarget(node),
		};
	}
</script>

<SettingsGroup className="styleshift-category-frame" attrs={{ "data-category": parts.text }}>
	<Title
		text={parts.text}
		icon={parts.icon}
		rainbow={category.rainbow}
		{isDeveloperMode}
		editable={category.editable}
	/>
	<div class="styleshift-settings-items" class:grid={category.layout === "grid"} use:categoryDropZone={category}>
		{#each groups as group (group.key)}
			{@const open = isGroupOpen(toggledGroups[group.foldIndex], group.foldIndex, hasQuery)}
			{@const itemKeys = settingKeys(group.items)}
			<div class="styleshift-fold-group">
				{#if group.header}
					<SettingRenderer
						setting={group.header}
						{category}
						highlight={searchQuery}
						layout={category.layout}
						fold={{
							open,
							count: countVisibleItems(group.items, isVisibleSetting),
							interactive: !hasQuery,
							onToggle: () => (toggledGroups[group.foldIndex] = !open),
						}}
						onVisibilityChange={setVisibility}
					/>
				{/if}
				{#each group.items as setting, j (itemKeys[j])}
					<SettingRenderer
						{setting}
						{category}
						highlight={searchQuery}
						layout={category.layout}
						folded={!open}
						onVisibilityChange={setVisibility}
					/>
				{/each}
			</div>
		{/each}
		{#if isDeveloperMode && category.editable}
			<AddSettingButton {category} />
		{/if}
	</div>
</SettingsGroup>

<style lang="scss">
	/* display: contents keeps the group's rows direct flex items, so the list and grid layouts are unchanged. */
	.styleshift-fold-group {
		display: contents;
	}

	.styleshift-settings-items {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	/* Flex wrap with grow fills every row, including a partly filled last row, for any card count. */
	.styleshift-settings-items.grid {
		display: flex;
		flex-direction: row;
		flex-wrap: wrap;
		align-items: stretch;

		.styleshift-fold-group > :global(*) {
			flex: 1 1 150px;
		}
	}
</style>
