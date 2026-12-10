import type { YoutubeDiagnostics } from "./types";

// ============================
// Config
// ============================

export const YOUTUBE_FLAGS_EVENT = "StyleShift:YoutubeFlags";

/** Runs in the page's own world, where `ytcfg` lives, and replies with a JSON string. */
export const READ_FLAGS_SCRIPT = `
(function readYoutubeFlags() {
	var cfg = window.ytcfg;
	var reply = {
		flags: cfg.get("EXPERIMENT_FLAGS") || null,
		clientVersion: cfg.get("INNERTUBE_CLIENT_VERSION") || null,
	};
	window.dispatchEvent(new CustomEvent("${YOUTUBE_FLAGS_EVENT}", { detail: JSON.stringify(reply) }));
})();`;

// ============================
// Types
// ============================

export interface PageReply {
	flags?: unknown;
	clientVersion?: unknown;
}

// ============================
// Helpers
// ============================

/** Keeps only flags whose value is exactly `true`, sorted, so the list is stable between reports. */
export function summarizeYoutubeFlags(flags: unknown, clientVersion: unknown): YoutubeDiagnostics {
	const record = typeof flags === "object" && flags !== null ? (flags as Record<string, unknown>) : {};
	const enabledFlags = Object.keys(record)
		.filter((key) => record[key] === true)
		.sort();
	return {
		clientVersion: typeof clientVersion === "string" && clientVersion ? clientVersion : null,
		flagCount: enabledFlags.length,
		enabledFlags,
	};
}

export function parsePageReply(detail: unknown): PageReply | null {
	if (typeof detail !== "string") return null;
	try {
		const parsed: unknown = JSON.parse(detail);
		return typeof parsed === "object" && parsed !== null ? (parsed as PageReply) : null;
	} catch {
		return null;
	}
}
