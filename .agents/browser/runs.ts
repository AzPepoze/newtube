import { type CliOptions, browserOf } from "./args";
import { type Driver } from "./driver";
import { formatConsoleLine, isErrorLine, type ConsoleLine } from "./console";
import { type BrowserName } from "./launch-shared";
import { printData, secondsSince } from "./output";
import { SCENARIOS, type ScenarioName, shotsDir } from "./scenarios";
import { attachSession, type BrowserSession, connectBrowser, launchSession, stopBrowser } from "./session";

const NAME_COLUMN_WIDTH = 14;

export interface ScenarioResult {
	name: ScenarioName;
	ok: boolean;
	seconds: number;
	error?: string;
}

async function useSession<T>(session: BrowserSession, run: (driver: Driver) => Promise<T>): Promise<T> {
	const driver = await connectBrowser(session.browser, session.port);
	try {
		return await run(driver);
	} finally {
		await driver.close().catch(() => {});
	}
}

export async function withBrowser<T>(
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

function formatLines(lines: ConsoleLine[]): string {
	return lines.map(formatConsoleLine).join("\n");
}

export async function runCheckedScenario(driver: Driver, name: ScenarioName): Promise<string[]> {
	const from = driver.consoleLines().length;
	const files = await SCENARIOS[name](driver);
	const errors = driver.consoleLines().slice(from).filter(isErrorLine);
	if (errors.length > 0) throw new Error(`Scenario ${name} logged ${errors.length} error(s):\n${formatLines(errors)}`);
	return files;
}

// Fresh browser per scenario: first-run scenarios need a clean profile.
export async function runScenarios(options: CliOptions, names: ScenarioName[]): Promise<ScenarioResult[]> {
	const results: ScenarioResult[] = [];
	for (const name of names) {
		const scenarioStart = performance.now();
		try {
			await withBrowser(options, (driver) => runCheckedScenario(driver, name), { attach: false });
			results.push({ name, ok: true, seconds: secondsSince(scenarioStart) });
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			results.push({ name, ok: false, seconds: secondsSince(scenarioStart), error: message });
		}
	}
	return results;
}

function summaryRow(result: ScenarioResult): string {
	const status = result.ok ? "PASS" : "FAIL";
	const reason = result.error ? `  ${result.error}` : "";
	return `  ${status}  ${result.name.padEnd(NAME_COLUMN_WIDTH)} ${result.seconds.toFixed(1)}s${reason}`;
}

export async function printScenarioSummary(
	browser: BrowserName,
	results: ScenarioResult[],
	total: number,
): Promise<number> {
	const failed = results.filter((result) => !result.ok).length;
	const lines = [
		`\nscenario summary on ${browser} (screenshots in ${shotsDir(browser)})`,
		...results.map(summaryRow),
		`${results.length - failed}/${results.length} passed on ${browser}, total ${total.toFixed(1)}s`,
	];
	await printData(lines.join("\n"));
	return failed;
}
