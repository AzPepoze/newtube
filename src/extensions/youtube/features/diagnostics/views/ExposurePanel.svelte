<script lang="ts">
	import { EXPOSURE_GROUPS, EXPOSURE_SWITCHES } from "../exposureSwitches";
	import type { ExposureOptions } from "../types";
	import type { SharePreset } from "../sharePresets";

	interface Props {
		options: ExposureOptions;
		presets: SharePreset[];
		activePresetId: string | null;
		sizeLabel: string;
		notice: string;
		onChange: (key: keyof ExposureOptions, value: boolean) => void;
		onPreset: (id: string) => void;
		onCancel: () => void;
		onSaveFile: () => void;
		onCopyJson: () => void;
	}

	let {
		options,
		presets,
		activePresetId,
		sizeLabel,
		notice,
		onChange,
		onPreset,
		onCancel,
		onSaveFile,
		onCopyJson,
	}: Props = $props();

	const groups = EXPOSURE_GROUPS.map((group) => ({
		...group,
		switches: EXPOSURE_SWITCHES.filter((item) => item.group === group.id),
	}));

	const recommendedPreset = $derived(presets.find((preset) => preset.recommended));
</script>

<aside class="panel">
	<header class="head">
		<h2 class="title">What to share</h2>
		<p class="subtitle">Pick what goes in the report.</p>
	</header>

	<div class="picker">
		<div class="segments" role="group" aria-label="Share preset">
			{#each presets as preset (preset.id)}
				<button
					class="segment"
					class:active={preset.id === activePresetId}
					type="button"
					aria-pressed={preset.id === activePresetId}
					onclick={() => onPreset(preset.id)}
				>
					{preset.label}
				</button>
			{/each}
		</div>
		{#if recommendedPreset}
			<p class="hint">★ {recommendedPreset.label} is recommended</p>
		{/if}
	</div>

	<div class="scroll">
		{#each groups as group (group.id)}
			<section class="group">
				<h3 class="group-title">{group.label}</h3>
				{#each group.switches as item (item.key)}
					<label class="row">
						<span class="text">
							<span class="label">{item.label}</span>
							<span class="hint">{item.hint}</span>
						</span>
						<input
							class="toggle-input"
							type="checkbox"
							checked={options[item.key]}
							onchange={(event) => onChange(item.key, event.currentTarget.checked)}
						/>
						<span class="toggle" aria-hidden="true"></span>
					</label>
				{/each}
			</section>
		{/each}
	</div>

	<footer class="footer">
		<p class="size">Report size: {sizeLabel}</p>
		{#if notice}
			<p class="notice">{notice}</p>
		{/if}
		<button class="button primary copy" type="button" onclick={onCopyJson}>Copy JSON</button>
		<div class="actions">
			<button class="button" type="button" onclick={onSaveFile}>Save as file</button>
			<button class="button" type="button" onclick={onCancel}>Cancel</button>
		</div>
	</footer>
</aside>

<style>
	.panel {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 340px;
		flex-direction: column;
		height: 100%;
		min-height: 0;
		border-left: 1px solid var(--border-color);
		background: var(--bg-surface);
	}

	.head {
		padding: 16px;
		border-bottom: 1px solid var(--border-color);
	}

	.title {
		margin: 0;
		font-size: 18px;
	}

	.subtitle {
		margin: 4px 0 0;
		color: var(--font-color-dim);
		font-size: 13px;
	}

	.picker {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 12px 16px;
		border-bottom: 1px solid var(--border-color);
	}

	.segments {
		box-sizing: border-box;
		display: flex;
		height: 36px;
		border: 1px solid var(--border-color);
		border-radius: 8px;
		overflow: hidden;
	}

	.segment {
		flex: 1 1 0;
		min-width: 0;
		padding: 0 4px;
		border: 0;
		border-left: 1px solid var(--border-color);
		background: var(--bg-main);
		color: var(--font-color);
		font: inherit;
		font-size: 13px;
		cursor: pointer;
	}

	.segment:first-child {
		border-left: 0;
	}

	.segment.active {
		background: var(--theme-0);
		color: #ffffff;
		font-weight: 700;
	}

	.segment:focus-visible,
	.button:focus-visible,
	.toggle-input:focus-visible + .toggle {
		outline: 2px solid var(--theme-0-light);
		outline-offset: 2px;
	}

	.hint {
		margin: 0;
		color: var(--font-color-dim);
		font-size: 12px;
	}

	.scroll {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		padding: 8px 16px;
	}

	.group {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 8px 0;
		border-bottom: 1px solid var(--border-color);
	}

	.group:last-child {
		border-bottom: 0;
	}

	.group-title {
		margin: 4px 0;
		color: var(--font-color-dim);
		font-size: 12px;
		font-weight: 700;
		text-transform: uppercase;
	}

	.row {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 8px;
		border-radius: 8px;
		cursor: pointer;
	}

	.row:hover {
		background: var(--bg-surface-hover);
	}

	.text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}

	.label {
		font-size: 14px;
	}

	.toggle-input {
		position: absolute;
		width: 1px;
		height: 1px;
		opacity: 0;
	}

	.toggle {
		position: relative;
		flex: 0 0 38px;
		height: 22px;
		border-radius: 999px;
		background: var(--fg-opacity-20);
		transition: background 0.15s;
	}

	.toggle::after {
		content: "";
		position: absolute;
		top: 3px;
		left: 3px;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: var(--font-color);
		transition: transform 0.15s;
	}

	.toggle-input:checked + .toggle {
		background: var(--theme-0);
	}

	.toggle-input:checked + .toggle::after {
		transform: translateX(16px);
	}

	.footer {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 16px;
		border-top: 1px solid var(--border-color);
	}

	.size {
		margin: 0;
		font-size: 14px;
	}

	.notice {
		margin: 0;
		color: var(--font-color-dim);
		font-size: 13px;
	}

	.actions {
		display: flex;
		gap: 8px;
	}

	.button {
		flex: 1 1 0;
		height: 40px;
		padding: 0 14px;
		border: 1px solid var(--border-color);
		border-radius: 8px;
		background: var(--bg-main);
		color: var(--font-color);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.button.primary {
		border-color: var(--theme-0);
		background: var(--theme-0);
		color: #ffffff;
	}

	.button.copy {
		height: 44px;
		width: 100%;
		flex: none;
	}
</style>
