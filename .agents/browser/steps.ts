import { readFileSync } from "fs";
import path from "path";
import { parseCases, parseFileList, parseJsonValue, parseSettingsObject, SESSION_STEPS } from "./args";
import { type Driver, type FileChooserWait, expect, sleep } from "./driver";
import { getUserSetting, setUserSettings } from "./storage";
import { openSettings, shot, shotsDir, watchVideo } from "./scenarios";
import { printData } from "./output";
import { log } from "../../utils/shared/logger";

interface StepContext {
	fileChoosers: FileChooserWait[];
	caseRun?: { index: number; settings: Record<string, unknown>; startedAt: number };
}

async function runSet(driver: Driver, args: string[]): Promise<void> {
	const [settingId, rawValue] = args;
	expect(settingId && rawValue !== undefined, "usage: set <settingId> <jsonValue>");
	const value = parseJsonValue(rawValue);
	await setUserSettings(driver, { [settingId]: value });
	log.success(`set ${settingId} = ${JSON.stringify(value)} (page reloaded)`);
}

async function runSetMany(driver: Driver, args: string[]): Promise<void> {
	const settings = parseSettingsObject(args[0], "usage: set-many '<json object>'");
	await setUserSettings(driver, settings);
	log.success(`set ${Object.keys(settings).length} settings (page reloaded once)`);
}

async function runGet(driver: Driver, args: string[]): Promise<void> {
	expect(args[0], "usage: get <settingId>");
	const value = await getUserSetting(driver, args[0]);
	await printData(`${args[0]} = ${JSON.stringify(value)}`);
}

async function runWatch(driver: Driver, args: string[]): Promise<void> {
	expect(args[0], "usage: watch <videoUrl>");
	await watchVideo(driver, args[0]);
	log.success(`watching ${args[0]}`);
}

async function runWait(args: string[]): Promise<void> {
	const ms = Number(args[0]);
	expect(args[0] !== undefined && Number.isFinite(ms) && ms >= 0, "usage: wait <ms>");
	await sleep(ms);
	log.success(`waited ${ms}ms`);
}

async function runEval(driver: Driver, args: string[]): Promise<void> {
	expect(args[0], 'usage: eval "<js>"');
	const result = await driver.evaluate<unknown>(args.join(" "), { userGesture: true });
	await printData(JSON.stringify(result));
}

async function runReloadExtension(driver: Driver): Promise<void> {
	expect(driver.browser === "chromium", "reload-extension is Chromium only");
	await driver.extensionEvaluate("setTimeout(() => chrome.runtime.reload(), 100), true");
	log.success("extension reload requested (the open page keeps its old content script)");
}

async function runFiles(driver: Driver, args: string[], context: StepContext): Promise<void> {
	const files = parseFileList(args[0]);
	context.fileChoosers.push(await driver.armFileChooser(files));
	log.success(`armed the next file chooser with ${files.join(", ")}`);
}

async function runShot(driver: Driver, args: string[]): Promise<void> {
	expect(args[0], "usage: shot <name>");
	await shot(driver, args[0]);
	log.success(`screenshot ${path.join(shotsDir(driver.browser), `${args[0]}.png`)}`);
}

async function runOpenSettings(driver: Driver): Promise<void> {
	await openSettings(driver);
	log.success("settings window open");
}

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
	await printData(JSON.stringify(row));
}

async function runStep(driver: Driver, words: string[], context: StepContext): Promise<void> {
	const [name, ...args] = words;
	if (name === "set") return runSet(driver, args);
	if (name === "set-many") return runSetMany(driver, args);
	if (name === "get") return runGet(driver, args);
	if (name === "open-settings") return runOpenSettings(driver);
	if (name === "watch") return runWatch(driver, args);
	if (name === "wait") return runWait(args);
	if (name === "eval") return runEval(driver, args);
	if (name === "measure") return runMeasure(driver, args, context);
	if (name === "reload-extension") return runReloadExtension(driver);
	if (name === "files") return runFiles(driver, args, context);
	if (name === "shot") return runShot(driver, args);
	throw new Error(`Unknown step "${name}". Use one of: ${SESSION_STEPS.join(", ")}.`);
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

export async function runChain(driver: Driver, steps: string[][]): Promise<void> {
	const context: StepContext = { fileChoosers: [] };
	await runChainSteps(driver, steps, context);
	for (const wait of context.fileChoosers) await wait();
}
