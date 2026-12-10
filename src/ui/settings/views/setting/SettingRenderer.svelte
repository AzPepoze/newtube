<script lang="ts">
	import type { Category, Setting } from "@settings/types/styleshiftTypes";
	import { createHoverPreviewConfig, HOVER_PREVIEW_CONTEXT, type HoverPreviewContext } from "@ui/settings/hoverPreview";
	import { onDestroy, setContext, tick, untrack } from "svelte";
	import { fade } from "svelte/transition";
	import { sleep } from "@/core/shared/utilities";
	import { addDrag, addDropTarget } from "@ui/settings/reorder";
	import type { FoldHeaderState } from "@ui/settings/settingFolds";
	import { SETTINGS_SEARCH_QUERY } from "@ui/settings/searchContext";
	import { registerSettingUi, unregisterSettingUi } from "@ui/settings/settingsManager";
	import { getTextAlign } from "@ui/settings/utils";
	import Button from "@controls/Button.svelte";
	import Checkbox from "@controls/Checkbox.svelte";
	import ColorPicker from "@controls/ColorPicker.svelte";
	import Dropdown from "@controls/Dropdown.svelte";
	import ImageInput from "@controls/ImageInput.svelte";
	import PreviewImage from "@controls/PreviewImage.svelte";
	import Selector from "@controls/SelectorInput.svelte";
	import Slider from "@controls/Slider.svelte";
	import Text from "@controls/Text.svelte";
	import TextInput from "@controls/TextInput.svelte";
	import Description from "@base/Description.svelte";
	import Icon from "@base/Icon.svelte";
	import ConditionStatus from "@renderers/condition/ConditionStatus.svelte";
	import WarningSection from "@renderers/warning/WarningSection.svelte";
	import SettingFrame from "@renderers/setting/SettingFrame.svelte";
	import { SettingRendererController } from "../../SettingRendererController.svelte";

	let {
		setting,
		category = undefined,
		highlight = "",
		layout = "list",
		folded = false,
		fold = undefined,
		onVisibilityChange = undefined,
	}: {
		setting: Setting;
		category?: Category;
		highlight?: string;
		layout?: "list" | "grid";
		folded?: boolean;
		fold?: FoldHeaderState;
		onVisibilityChange?: (setting: Setting, visible: boolean) => void;
	} = $props();

	const controller = $derived(new SettingRendererController(setting));
	$effect(() => {
		const current = controller;
		return () => current.destroy();
	});
	const HIDE_DURATION_MS = 250;
	// A folded group hides its settings through the same collapse animation as unmet requirements.
	const isHidden = $derived(controller.isHidden || folded);
	const isFoldHeader = $derived(fold !== undefined);
	let domNode = $state<HTMLElement | null>(null);
	// Stays mounted while the hide animation plays, so the setting can collapse first.
	let isMounted = $state(false);
	let isCollapsing = $state(false);
	let isExpanding = $state(false);
	let collapsedHeight = $state<number | null>(null);
	let collapsedGap = $state(0);
	const collapseStyle = $derived(
		collapsedHeight === null
			? ""
			: `max-height: ${collapsedHeight}px; --collapse-gap: ${collapsedGap}px; --collapse-duration: ${HIDE_DURATION_MS}ms;`,
	);
	const frameStateClass = $derived(isCollapsing ? "is-collapsing" : isExpanding ? "is-expanding" : "");
	let previewStatus = $state("");
	const previewContext: HoverPreviewContext = {
		resolve: () => createHoverPreviewConfig(setting, category, (status) => (previewStatus = status)),
	};
	setContext(HOVER_PREVIEW_CONTEXT, previewContext);
	setContext(SETTINGS_SEARCH_QUERY, () => highlight);

	const textAlign = $derived(getTextAlign("align" in setting ? setting.align : undefined));
	const isVerticalSetting = $derived(
		setting.type === "numberSlide" ||
			setting.type === "color" ||
			setting.type === "custom" ||
			setting.type === "imageInput" ||
			setting.type === "keyboardShortcuts" ||
			setting.type === "conditionSetting",
	);

	$effect(() => {
		if (isHidden) {
			if (untrack(() => isMounted)) untrack(() => collapseThenUnmount());
			return;
		}
		// Load-time resolves happen before the controller is ready, so only later changes animate.
		const shouldExpand = controller.isReady && !untrack(() => isMounted);
		isMounted = true;
		untrack(() => (shouldExpand ? expandThenSettle() : resetCollapse()));
	});

	function resetCollapse() {
		isCollapsing = false;
		isExpanding = false;
		collapsedHeight = null;
		collapsedGap = 0;
	}

	function getParentRowGap(node: HTMLElement) {
		const parent = node.parentElement;
		return parent ? parseFloat(getComputedStyle(parent).rowGap) || 0 : 0;
	}

	async function collapseThenUnmount() {
		isExpanding = false;
		// Pin the height and gap first, so the next style change animates from them.
		collapsedHeight = domNode?.offsetHeight ?? null;
		collapsedGap = domNode ? getParentRowGap(domNode) : 0;
		await tick();
		if (domNode) void domNode.offsetHeight;
		isCollapsing = true;

		await sleep(HIDE_DURATION_MS);
		if (isHidden) isMounted = false;
		else resetCollapse();
	}

	function nextFrame() {
		return new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}

	// Mirror of collapseThenUnmount: mount collapsed, then grow to the content height.
	async function expandThenSettle() {
		isCollapsing = true;
		collapsedHeight = 0;
		await tick();
		if (!domNode || isHidden) return;
		collapsedGap = getParentRowGap(domNode);
		await tick();
		if (isHidden) return;
		// Let the collapsed style paint before the target height is set, so the grow animates.
		await nextFrame();
		await nextFrame();
		if (isHidden || !domNode) return;
		// Content-box frame with padding 0 while collapsed, so scrollHeight is the content height.
		collapsedHeight = domNode.scrollHeight;
		isCollapsing = false;
		isExpanding = true;

		await sleep(HIDE_DURATION_MS);
		if (!isHidden) resetCollapse();
	}

	function dragAction(node: HTMLElement) {
		if (controller.isDeveloperMode) {
			addDrag(node, null, null, setting);
		}
	}

	$effect(() => {
		if (controller.isDeveloperMode && domNode && domNode.parentElement) {
			addDropTarget(domNode, domNode.parentElement, setting, "setting");
		}
	});

	const isLocked = $derived(setting.lock?.condition ?? false);

	$effect(() => {
		onVisibilityChange?.(setting, !controller.isHidden);
	});

	onDestroy(() => {
		if (setting.id) unregisterSettingUi(setting.id);
		onVisibilityChange?.(setting, false);
	});
