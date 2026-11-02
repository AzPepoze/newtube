import { spawn } from "child_process";
import * as fs from "fs";
import * as path from "path";
import { log } from "./shared/logger";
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

const hasTsgo = fs.existsSync(path.join(ROOT, "node_modules", ".bin", "tsgo"));

const taskResults: TaskResult[] = [];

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
		args: [...(fix ? ["--fix"] : []), "--cache", "--cache-location", ESLINT_CACHE, "src", "utils"],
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

function typeScriptTask(): Task {
	// tsgo (native TypeScript) is several times faster than tsc for the same diagnostics.
	const command = getBinaryPath(hasTsgo ? "tsgo" : "tsc");
	return {
		description: "TypeScript - Checking for unused variables and parameters",
		command,
		args: [
			"--noEmit",
			"--noUnusedLocals",
			"--noUnusedParameters",
			"--incremental",
			"--tsBuildInfoFile",
			hasTsgo ? TSGO_BUILD_INFO : TSC_BUILD_INFO,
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

			if (output.trim()) {
				console.log(`\n--- ${task.description} ---`);
				process.stdout.write(output);
			}

			if (code === 0) {
				log.success(`Task complete: ${task.description} (${duration.toFixed(2)}s)`);
				taskResults.push({ description: task.description, duration, success: true });
				resolve(true);
			} else {
				log.error(`Task failed: ${task.description} (Exit code: ${code})`);
				taskResults.push({ description: task.description, duration, success: false });
				resolve(false);
			}
		});

		child.on("error", (err) => {
			const duration = (Date.now() - startTime) / 1000;
			log.error(`Failed to start task: ${task.description}`, err);
			taskResults.push({ description: task.description, duration, success: false });
			resolve(false);
		});
	});
}

async function runTasks(tasks: Task[]): Promise<boolean> {
	const results = await Promise.all(tasks.map(runTask));
	return results.every(Boolean);
}

function printSummary() {
	log.header("Health Check Summary");
	console.log(`${"Task".padEnd(50)} | ${"Status".padEnd(10)} | ${"Duration"}`);
	console.log("-".repeat(75));

	taskResults.forEach((res) => {
		const status = res.success ? "\x1b[32mPASS\x1b[0m" : "\x1b[31mFAIL\x1b[0m";
		console.log(`${res.description.padEnd(50)} | ${status.padEnd(19)} | ${res.duration.toFixed(2)}s`);
	});
	console.log("-".repeat(75));
}

async function runCheck() {
	log.header(`${extensionConfig.name} - Codebase Health Check`);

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
		log.warn("tsgo not installed - falling back to tsc (run: bun install)");
	}

	const startTime = Date.now();

	// One parallel pass: auto-fix and checks run together. When fixing, a tool appears once in fix mode.
	const tasks: Task[] = [];

	if (shouldRunPrettier || shouldRunFix) tasks.push(prettierTask(shouldRunFix));
	if (shouldRunEslint || shouldRunFix) tasks.push(eslintTask(shouldRunFix));
	if (shouldRunSvelte) tasks.push(svelteCheckTask());
	if (shouldRunTsc) tasks.push(typeScriptTask());

	if (tasks.length > 0) {
		log.info(`Starting ${tasks.length} checks in parallel...`);
		if (!(await runTasks(tasks))) {
			printSummary();
			process.exit(1);
		}
	}

	// Cached re-check after fixing catches anything the concurrent fix passes may have clobbered.
	if (shouldRunFix) {
		const verifyTasks: Task[] = [];
		if (shouldRunPrettier) verifyTasks.push(prettierTask(false));
		if (shouldRunEslint) verifyTasks.push(eslintTask(false));

		if (verifyTasks.length > 0 && !(await runTasks(verifyTasks))) {
			printSummary();
			process.exit(1);
		}
	}

	printSummary();
	const duration = ((Date.now() - startTime) / 1000).toFixed(2);
	log.header(`✨ Health check passed in ${duration}s!`);
	console.log("🚀 The codebase is clean and ready for development.");
}

runCheck().catch((_error) => {
	log.error("Fatal error during check:", _error);
	process.exit(1);
});

export {};
