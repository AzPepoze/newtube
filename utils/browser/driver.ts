/// <reference types="bun" />
import type { ConsoleLine } from "./console";
import type { BrowserName } from "./launch-shared";

/** Settles once the armed file chooser got its files (or fails after its timeout). */
export type FileChooserWait = () => Promise<void>;

export interface EvaluateOptions {
	/** Runs the expression as if the user clicked, so the page may open a file picker. Chromium only. */
	userGesture?: boolean;
}

/** What every browser driver offers to the scenarios. */
export interface Driver {
	/** The browser this driver controls, so screenshots and output go to its own folder. */
	readonly browser: BrowserName;
	goto(url: string): Promise<void>;
	/** Every console line and page error captured since the driver connected, oldest first. */
	consoleLines(): ConsoleLine[];
	evaluate<T = unknown>(expression: string, options?: EvaluateOptions): Promise<T>;
	/**
	 * Makes the next file chooser pick `files` instead of opening a dialog. Returns a wait that settles
	 * once the files were set, or rejects when no chooser opened within 10s. Chromium only.
	 */
	armFileChooser(files: string[]): Promise<FileChooserWait>;
	setViewport(width: number, height: number): Promise<void>;
	screenshot(path: string): Promise<void>;
	/** Reloads the page and waits until it has loaded. */
	reload(): Promise<void>;
	/** Runs an async expression in the extension's background page and returns its JSON value. Throws when it fails. */
	extensionEvaluate<T = unknown>(expression: string): Promise<T>;
	close(): Promise<void>;
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Polls `read` until it returns a truthy value, or throws after `timeoutMs`. */
export async function waitFor<T>(
	read: () => Promise<T | null | undefined | false>,
	{ label, timeoutMs = 15000, intervalMs = 250 }: { label: string; timeoutMs?: number; intervalMs?: number },
): Promise<T> {
	const deadline = Date.now() + timeoutMs;
	while (Date.now() < deadline) {
		const value = await read();
		if (value) return value;
		await sleep(intervalMs);
	}
	throw new Error(`Timed out after ${timeoutMs}ms waiting for ${label}`);
}

/**
 * Script that finds the innermost visible element whose text is exactly `text`.
 * StyleShift's own buttons are often a <span> inside a clickable <div>, so this is not limited to <button>.
 */
function findByTextScript(text: string): string {
	return `(() => {
		const wanted = ${JSON.stringify(text)};
		const matches = [...document.querySelectorAll('body *')].filter(
			(el) => el.textContent.trim() === wanted && el.getClientRects().length > 0 && ![...el.children].some((child) => child.textContent.trim() === wanted),
		);
		return matches.at(-1) ?? null;
	})()`;
}

/** Script that clicks the innermost visible element with exactly `text`. Returns true when clicked. */
export function clickTextScript(text: string): string {
	return `(() => {
		const element = ${findByTextScript(text)};
		if (!element) return false;
		element.click();
		return true;
	})()`;
}

/** Script that returns true when a visible element with exactly `text` exists. */
export function hasTextScript(text: string): string {
	return `${findByTextScript(text)} !== null`;
}
