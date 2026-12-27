// @ts-nocheck -- Bun's test globals are not part of the extension TypeScript program.
import { beforeEach, expect, mock, test } from "bun:test";

const { sendMessageToBackground } = await import("../../../src/core/runtime/backgroundMessage");

const RECEIVER_MISSING = new Error("Could not establish connection. Receiving end does not exist.");
const MESSAGE = { Command: "runScript", Script: "1", args: "" };

let sendMessage;
let waits;
const wait = async (delay) => {
	waits.push(delay);
};

function failThenSucceed(failures, error) {
	let calls = 0;
	return () => {
		calls++;
		return calls <= failures ? Promise.reject(error) : Promise.resolve(undefined);
	};
}

beforeEach(() => {
	waits = [];
	sendMessage = mock(() => Promise.resolve(undefined));
	globalThis.chrome = { runtime: { sendMessage } };
});

test("sends once and resolves true when the first try succeeds", async () => {
	expect(await sendMessageToBackground(MESSAGE, wait)).toBe(true);
	expect(sendMessage).toHaveBeenCalledTimes(1);
	expect(sendMessage).toHaveBeenCalledWith(MESSAGE);
	expect(waits).toEqual([]);
});

test("retries after the receiver-missing error and succeeds on the third try", async () => {
	sendMessage = mock(failThenSucceed(2, RECEIVER_MISSING));
	globalThis.chrome = { runtime: { sendMessage } };

	expect(await sendMessageToBackground(MESSAGE, wait)).toBe(true);
	expect(sendMessage).toHaveBeenCalledTimes(3);
	expect(waits).toEqual([1000, 1000]);
});

test("does not retry an error other than receiver-missing", async () => {
	sendMessage = mock(() => Promise.reject(new Error("Extension context invalidated.")));
	globalThis.chrome = { runtime: { sendMessage } };

	expect(await sendMessageToBackground(MESSAGE, wait)).toBe(false);
	expect(sendMessage).toHaveBeenCalledTimes(1);
	expect(waits).toEqual([]);
});

test("gives up after 10 tries with 9 waits of 1000 ms and resolves false without rejecting", async () => {
	sendMessage = mock(() => Promise.reject(RECEIVER_MISSING));
	globalThis.chrome = { runtime: { sendMessage } };

	expect(await sendMessageToBackground(MESSAGE, wait)).toBe(false);
	expect(sendMessage).toHaveBeenCalledTimes(10);
	expect(waits).toEqual(Array(9).fill(1000));
});
