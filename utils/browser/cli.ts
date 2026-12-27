/// <reference types="bun" />
import { existsSync, mkdirSync, readFileSync } from "fs";
import path from "path";
import { type Driver, type FileChooserWait, sleep } from "./driver";
import { BROWSERS, type BrowserName } from "./launch-shared";
import {
	type BrowserSession,
	SESSION_FILE,
	attachSession,
	connectBrowser,
	launchSession,
	sessionReport,
	startSession,
	stopAllSessions,
	stopBrowser,
} from "./session";
import { getUserSetting, setUserSettings } from "./storage";
import { clearConsoleLog, formatConsoleLine, isErrorLine, readConsoleLog } from "./console";
import {
	SCENARIOS,
	SHOTS_DIR,
	STABLE_VIDEO_URL,
	YOUTUBE_URL,
	type ScenarioName,
	expect,
	openSettings,
	shot,
	shotsDir,
	watchVideo,
} from "./scenarios";

export interface CliOptions {
	command: string | undefined;
	positional: string[];
	/** The --browser value, or undefined when it was not given. */
	browser: BrowserName | undefined;
	url: string;
	out: string | undefined;
	width: number | undefined;
	port: number | undefined;
	errors: boolean;
}

const STEP_SEPARATOR = "then";
const SESSION_STEPS = [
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
type SessionStep = (typeof SESSION_STEPS)[number];
const VALUE_FLAGS = ["--browser", "--url", "--out", "--width", "--port"];
const DEFAULT_BROWSER: BrowserName = "chromium";

/** Data a step can use: the file choosers armed so far, and the `cases` run it belongs to. */
interface StepContext {
	fileChoosers: FileChooserWait[];
	caseRun?: { index: number; settings: Record<string, unknown>; startedAt: number };
}

// ============================
// Parsing
// ============================

function parsePort(raw: string): number {
	const port = Number(raw);
	if (!Number.isInteger(port) || port < 1 || port > 65535)
		throw new Error(`--port needs a number from 1 to 65535, got "${raw}"`);
	return port;
}

/** Parses `<command> [positional...] [--browser x] [--url x] [--out x] [--width x] [--port x]`. Throws on unknown browsers. */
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
			continue;
		}
		if (VALUE_FLAGS.includes(arg)) {
			const value = argv[++index];
			if (value === undefined) throw new Error(`${arg} needs a value`);
			if (arg === "--browser") {
				if (!BROWSERS.includes(value as BrowserName))
					throw new Error(`Unknown browser "${value}". Use chromium or firefox.`);
				options.browser = value as BrowserName;
			} else if (arg === "--url") options.url = value;
			else if (arg === "--width") options.width = Number(value);
			else if (arg === "--port") options.port = parsePort(value);
			else options.out = value;
		} else if (options.command === undefined) {
			options.command = arg;
		} else {
			options.positional.push(arg);
		}
	}
	return options;
}

/**
 * Splits session words on the word `then` into steps, e.g.
 * `set EnableControlPanelAutohide false then watch URL then wait 2000` gives three steps.
 */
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

