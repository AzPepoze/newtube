/// <reference types="bun" />
import path from "path";
import { type Driver, type EvaluateOptions, type FileChooserWait, waitFor } from "./driver";
import { type ConsoleLine, consoleFromCdp, recordConsoleLine } from "./console";
import { REPO, portOpen } from "./launch-shared";

const CHROMIUM_BIN = process.env.CHROMIUM_BIN ?? "/usr/bin/chromium";
const EXTENSION_DIR = path.join(REPO, "out/dist/chromium");
const WORKER_TIMEOUT_MS = 10000;
const FILE_CHOOSER_TIMEOUT_MS = 10000;

type CdpSend = (method: string, params?: Record<string, unknown>) => Promise<any>;

interface DevToolsTarget {
	type: string;
	url: string;
	webSocketDebuggerUrl?: string;
}

/** Runs one expression in a DevTools target over its own socket and returns the value. Rejects on page errors. */
function evaluateInTarget<T>(wsUrl: string, expression: string): Promise<T> {
	return new Promise<T>((resolve, reject) => {
		const ws = new WebSocket(wsUrl);
		const timer = setTimeout(() => fail(new Error(`Timed out evaluating in ${wsUrl}`)), WORKER_TIMEOUT_MS);
		const fail = (error: Error) => {
			clearTimeout(timer);
			ws.close();
			reject(error);
		};
		ws.onopen = () =>
			ws.send(
				JSON.stringify({
					id: 1,
					method: "Runtime.evaluate",
					params: { expression, returnByValue: true, awaitPromise: true },
				}),
			);
		ws.onerror = () => fail(new Error(`Could not open ${wsUrl}`));
		ws.onmessage = (event) => {
			const message = JSON.parse(String(event.data));
			if (message.id !== 1) return;
			clearTimeout(timer);
			ws.close();
			if (message.result?.exceptionDetails) {
				reject(new Error(`Worker script failed: ${message.result.exceptionDetails.text}`));
				return;
			}
			resolve(message.result?.result?.value as T);
		};
	});
}

/** Finds the background worker of the extension built into `out/dist/chromium`, matched by its manifest name. */
async function findExtensionWorker(port: number): Promise<string | null> {
	const manifest = JSON.parse(await Bun.file(path.join(EXTENSION_DIR, "manifest.json")).text());
	const targets: DevToolsTarget[] = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
	const workers = targets.filter(
		(target) => target.type === "service_worker" && target.url.startsWith("chrome-extension://"),
	);
	for (const worker of workers) {
		const name = await evaluateInTarget<string>(
			worker.webSocketDebuggerUrl!,
			"chrome.runtime.getManifest().name",
		).catch(() => null);
		if (name === manifest.name) return worker.webSocketDebuggerUrl!;
	}
	return null;
}

/** Starts headless Chromium with the built extension loaded on `port`. Returns the process id. */
export async function launchChromium(port: number, profile: string): Promise<number> {
	const proc = Bun.spawn(
		[
			CHROMIUM_BIN,
			"--headless=new",
			"--no-first-run",
			"--disable-gpu",
			"--window-size=1920,1080",
			`--remote-debugging-port=${port}`,
			`--user-data-dir=${profile}`,
			`--load-extension=${EXTENSION_DIR}`,
			`--disable-extensions-except=${EXTENSION_DIR}`,
			"about:blank",
		],
		{ stdout: "ignore", stderr: "ignore" },
	);

	await waitFor(() => portOpen(port), { label: "Chromium debug port", timeoutMs: 30000 });
	return proc.pid;
}

/** Sets the files of the input that opened a file chooser (`backendNodeId` from Page.fileChooserOpened). */
async function setChosenFiles(send: CdpSend, files: string[], backendNodeId: number): Promise<void> {
	await send("DOM.enable");
	const result = await send("DOM.setFileInputFiles", { files, backendNodeId });
	if (result.error) throw new Error(`Could not set the files of the file chooser: ${result.error.message}`);
}

