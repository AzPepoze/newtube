import { dialog } from "./dialog";
import { guideHideRules } from "./guide";
import { home, welcome } from "./onboarding";
import { timestamp } from "./player";
import { logoSync, settingsNav } from "./settings";
import { themes } from "./themes";

export { openSettings, shot, shotsDir, SHOTS_DIR, STABLE_VIDEO_URL, watchVideo, YOUTUBE_URL } from "./shared";

export const SCENARIOS = {
	home,
	welcome,
	themes,
	dialog,
	timestamp,
	"logo-sync": logoSync,
	"settings-nav": settingsNav,
	"guide-hide-rules": guideHideRules,
} as const;
export type ScenarioName = keyof typeof SCENARIOS;
