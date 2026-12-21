<script lang="ts">
	import { fly } from "svelte/transition";
	import { backOut, quintOut } from "svelte/easing";

	let {
		onDefaults,
		onFromScratch,
		onPickTheme,
	}: {
		onDefaults: () => void;
		onFromScratch: () => void;
		onPickTheme: () => void;
	} = $props();

	const choices = [
		{
			key: "defaults",
			icon: "auto_awesome",
			title: "StyleShift defaults",
			subtitle: "The full StyleShift look, ready to use.",
			badge: "Default",
			action: "Apply",
			onClick: () => onDefaults(),
		},
		{
			key: "scratch",
			icon: "restart_alt",
			title: "Start from scratch",
			subtitle: "YouTube stays as it is. Add your own changes from there.",
			badge: "",
			action: "Apply",
			onClick: () => onFromScratch(),
		},
		{
			key: "theme",
			icon: "palette",
			title: "Pick a theme",
			subtitle: "Browse installed themes and try one on YouTube.",
			badge: "",
			action: "Open",
			onClick: () => onPickTheme(),
		},
	];
</script>

<div class="Start-Choice">
	<div class="Choices">
		{#each choices as choice, index (choice.key)}
			<button
				type="button"
				class="Choice-Card"
				onclick={choice.onClick}
				in:fly={{ y: 24, duration: 550, delay: 120 + index * 90, easing: backOut }}
				out:fly={{ y: 12, duration: 200, delay: (choices.length - 1 - index) * 50, easing: quintOut }}
			>
				<span class="Card-Top">
					<span class="Card-Icon material-icons notranslate" translate="no">{choice.icon}</span>
					{#if choice.badge}<span class="Card-Badge">{choice.badge}</span>{/if}
				</span>
				<span class="Card-Title">{choice.title}</span>
				<span class="Card-Subtitle">{choice.subtitle}</span>
				<span class="Card-Action">{choice.action}</span>
			</button>
		{/each}
	</div>
</div>

<style lang="scss">
	.Start-Choice {
		width: 100%;
		color: var(--font-color);
		font-family: "Inter", system-ui, sans-serif;
	}

	.Choices {
		display: flex;
		flex-wrap: wrap;
		gap: 16px;
	}

	.Choice-Card {
		position: relative;
		flex: 1 1 220px;
		min-width: 0;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 10px;
		padding: 20px;
		border: 1px solid var(--fg-opacity-10);
		border-radius: 18px;
		color: inherit;
		font: inherit;
		text-align: left;
		background: var(--bg-main);
		cursor: pointer;
		transition:
			transform 0.2s ease,
			border-color 0.2s ease,
			box-shadow 0.2s ease;
	}
	.Choice-Card:hover,
	.Choice-Card:focus-visible {
		transform: translateY(-2px);
		border-color: var(--theme-0-40);
		box-shadow: 0 12px 30px var(--bg-overlay-40);
		outline: none;
	}

	.Card-Top {
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.Card-Icon {
		width: 44px;
		height: 44px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border-radius: 14px;
		font-size: 24px;
		color: var(--font-color);
		background: transparent;
		transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
	}
	.Choice-Card:hover .Card-Icon,
	.Choice-Card:focus-visible .Card-Icon {
		transform: translateY(-3px) rotate(-8deg) scale(1.18);
	}
	@media (prefers-reduced-motion: reduce) {
		.Choice-Card:hover .Card-Icon,
		.Choice-Card:focus-visible .Card-Icon {
			transform: none;
		}
		.Card-Icon {
			transition-duration: 0.12s;
		}
	}
	.Card-Badge {
		padding: 4px 10px;
		border-radius: 999px;
		font-size: 12px;
		font-weight: 700;
		color: var(--font-color);
	}

	.Card-Title {
		font-size: 18px;
		font-weight: 800;
		letter-spacing: -0.01em;
	}
	.Card-Subtitle {
		color: var(--fg-opacity-60);
		font-size: 14px;
		line-height: 1.45;
	}

	.Card-Action {
		margin-top: auto;
		padding: 8px 16px;
		border-radius: 999px;
		font-size: 13px;
		font-weight: 700;
		color: var(--font-color);
		background: var(--fg-opacity-10);
	}
	.Choice-Card:hover .Card-Action {
		background: var(--theme-0-30);
	}
</style>
