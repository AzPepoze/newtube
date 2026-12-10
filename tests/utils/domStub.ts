// ============================
// Helpers
// ============================

const DEEP_STUB_TARGET = (): void => undefined;

function createDeepStub(overrides: Record<string, unknown>): unknown {
	const handler: ProxyHandler<typeof DEEP_STUB_TARGET> = {
		get: (_target, key) => {
			if (key === Symbol.toPrimitive) return () => "";
			return key in overrides ? overrides[key as string] : createDeepStub({});
		},
		apply: () => createDeepStub({}),
		construct: () => createDeepStub({}) as object,
	};
	return new Proxy(DEEP_STUB_TARGET, handler);
}

// ============================
// Main logic
// ============================

export function installDomStub(): void {
	const globals = globalThis as Record<string, unknown>;
	globals.window ??= createDeepStub({ location: { search: "", href: "", pathname: "/", hostname: "" } });
	globals.document ??= createDeepStub({ contentType: "text/html" });
	globals.chrome ??= createDeepStub({});
	installConstructorGlobals();
}

const CONSTRUCTOR_GLOBALS = [
	"Image",
	"HTMLElement",
	"HTMLVideoElement",
	"HTMLCanvasElement",
	"Element",
	"Node",
	"MutationObserver",
	"ResizeObserver",
	"IntersectionObserver",
	"Worker",
	"CSSStyleSheet",
	"Event",
	"CustomEvent",
];

function createConstructorStub(): unknown {
	return class StubConstructor {
		constructor() {
			return createDeepStub({}) as object;
		}
	};
}

export function installConstructorGlobals(): void {
	const globals = globalThis as Record<string, unknown>;
	for (const name of CONSTRUCTOR_GLOBALS) globals[name] ??= createConstructorStub();
}
