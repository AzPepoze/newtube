<script lang="ts">
	import { getFromStorage } from "@core/storage/manager";
	import { registerSettingListener, unregisterSettingListener } from "@settings/engine/functions";
	import CapsuleTabs from "@ui/window/views/CapsuleTabs.svelte";
	import { onMount } from "svelte";
	import {
		DEFAULT_THUMBNAIL_PREVIEW_IMAGE,
		THUMBNAIL_PREVIEW_SETTING_IDS,
		resolveThumbnailPreview,
		type ThumbnailPreviewSettings,
	} from "../thumbnailPreview";

	let {
		settings = null,
		variant = "video",
		image = DEFAULT_THUMBNAIL_PREVIEW_IMAGE,
		title = "Thumbnail Preview",
		timeLabel = "1:24",
		liveLabel = "LIVE",
		interactive = true,
		showVariantToggle = false,
		className = "",
	}: {
		settings?: ThumbnailPreviewSettings | null;
		variant?: "video" | "live";
		image?: string;
		title?: string;
		timeLabel?: string;
		liveLabel?: string;
		interactive?: boolean;
		showVariantToggle?: boolean;
		className?: string;
	} = $props();

	let storedSettings = $state<ThumbnailPreviewSettings | null>(null);
	// svelte-ignore state_referenced_locally
	let selectedVariantId = $state<string>(variant);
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

	const activeVariant = $derived((showVariantToggle ? selectedVariantId : variant) as "video" | "live");
	const variantOptions = [
		{ id: "video", label: "Video" },
		{ id: "live", label: "Live" },
	];
	const resolved = $derived(resolveThumbnailPreview(settings ?? storedSettings));
	const badgeStyle = $derived(`
		height: ${resolved.timestamp.height}px;
		width: ${resolved.timestamp.width};
		max-width: 100%;
		border-radius: ${resolved.timestamp.radius}px;
		background: ${resolved.timestamp.background};
		color: ${resolved.timestamp.color};
		border: ${resolved.timestamp.border};
		box-shadow: ${resolved.timestamp.shadow};
		line-height: ${resolved.timestamp.height}px;
	`);
	const liveStyle = $derived(`
		height: ${resolved.timestamp.height}px;
		border-radius: ${resolved.timestamp.radius}px;
		background: ${resolved.liveBadge.background};
		color: ${resolved.liveBadge.color};
	`);
	const badgeContainerStyle = $derived(`
		padding: 0 8px ${resolved.timestamp.bottomGap}px;
	`);
	const thumbnailStyle = $derived(`
		border-radius: ${resolved.thumbnailRadius}px;
		--hover-color: ${resolved.hover.borderColor};
		--click-color: ${resolved.hover.clickColor};
		--hover-width: ${resolved.hover.borderWidth}px;
		--progress-background: ${resolved.progress.background};
	`);
</script>

<div class="youtube-thumbnail-preview {className}">
	{#if title}
		<div class="preview-header" data-preview-chrome>
			<span class="preview-title">{title}</span>
			{#if showVariantToggle}
				<CapsuleTabs options={variantOptions} bind:activeId={selectedVariantId} />
			{:else}
				<span class="preview-status">Updates live</span>
			{/if}
		</div>
	{/if}

	<div
		class="thumbnail"
		data-preview-media
		class:interactive
		class:hover-enabled={resolved.hover.enabled}
		class:hide-time-on-hover={resolved.timestamp.hideOnHover}
		style={thumbnailStyle}
	>
		{#if image && !imageFailed}
			<img class="thumbnail-image" src={image} alt="" onerror={() => (imageFailed = true)} />
		{:else}
			<div class="thumbnail-image thumbnail-image-fallback"></div>
		{/if}

		<div class="thumbnail-overlay">
			<div class="progress-track" aria-hidden="true">
				<span class="progress-played"></span>
			</div>

			<div class="badge-container" class:centered={resolved.timestamp.center} style={badgeContainerStyle}>
				{#if activeVariant === "live"}
					<div class="timestamp live" style={liveStyle}>{liveLabel}</div>
				{:else}
					<div class="timestamp" style={badgeStyle}>{timeLabel}</div>
				{/if}
			</div>
		</div>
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

	.thumbnail {
		position: relative;
		display: block;
		width: 100%;
		aspect-ratio: 16 / 9;
		overflow: hidden;
		background: #0f0f0f;
		isolation: isolate;
		transition:
			outline-color 0.15s ease,
			box-shadow 0.15s ease;
	}

	.thumbnail.interactive.hover-enabled:hover {
		outline: var(--hover-width) solid var(--hover-color);
		box-shadow: 0 0 15px var(--hover-color);
	}

	.thumbnail.interactive.hover-enabled:active {
		outline-color: var(--click-color);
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

	.thumbnail-overlay {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: flex-end;
		justify-content: flex-end;
		pointer-events: none;
	}

	.badge-container {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: flex-end;
		justify-content: flex-end;
		box-sizing: border-box;
		width: 100%;
	}

	.badge-container.centered {
		justify-content: center;
	}

	.progress-track {
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
		height: 4px;
		background: rgba(0, 0, 0, 0.45);
	}

	.progress-played {
		display: block;
		width: 38%;
		height: 100%;
		background: var(--progress-background);
	}

	.timestamp {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		max-width: 100%;
		padding: 0 4px;
		font-size: 12px;
		font-weight: 500;
		white-space: nowrap;
		pointer-events: none;
		transition:
			opacity 0.2s ease-out,
			transform 0.2s ease-out;
	}

	.timestamp.live {
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.5px;
	}

	.hide-time-on-hover.interactive:hover .timestamp {
		opacity: 0;
		transform: translateY(5px);
	}

	.preview-note {
		margin: 0;
		font-size: 11px;
		line-height: 1.4;
		color: var(--fg-opacity-50);
	}
</style>
