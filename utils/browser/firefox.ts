/// <reference types="bun" />
import { readFileSync } from "fs";
import path from "path";
import { type Driver, waitFor } from "./driver";
import { type ConsoleLine, consoleFromBidi, recordConsoleLine } from "./console";
import { evaluateInExtension } from "./firefox-rdp";
import { REPO, portOpen, portProcessIds } from "./launch-shared";

const FIREFOX_BIN = process.env.FIREFOX_BIN ?? "/usr/bin/firefox";
const EXTENSION_DIR = path.join(REPO, "out/dist/firefox");
const WEB_EXT = path.join(REPO, "node_modules/.bin/web-ext");

/** Starts headless Firefox through web-ext with the built extension installed, debugging on `port`. Returns the web-ext process id. */
export async function launchFirefox(port: number): Promise<number> {
	const proc = Bun.spawn(
		[
			WEB_EXT,
			"run",
			"--source-dir",
			EXTENSION_DIR,
			"--target=firefox-desktop",
			"--firefox-binary",
			FIREFOX_BIN,
			"--no-input",
			"--no-reload",
			"--start-url",
			"about:blank",
			"--arg=--headless",
			`--arg=--remote-debugging-port=${port}`,
			"--arg=--window-size=1920,1080",
		],
		{ cwd: REPO, stdout: "ignore", stderr: "ignore" },
	);

	await waitFor(() => portOpen(port), { label: "Firefox debug port", timeoutMs: 60000 });
	return proc.pid;
}

/** The `-start-debugger-server <port>` value of a Firefox command line, or null when it has none. */
export function debuggerPortFromArgv(argv: string[]): number | null {
	const flagAt = argv.indexOf("-start-debugger-server");
	if (flagAt === -1) return null;
	const port = Number(argv[flagAt + 1]);
	return Number.isInteger(port) ? port : null;
}

/** Finds the Remote Debugging Protocol port that web-ext gave the Firefox started on `browserPort`. */
export function findDebuggerPort(browserPort: number): number {
	for (const pid of portProcessIds(browserPort)) {
		const argv = readProcessArgv(pid);
		const port = debuggerPortFromArgv(argv);
		if (port !== null) return port;
	}
	throw new Error(`Could not find the Firefox debugger port of the browser on port ${browserPort}`);
}

function readProcessArgv(pid: number): string[] {
	try {
		return readFileSync(`/proc/${pid}/cmdline`, "utf8").split("\0");
	} catch {
		return [];
	}
}

/** Unwraps a WebDriver BiDi remote value into a plain JS value. */
function unwrap(result: any): any {
	return unwrapValue(result?.result);
}

/**
 * BiDi serialises objects as lists of `[key, remoteValue]` pairs and arrays as remote values,
 * so nested values have to be walked instead of returned as they come.
 */
function unwrapValue(value: any): any {
	if (!value || value.type === "undefined") return undefined;
	if (value.type === "null") return null;
	if (value.type === "array") return (value.value ?? []).map(unwrapValue);
	if (value.type === "object") {
		const result: Record<string, any> = {};
		for (const [key, entry] of value.value ?? []) result[key] = unwrapValue(entry);
		return result;
	}
	if (value.type === "map") {
		const result: Record<string, any> = {};
		for (const [key, entry] of value.value ?? []) result[unwrapValue(key)] = unwrapValue(entry);
		return result;
	}
	return value.value;
}

/** Connects to the first top-level tab over WebDriver BiDi. Dark YouTube via its preference cookie. */
export async function connectFirefox(port: number): Promise<Driver> {
	const ws = new WebSocket(`ws://127.0.0.1:${port}/session`);
	await new Promise((resolve, reject) => {
		ws.onopen = resolve;
		ws.onerror = reject;
	});

	const consoleBuffer: ConsoleLine[] = [];
	let nextId = 0;
	const pending = new Map<number, (message: any) => void>();
	ws.onmessage = (event) => {
		const message = JSON.parse(String(event.data));
		if (message.id && pending.has(message.id)) pending.get(message.id)!(message);
		const line = message.type === "event" && consoleFromBidi(message.method, message.params, context);
		if (line) recordConsoleLine(consoleBuffer, line);
	};
	const send = (method: string, params: Record<string, unknown> = {}) =>
		new Promise<any>((resolve, reject) => {
			const id = ++nextId;
			pending.set(id, (message) => {
				pending.delete(id);
				if (message.type === "error") reject(new Error(`${method}: ${message.error} ${message.message}`));
				else resolve(message.result);
			});
			ws.send(JSON.stringify({ id, method, params }));
		});

	await send("session.new", { capabilities: {} });
	const tree = await send("browsingContext.getTree", {});
	const context: string = tree.contexts[0].context;

	await send("browsingContext.setViewport", { context, viewport: { width: 1920, height: 1080 } });
	await send("session.subscribe", { events: ["log.entryAdded"], contexts: [context] });

	await send("storage.setCookie", {
		cookie: { name: "PREF", value: { type: "string", value: "f6=400&hl=en" }, domain: ".youtube.com", path: "/" },
		partition: { type: "storageKey", userContext: "default" },
	});

	const manifest = JSON.parse(readFileSync(path.join(EXTENSION_DIR, "manifest.json"), "utf8"));

	return {
		browser: "firefox",
		consoleLines() {
			return [...consoleBuffer];
		},
		async goto(url) {
			await send("browsingContext.navigate", { context, url, wait: "complete" });
		},
		async evaluate<T>(expression: string) {
			const result = await send("script.evaluate", {
				expression,
				target: { context },
				awaitPromise: true,
				resultOwnership: "none",
			});
			if (result.type === "exception") throw new Error(`Page script failed: ${result.exceptionDetails?.text}`);
			return unwrap(result) as T;
		},
		async reload() {
			await send("browsingContext.reload", { context, wait: "complete" });
		},
		async armFileChooser() {
			throw new Error("files is Chromium-only. Use --browser chromium for files.");
		},
		async extensionEvaluate<T>(expression: string) {
			const debuggerPort = findDebuggerPort(port);
			return (await evaluateInExtension(debuggerPort, manifest.name, expression)) as T;
		},
		async setViewport(width, height) {
			await send("browsingContext.setViewport", { context, viewport: { width, height } });
		},
		async screenshot(file) {
			const shot = await send("browsingContext.captureScreenshot", { context });
			await Bun.write(file, Buffer.from(shot.data, "base64"));
		},
		async close() {
			await send("session.end", {});
			ws.close();
		},
	};
}
