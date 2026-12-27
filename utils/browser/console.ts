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

// ============================
// Types
// ============================

/** One captured console message, page error or log entry. `target` names the page or context it came from. */
export interface ConsoleLine {
	time: number;
	target: string;
	level: string;
	text: string;
}

// ============================
// Pure helpers
// ============================

/** An error when the level is error or exception, or when the text carries the logger's [ERROR] tag. Report-only CSP notices are not errors. */
export function isErrorLine(line: ConsoleLine): boolean {
	if (line.text.startsWith(CSP_REPORT_ONLY_NOTICE)) return false;
	return line.level === "error" || line.level === "exception" || line.text.includes("[ERROR]");
}

export function formatConsoleLine(line: ConsoleLine): string {
	return `${new Date(line.time).toISOString()} [${line.level}] ${line.target} ${line.text}`;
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
	if (method === "Log.entryAdded")
		return {
			time: params.entry?.timestamp ?? Date.now(),
			target,
			level: params.entry?.level ?? "info",
			text: params.entry?.text ?? "",
		};
	return null;
}

/** Maps one WebDriver BiDi event (log.entryAdded) to a console line. Returns null for other events. */
export function consoleFromBidi(method: string, params: any, target: string): ConsoleLine | null {
	if (method !== "log.entryAdded") return null;
	return {
		time: params.timestamp ?? Date.now(),
		target,
		level: params.level ?? "info",
		text: params.text ?? "",
	};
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
