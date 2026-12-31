// @ts-nocheck -- Bun's test globals are not part of the extension TypeScript program.
import { describe, expect, test } from "bun:test";
import { freePort } from "../../../.agents/browser/launch-shared";

describe("freePort", () => {
	test("returns a valid TCP port that can be bound again", () => {
		const port = freePort();

		expect(Number.isInteger(port)).toBe(true);
		expect(port).toBeGreaterThanOrEqual(1024);
		expect(port).toBeLessThanOrEqual(65535);
		const server = Bun.listen({ hostname: "127.0.0.1", port, socket: { data() {} } });
		expect(server.port).toBe(port);
		server.stop(true);
	});

	test("picks a port that is not already taken", () => {
		const taken = Bun.listen({ hostname: "127.0.0.1", port: 0, socket: { data() {} } });
		const port = freePort();
		taken.stop(true);

		expect(port).not.toBe(taken.port);
	});
});
