// ============================
// Config
// ============================

type SettingMove = {
	from: string;
	to: string;
	onlyIfTargetIs: string;
};

const SETTING_MOVES: readonly SettingMove[] = [
	{ from: "ThemeOverlayColor", to: "ControlPanelButtonGroupColor", onlyIfTargetIs: "#5bbdff20" },
];

// ============================
// Main logic
// ============================

function applyOneSettingMove(values: Record<string, unknown>, move: SettingMove): void {
	const movedValue = values[move.from];
	const targetValue = values[move.to];
	const targetIsUnset = targetValue === undefined || targetValue === move.onlyIfTargetIs;

	if (movedValue !== undefined && targetIsUnset) values[move.to] = movedValue;
	delete values[move.from];
}

/**
 * Returns a copy of a settings map with renamed or retired keys moved to their new id.
 * The old key is always removed. The new key is only written when it is unset or still has its default.
 */
export function applySettingMoves(values: Record<string, unknown>): Record<string, unknown> {
	const next = { ...values };
	for (const move of SETTING_MOVES) applyOneSettingMove(next, move);
	return next;
}
