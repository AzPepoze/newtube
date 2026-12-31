import type { ConsoleLine } from "./console";
import type { BrowserName } from "./launch-shared";

const DEFAULT_WAIT_TIMEOUT_MS = 15000;
const DEFAULT_WAIT_INTERVAL_MS = 250;

export type FileChooserWait = () => Promise<void>;

export interface EvaluateOptions {
	userGesture?: boolean;
}

export interface Driver {
	readonly browser: BrowserName;
	goto(url: string): Promise<void>;
	consoleLines(): ConsoleLine[];
	evaluate<T = unknown>(expression: string, options?: EvaluateOptions): Promise<T>;
	armFileChooser(files: string[]): Promise<FileChooserWait>;
	setViewport(width: number, height: number): Promise<void>;
	screenshot(path: string): Promise<void>;
	reload(): Promise<void>;
	extensionEvaluate<T = unknown>(expression: string): Promise<T>;
	close(): Promise<void>;
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function expect(condition: unknown, message: string): void {
	if (!condition) throw new Error(`Assertion failed: ${message}`);
}

export async function waitFor<T>(
	read: () => Promise<T | null | undefined | false>,
	{
		label,
		timeoutMs = DEFAULT_WAIT_TIMEOUT_MS,
		intervalMs = DEFAULT_WAIT_INTERVAL_MS,
	}: { label: string; timeoutMs?: number; intervalMs?: number },
): Promise<T> {
	const deadline = Date.now() + timeoutMs;
	while (Date.now() < deadline) {
		const value = await read();
		if (value) return value;
		await sleep(intervalMs);
	}
	throw new Error(`Timed out after ${timeoutMs}ms waiting for ${label}`);
}

function findByTextScript(text: string): string {
	return `(() => {
		const wanted = ${JSON.stringify(text)};
		const isMatch = (el) => el.textContent.trim() === wanted && el.getClientRects().length > 0;
		const hasMatchingChild = (el) => [...el.children].some((child) => child.textContent.trim() === wanted);
		const matches = [...document.querySelectorAll('body *')].filter((el) => isMatch(el) && !hasMatchingChild(el));
		return matches.at(-1) ?? null;
	})()`;
}

export function clickTextScript(text: string): string {
	return `(() => {
		const element = ${findByTextScript(text)};
		if (!element) return false;
		element.click();
		return true;
	})()`;
}

export function hasTextScript(text: string): string {
	return `${findByTextScript(text)} !== null`;
}
