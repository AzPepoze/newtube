// @ts-nocheck
import { describe, expect, mock, test } from "bun:test";

mock.module("@core/storage/manager", () => ({
	EXTERNAL_STORAGE_KEYS: [],
	cachedStorageData: {},
	wipeAllExtensionStorage: async () => {},
	getUserSetting: async () => {},
	getRootValue: async () => {},
	persistCachedDataToStorage: async () => {},
	saveAddOnStyleShiftItems: async () => {},
	saveToStorage: async () => {},
	saveUserSetting: async () => {},
	saveRootValue: async () => {},
	initializeStorageConnection: async () => {},
	suppressStoragePersistence: async () => {},
	ALLOWED_STORAGE_KEYS: ["currentSettings", "addOnStyleShiftItems"],
	getFromStorage: async () => true,
}));
mock.module("@shared/logger", () => ({
	logger: { debug() {}, info() {}, warn() {}, error() {} },
}));

const { extractPrefValue, isDarkTheme, parsePrefTokens, serializePrefTokens, withDarkTheme } =
	await import("../../../../src/extensions/youtube/features/youtubeDarkMode");

describe("extractPrefValue", () => {
	test("extracts the PREF value from a cookie string", () => {
		const cookieString = "SOCS=abc; PREF=f6=400&hl=en&tz=Asia.Bangkok; VISITOR_INFO1_LIVE=xyz";
		expect(extractPrefValue(cookieString)).toBe("f6=400&hl=en&tz=Asia.Bangkok");
	});

	test("returns null when PREF is missing", () => {
		expect(extractPrefValue("SOCS=abc; hl=en")).toBeNull();
		expect(extractPrefValue("")).toBeNull();
	});

	test("ignores cookies whose name only ends with PREF", () => {
		expect(extractPrefValue("XPREF=f6=400; hl=en")).toBeNull();
	});

	test("returns an empty value for an empty PREF cookie", () => {
		expect(extractPrefValue("PREF=; hl=en")).toBe("");
	});
});

describe("parsePrefTokens / serializePrefTokens", () => {
	test("parses tokens separated by &", () => {
		expect(parsePrefTokens("f6=400&hl=en&tz=Asia.Bangkok")).toEqual([
			{ key: "f6", value: "400" },
			{ key: "hl", value: "en" },
			{ key: "tz", value: "Asia.Bangkok" },
		]);
	});

	test("round-trips tokens in their original order", () => {
		const prefValue = "hl=en&f6=80000&tz=Asia.Bangkok&flag&x=a=b";
		expect(serializePrefTokens(parsePrefTokens(prefValue))).toBe(prefValue);
	});

	test("treats empty input as no tokens", () => {
		expect(parsePrefTokens("")).toEqual([]);
		expect(serializePrefTokens([])).toBe("");
	});
});

describe("withDarkTheme", () => {
	test("adds f6=400 when PREF is missing or empty", () => {
		expect(withDarkTheme("")).toEqual({ value: "f6=400", changed: true });
	});

	test("appends f6=400 when PREF has only other tokens", () => {
		expect(withDarkTheme("tz=Asia.Bangkok")).toEqual({
			value: "tz=Asia.Bangkok&f6=400",
			changed: true,
		});
	});

	test("switches a light f6 token to dark", () => {
		expect(withDarkTheme("f6=80000")).toEqual({ value: "f6=400", changed: true });
	});

	test("leaves an already dark f6 token unchanged", () => {
		expect(withDarkTheme("f6=400")).toEqual({ value: "f6=400", changed: false });
	});

	test("clears the light bit when both theme bits are set", () => {
		expect(withDarkTheme("f6=80400")).toEqual({ value: "f6=400", changed: true });
	});

	test("preserves unknown f6 bits", () => {
		expect(withDarkTheme("f6=1")).toEqual({ value: "f6=401", changed: true });
		expect(withDarkTheme("f6=80001")).toEqual({ value: "f6=401", changed: true });
		expect(withDarkTheme("f6=401")).toEqual({ value: "f6=401", changed: false });
	});

	test("replaces f6 in place and preserves all other token order", () => {
		expect(withDarkTheme("hl=en&f6=80000&tz=Asia.Bangkok&gl=US")).toEqual({
			value: "hl=en&f6=400&tz=Asia.Bangkok&gl=US",
			changed: true,
		});
	});

	test("replaces a malformed f6 value", () => {
		expect(withDarkTheme("hl=en&f6=nothex&tz=Asia.Bangkok")).toEqual({
			value: "hl=en&f6=400&tz=Asia.Bangkok",
			changed: true,
		});
		expect(withDarkTheme("f6=")).toEqual({ value: "f6=400", changed: true });
		expect(withDarkTheme("f6")).toEqual({ value: "f6=400", changed: true });
	});

	test("handles uppercase f6 keys and hex digits", () => {
		expect(withDarkTheme("F6=80000&hl=en")).toEqual({
			value: "F6=400&hl=en",
			changed: true,
		});
		expect(withDarkTheme("f6=8000A")).toEqual({ value: "f6=40a", changed: true });
		expect(withDarkTheme("F6=400")).toEqual({ value: "F6=400", changed: false });
	});
});

describe("isDarkTheme", () => {
	test("checks the dark and light bits", () => {
		expect(isDarkTheme("f6=400")).toBe(true);
		expect(isDarkTheme("f6=401")).toBe(true);
		expect(isDarkTheme("f6=80000")).toBe(false);
		expect(isDarkTheme("f6=80400")).toBe(false);
	});

	test("returns false for missing or malformed tokens", () => {
		expect(isDarkTheme("hl=en")).toBe(false);
		expect(isDarkTheme("")).toBe(false);
		expect(isDarkTheme("f6=nothex")).toBe(false);
	});
});
