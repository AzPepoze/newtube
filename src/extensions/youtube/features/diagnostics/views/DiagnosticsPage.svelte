<script lang="ts">
	import { onMount } from "svelte";

	import { createDiagnosticsPageState, DIAGNOSTICS_TABS } from "../diagnosticsPage.svelte";
	import CssView from "./CssView.svelte";
	import LayoutPreview from "./LayoutPreview.svelte";
	import LayoutTree from "./LayoutTree.svelte";
	import SettingsView from "./SettingsView.svelte";
	import YoutubeFlags from "./YoutubeFlags.svelte";

	const viewer = createDiagnosticsPageState();
	let pastedText = $state("");
	let isDragging = $state(false);

	onMount(() => {
		void viewer.loadStoredReport();
	});

	function showPastedText(): void {
		viewer.showReportText(pastedText);
	}

	async function readDroppedFile(file: File | undefined): Promise<void> {
		if (!file) return;
		viewer.showReportText(await file.text());
	}

	function handleDrop(event: DragEvent): void {
		event.preventDefault();
		isDragging = false;
		void readDroppedFile(event.dataTransfer?.files[0]);
	}

	function handleDragOver(event: DragEvent): void {
		event.preventDefault();
		isDragging = true;
	}

	/** Ignores leaves into the zone's own children so dragging over them does not flicker. */
	function handleDragLeave(event: DragEvent): void {
		const zone = event.currentTarget as HTMLElement | null;
		const next = event.relatedTarget as Node | null;
		if (zone && next && zone.contains(next)) return;
		isDragging = false;
	}

	function formatTime(value: string): string {
		const date = new Date(value);
		return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
	}
</script>

