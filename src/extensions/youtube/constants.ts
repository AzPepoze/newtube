/**
 * Theme store URLs and origins — single source of truth is extension.config.json via @core/theme/config.
 */
export {
	STYLESHIFT_STORE_ORIGINS as NEWTUBE_STORE_ORIGINS,
	STYLESHIFT_STORE_API_URL as NEWTUBE_STORE_API_URL,
	STYLESHIFT_STORE_URL as NEWTUBE_STORE_THEMES_URL,
	STYLESHIFT_STORE_PREVIEW_URL as NEWTUBE_STORE_PREVIEW_URL,
	STYLESHIFT_STORE_DISCOVER_URL as NEWTUBE_STORE_DISCOVER_URL,
	STYLESHIFT_VERSION as NEWTUBE_VERSION,
} from "@core/theme/config";

/**
 * Target sites for installing the themes.
 */
export const STORE_TARGET_SITES = ["youtube.com"];

/**
 * Command name from `src/entrypoints/manifest.json` that takes a delayed diagnostics snapshot.
 */
export const DIAGNOSTICS_CAPTURE_COMMAND = "capture_diagnostics";

/**
 * Setting id for the seconds to wait before the diagnostics snapshot is taken.
 */
export const DIAGNOSTICS_SNAPSHOT_DELAY_SETTING_ID = "DiagnosticsSnapshotDelay";

/**
 * Delay used when the user has not changed the snapshot delay setting.
 */
export const DIAGNOSTICS_SNAPSHOT_DELAY_DEFAULT_SECONDS = 3;

/**
 * Text before the seconds in the countdown toast, e.g. "Snapshot in 3...".
 */
export const DIAGNOSTICS_COUNTDOWN_LABEL = "Snapshot in";
