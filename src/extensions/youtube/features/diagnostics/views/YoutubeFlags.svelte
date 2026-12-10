<script lang="ts">
	import type { YoutubeDiagnostics } from "../types";

	let { youtube }: { youtube: YoutubeDiagnostics | null | undefined } = $props();

	const countLabel = $derived(youtube ? String(youtube.flagCount) : "not in report");
	const flagText = $derived(youtube?.enabledFlags.join("\n") ?? "");
</script>

<details class="flags">
	<summary class="summary">
		<span class="title">YouTube flags ({countLabel})</span>
		<span class="meta">Client {youtube?.clientVersion ?? "unknown"}</span>
	</summary>
	{#if youtube && youtube.enabledFlags.length}
		<pre class="code">{flagText}</pre>
	{:else}
		<p class="empty">No enabled YouTube flags were recorded.</p>
	{/if}
</details>

<style>
	.flags {
		min-width: 0;
		padding: 12px;
		border: 1px solid var(--border-color);
		border-radius: 10px;
		background: var(--bg-surface);
	}

	.summary {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px;
		cursor: pointer;
	}

	.title {
		font-size: 15px;
		font-weight: 700;
	}

	.meta,
	.empty {
		margin: 0;
		color: var(--font-color-dim);
		font-size: 13px;
	}

	.code {
		max-height: 320px;
		margin: 10px 0 0;
		padding: 10px;
		overflow: auto;
		border-radius: 8px;
		background: var(--bg-input);
		color: var(--font-color);
		font:
			12px ui-monospace,
			monospace;
		white-space: pre;
	}
</style>
