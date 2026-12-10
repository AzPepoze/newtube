<script lang="ts">
	import type { Category, Setting } from "@settings/types/styleshiftTypes";
	import Title from "@base/Title.svelte";
	import { getCategoryParts } from "@ui/window/utils";
	import SettingRenderer from "@renderers/setting/SettingRenderer.svelte";
	import SettingsGroup from "@base/SettingsGroup.svelte";
	import AddSettingButton from "../developer/AddSettingButton.svelte";
	import { settingKeys } from "@ui/settings/listKeys";
	import { addDropTarget, removeDropTarget } from "@ui/settings/reorder";
	import {
		PREVIEW_PLACEMENT,
		pickPreviewPlacement,
		previewCardWidth,
		previewMaxHeight,
		type ViewportSize,
	} from "@ui/settings/previewPlacement";

	let {
		category,
		searchQuery = "",
		isDeveloperMode = false,
	}: {
		category: Category;
		searchQuery?: string;
		isDeveloperMode?: boolean;
	} = $props();

	let viewport = $state<ViewportSize>({ width: 0, height: 0 });
	let bodyWidth = $state(0);
	const placement = $derived(pickPreviewPlacement(viewport));
	const maxHeight = $derived(previewMaxHeight(placement, viewport.height));
	const cardWidth = $derived(
		previewCardWidth({
			availableWidth: placement === "side" ? PREVIEW_PLACEMENT.sideColumnWidth : bodyWidth,
			maxHeight,
			aspect: PREVIEW_PLACEMENT.previewAspect,
		}),
	);
	const previewStyle = $derived(
		`--preview-max-height: ${maxHeight}px; --preview-gap: ${PREVIEW_PLACEMENT.gap}px; --preview-card-width: ${cardWidth}px;`,
	);

	/** A live preview: a previewImage, or a custom setting flagged preview. */
	function isPreviewSetting(setting: Setting): boolean {
		return setting.type === "previewImage" || (setting.type === "custom" && setting.preview === true);
	}

	const parts = $derived(getCategoryParts(category.category));
	const previews = $derived(category.settings.filter(isPreviewSetting));
	const previewKeys = $derived(settingKeys(previews));
	const rows = $derived(category.settings.filter((setting) => !isPreviewSetting(setting)));
	const rowKeys = $derived(settingKeys(rows));

	/** Tracks the settings scroll viewport and this body's width, so the preview card scales with the window. */
	function measureViewport(node: HTMLElement) {
		const scroller = node.closest<HTMLElement>(".styleshift-scrollable");
		if (!scroller) return {};
		const observer = new ResizeObserver(() => {
			viewport = { width: scroller.clientWidth, height: scroller.clientHeight };
			bodyWidth = node.clientWidth;
		});
		observer.observe(scroller);
		observer.observe(node);
		return { destroy: () => observer.disconnect() };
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

{#snippet previewBlock()}
	{#if previews.length > 0}
		<div class="styleshift-category-preview styleshift-preview-{placement}" style={previewStyle}>
			{#each previews as setting, p (previewKeys[p])}
				<SettingRenderer {setting} {category} highlight={searchQuery} layout={category.layout} />
			{/each}
		</div>
	{/if}
{/snippet}

<SettingsGroup className="styleshift-category-frame" attrs={{ "data-category": parts.text }}>
	<Title
		text={parts.text}
		icon={parts.icon}
		rainbow={category.rainbow}
		{isDeveloperMode}
		editable={category.editable}
	/>
	<div class="styleshift-category-body styleshift-body-{placement}" use:measureViewport>
		{#if placement === "top"}
			{@render previewBlock()}
		{/if}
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
		{#if placement !== "top"}
			{@render previewBlock()}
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

	/* The preview is scoped to its category body, so it scrolls away after the section ends. */
	.styleshift-category-preview {
		position: sticky;
		z-index: 2;
		display: flex;
		justify-content: center;
		box-sizing: border-box;
		width: var(--preview-card-width);
		max-width: 100%;
		margin-inline: auto;
		max-height: var(--preview-max-height);
		overflow: hidden;
		background: linear-gradient(var(--fg-opacity-05), var(--fg-opacity-05)), var(--window-bg);
		border-radius: 20px;
	}

	.styleshift-preview-top {
		top: 0;
		padding-bottom: 10px;
		box-shadow: 0 6px 10px -6px rgb(0 0 0 / 0.4);
	}

	.styleshift-preview-bottom {
		bottom: 0;
		padding-top: 10px;
		box-shadow: 0 -6px 10px -6px rgb(0 0 0 / 0.4);
	}

	.styleshift-preview-side {
		top: var(--preview-gap);
		margin-inline: 0;
		flex: none;
		align-self: flex-start;
		background: none;
	}

	.styleshift-body-side {
		flex-direction: row;
		align-items: flex-start;
	}
</style>
