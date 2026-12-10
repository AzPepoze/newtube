import { installDomStub } from "./domStub";
import { installSvelteStub } from "./svelteStub";
import { collectSettingCss, CSS_DUMP_MARKER } from "./settingTree";

installDomStub();
installSvelteStub();
const { getDefaultItems } = await import("../../src/extensions/youtube/buildInItems");

console.log(`${CSS_DUMP_MARKER}${JSON.stringify(collectSettingCss(getDefaultItems()))}`);
