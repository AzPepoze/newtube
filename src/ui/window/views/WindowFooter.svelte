<script lang="ts">
	import type { Snippet } from "svelte";

	let { start, end }: { start?: Snippet; end?: Snippet } = $props();
</script>

<div class="window-footer">
	{#if start}
		<div class="footer-start">
			{@render start()}
		</div>
	{/if}
	{#if end}
		<div class="footer-end">
			{@render end()}
		</div>
	{/if}
</div>

<style lang="scss">
	.window-footer {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 8px;
		padding: 12px 16px;
		border-top: 1px solid var(--fg-opacity-10);
	}

	.footer-start {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 8px;
	}

	.footer-end {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 8px;
		margin-left: auto;
	}
</style>
