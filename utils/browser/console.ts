/// <reference types="bun" />
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync } from "fs";
import path from "path";
import { REPO } from "./launch-shared";

// ============================
// Config
// ============================

export const CONSOLE_LOG = path.join(REPO, "out/browser-console.log");
/** Firefox prints these for the page's report-only CSP. They block nothing, so they are not errors. */
export const CSP_REPORT_ONLY_NOTICE = "Content-Security-Policy: (Report-Only policy)";
/** Hosts whose failed requests YouTube makes itself. A failed request to one of them, or to a subdomain, does not fail a run. */
export const IGNORED_REQUEST_HOSTS = [
	"youtube.com",
	"googlevideo.com",
	"ytimg.com",
	"ggpht.com",
	"accounts.google.com",
	"doubleclick.net",
];
export const LOGGER_ERROR_TAG = "[ERROR]";
/** Firefox reports a request it blocked for CORS with text that starts with this. */
export const CORS_BLOCKED_PREFIX = "Cross-Origin Request Blocked:";
/** Captures the address in a CORS-blocked text, e.g. "... remote resource at https://host/path. (Reason: ...". */
export const CORS_BLOCKED_URL = /remote resource at (\S+)\. \(Reason/;

// ============================
// Types
// ============================

/** One captured console message, page error or log entry. `target` names the page or context it came from. `url` is set only for a failed request. */
export interface ConsoleLine {
	time: number;
	target: string;
	level: string;
	text: string;
	url?: string;
}

// ============================
// Pure helpers
// ============================

function hostOf(url: string): string | null {
	try {
		return new URL(url).hostname;
	} catch {
		return null;
	}
}

function isIgnoredHost(host: string | null): boolean {
	if (!host) return false;
	return IGNORED_REQUEST_HOSTS.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

/** A failed request to an ignored host. Logger [ERROR] lines are not requests, even when they carry an address. */
export function isIgnoredRequestLine(line: ConsoleLine): boolean {
	if (!line.url || line.text.includes(LOGGER_ERROR_TAG)) return false;
	return isIgnoredHost(hostOf(line.url));
}

/** An error when the level is error or exception, or when the text carries the logger's [ERROR] tag. Report-only CSP notices and failed requests to ignored hosts are not errors. */
export function isErrorLine(line: ConsoleLine): boolean {
	if (line.text.startsWith(CSP_REPORT_ONLY_NOTICE)) return false;
	if (isIgnoredRequestLine(line)) return false;
	return line.level === "error" || line.level === "exception" || line.text.includes(LOGGER_ERROR_TAG);
}

export function formatConsoleLine(line: ConsoleLine): string {
	const base = `${new Date(line.time).toISOString()} [${line.level}] ${line.target} ${line.text}`;
	return line.url ? `${base} (${line.url})` : base;
}

/** Reads JSON lines from the log file text. Lines that are not console entries are skipped. */
export function parseConsoleText(text: string): ConsoleLine[] {
	const lines: ConsoleLine[] = [];
	for (const raw of text.split("\n")) {
		if (!raw.trim()) continue;
		try {
			const entry = JSON.parse(raw);
			if (typeof entry?.time === "number" && typeof entry?.level === "string" && typeof entry?.text === "string")
				lines.push(entry as ConsoleLine);
		} catch {
			continue;
		}
	}
	return lines;
}

/** Text of one console call: its arguments, strings as they are and other values as JSON. */
function consoleArgsText(args: Array<{ type?: string; value?: unknown; description?: string }>): string {
	return args
		.map((arg) => {
			if (typeof arg.value === "string") return arg.value;
			if (arg.value !== undefined) return JSON.stringify(arg.value);
			return arg.description ?? arg.type ?? "";
		})
		.join(" ");
}

/** Adds the address of a failed request to a line. Lines without one are returned unchanged. */
function withUrl(line: ConsoleLine, url: string | undefined): ConsoleLine {
	return url ? { ...line, url } : line;
}

/** Maps one Chromium DevTools event (Runtime or Log domain) to a console line. Returns null for other events. */
export function consoleFromCdp(method: string, params: any, target: string): ConsoleLine | null {
	if (method === "Runtime.consoleAPICalled")
		return {
			time: params.timestamp ?? Date.now(),
			target,
			level: params.type,
			text: consoleArgsText(params.args ?? []),
		};
	if (method === "Runtime.exceptionThrown") {
		const details = params.exceptionDetails ?? {};
		return {
			time: params.timestamp ?? Date.now(),
			target,
			level: "exception",
			text: details.exception?.description ?? details.text ?? "",
		};
	}
	if (method === "Log.entryAdded") {
		const entry = params.entry ?? {};
		const line = { time: entry.timestamp ?? Date.now(), target, level: entry.level ?? "info", text: entry.text ?? "" };
		return withUrl(line, entry.source === "network" ? entry.url : undefined);
	}
	return null;
}

/** Address of a request Firefox blocked for CORS, read from its console text. Undefined for other text. */
export function corsBlockedUrl(text: string): string | undefined {
	if (!text.startsWith(CORS_BLOCKED_PREFIX)) return undefined;
	return CORS_BLOCKED_URL.exec(text)?.[1];
}

/** Maps one WebDriver BiDi event (log.entryAdded) to a console line. Returns null for other events. */
export function consoleFromBidi(method: string, params: any, target: string): ConsoleLine | null {
	if (method !== "log.entryAdded") return null;
	const text = params.text ?? "";
	const line = { time: params.timestamp ?? Date.now(), target, level: params.level ?? "info", text };
	return withUrl(line, corsBlockedUrl(text));
}

// ============================
// Log file
// ============================

/** Keeps a console line in memory for the driver and appends it to the log file. */
export function recordConsoleLine(buffer: ConsoleLine[], line: ConsoleLine): void {
	buffer.push(line);
	appendConsoleLines([line]);
}

/** Appends lines to out/browser-console.log, one JSON object per line. */
export function appendConsoleLines(lines: ConsoleLine[]): void {
	if (lines.length === 0) return;
	mkdirSync(path.dirname(CONSOLE_LOG), { recursive: true });
	appendFileSync(CONSOLE_LOG, lines.map((line) => `${JSON.stringify(line)}\n`).join(""));
}

export function clearConsoleLog(): void {
	rmSync(CONSOLE_LOG, { force: true });
}

export function readConsoleLog(): ConsoleLine[] {
	return parseConsoleText(existsSync(CONSOLE_LOG) ? readFileSync(CONSOLE_LOG, "utf8") : "");
}
