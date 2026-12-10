import { DEFAULT_EXPOSURE } from "./exposure";
import type { ExposureOptions } from "./types";

// ============================
// Config
// ============================

export type ExposureKey = keyof ExposureOptions;

export interface SharePreset {
	id: string;
	label: string;
	recommended?: boolean;
	values: ExposureOptions;
}

const EXPOSURE_KEYS = Object.keys(DEFAULT_EXPOSURE) as ExposureKey[];
const PRIVATE_HIDDEN_KEYS: ExposureKey[] = ["text", "names", "images", "video", "links", "alt", "fonts"];
const SETTINGS_ONLY_KEYS: ExposureKey[] = ["settings", "css", "browser", "youtube"];

// ============================
// Helpers
// ============================

function valuesWithOnly(enabled: ExposureKey[]): Record<ExposureKey, boolean> {
	return Object.fromEntries(EXPOSURE_KEYS.map((key) => [key, enabled.includes(key)])) as Record<ExposureKey, boolean>;
}

function valuesWithout(disabled: ExposureKey[]): Record<ExposureKey, boolean> {
	return Object.fromEntries(EXPOSURE_KEYS.map((key) => [key, !disabled.includes(key)])) as Record<ExposureKey, boolean>;
}

// ============================
// Presets
// ============================

export const SHARE_PRESETS: SharePreset[] = [
	{ id: "all", label: "Share all", values: valuesWithOnly(EXPOSURE_KEYS) },
	{ id: "private", label: "Private", recommended: true, values: valuesWithout(PRIVATE_HIDDEN_KEYS) },
	{ id: "settings", label: "Settings only", values: valuesWithOnly(SETTINGS_ONLY_KEYS) },
	{ id: "none", label: "None", values: valuesWithOnly([]) },
];

/** Returns the id of the preset whose values equal `values` exactly, or null when none matches. */
export function matchPreset(values: ExposureOptions): string | null {
	const match = SHARE_PRESETS.find((preset) => EXPOSURE_KEYS.every((key) => preset.values[key] === values[key]));
	return match?.id ?? null;
}
