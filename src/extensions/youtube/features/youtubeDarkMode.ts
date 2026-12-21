import { getFromStorage } from "@core/storage/manager";
import { logger } from "@shared/logger";

// ============================
// Config
// ============================

const DARK_THEME_BIT = 0x400;
const LIGHT_THEME_BIT = 0x80000;
const PREF_THEME_TOKEN = "f6";
const PREF_COOKIE_NAME = "PREF";
const PREF_COOKIE_WRITE_SUFFIX = "; domain=.youtube.com; path=/; max-age=31536000; SameSite=Lax";
const RELOAD_GUARD_KEY = "newtube-dark-reload";
const LOG_CATEGORY = "darkMode";

// ============================
// Types
// ============================

export type PrefToken = {
	key: string;
	value: string | null;
};

export type DarkThemeResult = {
	value: string;
	changed: boolean;
};

// ============================
// Helpers
// ============================

export function extractPrefValue(cookieString: string): string | null {
	for (const cookiePart of cookieString.split(";")) {
		const separatorIndex = cookiePart.indexOf("=");
		if (separatorIndex === -1) continue;
		const name = cookiePart.slice(0, separatorIndex).trim();
		if (name !== PREF_COOKIE_NAME) continue;
		return cookiePart.slice(separatorIndex + 1).trim();
	}
	return null;
}

export function parsePrefTokens(prefValue: string): PrefToken[] {
	if (!prefValue) return [];
	return prefValue.split("&").map((token) => {
		const separatorIndex = token.indexOf("=");
		if (separatorIndex === -1) return { key: token, value: null };
		return {
			key: token.slice(0, separatorIndex),
			value: token.slice(separatorIndex + 1),
		};
	});
}

export function serializePrefTokens(tokens: PrefToken[]): string {
	return tokens.map((token) => (token.value === null ? token.key : `${token.key}=${token.value}`)).join("&");
}

function parseThemeBits(rawValue: string | null): number {
	if (!rawValue || !/^[0-9a-f]+$/i.test(rawValue)) return 0;
	return parseInt(rawValue, 16);
}

function isDarkThemeBits(bits: number): boolean {
	const hasDarkBit = (bits & DARK_THEME_BIT) !== 0;
	const hasLightBit = (bits & LIGHT_THEME_BIT) !== 0;
	return hasDarkBit && !hasLightBit;
}

function findThemeTokenIndex(tokens: PrefToken[]): number {
	return tokens.findIndex((token) => token.key.toLowerCase() === PREF_THEME_TOKEN);
}

export function isDarkTheme(prefValue: string): boolean {
	const tokens = parsePrefTokens(prefValue);
	const themeTokenIndex = findThemeTokenIndex(tokens);
	if (themeTokenIndex === -1) return false;
	return isDarkThemeBits(parseThemeBits(tokens[themeTokenIndex].value));
}

export function withDarkTheme(prefValue: string): DarkThemeResult {
	const tokens = parsePrefTokens(prefValue);
	const themeTokenIndex = findThemeTokenIndex(tokens);

	if (themeTokenIndex === -1) {
		tokens.push({ key: PREF_THEME_TOKEN, value: DARK_THEME_BIT.toString(16) });
		return { value: serializePrefTokens(tokens), changed: true };
	}

	const themeToken = tokens[themeTokenIndex];
	const themeBits = parseThemeBits(themeToken.value);
	if (isDarkThemeBits(themeBits)) {
		return { value: prefValue, changed: false };
	}

	const darkThemeBits = (themeBits & ~LIGHT_THEME_BIT) | DARK_THEME_BIT;
	tokens[themeTokenIndex] = { ...themeToken, value: darkThemeBits.toString(16) };
	return { value: serializePrefTokens(tokens), changed: true };
}

// ============================
// Dark mode bootstrap
// ============================

function isTopFrame(): boolean {
	return window.top === window.self;
}

function isYoutubeHostname(): boolean {
	const hostname = window.location.hostname.toLowerCase();
	return hostname === "youtube.com" || hostname.endsWith(".youtube.com");
}

function clearReloadGuard(): void {
	sessionStorage.removeItem(RELOAD_GUARD_KEY);
}

function writeDarkPrefCookie(prefValue: string): void {
	document.cookie = `${PREF_COOKIE_NAME}=${prefValue}${PREF_COOKIE_WRITE_SUFFIX}`;
}

function isDarkCookiePresent(): boolean {
	const prefValue = extractPrefValue(document.cookie);
	return prefValue !== null && isDarkTheme(prefValue);
}

export async function ensureYouTubeDarkMode(): Promise<boolean> {
	if (!isTopFrame() || !isYoutubeHostname()) return false;
	if ((await getFromStorage("EnableYouTubeDarkMode")) === false) return false;
	if ((await getFromStorage("enableExtension")) === false) return false;

	const currentPref = extractPrefValue(document.cookie) ?? "";
	const nextPref = withDarkTheme(currentPref);

	if (!nextPref.changed) {
		clearReloadGuard();
		return false;
	}

	logger.info(LOG_CATEGORY, "Setting PREF cookie for YouTube dark mode.");
	writeDarkPrefCookie(nextPref.value);

	if (!isDarkCookiePresent()) {
		logger.warn(LOG_CATEGORY, "Failed to write YouTube dark mode PREF cookie.");
		return false;
	}

	if (document.documentElement.hasAttribute("dark")) {
		clearReloadGuard();
		return false;
	}

	if (sessionStorage.getItem(RELOAD_GUARD_KEY)) {
		clearReloadGuard();
		logger.warn(LOG_CATEGORY, "Skipping reload because a dark mode reload already ran.");
		return false;
	}

	sessionStorage.setItem(RELOAD_GUARD_KEY, "1");
	window.location.reload();
	return true;
}
