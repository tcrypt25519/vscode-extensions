import * as assert from "node:assert";
import * as vscode from "vscode";

const ext = vscode.extensions.all.find(
	(e) => e.packageJSON.name === "rhellative-lines",
);

async function open(language: string) {
	const doc = await vscode.workspace.openTextDocument({
		language,
		content: "foo() {\n  echo hi\n}\n",
	});
	await vscode.window.showTextDocument(doc);
	for (let i = 0; i < 50 && !ext?.isActive; i++) {
		await new Promise((r) => setTimeout(r, 20));
	}
}

suite("activation", () => {
	test("stays inactive for other languages", async () => {
		await open("plaintext");
		assert.strictEqual(ext?.isActive, false);
	});

	test("activates on shell scripts", async () => {
		await open("shellscript");
		assert.strictEqual(ext?.isActive, true);
		await ext?.activate();
	});
});
