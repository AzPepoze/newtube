/// <reference types="bun" />
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "fs";
import path from "path";
import { type Driver, sleep, waitFor } from "./driver";
import { connectChromium, launchChromium } from "./chromium";
import { connectFirefox, launchFirefox } from "./firefox";
import { type BrowserName, REPO, freePort, freshProfileDir, portOpen } from "./launch-shared";

// ============================
// Config
// ============================

export const SESSION_FILE = path.join(REPO, "out/browser-session.json");
const SESSION_LOCK = `${SESSION_FILE}.lock`;
export const IDLE_LIMIT_MS = 30 * 60 * 1000;
const LOCK_TIMEOUT_MS = 10000;
const STOP_TIMEOUT_MS = 5000;

// ============================
// Types
// ============================

export interface BrowserSession {
	browser: BrowserName;
	port: number;
	pid: number;
	profile: string;
	/** Epoch ms of the last command that attached to this session. */
	lastUsed: number;
}

export type SessionState = "live" | "stale" | "idle";

// ============================
// Pure helpers
// ============================

/** Reads the session file text. Anything that is not a list of sessions counts as no sessions. */
export function parseSessions(text: string | null): BrowserSession[] {
	if (text === null) return [];
	let data: unknown;
	try {
		data = JSON.parse(text);
	} catch {
		return [];
	}
	if (!Array.isArray(data)) return [];
	return data.filter(
		(entry): entry is BrowserSession =>
			typeof entry?.browser === "string" &&
			typeof entry?.port === "number" &&
			typeof entry?.pid === "number" &&
			typeof entry?.profile === "string" &&
			typeof entry?.lastUsed === "number",
	);
}

export function isIdle(session: BrowserSession, now: number): boolean {
	return now - session.lastUsed > IDLE_LIMIT_MS;
}

/** True when the process exists (EPERM also means it exists, just owned by someone else). */
export function pidAlive(pid: number): boolean {
	if (!Number.isInteger(pid) || pid <= 0) return false;
	try {
		process.kill(pid, 0);
		return true;
	} catch (error) {
		return (error as NodeJS.ErrnoException).code === "EPERM";
	}
}

/** A session is stale when its browser process or its debug port is gone. Idle sessions are shut down on the next attach. */
export async function sessionState(session: BrowserSession, now: number): Promise<SessionState> {
	if (!pidAlive(session.pid) || !(await portOpen(session.port))) return "stale";
	return isIdle(session, now) ? "idle" : "live";
}

export function sameSession(a: BrowserSession, b: BrowserSession): boolean {
	return a.pid === b.pid && a.port === b.port;
}

// ============================
// Session file
// ============================

function readSessions(): BrowserSession[] {
	return parseSessions(existsSync(SESSION_FILE) ? readFileSync(SESSION_FILE, "utf8") : null);
}

function writeSessions(sessions: BrowserSession[]): void {
	mkdirSync(path.dirname(SESSION_FILE), { recursive: true });
	const temp = `${SESSION_FILE}.tmp`;
	writeFileSync(temp, JSON.stringify(sessions, null, 2));
	renameSync(temp, SESSION_FILE);
}

/** Runs `change` on the session list while holding a lock directory, so parallel commands do not overwrite each other. */
async function updateSessions(change: (sessions: BrowserSession[]) => BrowserSession[]): Promise<void> {
	mkdirSync(path.dirname(SESSION_FILE), { recursive: true });
	await waitFor(
		async () => {
			try {
				mkdirSync(SESSION_LOCK);
				return true;
			} catch {
				return false;
			}
		},
		{
			label: `the session lock (remove ${SESSION_LOCK} if no command is running)`,
			timeoutMs: LOCK_TIMEOUT_MS,
			intervalMs: 20,
		},
	);
	try {
		writeSessions(change(readSessions()));
	} finally {
		rmSync(SESSION_LOCK, { recursive: true, force: true });
	}
}

// ============================
// Browser processes
// ============================

