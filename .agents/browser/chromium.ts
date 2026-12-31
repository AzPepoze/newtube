import path from "path";
import { type Driver, type EvaluateOptions, type FileChooserWait, waitFor } from "./driver";
import { type ConsoleLine, consoleFromCdp, recordConsoleLine } from "./console";
import { WINDOW_HEIGHT, WINDOW_WIDTH, YOUTUBE_PREF_COOKIE, portOpen } from "./launch-shared";
import { MS_PER_SECOND } from "./output";
import { ROOT } from "../../utils/shared/paths";

const CHROMIUM_BIN = process.env.CHROMIUM_BIN ?? "/usr/bin/chromium";
const EXTENSION_DIR = path.join(ROOT, "out/dist/chromium");
const WORKER_TIMEOUT_MS = 10000;
const FILE_CHOOSER_TIMEOUT_MS = 10000;
const DEBUG_PORT_TIMEOUT_MS = 30000;
const PAGE_LOAD_TIMEOUT_MS = 30000;
const DEVICE_SCALE_FACTOR = 1;
const EVAL_MESSAGE_ID = 1;

type CdpSend = (method: string, params?: Record<string, unknown>) => Promise<any>;

interface DevToolsTarget {
	type: string;
	url: string;
	webSocketDebuggerUrl?: string;
}

interface TabSocket {
	id: string;
	ws: WebSocket;
	send: CdpSend;
	consoleBuffer: ConsoleLine[];
	fileChooser: { onOpened: ((params: any) => void) | null };
}

function devtoolsUrl(port: number, route: string): string {
	return `http://127.0.0.1:${port}${route}`;
}

