<script lang="ts">
	import type { Category, Setting } from "@settings/types/styleshiftTypes";
	import Title from "@base/Title.svelte";
	import { getCategoryParts } from "@ui/window/utils";
	import SettingRenderer from "@renderers/setting/SettingRenderer.svelte";
	import SettingsGroup from "@base/SettingsGroup.svelte";
	import AddSettingButton from "../developer/AddSettingButton.svelte";
	import { settingKeys } from "@ui/settings/listKeys";
	import { addDropTarget, removeDropTarget } from "@ui/settings/reorder";
	import { PREVIEW_PLACEMENT, previewCardWidth, previewMaxHeight } from "@ui/settings/previewPlacement";
	import { floatingPreview, type PreviewSectionData } from "@ui/settings/floatingPreview.svelte";
	import { GROUP_VISIBILITY, isGroupHeader, startsHidden, visibleGroupHeaders } from "@ui/settings/groupVisibility";
	import { SvelteMap } from "svelte/reactivity";
	import { setContext } from "svelte";

	const PREVIEW_WIDTH_VAR = "--preview-card-width";

	let {
		category,
		searchQuery = "",
		isDeveloperMode = false,
	}: {
		category: Category;
		searchQuery?: string;
		isDeveloperMode?: boolean;
	} = $props();

	let viewportHeight = $state(0);
	let bodyWidth = $state(0);
	let chromeHeight = $state(0);
	const maxHeight = $derived(previewMaxHeight(viewportHeight));
	const cardWidth = $derived(
		previewCardWidth({
			availableWidth: bodyWidth,
			maxHeight,
			chromeHeight,
			aspect: PREVIEW_PLACEMENT.previewAspect,
		}),
	);
	const previewStyle = $derived(`--preview-gap: ${PREVIEW_PLACEMENT.gap}px; --preview-card-width: ${cardWidth}px;`);

	/** A live preview: a previewImage, or a custom setting flagged preview. */
	function isPreviewSetting(setting: Setting): boolean {
		return setting.type === "previewImage" || (setting.type === "custom" && setting.preview === true);
	}

	const parts = $derived(getCategoryParts(category.category));
	const previews = $derived(category.settings.filter(isPreviewSetting));
	const previewKeys = $derived(settingKeys(previews));
	const hiddenBySetting = new SvelteMap<Setting, boolean>();
	setContext(GROUP_VISIBILITY, {
		set: (setting: Setting, hidden: boolean) => hiddenBySetting.set(setting, hidden),
		delete: (setting: Setting) => hiddenBySetting.delete(setting),
	});
	const isSettingHiddenNow = (setting: Setting) => hiddenBySetting.get(setting) ?? startsHidden(setting);
	const shownHeaders = $derived(visibleGroupHeaders(category.settings, isSettingHiddenNow));
	const isHiddenHeader = (setting: Setting) => isGroupHeader(setting) && !shownHeaders.has(setting);
	const rows = $derived(category.settings.filter((setting) => !isPreviewSetting(setting) && !isHiddenHeader(setting)));
	const rowKeys = $derived(settingKeys(rows));
	const sectionData = $derived<PreviewSectionData | null>(
		previews.length > 0 ? { category, previews, highlight: searchQuery } : null,
	);

	/** Tracks the settings scroll viewport and this body's width, so the in-list fallback card scales with the window. */
	function measureViewport(node: HTMLElement) {
		const scroller = node.closest<HTMLElement>(".styleshift-scrollable");
		if (!scroller) return {};
		const observer = new ResizeObserver(() => {
			viewportHeight = scroller.clientHeight;
			bodyWidth = node.clientWidth;
		});
		observer.observe(scroller);
		observer.observe(node);
		return { destroy: () => observer.disconnect() };
	}

	/**
	 * Sums the header and note heights (marked data-preview-chrome). It probes at the available width,
	 * not the card's own width, so a narrow card cannot wrap its note and shrink itself to zero.
	 */
	function measureChrome(card: HTMLElement, availableWidth: number) {
		let probeWidth = availableWidth;
		const measure = () => {
			const previous = card.style.getPropertyValue(PREVIEW_WIDTH_VAR);
			card.style.setProperty(PREVIEW_WIDTH_VAR, `${probeWidth}px`);
			const parts = card.querySelectorAll<HTMLElement>("[data-preview-chrome]");
			chromeHeight = [...parts].reduce((sum, part) => sum + part.offsetHeight, 0);
			card.style.setProperty(PREVIEW_WIDTH_VAR, previous);
		};
		const observer = new ResizeObserver(measure);
		observer.observe(card);
		measure();
		return {
			update: (next: number) => {
				probeWidth = next;
				measure();
			},
			destroy: () => observer.disconnect(),
		};
	}

	/** Registers this section with the floating card while its preview data is set. */
	function floatingSection(node: HTMLElement, data: PreviewSectionData | null) {
		const handle = floatingPreview.registerSection(node, data);
		return { update: handle.update, destroy: handle.destroy };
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
		<div class="styleshift-category-preview" style={previewStyle} use:measureChrome={bodyWidth}>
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
	<div class="styleshift-category-body" use:measureViewport use:floatingSection={sectionData}>
		{#if floatingPreview.mode === "inline"}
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
		top: 0;
		z-index: 2;
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		width: var(--preview-card-width);
		min-width: 0;
		max-width: 100%;
		margin-inline: auto;
		background: linear-gradient(var(--fg-opacity-05), var(--fg-opacity-05)), var(--window-bg);
		border-radius: 20px;
		box-shadow: 0 6px 10px -6px rgb(0 0 0 / 0.4);
		padding-bottom: 10px;

		> :global(*) {
			width: 100%;
			min-width: 0;
		}
	}
</style>
