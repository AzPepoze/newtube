// @ts-nocheck
import { expect, test } from "bun:test";
import { getRepeatStyles } from "../../../../src/extensions/youtube/features/topLeftIconRepeat";

test("getRepeatStyles tiles the logo at its rendered size with the flip transform", () => {
	const styles = getRepeatStyles(
		"https://example.com/logo.gif",
		{ width: 40, height: 56 },
		{ x: -20, y: -28 },
		"scaleX(-1)",
	);
	expect(styles).toEqual({
		backgroundImage: 'url("https://example.com/logo.gif")',
		backgroundRepeat: "repeat",
		backgroundSize: "40px 56px",
		backgroundPosition: "-20px -28px",
		transform: "scaleX(-1)",
	});
});

test("getRepeatStyles escapes double quotes in the url", () => {
	const styles = getRepeatStyles('https://example.com/a"b.png', { width: 1, height: 1 }, { x: 0, y: 0 }, "scaleX(1)");
	expect(styles.backgroundImage).toBe('url("https://example.com/a\\"b.png")');
});
