import { existsSync } from "fs";
import path from "path";
import { expect } from "./driver";
import { BROWSERS, type BrowserName } from "./launch-shared";
import { SCENARIOS, type ScenarioName, YOUTUBE_URL } from "./scenarios";

const MIN_PORT = 1;
const MAX_PORT = 65535;
const STEP_SEPARATOR = "then";
const VALUE_FLAGS = ["--browser", "--url", "--out", "--width", "--port"];
const DEFAULT_BROWSER: BrowserName = "chromium";

export const SESSION_STEPS = [
	"set",
	"set-many",
	"get",
	"open-settings",
	"watch",
	"wait",
	"eval",
	"shot",
	"cases",
	"measure",
	"reload-extension",
	"files",
] as const;
export type SessionStep = (typeof SESSION_STEPS)[number];

export interface CliOptions {
	command: string | undefined;
	positional: string[];
	browser: BrowserName | undefined;
	url: string;
	out: string | undefined;
	width: number | undefined;
	port: number | undefined;
	errors: boolean;
}

function parsePort(raw: string): number {
	const port = Number(raw);
	if (!Number.isInteger(port) || port < MIN_PORT || port > MAX_PORT)
		throw new Error(`--port needs a number from ${MIN_PORT} to ${MAX_PORT}, got "${raw}"`);
	return port;
}

function parseBrowser(raw: string): BrowserName {
	if (!BROWSERS.includes(raw as BrowserName)) throw new Error(`Unknown browser "${raw}". Use chromium or firefox.`);
	return raw as BrowserName;
}

function applyValueFlag(options: CliOptions, flag: string, value: string): void {
	if (flag === "--browser") options.browser = parseBrowser(value);
	else if (flag === "--url") options.url = value;
	else if (flag === "--width") options.width = Number(value);
	else if (flag === "--port") options.port = parsePort(value);
	else options.out = value;
}

export function parseArgs(argv: string[]): CliOptions {
	const options: CliOptions = {
		command: undefined,
		positional: [],
		browser: undefined,
		url: YOUTUBE_URL,
		out: undefined,
		width: undefined,
		port: undefined,
		errors: false,
	};
	for (let index = 0; index < argv.length; index++) {
		const arg = argv[index];
		if (arg === "--errors") {
			options.errors = true;
		} else if (VALUE_FLAGS.includes(arg)) {
			const value = argv[++index];
			if (value === undefined) throw new Error(`${arg} needs a value`);
			applyValueFlag(options, arg, value);
		} else if (options.command === undefined) {
			options.command = arg;
		} else {
			options.positional.push(arg);
		}
	}
	return options;
}

export function splitSteps(words: string[]): string[][] {
	const steps: string[][] = [[]];
	for (const word of words) {
		if (word === STEP_SEPARATOR) steps.push([]);
		else steps.at(-1)!.push(word);
	}
	expect(
		steps.every((step) => step.length > 0),
		`every "${STEP_SEPARATOR}" needs a step on both sides`,
	);
	return steps;
}

export function parseJsonValue(raw: string): unknown {
	try {
		return JSON.parse(raw);
	} catch {
		throw new Error(`"${raw}" is not valid JSON. Use a value like true, false, 42 or "text".`);
	}
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseSettingsObject(raw: string | undefined, usage: string): Record<string, unknown> {
	const data = parseJsonValue(raw ?? "");
	expect(isPlainObject(data), `${usage} needs a JSON object`);
	return data as Record<string, unknown>;
}

export function parseCases(raw: string | undefined): Record<string, unknown>[] {
	const data: unknown = parseJsonValue(raw ?? "");
	if (!Array.isArray(data) || data.length === 0) throw new Error("usage: cases '[{...settings}, {...settings}]'");
	expect(data.every(isPlainObject), "every case must be a JSON object of settings");
	return data as Record<string, unknown>[];
}

export function parseFileList(raw: string | undefined): string[] {
	if (!raw) throw new Error("usage: files <path>[,<path>...]");
	const files = raw
		.split(",")
		.filter((file) => file.length > 0)
		.map((file) => path.resolve(file));
	for (const file of files) {
		if (!existsSync(file)) throw new Error(`files: no such file ${file}`);
	}
	return files;
}

export function browserOf(options: CliOptions): BrowserName {
	return options.browser ?? DEFAULT_BROWSER;
}

export function scenarioBrowsers(options: CliOptions): BrowserName[] {
	return options.browser ? [options.browser] : [...BROWSERS];
}

export function scenarioNames(name: string | undefined): ScenarioName[] {
	const all = Object.keys(SCENARIOS) as ScenarioName[];
	if (name === "all") return all;
	if (!name || !all.includes(name as ScenarioName))
		throw new Error(`Unknown scenario "${name}". Use one of: ${all.join(", ")}, all.`);
	return [name as ScenarioName];
}

export function isSessionStep(name: string | undefined): name is SessionStep {
	return SESSION_STEPS.includes(name as SessionStep);
}