<main class="page" class:empty={!viewer.report}>
	{#if viewer.report}
		{@const report = viewer.report}
		<header class="header">
			<h1 class="title">StyleShift diagnostics</h1>
			<div class="actions">
				<button class="button" type="button" onclick={() => viewer.copyReportJson()}>Copy JSON</button>
				<button class="button" type="button" onclick={() => viewer.saveReportFile()}>Save file</button>
				<button class="button" type="button" onclick={() => viewer.openInSandbox()}>Open in sandbox</button>
				<button class="button ghost" type="button" onclick={() => viewer.clearReport()}>Load another</button>
			</div>
		</header>

		{#if viewer.notice}
			<p class="notice">{viewer.notice}</p>
		{/if}

		<section class="summary">
			<div>
				<span class="label">Report version</span>
				<span>{report.meta.reportVersion}</span>
			</div>
			<div>
				<span class="label">Generated</span>
				<span>{formatTime(report.meta.generatedAt)}</span>
			</div>
			<div>
				<span class="label">Page mode</span>
				<span>{report.page.mode}</span>
			</div>
			<div>
				<span class="label">Viewport</span>
				<span>{report.environment.viewport.width} x {report.environment.viewport.height}</span>
			</div>
		</section>

		<YoutubeFlags youtube={report.youtube} />

		<div class="tabs" role="tablist" aria-label="Report sections">
			{#each DIAGNOSTICS_TABS as tab (tab.id)}
				<button
					type="button"
					role="tab"
					class="tab"
					class:active={viewer.activeTab === tab.id}
					aria-selected={viewer.activeTab === tab.id}
					onclick={() => (viewer.activeTab = tab.id)}
				>
					{tab.label}
				</button>
			{/each}
		</div>

		<div class="content">
			{#if viewer.activeTab === "layout"}
				<LayoutTree regions={report.layout.regions} />
			{:else if viewer.activeTab === "preview"}
				<LayoutPreview regions={report.layout.regions} />
			{:else if viewer.activeTab === "css"}
				<CssView css={report.css} />
			{:else}
				<SettingsView {report} />
			{/if}
		</div>
	{:else}
		<section class="intake">
			<div class="hero">
				<h1 class="title">StyleShift diagnostics</h1>

				<div class="card">
					<label class="field-head" for="report-json">
						<span class="label">Report JSON</span>
					</label>

					<textarea
						id="report-json"
						bind:value={pastedText}
						rows="6"
						spellcheck="false"
						placeholder="Paste the report here"
						aria-describedby={viewer.errorMessage ? "report-error" : undefined}></textarea>

					{#if viewer.errorMessage}
						<p class="error" id="report-error" role="alert">{viewer.errorMessage}</p>
					{/if}

					<button class="button" type="button" onclick={showPastedText} disabled={!pastedText.trim()}>
						Show report
					</button>

					<div class="divider"><span>or</span></div>

					<div
						class="drop"
						class:dragging={isDragging}
						role="region"
						aria-label="Drop a report file"
						ondragover={handleDragOver}
						ondragleave={handleDragLeave}
						ondrop={handleDrop}
					>
						Drop a .json report here
					</div>
				</div>
			</div>
		</section>
	{/if}
</main>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-main);
		color: var(--font-color);
	}

	.page {
		box-sizing: border-box;
		max-width: 1100px;
		margin: 0 auto;
		padding: 16px;
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-height: 100vh;
		font-family: system-ui, sans-serif;
	}

	.page.empty {
		max-width: none;
		padding: 0;
		gap: 0;
	}

	.header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
	}

	.title {
		margin: 0;
		font-size: 22px;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	.button {
		padding: 8px 14px;
		border: 1px solid var(--border-color);
		border-radius: 999px;
		background: var(--theme-0);
		color: #ffffff;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.button:disabled {
		opacity: 0.5;
		cursor: default;
	}

	.button.ghost {
		background: var(--bg-surface);
		color: var(--font-color);
	}

	.notice {
		margin: 0;
		color: var(--font-color-dim);
	}

	.summary {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
		gap: 10px;
		padding: 12px;
		border: 1px solid var(--border-color);
		border-radius: 10px;
		background: var(--bg-surface);
	}

	.summary div {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.label {
		color: var(--font-color-dim);
		font-size: 12px;
	}

	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		border-bottom: 1px solid var(--border-color);
	}

	.tab {
		margin-bottom: -1px;
		padding: 8px 14px;
		border: 1px solid transparent;
		border-bottom: 0;
		border-radius: 8px 8px 0 0;
		background: none;
		color: var(--font-color-dim);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.tab:hover {
		color: var(--font-color);
	}

	.tab.active {
		border-color: var(--border-color);
		background: var(--bg-surface);
		color: var(--font-color);
	}

	.content {
		min-width: 0;
	}

	.intake {
		box-sizing: border-box;
		display: flex;
		flex: 1;
		min-height: 100vh;
		padding: 40px 20px;
	}

	.hero {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		max-width: 620px;
		margin: auto;
		text-align: center;
	}

	.hero .title {
		margin-bottom: 22px;
		font-size: 28px;
		letter-spacing: -0.01em;
	}

	.card {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		width: 100%;
		padding: 20px;
		border: 1px solid var(--border-color);
		border-radius: 16px;
		background: var(--bg-surface);
		box-shadow: 0 24px 60px var(--shadow-color);
		text-align: left;
	}

	.field-head {
		display: flex;
		margin-bottom: 8px;
	}

	.card .label {
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	textarea {
		box-sizing: border-box;
		width: 100%;
		min-height: 128px;
		padding: 12px 14px;
		border: 1px solid var(--border-color);
		border-radius: 12px;
		background: var(--bg-input);
		color: var(--font-color);
		font:
			13px/1.5 ui-monospace,
			SFMono-Regular,
			Menlo,
			monospace;
		resize: vertical;
		transition:
			border-color 120ms ease,
			box-shadow 120ms ease;
		white-space: pre-wrap !important;
	}

	textarea::placeholder {
		color: var(--font-color-dim);
	}

	textarea:focus {
		outline: none;
		border-color: var(--theme-0);
		box-shadow: 0 0 0 3px var(--theme-0-20);
	}

	.card .error {
		margin: 8px 0 0;
		color: var(--theme-error);
		font-size: 13px;
	}

	.card .button {
		margin-top: 14px;
	}

	.divider {
		display: flex;
		align-items: center;
		gap: 12px;
		margin: 16px 0;
		color: var(--font-color-dim);
		font-size: 11px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.divider::before,
	.divider::after {
		content: "";
		flex: 1;
		height: 1px;
		background: var(--border-color);
	}

	.drop {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		box-sizing: border-box;
		width: 100%;
		padding: 18px 16px;
		border: 1.5px dashed var(--border-strong);
		border-radius: 12px;
		background: transparent;
		color: var(--font-color-dim);
		font: inherit;
		font-size: 13px;
		cursor: pointer;
		transition:
			border-color 120ms ease,
			background 120ms ease,
			color 120ms ease;
	}

	.drop:hover {
		border-color: var(--theme-0-50);
		background: var(--theme-0-10);
		color: var(--font-color);
	}

	.drop.dragging {
		border-color: var(--theme-0);
		background: var(--theme-0-20);
		color: var(--font-color);
	}

	.drop:focus-visible {
		outline: none;
		border-color: var(--theme-0);
		box-shadow: 0 0 0 3px var(--theme-0-20);
	}

	@media (max-width: 520px) {
		.intake {
			padding: 24px 14px;
		}

		.card {
			padding: 16px;
		}

		.hero .title {
			font-size: 24px;
		}
	}

	@media (max-height: 640px) {
		.intake {
			padding: 24px 20px;
		}

		.hero .title {
			margin-bottom: 16px;
			font-size: 24px;
		}

		textarea {
			min-height: 104px;
		}
	}

	/* Keeps the whole form on screen in short windows, like a half-height browser. */
	@media (max-height: 560px) {
		.intake {
			padding: 14px 20px;
		}

		.hero .title {
			margin-bottom: 12px;
			font-size: 22px;
		}

		.card {
			padding: 14px;
		}

		.field-head {
			margin-bottom: 6px;
		}

		textarea {
			height: 76px;
			min-height: 76px;
			padding: 10px 12px;
		}

		.card .button {
			margin-top: 10px;
		}

		.divider {
			margin: 10px 0;
		}

		.drop {
			padding: 12px 14px;
		}
	}
</style>
