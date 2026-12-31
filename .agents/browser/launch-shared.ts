import { mkdirSync } from "fs";
import path from "path";
import { ROOT } from "../../utils/shared/paths";

const PORT_PROBE_TIMEOUT_MS = 500;

export const BROWSERS = ["chromium", "firefox"] as const;

export type BrowserName = (typeof BROWSERS)[number];

export const WINDOW_WIDTH = 1920;
export const WINDOW_HEIGHT = 1080;
/** The preference cookie that makes YouTube dark and English. */
export const YOUTUBE_PREF_COOKIE = { name: "PREF", value: "f6=400&hl=en", domain: ".youtube.com", path: "/" };

export function freshProfileDir(browser: BrowserName): string {
	const dir = path.join(ROOT, "out/browser-profiles", `${browser}-${Date.now()}`);
	mkdirSync(dir, { recursive: true });
	return dir;
}

export async function portOpen(port: number): Promise<boolean> {
	try {
		const response = await fetch(`http://127.0.0.1:${port}/json/version`, {
			signal: AbortSignal.timeout(PORT_PROBE_TIMEOUT_MS),
		});
		return response.ok || response.status === 404;
	} catch {
		return false;
	}
}

// Exact port match, so 9222 does not also match 92220.
export function portProcessIds(port: number): number[] {
	const found = Bun.spawnSync(["pgrep", "-f", `remote-debugging-port=${port}( |$)`]).stdout.toString();
	return found
		.split("\n")
		.filter(Boolean)
		.map(Number)
		.filter((pid) => pid !== process.pid);
}

export function freePort(): number {
	const server = Bun.listen({ hostname: "127.0.0.1", port: 0, socket: { data() {} } });
	const port = server.port;
	server.stop(true);
	return port;
}
