<script lang="ts">
	import type { Category, Setting } from "@settings/types/styleshiftTypes";
	import Title from "@base/Title.svelte";
	import { getCategoryParts } from "@ui/window/utils";
	import SettingRenderer from "@renderers/setting/SettingRenderer.svelte";
	import SettingsGroup from "@base/SettingsGroup.svelte";
	import AddSettingButton from "../developer/AddSettingButton.svelte";
	import { settingKeys } from "@ui/settings/listKeys";
	import { addDropTarget, removeDropTarget } from "@ui/settings/reorder";

	let {
		category,
		searchQuery = "",
		isDeveloperMode = false,
	}: {
		category: Category;
		searchQuery?: string;
		isDeveloperMode?: boolean;
	} = $props();

	/** A live preview: a previewImage, or a custom setting flagged preview. */
	function isPreviewSetting(setting: Setting): boolean {
		return setting.type === "previewImage" || (setting.type === "custom" && setting.preview === true);
	}

	const parts = $derived(getCategoryParts(category.category));
	const previews = $derived(category.settings.filter(isPreviewSetting));
	const previewKeys = $derived(settingKeys(previews));
	const rows = $derived(category.settings.filter((setting) => !isPreviewSetting(setting)));
	const rowKeys = $derived(settingKeys(rows));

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
	<div class="styleshift-category-body">
		<div class="styleshift-category-main">
			<div class="styleshift-settings-items" class:grid={category.layout === "grid"} use:categoryDropZone={category}>
				{#each rows as setting, j (rowKeys[j])}
					<SettingRenderer {setting} {category} highlight={searchQuery} layout={category.layout} />
				{/each}
				{#if isDeveloperMode && category.editable}
					<AddSettingButton {category} />
				{/if}
			</div>
		</div>

		{#if previews.length > 0}
			<div class="styleshift-category-preview">
				{#each previews as setting, p (previewKeys[p])}
					<SettingRenderer {setting} {category} highlight={searchQuery} layout={category.layout} />
				{/each}
			</div>
		{/if}
	</div>
</SettingsGroup>

<style lang="scss">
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

		> :global(*) {
			flex: 1 1 150px;
		}
	}

	.styleshift-category-body {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-width: 0;
	}

	.styleshift-category-main {
		flex: 1 1 auto;
		min-width: 0;
	}

	/* Below the container breakpoint the preview stays on top, and rows scroll under its opaque backing. */
	.styleshift-category-preview {
		order: -1;
		position: sticky;
		top: 0;
		z-index: 2;
		padding-bottom: 10px;
		box-shadow: 0 6px 10px -6px rgb(0 0 0 / 0.4);
		background: linear-gradient(var(--fg-opacity-05), var(--fg-opacity-05)), var(--window-bg);
		border-radius: 20px;
	}

	@container settings-group (min-width: 900px) {
		.styleshift-category-body {
			flex-direction: row;
			align-items: flex-start;
		}

		.styleshift-category-preview {
			order: 0;
			top: 12px;
			width: 380px;
			flex: none;
			align-self: flex-start;
			background: none;
			padding-bottom: 0;
			box-shadow: none;
		}
	}
</style>
