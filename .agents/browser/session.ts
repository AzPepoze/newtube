import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "fs";
import path from "path";
import { type Driver, sleep, waitFor } from "./driver";
import { connectChromium, launchChromium } from "./chromium";
import { connectFirefox, launchFirefox } from "./firefox";
import { type BrowserName, freePort, freshProfileDir, portOpen, portProcessIds } from "./launch-shared";
import { ROOT } from "../../utils/shared/paths";

// ============================
// Config
// ============================

export const SESSION_FILE = path.join(ROOT, "out/browser-session.json");
const SESSION_LOCK = `${SESSION_FILE}.lock`;
export const IDLE_LIMIT_MS = 30 * 60 * 1000;
const LOCK_TIMEOUT_MS = 10000;
const LOCK_POLL_MS = 20;
const STOP_TIMEOUT_MS = 5000;
const STOP_POLL_MS = 200;
const SESSION_FILE_INDENT = 2;

// ============================
// Types
// ============================

export interface BrowserSession {
	browser: BrowserName;
	port: number;
	pid: number;
	profile: string;
	lastUsed: number;
}

export type SessionState = "live" | "stale" | "idle";

// ============================
// Pure helpers
// ============================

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

// EPERM: the process exists, but another user owns it.
export function pidAlive(pid: number): boolean {
	if (!Number.isInteger(pid) || pid <= 0) return false;
	try {
		process.kill(pid, 0);
		return true;
	} catch (error) {
		return (error as NodeJS.ErrnoException).code === "EPERM";
	}
}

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
	writeFileSync(temp, JSON.stringify(sessions, null, SESSION_FILE_INDENT));
	renameSync(temp, SESSION_FILE);
}

async function acquireLock(): Promise<void> {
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
			intervalMs: LOCK_POLL_MS,
		},
	);
}

// The lock directory keeps parallel commands from overwriting each other's session list.
async function updateSessions(change: (sessions: BrowserSession[]) => BrowserSession[]): Promise<void> {
	mkdirSync(path.dirname(SESSION_FILE), { recursive: true });
	await acquireLock();
	try {
		writeSessions(change(readSessions()));
	} finally {
		rmSync(SESSION_LOCK, { recursive: true, force: true });
	}
}

// ============================
// Browser processes
// ============================

export async function stopBrowser(session: BrowserSession): Promise<void> {
	const pids = () => [...new Set([session.pid, ...portProcessIds(session.port)])].filter(pidAlive);
	for (const pid of pids()) process.kill(pid, "SIGTERM");
	const deadline = Date.now() + STOP_TIMEOUT_MS;
	while (pids().length > 0 && Date.now() < deadline) await sleep(STOP_POLL_MS);
	for (const pid of pids()) process.kill(pid, "SIGKILL");
	rmSync(session.profile, { recursive: true, force: true });
}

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

export async function startSession(browser: BrowserName, port?: number): Promise<BrowserSession> {
	const session = await launchSession(browser, port);
	await updateSessions((sessions) => [...sessions, session]);
	return session;
}

function findLiveSession(
	sessions: BrowserSession[],
	states: SessionState[],
	browser: BrowserName,
): BrowserSession | null {
	const index = sessions.findIndex((session, position) => states[position] === "live" && session.browser === browser);
	return index === -1 ? null : sessions[index];
}

export async function attachSession(browser: BrowserName, now = Date.now()): Promise<BrowserSession | null> {
	const sessions = readSessions();
	const states = await Promise.all(sessions.map((session) => sessionState(session, now)));
	const dropped = sessions.filter((_, index) => states[index] !== "live");
	for (const session of dropped) await stopBrowser(session);

	const attachable = findLiveSession(sessions, states, browser);
	const isDropped = (session: BrowserSession) => dropped.some((gone) => sameSession(gone, session));
	const isAttached = (session: BrowserSession) => attachable !== null && sameSession(session, attachable);
	await updateSessions((current) =>
		current
			.filter((session) => !isDropped(session))
			.map((session) => (isAttached(session) ? { ...session, lastUsed: now } : session)),
	);
	return attachable ? { ...attachable, lastUsed: now } : null;
}

export async function stopAllSessions(): Promise<BrowserSession[]> {
	const sessions = readSessions();
	for (const session of sessions) await stopBrowser(session);
	rmSync(SESSION_FILE, { force: true });
	return sessions;
}

export async function sessionReport(now = Date.now()): Promise<Array<BrowserSession & { state: SessionState }>> {
	const sessions = readSessions();
	const states = await Promise.all(sessions.map((session) => sessionState(session, now)));
	return sessions.map((session, index) => ({ ...session, state: states[index] }));
}
