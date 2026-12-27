/// <reference types="bun" />
import { mkdirSync } from "fs";
import path from "path";

export const REPO = path.resolve(import.meta.dir, "../..");

export const BROWSERS = ["chromium", "firefox"] as const;

export type BrowserName = (typeof BROWSERS)[number];

/** A new empty profile folder under out/, so each run starts from a clean state. */
export function freshProfileDir(browser: BrowserName): string {
	const dir = path.join(REPO, "out/browser-profiles", `${browser}-${Date.now()}`);
	mkdirSync(dir, { recursive: true });
	return dir;
}

export async function portOpen(port: number): Promise<boolean> {
	try {
		const response = await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(500) });
		return response.ok || response.status === 404;
	} catch {
		return false;
	}
}

/** Process ids of every browser process started with this debug port. Matches the port exactly, not as a prefix. */
export function portProcessIds(port: number): number[] {
	const found = Bun.spawnSync(["pgrep", "-f", `remote-debugging-port=${port}( |$)`]).stdout.toString();
	return found
		.split("\n")
		.filter(Boolean)
		.map(Number)
		.filter((pid) => pid !== process.pid);
}

/** Asks the OS for an unused localhost port by binding port 0, then releases it. */
export function freePort(): number {
	const server = Bun.listen({ hostname: "127.0.0.1", port: 0, socket: { data() {} } });
	const port = server.port;
	server.stop(true);
	return port;
}
