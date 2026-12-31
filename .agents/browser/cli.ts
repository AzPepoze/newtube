import { mkdirSync } from "fs";
import path from "path";
import {
	browserOf,
	type CliOptions,
	isSessionStep,
	parseArgs,
	scenarioBrowsers,
	scenarioNames,
	splitSteps,
} from "./args";
import { type Driver, expect, sleep } from "./driver";
import { clearConsoleLog, formatConsoleLine, isErrorLine, readConsoleLog } from "./console";
import { WINDOW_HEIGHT } from "./launch-shared";
import { printData, printJson, secondsSince } from "./output";
import { runChain } from "./steps";
import { runScenarios, printScenarioSummary, withBrowser } from "./runs";
import { SCENARIOS, SHOTS_DIR, STABLE_VIDEO_URL } from "./scenarios";
import { SESSION_FILE, sessionReport, startSession, stopAllSessions } from "./session";
import { log } from "../../utils/shared/logger";

const PAGE_SETTLE_MS = 2000;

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

function printElapsed(started: number): void {
	log.info(`elapsed ${secondsSince(started).toFixed(1)}s`);
}

async function openPage(driver: Driver, options: CliOptions): Promise<void> {
	if (options.width) await driver.setViewport(options.width, WINDOW_HEIGHT);
	await driver.goto(options.url);
	await sleep(PAGE_SETTLE_MS);
}

async function runStartCommand(options: CliOptions): Promise<void> {
	clearConsoleLog();
	const session = await startSession(browserOf(options), options.port);
	await printJson(session);
}

async function runStopCommand(): Promise<void> {
	const stopped = await stopAllSessions();
	if (stopped.length === 0) log.info("No session running.");
	for (const session of stopped) log.success(`stopped ${session.browser} on port ${session.port}`);
}

async function runStatusCommand(): Promise<void> {
	const report = await sessionReport();
	if (report.length === 0) log.info("No session running.");
	else await printJson(report);
}

async function runShotCommand(options: CliOptions): Promise<number> {
	const out = options.out ?? path.join(SHOTS_DIR, `shot-${browserOf(options)}.png`);
	mkdirSync(path.dirname(out), { recursive: true });
	await withBrowser(options, async (driver) => {
		await openPage(driver, options);
		await driver.screenshot(out);
	});
	log.success(`saved ${out}`);
	return 0;
}

async function runEvalCommand(options: CliOptions): Promise<number> {
	const expression = options.positional.join(" ");
	expect(expression, "an expression to evaluate");
	const value = await withBrowser(options, async (driver) => {
		await openPage(driver, options);
		return driver.evaluate(expression);
	});
	await printJson(value);
	return 0;
}

async function runLogsCommand(options: CliOptions): Promise<number> {
	const all = readConsoleLog();
	const lines = options.errors ? all.filter(isErrorLine) : all;
	if (lines.length === 0) log.info(options.errors ? "No errors captured." : "No console lines captured.");
	else await printData(lines.map((line) => formatConsoleLine(line)).join("\n"));
	return options.errors && lines.length > 0 ? 1 : 0;
}

async function runScenarioCommand(options: CliOptions): Promise<number> {
	const names = scenarioNames(options.positional[0]);
	let failed = 0;
	for (const browser of scenarioBrowsers(options)) {
		const started = performance.now();
		const results = await runScenarios({ ...options, browser }, names);
		failed += await printScenarioSummary(browser, results, secondsSince(started));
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

	await printData(usageText());
	return command ? 1 : 0;
}

async function finish(started: number, code: number): Promise<void> {
	printElapsed(started);
	process.exit(code);
}

function runFromShell(): void {
	const started = performance.now();
	main(process.argv.slice(2))
		.then((code) => finish(started, code))
		.catch(async (error) => {
			log.error(error instanceof Error ? error.message : String(error));
			await finish(started, 1);
		});
}

if (import.meta.main) runFromShell();
