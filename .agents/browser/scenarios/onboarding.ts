import { type Driver, expect, hasTextScript, sleep, waitFor } from "../driver";
import { clickText, openYoutube, shot, waitForText } from "./shared";

const HOME_SETTLE_MS = 1500;
const WELCOME_HELLO_SETTLE_MS = 1500;
const WELCOME_STEP_SETTLE_MS = 900;
const WELCOME_OVERLAY_TIMEOUT_MS = 20000;

export async function home(driver: Driver): Promise<string[]> {
	await openYoutube(driver);
	await sleep(HOME_SETTLE_MS);
	await shot(driver, "home");
	return ["home.png"];
}

export async function welcome(driver: Driver): Promise<string[]> {
	await openYoutube(driver);

	await waitForText(driver, "Do you have a moment?");
	await clickText(driver, "Uh.. Yes?");

	await waitFor(() => driver.evaluate<boolean>("!!document.querySelector('[id$=\"Welcome-Root\"]')"), {
		label: "welcome page",
	});
	await waitForText(driver, "Welcome to");
	await sleep(WELCOME_HELLO_SETTLE_MS);
	await shot(driver, "welcome-1-hello");
	await clickText(driver, "YAY!");

	await waitForText(driver, "Pick your look");
	await sleep(WELCOME_STEP_SETTLE_MS);
	await shot(driver, "welcome-2-look");
	expect(await driver.evaluate<boolean>(hasTextScript("Next")), "Next button on the look step");
	await clickText(driver, "Next");

	await waitForText(driver, "Enjoy your new experience!");
	await sleep(WELCOME_STEP_SETTLE_MS);
	await shot(driver, "welcome-3-support");
	await clickText(driver, "Next");

	// The root element stays until the tutorial prompt is answered, so wait for the overlay to go.
	await waitFor(() => driver.evaluate<boolean>("!document.querySelector('.Welcome-Overlay')"), {
		label: "welcome overlay to close",
		timeoutMs: WELCOME_OVERLAY_TIMEOUT_MS,
	});
	await waitForText(driver, "tutorial");
	await shot(driver, "welcome-4-tutorial-prompt");
	return ["welcome-1-hello.png", "welcome-2-look.png", "welcome-3-support.png", "welcome-4-tutorial-prompt.png"];
}