/** Process ids of every browser process started with this debug port. Matches the port exactly, not as a prefix. */
function portProcessIds(port: number): number[] {
	const found = Bun.spawnSync(["pgrep", "-f", `remote-debugging-port=${port}( |$)`]).stdout.toString();
	return found
		.split("\n")
		.filter(Boolean)
		.map(Number)
		.filter((pid) => pid !== process.pid);
}

/** Stops the browser and its helper processes, then deletes its profile folder. */
export async function stopBrowser(session: BrowserSession): Promise<void> {
	const pids = () => [...new Set([session.pid, ...portProcessIds(session.port)])].filter(pidAlive);
	for (const pid of pids()) process.kill(pid, "SIGTERM");
	const deadline = Date.now() + STOP_TIMEOUT_MS;
	while (pids().length > 0 && Date.now() < deadline) await sleep(200);
	for (const pid of pids()) process.kill(pid, "SIGKILL");
	rmSync(session.profile, { recursive: true, force: true });
}

/** Starts a browser on `port` with a fresh profile. Refuses a port that already answers. Returns the process id. */
async function launchBrowser(browser: BrowserName, port: number, profile: string): Promise<number> {
	if (await portOpen(port))
		throw new Error(`Port ${port} is already in use. Pass another --port or stop the other browser.`);
	return browser === "chromium" ? launchChromium(port, profile) : launchFirefox(port);
}

export function connectBrowser(browser: BrowserName, port: number): Promise<Driver> {
	return browser === "chromium" ? connectChromium(port) : connectFirefox(port);
}

// ============================
// Main logic
// ============================

/** Launches a browser with a free port (or `port`) and a fresh profile, without saving it as a session. */
export async function launchSession(browser: BrowserName, port?: number): Promise<BrowserSession> {
	const chosenPort = port ?? freePort();
	const profile = freshProfileDir(browser);
	try {
		const pid = await launchBrowser(browser, chosenPort, profile);
		return { browser, port: chosenPort, pid, profile, lastUsed: Date.now() };
	} catch (error) {
		rmSync(profile, { recursive: true, force: true });
		throw error;
	}
}

/** `start`: launches a browser and keeps it running in the session file until `stop`. */
export async function startSession(browser: BrowserName, port?: number): Promise<BrowserSession> {
	const session = await launchSession(browser, port);
	await updateSessions((sessions) => [...sessions, session]);
	return session;
}

/**
 * Returns a live session for `browser` and marks it used. Stale and idle sessions are stopped and
 * removed from the file on the way. Returns null when no session can be attached to.
 */
export async function attachSession(browser: BrowserName, now = Date.now()): Promise<BrowserSession | null> {
	const sessions = readSessions();
	const states = await Promise.all(sessions.map((session) => sessionState(session, now)));
	const dropped = sessions.filter((_, index) => states[index] !== "live");
	for (const session of dropped) await stopBrowser(session);

	const attachable = sessions.find((session, index) => states[index] === "live" && session.browser === browser) ?? null;
	await updateSessions((current) =>
		current
			.filter((session) => !dropped.some((gone) => sameSession(gone, session)))
			.map((session) => (attachable && sameSession(session, attachable) ? { ...session, lastUsed: now } : session)),
	);
	return attachable ? { ...attachable, lastUsed: now } : null;
}

/** `stop`: stops every session in the file and deletes the file. Returns the sessions that were stopped. */
export async function stopAllSessions(): Promise<BrowserSession[]> {
	const sessions = readSessions();
	for (const session of sessions) await stopBrowser(session);
	rmSync(SESSION_FILE, { force: true });
	return sessions;
}

/** `status`: every session in the file with its live state. */
export async function sessionReport(now = Date.now()): Promise<Array<BrowserSession & { state: SessionState }>> {
	const sessions = readSessions();
	const states = await Promise.all(sessions.map((session) => sessionState(session, now)));
	return sessions.map((session, index) => ({ ...session, state: states[index] }));
}