</script>

{#if isMounted}
	<SettingFrame
		id={setting.id}
		type={setting.type}
		className="{controller.isDeveloperMode ? 'developer-mode' : ''} {isLocked
			? 'styleshift-setting-hard-locked'
			: ''} {!controller.requirementsMet ? 'styleshift-setting-requirement-warning' : ''} {frameStateClass}"
		style="{controller.isDeveloperMode && setting.type !== 'subText' && setting.type !== 'text'
			? 'gap: 10px;'
			: ''} {isLocked || !controller.requirementsMet
			? 'flex-direction: column; align-items: stretch;'
			: ''} {collapseStyle}"
		useAction={(node) => {
			domNode = node;
			if (setting.id && node.parentElement) {
				registerSettingUi(setting.id, node.parentElement, node);
			}
		}}
		padding={setting.type !== "button" && setting.type !== "subText"}
		clickable={Boolean(fold?.interactive)}
		onClick={fold?.interactive ? fold.onToggle : undefined}
		ariaExpanded={isFoldHeader ? fold?.open : undefined}
		transparent={setting.type === "button" ||
			setting.type === "subText" ||
			setting.type === "text" ||
			(setting.type === "custom" && setting.transparent)}
		vertical={isVerticalSetting}
	>
		<div class="styleshift-setting-row-content">
			{#if controller.isDeveloperMode}
				<div class="styleshift-setting-slot drag-slot">
					<div class="styleshift-setting-slot-inner">
						<button class="styleshift-config-button drag-handle" use:dragAction>
							<Icon name="drag" size={16} />
						</button>
					</div>
				</div>
			{/if}

			<div class="styleshift-setting-main" class:is-vertical={isVerticalSetting}>
				{#if setting.type === "checkbox"}
					<Checkbox {setting} disabled={isLocked} />
				{:else if setting.type === "button"}
					<Button {setting} {layout} showHelpIcon={layout === "grid"} showHoverPreview />
				{:else if setting.type === "numberSlide"}
					<Slider {setting} />
				{:else if setting.type === "textInput"}
					<TextInput {setting} />
				{:else if setting.type === "color"}
					<ColorPicker {setting} />
				{:else if setting.type === "dropdown"}
					<Dropdown {setting} inline />
				{:else if setting.type === "text"}
					<Text html={setting.html} fontSize={setting.fontSize} {textAlign} />
				{:else if setting.type === "subText" && fold}
					<div class="styleshift-fold-header">
						{#if fold.interactive}
							<Icon name={fold.open ? "expand_more" : "chevron_right"} size={18} />
						{/if}
						<Text
							text={setting.text}
							fontSize={setting.fontSize}
							color={setting.color}
							{textAlign}
							className="styleshift-setting-sub-title"
						/>
						<span class="styleshift-fold-count">({fold.count})</span>
					</div>
				{:else if setting.type === "subText"}
					<Text
						text={setting.text}
						fontSize={setting.fontSize}
						color={setting.color}
						{textAlign}
						className="styleshift-setting-sub-title"
					/>
				{:else if setting.type === "imageInput"}
					<ImageInput {setting} />
				{:else if setting.type === "previewImage"}
					<PreviewImage
						src={controller.value}
						title={setting.title}
						preset={setting.preset}
						settingIds={setting.settingIds}
					/>
				{:else if setting.type === "custom"}
					<div use:controller.customSettingAction></div>
				{:else if setting.type === "combineSetting"}
					<Description name={setting.name} description={setting.description} />
				{:else if setting.type === "conditionSetting"}
					<div style="display: flex; flex-direction: column; width: 100%; gap: 5px;">
						<Description name={setting.name} description={setting.description} />
						<ConditionStatus
							conditionsMet={controller.conditionsMet}
							condition={setting.condition}
							requiredSettings={controller.requiredSettings}
						/>
					</div>
				{:else if setting.type === "keyboardShortcuts"}
					<div use:controller.keyboardShortcutsAction></div>
				{:else if setting.type === "selectorInput"}
					<Selector {setting} />
				{/if}
			</div>

			{#if controller.isDeveloperMode || setting.quickCustomize}
				<div class="styleshift-setting-slot actions-slot">
					<div class="styleshift-setting-slot-inner">
						<div class="styleshift-config-actions">
							{#if setting.quickCustomize}
								<button
									class="styleshift-config-button quick-edit"
									title="Edit in Quick Customize"
									onclick={() => controller.handleQuickEdit()}
								>
									<Icon name="brush" size={16} color="var(--fg-opacity-100)" />
								</button>
							{/if}

							{#if controller.isDeveloperMode}
								<button class="styleshift-config-button edit" onclick={() => controller.handleEdit()}>
									<Icon name="edit" size={16} />
								</button>
							{/if}

							{#if controller.isDeveloperMode || setting.quickCustomize}
								<button
									class="styleshift-config-button delete"
									title="Remove setting"
									onclick={() => controller.handleDelete()}
								>
									<Icon name="delete" size={16} />
								</button>
							{/if}
						</div>
					</div>
				</div>
			{/if}
		</div>

		<WarningSection
			{isLocked}
			lockMessage={setting.lock?.message}
			requirementsMet={controller.requirementsMet}
			require={setting.require}
			requiredSettings={controller.requiredSettings}
		/>
		{#if previewStatus}
			<div class="styleshift-hover-preview-status" aria-live="polite" transition:fade={{ duration: 160 }}>
				{previewStatus}
			</div>
		{/if}
	</SettingFrame>
{/if}

<style lang="scss">
	.styleshift-setting-row-content {
		display: flex;
		flex-direction: row;
		align-items: center;
		gap: 10px;
		width: 100%;
		position: relative;
	}

	.styleshift-setting-main {
		display: flex;
		flex-direction: row;
		align-items: center;
		gap: 10px;
		flex: 1;
		min-width: 0;

		&.is-vertical {
			flex-direction: column;
			align-items: stretch;
		}
	}

	.styleshift-fold-header {
		display: flex;
		flex-direction: row;
		align-items: center;
		gap: 8px;
		width: 100%;
		min-width: 0;

		> :global(.styleshift-text) {
			width: auto;
			flex: 1 1 auto;
			min-width: 0;
		}
	}

	.styleshift-fold-count {
		flex: none;
		font-size: 12px;
		color: var(--text-disabled);
	}

	.styleshift-hover-preview-status {
		position: absolute;
		right: 14px;
		bottom: 5px;
		max-width: calc(100% - 28px);
		overflow: hidden;
		color: var(--text-disabled);
		font-size: 10px;
		line-height: 1.2;
		text-overflow: ellipsis;
		white-space: nowrap;
		pointer-events: none;
	}

	/* A negative bottom margin cancels the parent gap that follows the frame, so removing it does not jump. */
	/* Shared by the hide and show runs, so both use the same duration and easing. */
	:global(.styleshift-setting-frame.is-collapsing),
	:global(.styleshift-setting-frame.is-expanding) {
		overflow: hidden;
		transition:
			max-height var(--collapse-duration) ease,
			padding var(--collapse-duration) ease,
			margin var(--collapse-duration) ease,
			opacity 0.2s ease !important;
	}

	:global(.styleshift-setting-frame.is-collapsing) {
		max-height: 0 !important;
		padding-top: 0 !important;
		padding-bottom: 0 !important;
		margin-bottom: calc(-1 * var(--collapse-gap, 0px)) !important;
		opacity: 0;
	}

	:global(.styleshift-setting-frame.styleshift-setting-hard-locked .styleshift-setting-row-content) {
		pointer-events: none !important;
		opacity: 0.6 !important;
	}

	:global(
		.styleshift-setting-frame.styleshift-setting-requirement-warning:not(.styleshift-setting-hard-locked)
			.styleshift-setting-row-content
	) {
		pointer-events: all;
		opacity: 1;
	}
</style>
