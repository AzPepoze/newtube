<script lang="ts">
	import Button from "@controls/Button.svelte";
	import Description from "@base/Description.svelte";
	import WindowFooter from "@ui/window/views/WindowFooter.svelte";
	import type { Snippet } from "svelte";
	import { quintOut } from "svelte/easing";
	import { fly } from "svelte/transition";
	import Modal from "./Modal.svelte";

	let {
		title = "Confirm Action",
		message = "",
		align = "center",
		vertical = false,
		onConfirm,
		onCancel,
		footer,
		buttons,
		onClose,
	}: {
		title?: string;
		message?: string;
		align?: "left" | "center" | "right";
		vertical?: boolean;
		onConfirm?: () => void;
		onCancel?: () => void;
		footer?: Snippet;
		buttons?: { label: string; color: string; description?: string; role?: "cancel"; onClick: () => void }[];
		onClose?: () => void;
	} = $props();

	let isOpen = $state(true);
	const cancelButtons = $derived(buttons?.filter((btn) => btn.role === "cancel") ?? []);
	const primaryButtons = $derived(buttons?.filter((btn) => btn.role !== "cancel") ?? []);

	function handleAction(callback?: () => void) {
		isOpen = false;
		if (callback) callback();
	}
</script>

<Modal {isOpen} onClose={() => handleAction(onClose || onCancel)} width="400px">
	<div class="header" in:fly={{ y: 12, duration: 420, easing: quintOut, delay: 80 }}>
		{title}
	</div>
	{#if message}
		<div class="body" in:fly={{ y: 12, duration: 420, easing: quintOut, delay: 140 }}>
			<Description name={message} {align} />
		</div>
	{/if}
	<div class="footer" in:fly={{ y: 12, duration: 420, easing: quintOut, delay: 200 }}>
		<WindowFooter>
			{#snippet end()}
				<div class="footer-buttons {vertical ? 'vertical' : ''}">
					{#if footer}
						{@render footer()}
					{:else if buttons}
						{#each cancelButtons as btn, i (i)}
							<Button
								size="footer"
								variant="ghost"
								setting={{
									type: "button",
									name: btn.label,
									color: "var(--fg-opacity-20)",
									description: btn.description,
									clickFunction: () => handleAction(btn.onClick),
								}}
								showHelpIcon={!!btn.description}
							/>
						{/each}
						{#each primaryButtons as btn, i (i)}
							<Button
								size="footer"
								variant="primary"
								style="background: {btn.color}; border-color: {btn.color};"
								setting={{
									type: "button",
									name: btn.label,
									color: btn.color,
									description: btn.description,
									clickFunction: () => handleAction(btn.onClick),
								}}
								showHelpIcon={!!btn.description}
							/>
						{/each}
					{:else}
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
								name: "Confirm",
								color: "var(--theme-0)",
								clickFunction: () => handleAction(onConfirm),
							}}
						/>
					{/if}
				</div>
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
	}

	.footer-buttons {
		display: flex;
		align-items: center;
		gap: 8px;

		&.vertical {
			flex-direction: column;
			align-items: stretch;
		}
	}
</style>
