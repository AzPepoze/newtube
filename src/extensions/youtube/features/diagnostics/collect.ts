import { executeScriptString } from "@core/runtime/controller";
import { getRootValue } from "@core/storage/manager";
import { logger } from "@shared/logger";

import { buildCssSnapshot } from "./css";
import { collectSnapshotFonts } from "./fonts";
import { buildLayoutOutline } from "./outline";
import { buildDiagnosticsReport } from "./report";
import { buildPageSnapshot } from "./snapshot";
import { YOUTUBE_DIAGNOSTIC_SELECTORS, countSelectors, detectPageMode } from "./selectors";
import type { DiagnosticsEnvironment, DiagnosticsReport, PageSnapshot, YoutubeDiagnostics } from "./types";
import {
	READ_FLAGS_SCRIPT,
	YOUTUBE_FLAGS_EVENT,
	parsePageReply,
	summarizeYoutubeFlags,
	type PageReply,
} from "./youtubeFlags";

const YOUTUBE_FLAGS_TIMEOUT_MS = 2000;

function requestYoutubeFlagsReply(): Promise<PageReply | null> {
	return new Promise((resolve) => {
		let timer = 0;
		const finish = (reply: PageReply | null) => {
			window.clearTimeout(timer);
			window.removeEventListener(YOUTUBE_FLAGS_EVENT, onReply);
			resolve(reply);
		};
		const onReply = (event: Event) => finish(parsePageReply((event as CustomEvent).detail));
		window.addEventListener(YOUTUBE_FLAGS_EVENT, onReply);
		timer = window.setTimeout(() => finish(null), YOUTUBE_FLAGS_TIMEOUT_MS);
		void executeScriptString({
			scriptContent: READ_FLAGS_SCRIPT,
			shouldSanitize: false,
			sourceIdentifier: "YouTube flags",
		});
	});
}

/** Reads YouTube's experiment flags through the page world. Null when the page does not answer in time. */
async function readYoutubeFlags(): Promise<YoutubeDiagnostics | null> {
	const reply = await requestYoutubeFlagsReply();
	if (!reply) return null;
	return summarizeYoutubeFlags(reply.flags, reply.clientVersion);
}

function readManifestField(field: "name" | "version"): string {
	try {
		return chrome.runtime.getManifest()[field];
	} catch (error) {
		logger.warn("diagnostics", `Could not read extension ${field} from manifest`, error);
		return "unknown";
	}
}

function readUserAgentData(): unknown {
	const data = (navigator as any).userAgentData;
	if (!data) return null;
	return {
		brands: data.brands,
		mobile: data.mobile,
		platform: data.platform,
		architecture: data.architecture,
		bitness: data.bitness,
		model: data.model,
		fullVersionList: data.fullVersionList,
	};
}

function readColorScheme(): DiagnosticsEnvironment["colorScheme"] {
	return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function readReducedMotion(): boolean {
	return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

async function buildSnapshotWithFonts(): Promise<PageSnapshot> {
	const snapshot = buildPageSnapshot(document);
	const fonts = await collectSnapshotFonts(document);
	if (fonts.length) snapshot.fonts = fonts;
	return snapshot;
}

/** Reads the live page. Only called from an explicit user action. */
export async function collectDiagnosticsReport(): Promise<DiagnosticsReport> {
	const currentSettings = (await getRootValue("currentSettings")) ?? {};
	const addOnStyleShiftItems = (await getRootValue("addOnStyleShiftItems")) ?? [];

	return buildDiagnosticsReport({
		extensionName: readManifestField("name"),
		extensionVersion: readManifestField("version"),
		userAgent: navigator.userAgent,
		userAgentData: readUserAgentData(),
		platform: navigator.platform,
		viewport: {
			width: window.innerWidth,
			height: window.innerHeight,
			devicePixelRatio: window.devicePixelRatio,
		},
		colorScheme: readColorScheme(),
		reducedMotion: readReducedMotion(),
		url: location.href,
		mode: detectPageMode(location.pathname, location.host),
		currentSettings,
		addOnStyleShiftItems,
		layout: buildLayoutOutline(document),
		snapshot: await buildSnapshotWithFonts(),
		css: buildCssSnapshot(document),
		selectors: countSelectors(document, YOUTUBE_DIAGNOSTIC_SELECTORS),
		youtube: await readYoutubeFlags(),
	});
}
