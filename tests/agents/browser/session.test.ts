// @ts-nocheck -- Bun's test globals are not part of the extension TypeScript program.
import { describe, expect, test } from "bun:test";
import {
	IDLE_LIMIT_MS,
	isIdle,
	parseSessions,
	pidAlive,
	sameSession,
	sessionState,
} from "../../../.agents/browser/session";
import { freePort } from "../../../.agents/browser/launch-shared";

const NOW = 1_800_000_000_000;

function session(overrides = {}) {
	return { browser: "chromium", port: 9222, pid: process.pid, profile: "/tmp/p", lastUsed: NOW, ...overrides };
}

async function deadPid(): Promise<number> {
	const proc = Bun.spawn(["true"], { stdout: "ignore", stderr: "ignore" });
	await proc.exited;
	return proc.pid;
}

describe("parseSessions", () => {
	test("returns no sessions for a missing, broken or non-list file", () => {
		expect(parseSessions(null)).toEqual([]);
		expect(parseSessions("{not json")).toEqual([]);
		expect(parseSessions('{"browser":"chromium"}')).toEqual([]);
	});

	test("keeps only entries with every session field", () => {
		const good = session();
		const broken = { browser: "chromium", port: "9222", pid: 1, profile: "/p", lastUsed: NOW };

		expect(parseSessions(JSON.stringify([good, broken, null]))).toEqual([good]);
	});
});

describe("isIdle", () => {
	test("is idle only after the 30 minute limit", () => {
		expect(IDLE_LIMIT_MS).toBe(30 * 60 * 1000);
		expect(isIdle(session(), NOW + IDLE_LIMIT_MS)).toBe(false);
		expect(isIdle(session(), NOW + IDLE_LIMIT_MS + 1)).toBe(true);
	});
});

describe("pidAlive", () => {
	test("is true for this process and false for an exited one", async () => {
		expect(pidAlive(process.pid)).toBe(true);
		expect(pidAlive(await deadPid())).toBe(false);
	});

	test("rejects pids that cannot name one process", () => {
		expect(pidAlive(0)).toBe(false);
		expect(pidAlive(-1)).toBe(false);
		expect(pidAlive(1.5)).toBe(false);
	});
});

describe("sessionState", () => {
	test("is stale when the pid is gone", async () => {
		const server = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response("", { status: 404 }) });
		try {
			expect(await sessionState(session({ port: server.port, pid: await deadPid() }), NOW)).toBe("stale");
		} finally {
			server.stop(true);
		}
	});

	test("is stale when nothing answers on the port", async () => {
		expect(await sessionState(session({ port: freePort() }), NOW)).toBe("stale");
	});

	test("is live when the pid and port answer, idle once the limit passes", async () => {
		const server = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response("", { status: 404 }) });
		try {
			const live = session({ port: server.port });
			expect(await sessionState(live, NOW)).toBe("live");
			expect(await sessionState(live, NOW + IDLE_LIMIT_MS + 1)).toBe("idle");
		} finally {
			server.stop(true);
		}
	});
});

describe("sameSession", () => {
	test("matches on pid and port", () => {
		expect(sameSession(session(), session({ lastUsed: 1 }))).toBe(true);
		expect(sameSession(session(), session({ port: 9223 }))).toBe(false);
	});
});
