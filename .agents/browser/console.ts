import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync } from "fs";
import path from "path";
import { ROOT } from "../../utils/shared/paths";

// ============================
// Config
// ============================

export const CONSOLE_LOG = path.join(ROOT, "out/browser-console.log");
// Firefox prints this for the page's report-only CSP. It blocks nothing, so it is not an error.
export const CSP_REPORT_ONLY_NOTICE = "Content-Security-Policy: (Report-Only policy)";
// YouTube makes these requests itself, so a failed one does not fail a run.
export const IGNORED_REQUEST_HOSTS = [
	"youtube.com",
	"googlevideo.com",
	"ytimg.com",
	"ggpht.com",
	"accounts.google.com",
	"doubleclick.net",
];
export const LOGGER_ERROR_TAG = "[ERROR]";
const CORS_BLOCKED_PREFIX = "Cross-Origin Request Blocked:";
const CORS_BLOCKED_URL = /remote resource at (\S+)\. \(Reason/;
const NO_LEVEL = "info";

// ============================
// Types
// ============================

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

// Logger [ERROR] lines are not requests, even when they carry an address.
export function isIgnoredRequestLine(line: ConsoleLine): boolean {
	if (!line.url || line.text.includes(LOGGER_ERROR_TAG)) return false;
	return isIgnoredHost(hostOf(line.url));
}

export function isErrorLine(line: ConsoleLine): boolean {
	if (line.text.startsWith(CSP_REPORT_ONLY_NOTICE)) return false;
	if (isIgnoredRequestLine(line)) return false;
	return line.level === "error" || line.level === "exception" || line.text.includes(LOGGER_ERROR_TAG);
}

export function formatConsoleLine(line: ConsoleLine): string {
	const base = `${new Date(line.time).toISOString()} [${line.level}] ${line.target} ${line.text}`;
	return line.url ? `${base} (${line.url})` : base;
}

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

function consoleArgsText(args: Array<{ type?: string; value?: unknown; description?: string }>): string {
	return args
		.map((arg) => {
			if (typeof arg.value === "string") return arg.value;
			if (arg.value !== undefined) return JSON.stringify(arg.value);
			return arg.description ?? arg.type ?? "";
		})
		.join(" ");
}

function withUrl(line: ConsoleLine, url: string | undefined): ConsoleLine {
	return url ? { ...line, url } : line;
}

function eventTime(event: any): number {
	return event.timestamp ?? Date.now();
}

function consoleApiLine(params: any, target: string): ConsoleLine {
	return { time: eventTime(params), target, level: params.type, text: consoleArgsText(params.args ?? []) };
}

function exceptionLine(params: any, target: string): ConsoleLine {
	const details = params.exceptionDetails ?? {};
	const description = details.exception?.description;
	const fallback = details.text ?? "";
	return { time: eventTime(params), target, level: "exception", text: description ?? fallback };
}

function logEntryLine(params: any, target: string): ConsoleLine {
	const entry = params.entry ?? {};
	const line = { time: eventTime(entry), target, level: entry.level ?? NO_LEVEL, text: entry.text ?? "" };
	return withUrl(line, entry.source === "network" ? entry.url : undefined);
}

export function consoleFromCdp(method: string, params: any, target: string): ConsoleLine | null {
	if (method === "Runtime.consoleAPICalled") return consoleApiLine(params, target);
	if (method === "Runtime.exceptionThrown") return exceptionLine(params, target);
	if (method === "Log.entryAdded") return logEntryLine(params, target);
	return null;
}

export function corsBlockedUrl(text: string): string | undefined {
	if (!text.startsWith(CORS_BLOCKED_PREFIX)) return undefined;
	return CORS_BLOCKED_URL.exec(text)?.[1];
}

export function consoleFromBidi(method: string, params: any, target: string): ConsoleLine | null {
	if (method !== "log.entryAdded") return null;
	const text = params.text ?? "";
	const line = { time: eventTime(params), target, level: params.level ?? NO_LEVEL, text };
	return withUrl(line, corsBlockedUrl(text));
}

// ============================
// Log file
// ============================

export function recordConsoleLine(buffer: ConsoleLine[], line: ConsoleLine): void {
	buffer.push(line);
	appendConsoleLines([line]);
}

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
