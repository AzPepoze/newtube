// ============================
// Helpers
// ============================

function installRuneGlobals(): void {
	const runes = globalThis as Record<string, unknown>;
	const identity = (value: unknown) => value;
	runes.$state ??= identity;
	runes.$derived ??= identity;
	runes.$derived.by ??= (fn: () => unknown) => fn();
	runes.$effect ??= () => undefined;
	runes.$props ??= () => ({});
}

// ============================
// Main logic
// ============================

export function installSvelteStub(): void {
	installRuneGlobals();
	Bun.plugin({
		name: "svelte-stub",
		setup(build) {
			build.onLoad({ filter: /\.svelte$/ }, () => ({ contents: "export default {};", loader: "js" }));
		},
	});
}
