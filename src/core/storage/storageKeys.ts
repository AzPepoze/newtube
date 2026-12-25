// Root storage keys (stored next to the domain's currentSettings, not inside it).
// Plain data with no imports, so the browser test tools can read it too.

export const INTERNAL_STORAGE_KEYS = [
	"currentSettings",
	"defaultStyleShiftItems",
	"addOnStyleShiftItems",
	"enableExtension",
	"enableRealtimeExtension",
	"developerMode",
];

export const OPTIONAL_EXTERNAL_STORAGE_KEYS = [
	"themes",
	"welcomeShown",
	"activeTheme",
	"lastSeenVersion",
	"presetsSeeded",
];

export const EXTERNAL_STORAGE_KEYS = [...INTERNAL_STORAGE_KEYS, ...OPTIONAL_EXTERNAL_STORAGE_KEYS];
