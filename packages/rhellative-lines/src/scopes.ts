const STRIP = /\\.|'[^']*'|"(?:\\.|[^"\\])*"|(?:^|\s)#.*/g;
const HEAD = /(\(\)|\bfunction\s+[^\s(){}]+)\s*$/;

export function zshLineNumbers(lines: string[]): number[] {
	const stack: (number | undefined)[] = [];
	let pending = "",
		last = 0;
	return lines.map((line, i) => {
		let fn = stack.at(-1);
		for (const c of `${line.replace(STRIP, " ")}\n`) {
			if (c === "{") {
				const head = HEAD.test(pending);
				stack.push(head ? last : stack.at(-1));
				if (head && last < i) {
					fn = last;
				}
				pending = "";
			} else if (c === "}") {
				stack.pop();
				pending = "";
			} else {
				pending += c;
				if (c > " ") {
					last = i;
				}
			}
		}
		return fn === undefined ? i + 1 : i - fn;
	});
}
