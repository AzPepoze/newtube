<script lang="ts">
	import { getFromStorage } from "@core/storage/manager";
	import { registerSettingListener, unregisterSettingListener } from "@settings/engine/functions";
	import { onMount } from "svelte";
	import {
		DEFAULT_THUMBNAIL_PREVIEW_IMAGE,
		THUMBNAIL_PREVIEW_CARDS,
		THUMBNAIL_PREVIEW_SETTING_IDS,
		resolveThumbnailPreview,
		type ThumbnailPreviewSettings,
	} from "../thumbnailPreview";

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
	let imageFailed = $state(false);
	let revision = 0;

	$effect(() => {
		if (image) imageFailed = false;
	});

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
	const timestampStyle = $derived(
		`--preview-timestamp-width: ${resolved.timestamp.width}; --preview-timestamp-justify: ${resolved.timestamp.center ? "center" : "flex-end"};`,
	);
</script>

{#snippet thumbnail(markup: string)}
	<yt-thumbnail-view-model class="thumbnail" data-preview-media style={thumbnailStyle}>
		{#if image && !imageFailed}
			<img class="thumbnail-image" src={image} alt="" onerror={() => (imageFailed = true)} />
		{:else}
			<div class="thumbnail-image thumbnail-image-fallback"></div>
		{/if}
		{@html markup}
	</yt-thumbnail-view-model>
{/snippet}

<div class="youtube-thumbnail-preview {className}">
	{#if title}
		<div class="preview-header" data-preview-chrome>
			<span class="preview-title">{title}</span>
			<span class="preview-status">Updates live</span>
		</div>
	{/if}

	<div class="preview-list" data-preview-list>
		{#each THUMBNAIL_PREVIEW_CARDS as card (card.id)}
			<div class="preview-card" data-card-id={card.id} style={timestampStyle}>
				<span class="preview-card-label">{card.label}</span>
				{#if card.stacked}
					<yt-collection-thumbnail-view-model class="ytCollectionThumbnailViewModelHost">
						<yt-collections-stack class="ytCollectionsStackHost ytCollectionsStackHostTop">
							<div>
								<div class="ytCollectionsStackCollectionStack2" style="background-color: #8c8c8c;"></div>
								<div
									class="ytCollectionsStackCollectionStack1 ytCollectionsStackCollectionStack1Large"
									style="background-color: #8c8c8c;"
								></div>
								{@render thumbnail(card.markup)}
							</div>
						</yt-collections-stack>
					</yt-collection-thumbnail-view-model>
				{:else}
					{@render thumbnail(card.markup)}
				{/if}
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

	.preview-status {
		font-size: 10px;
		font-weight: 600;
		letter-spacing: 0.4px;
		text-transform: uppercase;
		color: var(--theme-0);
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

	.preview-card :global(.ytThumbnailBottomOverlayViewModelBadgeContainer),
	.preview-card :global(.ytThumbnailOverlayBadgeViewModelHost) {
		display: flex;
		width: 100%;
		justify-content: var(--preview-timestamp-justify);
	}

	.preview-card :global(badge-shape) {
		width: var(--preview-timestamp-width);
	}

	.preview-card :global(.ytThumbnailOverlayProgressBarHost) {
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
	}

	.thumbnail {
		position: relative;
		display: block;
		width: 100%;
		aspect-ratio: 16 / 9;
		overflow: hidden;
		background: #0f0f0f;
		isolation: isolate;
	}

	.thumbnail-image {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.thumbnail-image-fallback {
		background: #272727;
	}

	.preview-note {
		margin: 0;
		font-size: 11px;
		line-height: 1.4;
		color: var(--fg-opacity-50);
	}
</style>