function deviceMetrics(width: number, height: number) {
	return { width, height, deviceScaleFactor: DEVICE_SCALE_FACTOR, mobile: false };
}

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
					id: EVAL_MESSAGE_ID,
					method: "Runtime.evaluate",
					params: { expression, returnByValue: true, awaitPromise: true },
				}),
			);
		ws.onerror = () => fail(new Error(`Could not open ${wsUrl}`));
		ws.onmessage = (event) => {
			const message = JSON.parse(String(event.data));
			if (message.id !== EVAL_MESSAGE_ID) return;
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

async function findExtensionWorker(port: number): Promise<string | null> {
	const manifest = JSON.parse(await Bun.file(path.join(EXTENSION_DIR, "manifest.json")).text());
	const targets: DevToolsTarget[] = await (await fetch(devtoolsUrl(port, "/json/list"))).json();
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

async function extensionEvaluateOn<T>(port: number, expression: string): Promise<T> {
	const wsUrl = await waitFor(() => findExtensionWorker(port), {
		label: "the extension background worker (open a page first so it starts)",
		timeoutMs: WORKER_TIMEOUT_MS,
	});
	return evaluateInTarget<T>(wsUrl, expression);
}

export async function launchChromium(port: number, profile: string): Promise<number> {
	const proc = Bun.spawn(
		[
			CHROMIUM_BIN,
			"--headless=new",
			"--no-first-run",
			"--disable-gpu",
			`--window-size=${WINDOW_WIDTH},${WINDOW_HEIGHT}`,
			`--remote-debugging-port=${port}`,
			`--user-data-dir=${profile}`,
			`--load-extension=${EXTENSION_DIR}`,
			`--disable-extensions-except=${EXTENSION_DIR}`,
			"about:blank",
		],
		{ stdout: "ignore", stderr: "ignore" },
	);

	await waitFor(() => portOpen(port), { label: "Chromium debug port", timeoutMs: DEBUG_PORT_TIMEOUT_MS });
	return proc.pid;
}

async function setChosenFiles(send: CdpSend, files: string[], backendNodeId: number): Promise<void> {
	await send("DOM.enable");
	const result = await send("DOM.setFileInputFiles", { files, backendNodeId });
	if (result.error) throw new Error(`Could not set the files of the file chooser: ${result.error.message}`);
}

async function openTabSocket(port: number): Promise<TabSocket> {
	const created = await (await fetch(devtoolsUrl(port, "/json/new?about:blank"), { method: "PUT" })).json();
	const ws = new WebSocket(created.webSocketDebuggerUrl);
	await new Promise((resolve, reject) => {
		ws.onopen = resolve;
		ws.onerror = reject;
	});

	const consoleBuffer: ConsoleLine[] = [];
	const fileChooser: TabSocket["fileChooser"] = { onOpened: null };
	const pending = new Map<number, (message: any) => void>();
	let nextId = 0;
	ws.onmessage = (event) => {
		const message = JSON.parse(String(event.data));
		if (message.id && pending.has(message.id)) pending.get(message.id)!(message);
		if (message.method === "Page.fileChooserOpened") fileChooser.onOpened?.(message.params);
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
	return { id: created.id, ws, send, consoleBuffer, fileChooser };
}

async function configurePage(send: CdpSend): Promise<void> {
	await send("Emulation.setDeviceMetricsOverride", deviceMetrics(WINDOW_WIDTH, WINDOW_HEIGHT));
	await send("Network.enable");
	await send("Network.setCookie", { ...YOUTUBE_PREF_COOKIE });
	await send("Page.enable");
	await send("Runtime.enable");
	await send("Log.enable");
}

function waitForFileChooser(page: TabSocket, files: string[]): Promise<void> {
	return new Promise<void>((resolve, reject) => {
		const timer = setTimeout(() => {
			page.fileChooser.onOpened = null;
			reject(new Error(`No file chooser opened within ${FILE_CHOOSER_TIMEOUT_MS / MS_PER_SECOND}s`));
		}, FILE_CHOOSER_TIMEOUT_MS);
		page.fileChooser.onOpened = (params) => {
			clearTimeout(timer);
			page.fileChooser.onOpened = null;
			setChosenFiles(page.send, files, params.backendNodeId).then(resolve, reject);
		};
	}).finally(() => page.send("Page.setInterceptFileChooserDialog", { enabled: false }));
}

async function armFileChooser(page: TabSocket, files: string[]): Promise<FileChooserWait> {
	await page.send("Page.setInterceptFileChooserDialog", { enabled: true });
	const chosen = waitForFileChooser(page, files);
	chosen.catch(() => {});
	return () => chosen;
}

async function waitForLoad(driver: Driver, label: string): Promise<void> {
	await waitFor(async () => (await driver.evaluate<string>("document.readyState")) === "complete", {
		label,
		timeoutMs: PAGE_LOAD_TIMEOUT_MS,
	});
}

async function evaluateOnPage<T>(send: CdpSend, expression: string, options: EvaluateOptions = {}): Promise<T> {
	const result = await send("Runtime.evaluate", {
		expression,
		returnByValue: true,
		awaitPromise: true,
		userGesture: options.userGesture ?? false,
	});
	if (result.exceptionDetails) throw new Error(`Page script failed: ${result.exceptionDetails.text}`);
	return result.result?.value as T;
}

async function captureScreenshot(send: CdpSend, file: string): Promise<void> {
	const shot = await send("Page.captureScreenshot", { format: "png" });
	await Bun.write(file, Buffer.from(shot.data, "base64"));
}

function buildDriver(port: number, page: TabSocket): Driver {
	const driver: Driver = {
		browser: "chromium",
		goto: async (url) => {
			await page.send("Page.navigate", { url });
			await waitForLoad(driver, `load of ${url}`);
		},
		evaluate: <T>(expression: string, options?: EvaluateOptions) => evaluateOnPage<T>(page.send, expression, options),
		reload: async () => {
			await page.send("Page.reload");
			await waitForLoad(driver, "page reload");
		},
		extensionEvaluate: <T>(expression: string) => extensionEvaluateOn<T>(port, expression),
		armFileChooser: (files) => armFileChooser(page, files),
		setViewport: async (width, height) => {
			await page.send("Emulation.setDeviceMetricsOverride", deviceMetrics(width, height));
		},
		screenshot: (file) => captureScreenshot(page.send, file),
		consoleLines: () => [...page.consoleBuffer],
		close: async () => {
			page.ws.close();
			await fetch(devtoolsUrl(port, `/json/close/${page.id}`));
		},
	};
	return driver;
}

export async function connectChromium(port: number): Promise<Driver> {
	const page = await openTabSocket(port);
	await configurePage(page.send);
	return buildDriver(port, page);
}
