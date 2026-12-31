import { spawn } from "child_process";
import * as fs from "fs";
import * as path from "path";
import { ROOT, ensureDir, extensionConfig, getBinaryPath } from "./shared/paths";

interface TaskResult {
	description: string;
	duration: number;
	success: boolean;
}

interface Task {
	description: string;
	command: string;
	args: string[];
}

const CACHE_DIR = path.join(ROOT, "node_modules", ".cache");
const PRETTIER_CACHE = path.join(CACHE_DIR, "prettier", ".prettier-cache");
const ESLINT_CACHE = path.join(CACHE_DIR, "eslint", ".eslintcache");
const TSGO_BUILD_INFO = path.join(CACHE_DIR, "tsgo", "tsconfig.tsbuildinfo");
const TSC_BUILD_INFO = path.join(CACHE_DIR, "tsc", "tsconfig.tsbuildinfo");
const TSGO_BROWSER_BUILD_INFO = path.join(CACHE_DIR, "tsgo", "browser-check.tsbuildinfo");
const TSC_BROWSER_BUILD_INFO = path.join(CACHE_DIR, "tsc", "browser-check.tsbuildinfo");
const BROWSER_TOOL_DIR = path.join(".agents", "browser");
const BROWSER_TOOL_TSCONFIG = path.join(ROOT, BROWSER_TOOL_DIR, "tsconfig.json");

const hasTsgo = fs.existsSync(path.join(ROOT, "node_modules", ".bin", "tsgo"));
const colorEnabled = Boolean(process.stdout.isTTY) && !("NO_COLOR" in process.env);

const taskResults: TaskResult[] = [];

function colorize(code: number, text: string): string {
	return colorEnabled ? `\x1b[${code}m${text}\x1b[0m` : text;
}

function statusTag(success: boolean): string {
	return success ? colorize(32, "PASS") : colorize(31, "FAIL");
}

function printTitle(title: string) {
	console.log(`\n${title}`);
	console.log("=".repeat(60));
}

function printTaskOutput(task: Task, output: string) {
	if (!output.trim()) return;

	console.log(`\n--- ${task.description} ---`);
	process.stdout.write(output);
}

function prettierTask(fix: boolean): Task {
	return {
		description: fix ? "Prettier - Auto-formatting code" : "Prettier - Formatting validation",
		command: getBinaryPath("prettier"),
		args: [fix ? "--write" : "--check", "--cache", "--cache-location", PRETTIER_CACHE, "--log-level", "warn", "."],
	};
}

function eslintTask(fix: boolean): Task {
	return {
		description: fix ? "ESLint - Auto-fixing issues" : "ESLint - Final validation",
		command: getBinaryPath("eslint"),
		args: [...(fix ? ["--fix"] : []), "--cache", "--cache-location", ESLINT_CACHE, "src", "utils", BROWSER_TOOL_DIR],
	};
}

function svelteCheckTask(): Task {
	const args = ["--tsconfig", "./tsconfig.json", "--compiler-warnings", "css_unused_selector:error", "--incremental"];
	if (hasTsgo) args.push("--tsgo");

	return {
		description: "Svelte-Check - Verifying types & Svelte logic",
		command: getBinaryPath("svelte-check"),
		args,
	};
}

interface BuildInfoPaths {
	tsgo: string;
	tsc: string;
}

function typeScriptTask(description: string, buildInfo: BuildInfoPaths, projectArgs: string[] = []): Task {
	const command = getBinaryPath(hasTsgo ? "tsgo" : "tsc");
	return {
		description,
		command,
		args: [
			"--noEmit",
			"--noUnusedLocals",
			"--noUnusedParameters",
			"--incremental",
			"--tsBuildInfoFile",
			hasTsgo ? buildInfo.tsgo : buildInfo.tsc,
			...projectArgs,
		],
	};
}

function runTask(task: Task): Promise<boolean> {
	const startTime = Date.now();

	return new Promise((resolve) => {
		const child = spawn(task.command, task.args, { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] });
		let output = "";

		child.stdout?.on("data", (data) => {
			output += data.toString();
		});

		child.stderr?.on("data", (data) => {
			output += data.toString();
		});

		child.on("close", (code) => {
			const duration = (Date.now() - startTime) / 1000;
			const success = code === 0;

			printTaskOutput(task, output);
			taskResults.push({ description: task.description, duration, success });

			if (!success) {
				console.error(`${statusTag(false)} ${task.description} exited with code ${code}`);
			}

			resolve(success);
		});

		child.on("error", (err) => {
			const duration = (Date.now() - startTime) / 1000;

			taskResults.push({ description: task.description, duration, success: false });
			console.error(`${statusTag(false)} ${task.description} could not start`);
			console.error(err);
			resolve(false);
		});
	});
}

