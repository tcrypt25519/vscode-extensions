import { mkdirSync, writeFileSync } from "node:fs";
import { defineConfig } from "@vscode/test-cli";

const userDataDir = "/tmp/rhellative-lines-test";
mkdirSync(`${userDataDir}/User`, { recursive: true });
writeFileSync(
	`${userDataDir}/User/settings.json`,
	JSON.stringify({ "chat.disableAIFeatures": true }),
);

export default defineConfig({
	files: "out/test/**/*.test.js",
	launchArgs: ["--user-data-dir", userDataDir],
});
