import type { Category, Setting } from "@settings/types/styleshiftTypes";
import { applyThemeToElement } from "@ui/themes/theme";
import { mount, unmount } from "svelte";
import FloatingPreview from "./views/FloatingPreview.svelte";
import { PREVIEW_PLACEMENT, pickFloatingPlacement, type FloatingPlacement } from "./previewPlacement";

// ============================
// Types
// ============================

export type PreviewSectionData = { category: Category; previews: Setting[]; highlight: string };

export type PreviewSectionHandle = {
	update: (next: PreviewSectionData | null) => void;
	destroy: () => void;
};

type AttachTarget = { windowEl: HTMLElement; scroller: HTMLElement; host: HTMLElement };

// ============================
// State
// ============================

const CARD_CLASS = "styleshift-floating-preview";

class FloatingPreviewController {
	/** "floating" when the card has a side; "inline" keeps the old in-list preview as the fallback. */
	mode = $state<"inline" | "floating">("inline");
	section = $state<PreviewSectionData | null>(null);
	visible = $state(false);
	placement = $state<FloatingPlacement | null>(null);

	#sections = new Map<HTMLElement, PreviewSectionData>();
	#ratios = new Map<HTMLElement, number>();
	#observer: IntersectionObserver | null = null;
	#target: AttachTarget | null = null;
	#cardHost: HTMLElement | null = null;
	#instance: unknown = null;
	#resizeObserver: ResizeObserver | null = null;
	#mutationObserver: MutationObserver | null = null;
	#cardObserver: ResizeObserver | null = null;
	#frame = 0;
	#followUntil = 0;
	#chromeHeight = 0;
	#onWindowResize = () => this.follow();
	#onScroll = () => this.follow();

	// ============================
	// Registry
	// ============================

	/** Registers a category section that has preview items. Pass null data to unregister it. */
	registerSection(node: HTMLElement, data: PreviewSectionData | null): PreviewSectionHandle {
		const set = (next: PreviewSectionData | null) => {
			if (next) {
				this.#sections.set(node, next);
				this.#observer?.observe(node);
			} else {
				this.#removeNode(node);
			}
			this.#refresh();
		};
		set(data);
		return {
			update: set,
			destroy: () => {
				this.#removeNode(node);
				this.#refresh();
			},
		};
	}

	#removeNode(node: HTMLElement) {
		this.#observer?.unobserve(node);
		this.#sections.delete(node);
		this.#ratios.delete(node);
	}

	/** Picks the registered section with the largest visible ratio at or above the threshold. */
	#refresh() {
		let best: HTMLElement | null = null;
		let bestRatio = 0;
		for (const [node, ratio] of this.#ratios) {
			if (!this.#sections.has(node) || ratio < PREVIEW_PLACEMENT.visibleThreshold) continue;
			if (ratio > bestRatio) {
				best = node;
				bestRatio = ratio;
			}
		}
		if (best) this.section = this.#sections.get(best)!;
		this.visible = best !== null;
	}

	#onIntersect = (entries: IntersectionObserverEntry[]) => {
		for (const entry of entries) {
			this.#ratios.set(entry.target as HTMLElement, entry.intersectionRatio);
		}
		this.#refresh();
	};

	// ============================
	// Attach and detach
	// ============================

	/** Starts following the settings window and mounts the card into the host overlay. */
	attach(target: AttachTarget) {
		this.detach();
		this.#target = target;
		this.mode = "floating";

		const cardHost = document.createElement("div");
		cardHost.classList.add("styleshift-main");
		target.host.appendChild(cardHost);
		this.#cardHost = cardHost;
		void applyThemeToElement(cardHost);
		this.#instance = mount(FloatingPreview, { target: cardHost, intro: true });

		this.#observer = new IntersectionObserver(this.#onIntersect, {
			root: target.scroller,
			threshold: PREVIEW_PLACEMENT.visibleThreshold,
		});
		for (const node of this.#sections.keys()) this.#observer.observe(node);

		this.#resizeObserver = new ResizeObserver(() => this.follow());
		this.#resizeObserver.observe(target.windowEl);
		this.#mutationObserver = new MutationObserver(() => this.follow());
		this.#mutationObserver.observe(target.windowEl, { attributes: true, attributeFilter: ["style"] });
		this.#cardObserver = new ResizeObserver(() => this.#measureChrome());
		const card = cardHost.querySelector<HTMLElement>(`.${CARD_CLASS}`);
		if (card) this.#cardObserver.observe(card);

		window.addEventListener("resize", this.#onWindowResize);
		target.scroller.addEventListener("scroll", this.#onScroll, { passive: true });
		this.follow();
	}

	/** Stops following the window and removes the card. */
	detach() {
		if (this.#frame) cancelAnimationFrame(this.#frame);
		this.#frame = 0;
		this.#observer?.disconnect();
		this.#resizeObserver?.disconnect();
		this.#mutationObserver?.disconnect();
		this.#cardObserver?.disconnect();
		window.removeEventListener("resize", this.#onWindowResize);
		this.#target?.scroller.removeEventListener("scroll", this.#onScroll);
		if (this.#instance) void unmount(this.#instance as ReturnType<typeof mount>);
		this.#cardHost?.remove();
		this.#observer = null;
		this.#resizeObserver = null;
		this.#mutationObserver = null;
		this.#cardObserver = null;
		this.#instance = null;
		this.#cardHost = null;
		this.#target = null;
		this.#ratios.clear();
		this.visible = false;
		this.placement = null;
		this.mode = "inline";
	}

	// ============================
	// Layout
	// ============================

	/** Keeps a single rAF loop running for FOLLOW_MS after the last change, so window transitions are tracked. */
	follow() {
		this.#followUntil = performance.now() + PREVIEW_PLACEMENT.followMs;
		if (this.#frame) return;
		const step = () => {
			this.#layout();
			this.#frame = performance.now() < this.#followUntil ? requestAnimationFrame(step) : 0;
		};
		this.#frame = requestAnimationFrame(step);
	}

	#measureChrome() {
		const card = this.#cardHost?.querySelector<HTMLElement>(`.${CARD_CLASS}`);
		if (!card) return;
		const parts = card.querySelectorAll<HTMLElement>("[data-preview-chrome]");
		const next = [...parts].reduce((sum, part) => sum + part.offsetHeight, 0);
		if (next === this.#chromeHeight) return;
		this.#chromeHeight = next;
		this.follow();
	}

	#layout() {
		if (!this.#target) return;
		const rect = this.#target.windowEl.getBoundingClientRect();
		const root = document.documentElement;
		const next = pickFloatingPlacement({
			windowRect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
			viewport: { width: root.clientWidth, height: root.clientHeight },
			preferred: { width: PREVIEW_PLACEMENT.preferredWidth },
			min: { width: PREVIEW_PLACEMENT.minWidth },
			chromeHeight: this.#chromeHeight,
		});
		this.placement = next;
		this.mode = next ? "floating" : "inline";
	}
}

// ============================
// Main logic
// ============================

export const floatingPreview = new FloatingPreviewController();
