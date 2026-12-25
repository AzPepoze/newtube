<script lang="ts">
	import { getFromStorage } from "@core/storage/manager";
	import { registerSettingListener, unregisterSettingListener } from "@settings/engine/functions";
	import { onMount } from "svelte";
	import {
		DEFAULT_THUMBNAIL_PREVIEW_IMAGE,
		THUMBNAIL_PREVIEW_SETTING_IDS,
		resolveThumbnailPreview,
		type ThumbnailPreviewSettings,
	} from "../thumbnailPreview";
	import { renderThumbnailPreviewMarkup, THUMBNAIL_PREVIEW_CARDS } from "../thumbnailPreviewCards";

	let {
		settings = null,
		image = DEFAULT_THUMBNAIL_PREVIEW_IMAGE,
		title = "Thumbnail Preview",
		interactive = true,
		className = "",
	}: {
		settings?: ThumbnailPreviewSettings | null;
		image?: string;
		title?: string;
		interactive?: boolean;
		className?: string;
	} = $props();

	let storedSettings = $state<ThumbnailPreviewSettings | null>(null);
	let revision = 0;

	async function reload() {
		const token = ++revision;
		const pairs = await Promise.all(
			THUMBNAIL_PREVIEW_SETTING_IDS.map(async (id) => [id, await getFromStorage(id)] as const),
		);
		if (token !== revision) return;
		storedSettings = Object.fromEntries(pairs) as ThumbnailPreviewSettings;
	}

	onMount(() => {
		if (settings) return;

		void reload();

		let queued = false;
		const onChange = () => {
			if (queued) return;
			queued = true;
			queueMicrotask(() => {
				queued = false;
				void reload();
			});
		};

		for (const id of THUMBNAIL_PREVIEW_SETTING_IDS) {
			registerSettingListener(id, onChange);
		}

		return () => {
			revision++;
			for (const id of THUMBNAIL_PREVIEW_SETTING_IDS) {
				unregisterSettingListener(id, onChange);
			}
		};
	});

	const resolved = $derived(resolveThumbnailPreview(settings ?? storedSettings));
	const thumbnailStyle = $derived(`border-radius: ${resolved.thumbnailRadius}px;`);
</script>

<div class="youtube-thumbnail-preview {className}">
	{#if title}
		<div class="preview-header" data-preview-chrome>
			<span class="preview-title">{title}</span>
		</div>
	{/if}

	<div class="preview-list" data-preview-list>
		{#each THUMBNAIL_PREVIEW_CARDS as card (card.id)}
			<div class="preview-card" data-card-id={card.id}>
				<span class="preview-card-label">{card.label}</span>
				<div class="preview-media" style={thumbnailStyle}>
					{@html renderThumbnailPreviewMarkup(card, image)}
				</div>
			</div>
		{/each}
	</div>

	{#if interactive}
		<p class="preview-note" data-preview-chrome>Hover the thumbnail to test the glow and hide-on-hover settings.</p>
	{/if}
</div>

<style lang="scss">
	.youtube-thumbnail-preview {
		display: flex;
		flex-direction: column;
		gap: 10px;
		width: 100%;
		max-width: 760px;
		height: 100%;
		margin-inline: auto;
	}

	.preview-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
	}

	.preview-title {
		font-size: 11px;
		font-weight: 600;
		letter-spacing: 0.5px;
		text-transform: uppercase;
		color: var(--fg-opacity-60);
	}

	.preview-list {
		display: flex;
		flex-direction: column;
		gap: 12px;
		max-height: 100%;
		overflow-y: auto;
	}

	.preview-card {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.preview-card-label {
		font-size: 11px;
		font-weight: 600;
		letter-spacing: 0.5px;
		text-transform: uppercase;
		color: var(--fg-opacity-60);
	}

	.preview-media {
		overflow: hidden;
	}

	.preview-note {
		margin: 0;
		font-size: 11px;
		line-height: 1.4;
		color: var(--fg-opacity-50);
	}
</style>
