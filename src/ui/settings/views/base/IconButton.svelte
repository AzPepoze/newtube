<script lang="ts">
	import Icon from "@base/Icon.svelte";

	let {
		icon,
		onClick = () => {},
		className = "",
		style = "",
		size = 20,
		tooltip = undefined,
	}: {
		icon: any;
		onClick?: (event: MouseEvent) => void;
		className?: string;
		style?: string;
		size?: number;
		tooltip?: string;
	} = $props();
</script>

<button
	class="styleshift-icon-button styleshift-glow-hover {className}"
	onclick={onClick}
	style={style + `min-width: ${size}px; min-height: ${size}px; padding: 10px;`}
	type="button"
	data-tooltip={tooltip}
	aria-label={tooltip}
>
	{#if typeof icon === "string" && icon !== ""}
		<Icon name={icon} {size} />
	{:else}
		{icon}
	{/if}
</button>

<style lang="scss">
	.styleshift-icon-button {
		display: flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
		user-select: none;
		border-radius: 4px;
		background: transparent;
		border: none;
		color: inherit;
		padding: 0;
		font: inherit;

		&:hover {
			background: var(--fg-opacity-10);
			transform: scale(1.1);
		}

		&:active {
			transform: scale(0.9);
		}

		&[data-tooltip] {
			position: relative;
			overflow: visible;

			&::after {
				content: attr(data-tooltip);
				position: absolute;
				top: calc(100% + 8px);
				left: 50%;
				transform: translate(-50%, -4px);
				z-index: 30;
				padding: 5px 9px;
				border-radius: 6px;
				background: rgba(0, 0, 0, 0.85);
				color: #ffffff;
				font-size: 11px;
				font-weight: 600;
				line-height: 1.2;
				white-space: nowrap;
				opacity: 0;
				visibility: hidden;
				pointer-events: none;
				transition:
					opacity 0.18s ease,
					transform 0.18s ease,
					visibility 0.18s;
			}

			&:hover::after,
			&:focus-visible::after {
				opacity: 1;
				visibility: visible;
				transform: translate(-50%, 0);
			}
		}
	}
</style>
