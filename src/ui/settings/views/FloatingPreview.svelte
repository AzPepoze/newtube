<script lang="ts">
	import SettingRenderer from "@renderers/setting/SettingRenderer.svelte";
	import { floatingPreview } from "@ui/settings/floatingPreview.svelte";
	import { settingKeys } from "@ui/settings/listKeys";

	const section = $derived(floatingPreview.section);
	const placement = $derived(floatingPreview.placement);
	const previewKeys = $derived(section ? settingKeys(section.previews) : []);
	const cardStyle = $derived(
		placement
			? `left: ${placement.x}px; top: ${placement.y}px; width: ${placement.width}px; max-height: ${placement.maxHeight}px;`
			: "",
	);
	const isShown = $derived(floatingPreview.visible && placement !== null);
	const side = $derived(placement ? placement.side : null);
</script>

<div class="styleshift-floating-preview" class:shown={isShown} data-side={side} style={cardStyle}>
	{#if section}
		{#each section.previews as setting, p (previewKeys[p])}
			<SettingRenderer
				{setting}
				category={section.category}
				highlight={section.highlight}
				layout={section.category.layout}
			/>
		{/each}
	{/if}
</div>

<style lang="scss">
	.styleshift-floating-preview {
		position: fixed;
		z-index: 9999;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		min-width: 0;
		overflow-y: auto;
		padding: 10px;
		background: linear-gradient(var(--fg-opacity-05), var(--fg-opacity-05)), var(--window-bg);
		backdrop-filter: var(--window-blur) var(--window-saturate);
		-webkit-backdrop-filter: var(--window-blur) var(--window-saturate);
		border: 1px solid var(--fg-opacity-10);
		border-radius: 12px;
		box-shadow: 0 20px 50px var(--shadow-color);
		opacity: 0;
		pointer-events: none;
		transition:
			transform 160ms ease-in,
			opacity 160ms ease-in;

		> :global(*) {
			width: 100%;
			min-width: 0;
		}

		&[data-side="right"] {
			border-radius: 0 12px 12px 0;
		}

		&[data-side="left"] {
			border-radius: 12px 0 0 12px;
		}

		&[data-side="below"] {
			border-radius: 0 0 12px 12px;
		}

		&[data-side="above"] {
			border-radius: 12px 12px 0 0;
		}

		&[data-side="right"]:not(.shown) {
			transform: translateX(-100%);
		}

		&[data-side="left"]:not(.shown) {
			transform: translateX(100%);
		}

		&.shown {
			opacity: 1;
			pointer-events: auto;
			transition:
				transform 200ms ease-out,
				opacity 200ms ease-out;
		}

		@media (prefers-reduced-motion: reduce) {
			transition: opacity 160ms ease-in;

			&.shown {
				transition: opacity 200ms ease-out;
			}

			&[data-side]:not(.shown) {
				transform: none;
			}
		}
	}
</style>
