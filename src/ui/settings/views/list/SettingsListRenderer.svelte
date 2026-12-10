<script lang="ts">
	import type { Category, SeparateCategory } from "@settings/types/styleshiftTypes";
	import SettingsCategory from "./SettingsCategory.svelte";
	import { categoryKey } from "@ui/settings/listKeys";

	let {
		items = [],
		searchQuery = "",
		isDeveloperMode = false,
	}: {
		items: (Category | SeparateCategory)[];
		searchQuery?: string;
		isDeveloperMode?: boolean;
	} = $props();

	function isHeaderItem(item: Category | SeparateCategory): item is SeparateCategory {
		return "isHeader" in item;
	}
</script>

{#each items as item (categoryKey(item))}
	{#if isHeaderItem(item)}
		<div class="styleshift-category-separator"></div>
	{:else}
		<SettingsCategory category={item} {searchQuery} {isDeveloperMode} />
	{/if}
{/each}

<style lang="scss">
	.styleshift-category-separator {
		height: 1px;
		background: var(--fg-opacity-10);
		margin: 20px 0 10px;
	}
</style>
