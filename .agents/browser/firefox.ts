import { readFileSync } from "fs";
import path from "path";
import { type Driver, waitFor } from "./driver";
import { type ConsoleLine, consoleFromBidi, recordConsoleLine } from "./console";
import { evaluateInExtension } from "./firefox-rdp";
import { WINDOW_HEIGHT, WINDOW_WIDTH, YOUTUBE_PREF_COOKIE, portOpen, portProcessIds } from "./launch-shared";
import { ROOT } from "../../utils/shared/paths";

const FIREFOX_BIN = process.env.FIREFOX_BIN ?? "/usr/bin/firefox";
const EXTENSION_DIR = path.join(ROOT, "out/dist/firefox");
const WEB_EXT = path.join(ROOT, "node_modules/.bin/web-ext");
const DEBUG_PORT_TIMEOUT_MS = 60000;

type BidiSend = (method: string, params?: Record<string, unknown>) => Promise<any>;

interface BidiSocket {
	ws: WebSocket;
	send: BidiSend;
	consoleBuffer: ConsoleLine[];
	setContext: (context: string) => void;
}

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
			`--arg=--window-size=${WINDOW_WIDTH},${WINDOW_HEIGHT}`,
		],
		{ cwd: ROOT, stdout: "ignore", stderr: "ignore" },
	);

	await waitFor(() => portOpen(port), { label: "Firefox debug port", timeoutMs: DEBUG_PORT_TIMEOUT_MS });
	return proc.pid;
}

export function debuggerPortFromArgv(argv: string[]): number | null {
	const flagAt = argv.indexOf("-start-debugger-server");
	if (flagAt === -1) return null;
	const port = Number(argv[flagAt + 1]);
	return Number.isInteger(port) ? port : null;
}

function readProcessArgv(pid: number): string[] {
	try {
		return readFileSync(`/proc/${pid}/cmdline`, "utf8").split("\0");
	} catch {
		return [];
	}
}

export function findDebuggerPort(browserPort: number): number {
	for (const pid of portProcessIds(browserPort)) {
		const port = debuggerPortFromArgv(readProcessArgv(pid));
		if (port !== null) return port;
	}
	throw new Error(`Could not find the Firefox debugger port of the browser on port ${browserPort}`);
}

function unwrap(result: any): any {
	return unwrapValue(result?.result);
}

// BiDi serialises objects as [key, value] pairs, so nested values must be walked.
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

async function openBidiSocket(port: number): Promise<BidiSocket> {
	const ws = new WebSocket(`ws://127.0.0.1:${port}/session`);
	await new Promise((resolve, reject) => {
		ws.onopen = resolve;
		ws.onerror = reject;
	});

	const consoleBuffer: ConsoleLine[] = [];
	const pending = new Map<number, (message: any) => void>();
	let nextId = 0;
	let context = "";
	ws.onmessage = (event) => {
		const message = JSON.parse(String(event.data));
		if (message.id && pending.has(message.id)) pending.get(message.id)!(message);
		const line = message.type === "event" && consoleFromBidi(message.method, message.params, context);
		if (line) recordConsoleLine(consoleBuffer, line);
	};
	const send: BidiSend = (method, params = {}) =>
		new Promise<any>((resolve, reject) => {
			const id = ++nextId;
			pending.set(id, (message) => {
				pending.delete(id);
				if (message.type === "error") reject(new Error(`${method}: ${message.error} ${message.message}`));
				else resolve(message.result);
			});
			ws.send(JSON.stringify({ id, method, params }));
		});
	const setContext = (value: string) => {
		context = value;
	};
	return { ws, send, consoleBuffer, setContext };
}

async function startBidiSession(socket: BidiSocket): Promise<string> {
	await socket.send("session.new", { capabilities: {} });
	const tree = await socket.send("browsingContext.getTree", {});
	const context: string = tree.contexts[0].context;
	socket.setContext(context);

	await socket.send("browsingContext.setViewport", {
		context,
		viewport: { width: WINDOW_WIDTH, height: WINDOW_HEIGHT },
	});
	await socket.send("session.subscribe", { events: ["log.entryAdded"], contexts: [context] });
	await socket.send("storage.setCookie", {
		cookie: {
			name: YOUTUBE_PREF_COOKIE.name,
			value: { type: "string", value: YOUTUBE_PREF_COOKIE.value },
			domain: YOUTUBE_PREF_COOKIE.domain,
			path: YOUTUBE_PREF_COOKIE.path,
		},
		partition: { type: "storageKey", userContext: "default" },
	});
	return context;
}

async function captureScreenshot(send: BidiSend, context: string, file: string): Promise<void> {
	const shot = await send("browsingContext.captureScreenshot", { context });
	await Bun.write(file, Buffer.from(shot.data, "base64"));
}

function buildDriver(port: number, socket: BidiSocket, context: string): Driver {
	const manifest = JSON.parse(readFileSync(path.join(EXTENSION_DIR, "manifest.json"), "utf8"));
	const { send } = socket;
	return {
		browser: "firefox",
		consoleLines: () => [...socket.consoleBuffer],
		goto: async (url) => {
			await send("browsingContext.navigate", { context, url, wait: "complete" });
		},
		evaluate: async <T>(expression: string) => {
			const result = await send("script.evaluate", {
				expression,
				target: { context },
				awaitPromise: true,
				resultOwnership: "none",
			});
			if (result.type === "exception") throw new Error(`Page script failed: ${result.exceptionDetails?.text}`);
			return unwrap(result) as T;
		},
		reload: async () => {
			await send("browsingContext.reload", { context, wait: "complete" });
		},
		armFileChooser: async () => {
			throw new Error("files is Chromium-only. Use --browser chromium for files.");
		},
		extensionEvaluate: async <T>(expression: string) => {
			const debuggerPort = findDebuggerPort(port);
			return (await evaluateInExtension(debuggerPort, manifest.name, expression)) as T;
		},
		setViewport: async (width, height) => {
			await send("browsingContext.setViewport", { context, viewport: { width, height } });
		},
		screenshot: (file) => captureScreenshot(send, context, file),
		close: async () => {
			await send("session.end", {});
			socket.ws.close();
		},
	};
}

export async function connectFirefox(port: number): Promise<Driver> {
	const socket = await openBidiSocket(port);
	const context = await startBidiSession(socket);
	return buildDriver(port, socket, context);
}
