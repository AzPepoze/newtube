export interface TileSize {
	width: number;
	height: number;
}

export interface TileOffset {
	x: number;
	y: number;
}

export type RepeatStyles = Record<RepeatStyleKey, string>;

export type RepeatStyleKey =
	"backgroundImage" | "backgroundRepeat" | "backgroundSize" | "backgroundPosition" | "transform";

const REPEAT_STYLE_KEYS: RepeatStyleKey[] = [
	"backgroundImage",
	"backgroundRepeat",
	"backgroundSize",
	"backgroundPosition",
	"transform",
];

export function getRepeatStyles(url: string, size: TileSize, offset: TileOffset, transform: string): RepeatStyles {
	return {
		backgroundImage: `url("${url.replace(/"/g, '\\"')}")`,
		backgroundRepeat: "repeat",
		backgroundSize: `${size.width}px ${size.height}px`,
		backgroundPosition: `${offset.x}px ${offset.y}px`,
		transform,
	};
}

export function applyRepeatStyles(renderer: HTMLElement, img: HTMLElement | null, styles: RepeatStyles | null) {
	if (!styles) {
		for (const key of REPEAT_STYLE_KEYS) renderer.style[key] = "";
		if (img) img.style.visibility = "";
		return;
	}
	Object.assign(renderer.style, styles);
	if (img) img.style.visibility = "hidden";
}
