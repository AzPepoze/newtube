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
	const isLive = $derived(activeVariant === "live");
	const badgeLabel = $derived(isLive ? liveLabel : timeLabel);
	const badgeClass = $derived(
		isLive
			? "ytBadgeShapeHost ytBadgeShapeThumbnailLive ytBadgeShapeThumbnailBadge ytBadgeShapeModern ytBadgeShapeTypography"
			: "ytBadgeShapeHost ytBadgeShapeThumbnailDefault ytBadgeShapeThumbnailBadge ytBadgeShapeModern ytBadgeShapeTypography",
	);
	const thumbnailStyle = $derived(`border-radius: ${resolved.thumbnailRadius}px;`);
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

	<yt-thumbnail-view-model class="thumbnail" data-preview-media style={thumbnailStyle}>
		{#if image && !imageFailed}
			<img class="thumbnail-image" src={image} alt="" onerror={() => (imageFailed = true)} />
		{:else}
			<div class="thumbnail-image thumbnail-image-fallback"></div>
		{/if}

		<yt-thumbnail-bottom-overlay-view-model class="ytThumbnailBottomOverlayViewModelHost">
			<div class="ytThumbnailBottomOverlayViewModelBadgeContainer ytThumbnailBottomOverlayViewModelBadgeContainerLarge">
				<yt-thumbnail-badge-view-model class="ytThumbnailBadgeViewModelHost ytThumbnailBottomOverlayViewModelBadge">
					<badge-shape class={badgeClass}>
						<div class="ytBadgeShapeText">{badgeLabel}</div>
					</badge-shape>
				</yt-thumbnail-badge-view-model>
			</div>
		</yt-thumbnail-bottom-overlay-view-model>

		<yt-thumbnail-overlay-progress-bar-view-model
			class="ytThumbnailOverlayProgressBarHost ytThumbnailOverlayProgressBarHostMedium"
		>
			<div class="ytThumbnailOverlayProgressBarHostProgressBar">
				<div
					class="ytThumbnailOverlayProgressBarHostProgressBarLeftSegment ytThumbnailOverlayProgressBarHostProgressBarSegment ytThumbnailOverlayProgressBarHostProgressBarInactiveSegment"
					style="width: 0%;"
				></div>
				<div class="ytThumbnailOverlayProgressBarHostProgressBarContainer" style="width: 38%;">
					<div
						class="ytThumbnailOverlayProgressBarHostProgressBarSegment ytThumbnailOverlayProgressBarHostWatchedProgressBarSegment ytThumbnailOverlayProgressBarHostProgressBarActiveSegment"
					></div>
				</div>
				<div
					class="ytThumbnailOverlayProgressBarHostProgressBarRightSegment ytThumbnailOverlayProgressBarHostProgressBarSegment ytThumbnailOverlayProgressBarHostProgressBarInactiveSegment"
				></div>
			</div>
		</yt-thumbnail-overlay-progress-bar-view-model>
	</yt-thumbnail-view-model>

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

	.ytThumbnailOverlayProgressBarHost {
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
	}

	.preview-note {
		margin: 0;
		font-size: 11px;
		line-height: 1.4;
		color: var(--fg-opacity-50);
	}
</style>