function parseJsonValue(raw: string): unknown {
	try {
		return JSON.parse(raw);
	} catch {
		throw new Error(`"${raw}" is not valid JSON. Use a value like true, false, 42 or "text".`);
	}
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Parses a JSON object of setting values, e.g. `{"EnableControlPanelAutohide":false}`. */
export function parseSettingsObject(raw: string | undefined, usage: string): Record<string, unknown> {
	const data = parseJsonValue(raw ?? "");
	expect(isPlainObject(data), `${usage} needs a JSON object`);
	return data as Record<string, unknown>;
}

/** Parses the JSON list of cases for `cases`, e.g. `[{"A":true},{"A":false}]`. */
export function parseCases(raw: string | undefined): Record<string, unknown>[] {
	const data: unknown = parseJsonValue(raw ?? "");
	if (!Array.isArray(data) || data.length === 0) throw new Error("usage: cases '[{...settings}, {...settings}]'");
	expect(data.every(isPlainObject), "every case must be a JSON object of settings");
	return data as Record<string, unknown>[];
}

/** Parses `<path>[,<path>...]` of the `files` step into absolute paths. Throws when a file does not exist. */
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

/** The browser a command uses: the one from --browser, else Chromium. */
export function browserOf(options: CliOptions): BrowserName {
	return options.browser ?? DEFAULT_BROWSER;
}

/** The browsers a scenario run covers: the one from --browser, else both. */
export function scenarioBrowsers(options: CliOptions): BrowserName[] {
	return options.browser ? [options.browser] : [...BROWSERS];
}

/** The scenario names a run covers: the one named, or every scenario for `all`. */
export function scenarioNames(name: string | undefined): ScenarioName[] {
	const all = Object.keys(SCENARIOS) as ScenarioName[];
	if (name === "all") return all;
	if (!name || !all.includes(name as ScenarioName))
		throw new Error(`Unknown scenario "${name}". Use one of: ${all.join(", ")}, all.`);
	return [name as ScenarioName];
}

function isSessionStep(name: string | undefined): name is SessionStep {
	return SESSION_STEPS.includes(name as SessionStep);
}

// ============================
// Session steps
// ============================

async function runStep(driver: Driver, words: string[], context: StepContext): Promise<void> {
	const [name, ...args] = words;
	if (name === "set") {
		const [settingId, rawValue] = args;
		expect(settingId && rawValue !== undefined, "usage: set <settingId> <jsonValue>");
		const value = parseJsonValue(rawValue);
		await setUserSettings(driver, { [settingId]: value });
		console.log(`set ${settingId} = ${JSON.stringify(value)} (page reloaded)`);
	} else if (name === "set-many") {
		const settings = parseSettingsObject(args[0], "usage: set-many '<json object>'");
		await setUserSettings(driver, settings);
		console.log(`set ${Object.keys(settings).length} settings (page reloaded once)`);
	} else if (name === "get") {
		expect(args[0], "usage: get <settingId>");
		const value = await getUserSetting(driver, args[0]);
		console.log(`${args[0]} = ${JSON.stringify(value)}`);
	} else if (name === "open-settings") {
		await openSettings(driver);
		console.log("settings window open");
	} else if (name === "watch") {
		expect(args[0], "usage: watch <videoUrl>");
		await watchVideo(driver, args[0]);
		console.log(`watching ${args[0]}`);
	} else if (name === "wait") {
		const ms = Number(args[0]);
		expect(args[0] !== undefined && Number.isFinite(ms) && ms >= 0, "usage: wait <ms>");
		await sleep(ms);
		console.log(`waited ${ms}ms`);
	} else if (name === "eval") {
		expect(args[0], 'usage: eval "<js>"');
		const result = await driver.evaluate<unknown>(args.join(" "), { userGesture: true });
		console.log(JSON.stringify(result));
	} else if (name === "measure") {
		await runMeasure(driver, args, context);
	} else if (name === "reload-extension") {
		expect(driver.browser === "chromium", "reload-extension is Chromium only");
		await driver.extensionEvaluate("setTimeout(() => chrome.runtime.reload(), 100), true");
		console.log("extension reload requested (the open page keeps its old content script)");
	} else if (name === "files") {
		const files = parseFileList(args[0]);
		context.fileChoosers.push(await driver.armFileChooser(files));
		console.log(`armed the next file chooser with ${files.join(", ")}`);
	} else if (name === "shot") {
		expect(args[0], "usage: shot <name>");
		await shot(driver, args[0]);
		console.log(`screenshot ${path.join(shotsDir(driver.browser), `${args[0]}.png`)}`);
	} else {
		throw new Error(`Unknown step "${name}". Use one of: ${SESSION_STEPS.join(", ")}.`);
	}
}

/** `measure "<js>"` or `measure --file <path>`: evaluates the expression and prints one JSON row. */
async function runMeasure(driver: Driver, args: string[], context: StepContext): Promise<void> {
	const file = args[1];
	if (args[0] === "--file") expect(file, "usage: measure --file <path>");
	const expression = args[0] === "--file" ? readFileSync(file, "utf8") : args.join(" ");
	expect(expression.trim(), 'usage: measure "<js>" or measure --file <path>');
	const value = await driver.evaluate<unknown>(expression);
	const run = context.caseRun;
	const row = run
		? { case: run.index, settings: run.settings, value, ms: Math.round(performance.now() - run.startedAt) }
		: { value };
	console.log(JSON.stringify(row));
}

/**
 * Runs the steps in order. A `cases` step applies each case with one reload, then runs the steps
 * after it once per case, so `measure` prints one row per case.
 */
async function runChain(driver: Driver, steps: string[][]): Promise<void> {
	const context: StepContext = { fileChoosers: [] };
	await runChainSteps(driver, steps, context);
	for (const wait of context.fileChoosers) await wait();
}

async function runChainSteps(driver: Driver, steps: string[][], context: StepContext): Promise<void> {
	const casesAt = steps.findIndex((step) => step[0] === "cases");
	if (casesAt === -1) {
		for (const step of steps) await runStep(driver, step, context);
		return;
	}
	expect(steps.filter((step) => step[0] === "cases").length === 1, "use at most one cases step");
	for (const step of steps.slice(0, casesAt)) await runStep(driver, step, context);
	const after = steps.slice(casesAt + 1);
	const cases = parseCases(steps[casesAt][1]);
	for (const [index, settings] of cases.entries()) {
		const startedAt = performance.now();
		await setUserSettings(driver, settings);
		const caseContext = { ...context, caseRun: { index, settings, startedAt } };
		for (const step of after) await runStep(driver, step, caseContext);
	}
}

// ============================
// Browser sessions
// ============================

/** Runs `run` on a driver. Attaches to the running session when there is one, else launches a fresh browser. */
async function withBrowser<T>(
	options: CliOptions,
	run: (driver: Driver) => Promise<T>,
	{ attach = true }: { attach?: boolean } = {},
): Promise<T> {
	const browser = browserOf(options);
	const attached = attach ? await attachSession(browser) : null;
	if (attached) return useSession(attached, run);
	const session = await launchSession(browser, options.port);
	try {
		return await useSession(session, run);
	} finally {
		await stopBrowser(session);
	}
}

async function useSession<T>(session: BrowserSession, run: (driver: Driver) => Promise<T>): Promise<T> {
	const driver = await connectBrowser(session.browser, session.port);
	try {
		return await run(driver);
	} finally {
		await driver.close().catch(() => {});
	}
}

interface ScenarioResult {
	name: ScenarioName;
	ok: boolean;
	seconds: number;
	error?: string;
}

/**
 * Runs one scenario on a driver and fails when it logged any error while it ran.
 * Errors are the lines with level error or exception, or with the logger's [ERROR] tag.
 */
export async function runCheckedScenario(driver: Driver, name: ScenarioName): Promise<string[]> {
	const from = driver.consoleLines().length;
	const files = await SCENARIOS[name](driver);
	const errors = driver.consoleLines().slice(from).filter(isErrorLine);
	if (errors.length > 0)
		throw new Error(`Scenario ${name} logged ${errors.length} error(s):\n${errors.map(formatConsoleLine).join("\n")}`);
	return files;
}

/** Runs each scenario in its own fresh browser, so first-run scenarios always see a clean profile. */
async function runScenarios(options: CliOptions, names: ScenarioName[]): Promise<ScenarioResult[]> {
	const results: ScenarioResult[] = [];
	for (const name of names) {
		const scenarioStart = performance.now();
		try {
			await withBrowser(options, (driver) => runCheckedScenario(driver, name), { attach: false });
			results.push({ name, ok: true, seconds: (performance.now() - scenarioStart) / 1000 });
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			results.push({ name, ok: false, seconds: (performance.now() - scenarioStart) / 1000, error: message });
		}
	}
	return results;
}

/** Prints one browser's summary and returns how many of its scenarios failed. */
function printScenarioSummary(browser: BrowserName, results: ScenarioResult[], total: number): number {
	console.log(`\nscenario summary on ${browser} (screenshots in ${shotsDir(browser)})`);
	for (const result of results) {
		const status = result.ok ? "PASS" : "FAIL";
		const reason = result.error ? `  ${result.error}` : "";
		console.log(`  ${status}  ${result.name.padEnd(14)} ${result.seconds.toFixed(1)}s${reason}`);
	}
	const failed = results.filter((result) => !result.ok).length;
	console.log(`${results.length - failed}/${results.length} passed on ${browser}, total ${total.toFixed(1)}s`);
	return failed;
}

// ============================
// Entry point
// ============================

function usageText(): string {
	return [
		"Usage:",
		"  bun run browser start [--browser chromium|firefox] [--port N]   keep a browser running (one command at a time reuses it)",
		"  bun run browser status                                          print running sessions",
		"  bun run browser stop                                            stop every session and delete its profile",
		"  bun run browser logs [--errors]                                 print captured console lines (--errors: only errors, exit 1 if any)",
		"  bun run browser shot [--browser chromium|firefox] [--url URL] [--out FILE]",
		'  bun run browser eval "<js>" [--browser ...] [--url URL]',
		"  bun run browser scenario <name>|all [--browser ...]             both browsers unless --browser; always launches its own browsers",
		"  bun run browser <step> [args] [then <step> [args] ...] [--browser ...] [--port N]",
		"Other commands use Chromium unless --browser says otherwise.",
		"",
		"Scenarios: " + Object.keys(SCENARIOS).join(", ") + ", all",
		"Steps (run in one browser session, joined with 'then'):",
		"  set <settingId> <jsonValue>   write a setting into extension storage, then reload",
		"  set-many '<json object>'      write several settings in one write, then reload once",
		"  get <settingId>               print a setting from extension storage",
		"  open-settings                 open YouTube home and the StyleShift settings window",
		"  watch <videoUrl>              open a watch page and wait for its player",
		"  wait <ms>                     pause",
		'  eval "<js>"                   run page JS, print the JSON result',
		"  cases '<json list>'           apply each case (one reload each), then run the steps after it per case",
		'  measure "<js>"                run page JS and print one JSON row (per case after cases); --file <path> reads it',
		"  shot <name>                   screenshot into out/shots/<browser>/<name>.png",
		"  reload-extension              Chromium only: reload the built extension; open pages keep their old content script",
		"  files <path>[,<path>...]      Chromium only: the next file chooser gets these files (arm it before the click step)",
		"Example: bun run browser set EnableControlPanelAutohide false then watch " + STABLE_VIDEO_URL,
		'Example: bun run browser cases \'[{"EnableControlPanelAutohide":true},{"EnableControlPanelAutohide":false}]\' then measure "document.title"',
		`Session file: ${SESSION_FILE}. Build first with bun run build.`,
	].join("\n");
}

async function runStartCommand(options: CliOptions): Promise<void> {
	clearConsoleLog();
	const session = await startSession(browserOf(options), options.port);
	console.log(JSON.stringify(session, null, 2));
}

async function runStopCommand(): Promise<void> {
	const stopped = await stopAllSessions();
	if (stopped.length === 0) console.log("No session running.");
	for (const session of stopped) console.log(`stopped ${session.browser} on port ${session.port}`);
}

async function runStatusCommand(): Promise<void> {
	const report = await sessionReport();
	console.log(report.length === 0 ? "No session running." : JSON.stringify(report, null, 2));
}

async function runShotCommand(options: CliOptions): Promise<number> {
	const out = options.out ?? path.join(SHOTS_DIR, `shot-${browserOf(options)}.png`);
	mkdirSync(path.dirname(out), { recursive: true });
	await withBrowser(options, async (driver) => {
		if (options.width) await driver.setViewport(options.width, 1080);
		await driver.goto(options.url);
		await sleep(2000);
		await driver.screenshot(out);
	});
	console.log(`saved ${out}`);
	return 0;
}

async function runEvalCommand(options: CliOptions): Promise<number> {
	const expression = options.positional.join(" ");
	expect(expression, "an expression to evaluate");
	const value = await withBrowser(options, async (driver) => {
		if (options.width) await driver.setViewport(options.width, 1080);
		await driver.goto(options.url);
		await sleep(2000);
		return driver.evaluate(expression);
	});
	console.log(JSON.stringify(value, null, 2));
	return 0;
}

/** `logs [--errors]`: prints the captured console lines. With --errors, exits 1 when any error line exists. */
function runLogsCommand(options: CliOptions): number {
	const all = readConsoleLog();
	const lines = options.errors ? all.filter(isErrorLine) : all;
	if (lines.length === 0) console.log(options.errors ? "No errors captured." : "No console lines captured.");
	for (const line of lines) console.log(formatConsoleLine(line));
	return options.errors && lines.length > 0 ? 1 : 0;
}

/** `scenario <name>|all`: runs on both browsers, or on the one from --browser. Exits 1 when any scenario fails. */
async function runScenarioCommand(options: CliOptions): Promise<number> {
	const names = scenarioNames(options.positional[0]);
	let failed = 0;
	for (const browser of scenarioBrowsers(options)) {
		const started = performance.now();
		const results = await runScenarios({ ...options, browser }, names);
		failed += printScenarioSummary(browser, results, (performance.now() - started) / 1000);
	}
	return failed > 0 ? 1 : 0;
}

async function main(argv: string[]): Promise<number> {
	const options = parseArgs(argv);
	const { command, positional } = options;

	if (command === "start") {
		await runStartCommand(options);
		return 0;
	}
	if (command === "stop") {
		await runStopCommand();
		return 0;
	}
	if (command === "status") {
		await runStatusCommand();
		return 0;
	}
	if (command === "logs") return runLogsCommand(options);
	if (command === "shot") return runShotCommand(options);
	if (command === "eval") return runEvalCommand(options);
	if (command === "scenario") return runScenarioCommand(options);

	if (isSessionStep(command)) {
		const steps = splitSteps([command, ...positional]);
		await withBrowser(options, (driver) => runChain(driver, steps));
		return 0;
	}

	console.log(usageText());
	return command ? 1 : 0;
}

if (import.meta.main) {
	const started = performance.now();
	main(process.argv.slice(2))
		.then((code) => {
			console.log(`elapsed ${((performance.now() - started) / 1000).toFixed(1)}s`);
			process.exit(code);
		})
		.catch((error) => {
			console.error(`✘ ${error instanceof Error ? error.message : error}`);
			console.log(`elapsed ${((performance.now() - started) / 1000).toFixed(1)}s`);
			process.exit(1);
		});
}