async function runTasks(tasks: Task[]): Promise<boolean> {
	const results = await Promise.all(tasks.map(runTask));
	return results.every(Boolean);
}

function printSummary(tasks: Task[]) {
	const results = new Map(taskResults.map((result) => [result.description, result]));

	const rows = tasks.map((task) => {
		const result = results.get(task.description);
		return {
			description: task.description,
			status: result?.success ? "PASS" : "FAIL",
			success: Boolean(result?.success),
			duration: `${(result?.duration ?? 0).toFixed(2)}s`,
		};
	});

	const taskWidth = Math.max("Task".length, ...rows.map((row) => row.description.length));
	const statusWidth = Math.max("Status".length, ...rows.map((row) => row.status.length));
	const durationWidth = Math.max("Duration".length, ...rows.map((row) => row.duration.length));
	const tableWidth = taskWidth + statusWidth + durationWidth + 4;

	console.log("\nSummary");
	console.log("-".repeat(tableWidth));
	console.log(`${"Task".padEnd(taskWidth)}  ${"Status".padEnd(statusWidth)}  ${"Duration".padStart(durationWidth)}`);
	console.log("-".repeat(tableWidth));

	for (const row of rows) {
		const paddedStatus = row.status.padEnd(statusWidth);
		const status = row.success ? colorize(32, paddedStatus) : colorize(31, paddedStatus);
		console.log(`${row.description.padEnd(taskWidth)}  ${status}  ${row.duration.padStart(durationWidth)}`);
	}

	console.log("-".repeat(tableWidth));
}

async function runCheck() {
	printTitle(`${extensionConfig.name} - Codebase Health Check`);

	const args = process.argv.slice(2);
	const hasFilters = args.some((a) => a.startsWith("--"));

	const shouldRunFix = !hasFilters || args.includes("--fix");
	const shouldRunSvelte = !hasFilters || args.includes("--svelte");
	const shouldRunTsc = !hasFilters || args.includes("--tsc");
	const shouldRunEslint = !hasFilters || args.includes("--eslint");
	const shouldRunPrettier = !hasFilters || args.includes("--prettier");

	ensureDir(path.dirname(PRETTIER_CACHE));
	ensureDir(path.dirname(ESLINT_CACHE));
	ensureDir(path.dirname(TSGO_BUILD_INFO));
	ensureDir(path.dirname(TSC_BUILD_INFO));

	if (!hasTsgo) {
		console.log(`${colorize(33, "WARN")} tsgo not installed, falling back to tsc (run: bun install)`);
	}

	const startTime = Date.now();
	const executedTasks: Task[] = [];

	const tasks: Task[] = [];

	if (shouldRunPrettier || shouldRunFix) tasks.push(prettierTask(shouldRunFix));
	if (shouldRunEslint || shouldRunFix) tasks.push(eslintTask(shouldRunFix));
	if (shouldRunSvelte) tasks.push(svelteCheckTask());
	if (shouldRunTsc) {
		tasks.push(
			typeScriptTask("TypeScript - Checking for unused variables and parameters", {
				tsgo: TSGO_BUILD_INFO,
				tsc: TSC_BUILD_INFO,
			}),
		);
		tasks.push(
			typeScriptTask(
				"TypeScript - Checking the browser check tool",
				{ tsgo: TSGO_BROWSER_BUILD_INFO, tsc: TSC_BROWSER_BUILD_INFO },
				["--project", BROWSER_TOOL_TSCONFIG],
			),
		);
	}

	if (tasks.length > 0) {
		console.log(`\nRunning ${tasks.length} checks in parallel...`);
		executedTasks.push(...tasks);

		if (!(await runTasks(tasks))) {
			printSummary(executedTasks);
			console.log(`\nHealth check failed in ${((Date.now() - startTime) / 1000).toFixed(2)}s.`);
			process.exit(1);
		}
	}

	// Cached re-check after fixing catches anything the concurrent fix passes may have clobbered.
	if (shouldRunFix) {
		const verifyTasks: Task[] = [];
		if (shouldRunPrettier) verifyTasks.push(prettierTask(false));
		if (shouldRunEslint) verifyTasks.push(eslintTask(false));

		if (verifyTasks.length > 0) {
			executedTasks.push(...verifyTasks);

			if (!(await runTasks(verifyTasks))) {
				printSummary(executedTasks);
				console.log(`\nHealth check failed in ${((Date.now() - startTime) / 1000).toFixed(2)}s.`);
				process.exit(1);
			}
		}
	}

	printSummary(executedTasks);
	console.log(`\nHealth check passed in ${((Date.now() - startTime) / 1000).toFixed(2)}s.`);
}

runCheck().catch((error) => {
	console.error(`${statusTag(false)} Fatal error during check`);
	console.error(error);
	process.exit(1);
});

export {};