/** Connects to the first page tab over CDP. Dark YouTube via its preference cookie. */
export async function connectChromium(port: number): Promise<Driver> {
	const created = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
	const ws = new WebSocket(created.webSocketDebuggerUrl);
	await new Promise((resolve, reject) => {
		ws.onopen = resolve;
		ws.onerror = reject;
	});

	const consoleBuffer: ConsoleLine[] = [];
	let nextId = 0;
	const pending = new Map<number, (message: any) => void>();
	let onFileChooser: ((params: any) => void) | null = null;
	ws.onmessage = (event) => {
		const message = JSON.parse(String(event.data));
		if (message.id && pending.has(message.id)) pending.get(message.id)!(message);
		if (message.method === "Page.fileChooserOpened") onFileChooser?.(message.params);
		const line = message.method && consoleFromCdp(message.method, message.params, created.id);
		if (line) recordConsoleLine(consoleBuffer, line);
	};
	const send: CdpSend = (method, params = {}) =>
		new Promise<any>((resolve) => {
			const id = ++nextId;
			pending.set(id, (message) => {
				pending.delete(id);
				resolve(message.result ?? message);
			});
			ws.send(JSON.stringify({ id, method, params }));
		});

	/** Resolves once the next file chooser got `files`; rejects after FILE_CHOOSER_TIMEOUT_MS. Interception stays off after it. */
	const waitForFileChooser = (files: string[]) =>
		new Promise<void>((resolve, reject) => {
			const timer = setTimeout(() => {
				onFileChooser = null;
				reject(new Error(`No file chooser opened within ${FILE_CHOOSER_TIMEOUT_MS / 1000}s`));
			}, FILE_CHOOSER_TIMEOUT_MS);
			onFileChooser = (params) => {
				clearTimeout(timer);
				onFileChooser = null;
				setChosenFiles(send, files, params.backendNodeId).then(resolve, reject);
			};
		}).finally(() => send("Page.setInterceptFileChooserDialog", { enabled: false }));

	await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
	await send("Network.enable");
	await send("Network.setCookie", { name: "PREF", value: "f6=400&hl=en", domain: ".youtube.com", path: "/" });
	await send("Page.enable");
	await send("Runtime.enable");
	await send("Log.enable");

	const driver: Driver = {
		browser: "chromium",
		async goto(url) {
			await send("Page.navigate", { url });
			await waitFor(async () => (await driver.evaluate<string>("document.readyState")) === "complete", {
				label: `load of ${url}`,
				timeoutMs: 30000,
			});
		},
		async evaluate<T>(expression: string, options: EvaluateOptions = {}) {
			const result = await send("Runtime.evaluate", {
				expression,
				returnByValue: true,
				awaitPromise: true,
				userGesture: options.userGesture ?? false,
			});
			if (result.exceptionDetails) throw new Error(`Page script failed: ${result.exceptionDetails.text}`);
			return result.result?.value as T;
		},
		async reload() {
			await send("Page.reload");
			await waitFor(async () => (await driver.evaluate<string>("document.readyState")) === "complete", {
				label: "page reload",
				timeoutMs: 30000,
			});
		},
		async extensionEvaluate<T>(expression: string) {
			const wsUrl = await waitFor(() => findExtensionWorker(port), {
				label: "the extension background worker (open a page first so it starts)",
				timeoutMs: WORKER_TIMEOUT_MS,
			});
			return evaluateInTarget<T>(wsUrl, expression);
		},
		async armFileChooser(files: string[]): Promise<FileChooserWait> {
			await send("Page.setInterceptFileChooserDialog", { enabled: true });
			const chosen = waitForFileChooser(files);
			chosen.catch(() => {});
			return () => chosen;
		},
		async setViewport(width, height) {
			await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
		},
		async screenshot(file) {
			const shot = await send("Page.captureScreenshot", { format: "png" });
			await Bun.write(file, Buffer.from(shot.data, "base64"));
		},
		consoleLines() {
			return [...consoleBuffer];
		},
		async close() {
			ws.close();
			await fetch(`http://127.0.0.1:${port}/json/close/${created.id}`);
		},
	};
	return driver;
}
