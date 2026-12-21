<script lang="ts">
	import Button from "@controls/Button.svelte";
	import WindowFooter from "@ui/window/views/WindowFooter.svelte";
	import { onMount, untrack } from "svelte";
	import { quintOut } from "svelte/easing";
	import { fly } from "svelte/transition";
	import Modal from "./Modal.svelte";

	let {
		title = "Enter Text",
		content = "",
		placeholder = "Type here...",
		value: initialValue = "",
		multiline = false,
		onConfirm,
		onCancel,
	}: {
		title?: string;
		content?: string;
		placeholder?: string;
		value?: string;
		multiline?: boolean;
		onConfirm?: (value: string) => void;
		onCancel?: () => void;
	} = $props();

	let isOpen = $state(true);
	let inputValue = $state(untrack(() => initialValue));
	let inputEl = $state<HTMLInputElement | HTMLTextAreaElement | null>(null);

	function handleAction(callback?: (val?: any) => void, val?: any) {
		isOpen = false;
		if (callback) callback(val);
	}

	function handleKeyDown(e: KeyboardEvent) {
		if (e.key === "Enter" && (!multiline || e.ctrlKey)) {
			handleAction(onConfirm, inputValue);
		}
	}

	onMount(() => {
		setTimeout(() => {
			inputEl?.focus();
		}, 300);
	});
</script>

<Modal {isOpen} onClose={() => handleAction(onCancel)} width={multiline ? "600px" : "400px"}>
	<div class="header" in:fly={{ y: 12, duration: 420, easing: quintOut, delay: 80 }}>
		{title}
	</div>

	{#if content}
		<div class="content-desc" in:fly={{ y: 12, duration: 420, easing: quintOut, delay: 110 }}>
			{content}
		</div>
	{/if}

	<div class="body" in:fly={{ y: 12, duration: 420, easing: quintOut, delay: 140 }}>
		{#if multiline}
			<textarea
				bind:this={inputEl}
				class="prompt-input multiline"
				{placeholder}
				bind:value={inputValue}
				onkeydown={handleKeyDown}></textarea>
		{:else}
			<input
				bind:this={inputEl}
				type="text"
				class="prompt-input"
				{placeholder}
				bind:value={inputValue}
				onkeydown={handleKeyDown}
			/>
		{/if}
	</div>

	<div class="footer" in:fly={{ y: 12, duration: 420, easing: quintOut, delay: 200 }}>
		<WindowFooter>
			{#snippet end()}
				<Button
					size="footer"
					variant="ghost"
					setting={{
						type: "button",
						name: "Cancel",
						color: "var(--fg-opacity-20)",
						clickFunction: () => handleAction(onCancel),
					}}
				/>
				<Button
					size="footer"
					variant="primary"
					setting={{
						type: "button",
						name: "OK",
						color: "var(--theme-0)",
						clickFunction: () => handleAction(onConfirm, inputValue),
					}}
				/>
			{/snippet}
		</WindowFooter>
	</div>
</Modal>

<style lang="scss">
	.header {
		font-size: 24px;
		font-weight: 900;
		text-align: center;
		color: var(--font-color);
		margin-bottom: 5px;
	}

	.content-desc {
		font-size: 14px;
		color: var(--fg-opacity-60);
		text-align: center;
		margin-bottom: 10px;
		line-height: 1.4;
	}

	.body {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.prompt-input {
		width: 100%;
		padding: 15px 20px;
		background: var(--fg-opacity-05);
		border: 1px solid var(--fg-opacity-10);
		border-radius: 15px;
		color: var(--font-color);
		font-size: 16px;
		outline: none;
		transition: all 0.2s;
		box-sizing: border-box;

		&:focus {
			border-color: var(--theme-0);
			background: var(--fg-opacity-10);
		}

		&::placeholder {
			color: var(--fg-opacity-40);
		}

		&.multiline {
			min-height: 300px;
			font-family: "Fira Code", monospace;
			resize: vertical;
			line-height: 1.5;
		}
	}

	.footer {
		display: flex;
		flex-direction: column;
	}
</style>
