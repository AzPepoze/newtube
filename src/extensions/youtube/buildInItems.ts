import { type Category, type SeparateCategory } from "@settings/types/styleshiftTypes";
import { advancedCategory } from "./categories/advanced";
import { backgroundCategory } from "./categories/background";
import { cleanupCategory } from "./categories/cleanup";
import { logoCategory } from "./categories/logo";
import { motionCategory } from "./categories/motion";
import { subtitlesCategory } from "./categories/subtitles";
import { thumbnailCategory } from "./categories/thumbnail";
import { themeCategory } from "./categories/theme";
import { topBarCategory } from "./categories/topBar";
import { videoAmbientCategory } from "./categories/videoAmbient";
import { videoControlPanelCategory } from "./categories/videoControlPanel";
import { videoPlayerCategory } from "./categories/videoPlayer";
import { watchLayoutCategory } from "./categories/watchLayout";

const defaultStyleShiftItems: (Category | SeparateCategory)[] = [
	{ isHeader: true, label: "Look" },
	themeCategory,
	backgroundCategory,
	motionCategory,

	{ isHeader: true, label: "Page" },
	topBarCategory,
	logoCategory,
	thumbnailCategory,

	{ isHeader: true, label: "Watch page" },
	videoPlayerCategory,
	videoControlPanelCategory,
	subtitlesCategory,
	videoAmbientCategory,
	watchLayoutCategory,

	{ isHeader: true, label: "More" },
	cleanupCategory,
	advancedCategory,
];

export function getDefaultItems() {
	return defaultStyleShiftItems;
}
