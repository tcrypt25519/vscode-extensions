import * as vscode from "vscode";
import { zshLineNumbers } from "./scopes";

const types = new Map<number, vscode.TextEditorDecorationType>();
const activeTypes = new Map<number, vscode.TextEditorDecorationType>();

const languageIds = new Set(["shellscript", "zsh"]);

const lineNumberColors = new Map([
	[vscode.ColorThemeKind.Light, "#237893"],
	[vscode.ColorThemeKind.Dark, "#858585"],
	[vscode.ColorThemeKind.HighContrast, "#ffffff"],
	[vscode.ColorThemeKind.HighContrastLight, "#0f4a85"],
]);

const activeLineNumberColors = new Map([
	[vscode.ColorThemeKind.Light, "#0b216f"],
	[vscode.ColorThemeKind.Dark, "#c6c6c6"],
	[vscode.ColorThemeKind.HighContrast, "#f38518"],
	[vscode.ColorThemeKind.HighContrastLight, "#0f4a85"],
]);

function rebuildTypes() {
	types.forEach((t) => {
		t.dispose();
	});
	types.clear();
	activeTypes.forEach((t) => {
		t.dispose();
	});
	activeTypes.clear();
	vscode.window.visibleTextEditors.forEach(update);
}

function decoration(
	n: number,
	colors: Map<vscode.ColorThemeKind, string>,
	fallback: string,
) {
	const cfg = vscode.workspace.getConfiguration("editor");
	const size = cfg.get<number>("fontSize", 12);
	const family = cfg
		.get<string>("fontFamily", "monospace")
		.replace(/["&<>]/g, "");
	const scale = 100 / (cfg.get<number>("lineHeight", 0) || size * 1.5);
	const width = Math.ceil(String(n).length * 0.6 * size * scale);
	const color = colors.get(vscode.window.activeColorTheme.kind) ?? fallback;
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 100"><text x="${width}" y="50" font-size="${size * scale}" font-family="${family}" fill="${color}" text-anchor="end" dominant-baseline="central">${n}</text></svg>`;
	return vscode.window.createTextEditorDecorationType({
		gutterIconPath: vscode.Uri.parse(
			`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`,
		),
		gutterIconSize: "contain",
	});
}

function update(editor: vscode.TextEditor) {
	const ranges: vscode.Range[][] = [];
	const activeRanges: vscode.Range[][] = [];
	const activeLine = editor.selection.active.line;
	if (languageIds.has(editor.document.languageId.toLowerCase())) {
		zshLineNumbers(editor.document.getText().split(/\r?\n/)).forEach((n, i) => {
			if (n !== i + 1) {
				const target = i === activeLine ? activeRanges : ranges;
				target[n] ??= [];
				target[n].push(new vscode.Range(i, 0, i, 0));
			}
		});
	}
	ranges.forEach((_, n) => {
		types.has(n) || types.set(n, decoration(n, lineNumberColors, "#858585"));
	});
	activeRanges.forEach((_, n) => {
		activeTypes.has(n) ||
			activeTypes.set(n, decoration(n, activeLineNumberColors, "#c6c6c6"));
	});
	types.forEach((t, n) => {
		editor.setDecorations(t, ranges[n] ?? []);
	});
	activeTypes.forEach((t, n) => {
		editor.setDecorations(t, activeRanges[n] ?? []);
	});
}

export function activate(context: vscode.ExtensionContext) {
	context.subscriptions.push(
		vscode.window.onDidChangeVisibleTextEditors((editors) =>
			editors.forEach(update),
		),
		vscode.workspace.onDidChangeTextDocument((e) =>
			vscode.window.visibleTextEditors
				.filter((x) => x.document === e.document)
				.forEach(update),
		),
		vscode.window.onDidChangeTextEditorSelection((e) => update(e.textEditor)),
		vscode.window.onDidChangeActiveColorTheme(() => rebuildTypes()),
		vscode.workspace.onDidChangeConfiguration(
			(e) => e.affectsConfiguration("editor") && rebuildTypes(),
		),
		{
			dispose: () => {
				types.forEach((t) => {
					t.dispose();
				});
				activeTypes.forEach((t) => {
					t.dispose();
				});
			},
		},
	);
	vscode.window.visibleTextEditors.forEach(update);
}
