export const MS_PER_SECOND = 1000;
const JSON_INDENT = 2;

// Await it, or a later console.log jumps ahead of a large pending write on a pipe.
export function printData(text: string): Promise<void> {
	return new Promise((resolve) => {
		process.stdout.write(`${text}\n`, () => resolve());
	});
}

export function printJson(value: unknown): Promise<void> {
	return printData(JSON.stringify(value, null, JSON_INDENT));
}

export function secondsSince(startedMs: number): number {
	return (performance.now() - startedMs) / MS_PER_SECOND;
}
