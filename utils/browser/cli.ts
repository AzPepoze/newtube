/// <reference types="bun" />
import { mkdirSync } from "fs";
import path from "path";
import { connectChromium, launchChromium } from "./chromium";
import { connectFirefox, launchFirefox } from "./firefox";
import { type Driver, sleep } from "./driver";
import { type BrowserName, PORTS } from "./launch-shared";
import { getUserSetting, setUserSetting } from "./storage";
import {
	SCENARIOS,
	SHOTS_DIR,
	STABLE_VIDEO_URL,
	YOUTUBE_URL,
	type ScenarioName,
	expect,
	openSettings,
	shot,
	watchVideo,
} from "./scenarios";

export interface CliOptions {
	command: string | undefined;
	positional: string[];
	browser: BrowserName;
	url: string;
	out: string | undefined;
	width: number | undefined;
}

const BROWSERS: BrowserName[] = ["chromium", "firefox"];
const STEP_SEPARATOR = "then";
const SESSION_STEPS = ["set", "get", "open-settings", "watch", "wait", "eval", "shot"] as const;
type SessionStep = (typeof SESSION_STEPS)[number];

// ============================
// Parsing
// ============================

/** Parses `<command> [positional...] [--browser x] [--url x] [--out x]`. Throws on unknown browsers. */
export function parseArgs(argv: string[]): CliOptions {
	const options: CliOptions = {
		command: undefined,
		positional: [],
		browser: "chromium",
		url: YOUTUBE_URL,
		out: undefined,
		width: undefined,
	};
	for (let index = 0; index < argv.length; index++) {
		const arg = argv[index];
		if (arg === "--browser" || arg === "--url" || arg === "--out" || arg === "--width") {
			const value = argv[++index];
			if (value === undefined) throw new Error(`${arg} needs a value`);
			if (arg === "--browser") {
				if (!BROWSERS.includes(value as BrowserName))
					throw new Error(`Unknown browser "${value}". Use chromium or firefox.`);
				options.browser = value as BrowserName;
			} else if (arg === "--url") options.url = value;
			else if (arg === "--width") options.width = Number(value);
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

function isSessionStep(name: string | undefined): name is SessionStep {
	return SESSION_STEPS.includes(name as SessionStep);
}

// ============================
// Session steps
// ============================

async function runStep(driver: Driver, words: string[]): Promise<void> {
	const [name, ...args] = words;
	if (name === "set") {
		const [settingId, rawValue] = args;
		expect(settingId && rawValue !== undefined, "usage: set <settingId> <jsonValue>");
		const value = parseJsonValue(rawValue);
		await setUserSetting(driver, settingId, value);
		console.log(`set ${settingId} = ${JSON.stringify(value)} (page reloaded)`);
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
		const result = await driver.evaluate<unknown>(args.join(" "));
		console.log(JSON.stringify(result));
	} else if (name === "shot") {
		expect(args[0], "usage: shot <name>");
		await shot(driver, args[0]);
		console.log(`screenshot ${path.join(SHOTS_DIR, `${args[0]}.png`)}`);
	} else {
		throw new Error(`Unknown step "${name}". Use one of: ${SESSION_STEPS.join(", ")}.`);
	}
}

// ============================
// Browser sessions
// ============================

async function withBrowser<T>(browser: BrowserName, run: (driver: Driver) => Promise<T>): Promise<T> {
	const stop = browser === "chromium" ? await launchChromium() : await launchFirefox();
	const driver = browser === "chromium" ? await connectChromium() : await connectFirefox();
	try {
		return await run(driver);
	} finally {
		await driver.close().catch(() => {});
		await stop();
	}
}

interface ScenarioResult {
	name: ScenarioName;
	ok: boolean;
	seconds: number;
	error?: string;
}

/** Runs every scenario in its own fresh browser, so first-run scenarios always see a clean profile. */
async function runAllScenarios(browser: BrowserName): Promise<number> {
	const results: ScenarioResult[] = [];
	const started = performance.now();
	for (const name of Object.keys(SCENARIOS) as ScenarioName[]) {
		const scenarioStart = performance.now();
		try {
			await withBrowser(browser, (driver) => SCENARIOS[name](driver));
			results.push({ name, ok: true, seconds: (performance.now() - scenarioStart) / 1000 });
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			results.push({ name, ok: false, seconds: (performance.now() - scenarioStart) / 1000, error: message });
		}
	}
	const total = (performance.now() - started) / 1000;

	console.log(`\nscenario summary on ${browser}`);
	for (const result of results) {
		const status = result.ok ? "PASS" : "FAIL";
		const reason = result.error ? `  ${result.error}` : "";
		console.log(`  ${status}  ${result.name.padEnd(14)} ${result.seconds.toFixed(1)}s${reason}`);
	}
	const failed = results.filter((result) => !result.ok).length;
	console.log(`${results.length - failed}/${results.length} passed, total ${total.toFixed(1)}s`);
	return failed > 0 ? 1 : 0;
}

// ============================
// Entry point
// ============================

function usageText(): string {
	return [
		"Usage:",
		"  bun run browser shot [--browser chromium|firefox] [--url URL] [--out FILE]",
		'  bun run browser eval "<js>" [--browser ...] [--url URL]',
		"  bun run browser scenario <name>|all [--browser ...]",
		"  bun run browser <step> [args] [then <step> [args] ...] [--browser ...]",
		"",
		"Scenarios: " + Object.keys(SCENARIOS).join(", ") + ", all",
		"Steps (run in one browser session, joined with 'then'):",
		"  set <settingId> <jsonValue>   write a setting into extension storage, then reload",
		"  get <settingId>               print a setting from extension storage",
		"  open-settings                 open YouTube home and the StyleShift settings window",
		"  watch <videoUrl>              open a watch page and wait for its player",
		"  wait <ms>                     pause",
		'  eval "<js>"                   run page JS, print the JSON result',
		"  shot <name>                   screenshot into out/shots/<name>.png",
		"Example: bun run browser set EnableControlPanelAutohide false then watch " + STABLE_VIDEO_URL,
		`Ports: chromium ${PORTS.chromium}, firefox ${PORTS.firefox}. Build first with bun run build.`,
	].join("\n");
}

async function main(argv: string[]): Promise<number> {
	const options = parseArgs(argv);
	const { command, positional, browser } = options;

	if (command === "shot") {
		const out = options.out ?? path.join(SHOTS_DIR, `shot-${browser}.png`);
		mkdirSync(path.dirname(out), { recursive: true });
		await withBrowser(browser, async (driver) => {
			if (options.width) await driver.setViewport(options.width, 1080);
			await driver.goto(options.url);
			await sleep(2000);
			await driver.screenshot(out);
		});
		console.log(`saved ${out}`);
		return 0;
	}

	if (command === "eval") {
		const expression = positional.join(" ");
		expect(expression, "an expression to evaluate");
		const value = await withBrowser(browser, async (driver) => {
			if (options.width) await driver.setViewport(options.width, 1080);
			await driver.goto(options.url);
			await sleep(2000);
			return driver.evaluate(expression);
		});
		console.log(JSON.stringify(value, null, 2));
		return 0;
	}

	if (command === "scenario") {
		const name = positional[0];
		if (name === "all") return runAllScenarios(browser);
		if (!name || !(name in SCENARIOS))
			throw new Error(`Unknown scenario "${name}". Use one of: ${Object.keys(SCENARIOS).join(", ")}, all.`);
		const files = await withBrowser(browser, (driver) => SCENARIOS[name as ScenarioName](driver));
		console.log(
			`scenario ${name} passed on ${browser}. Screenshots: ${files.map((f) => path.join(SHOTS_DIR, f)).join(", ")}`,
		);
		return 0;
	}

	if (isSessionStep(command)) {
		const steps = splitSteps([command, ...positional]);
		await withBrowser(browser, async (driver) => {
			for (const step of steps) await runStep(driver, step);
		});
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
