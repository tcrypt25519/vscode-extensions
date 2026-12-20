import * as assert from "node:assert";
import { zshLineNumbers } from "../scopes";

const nums = (src: string) => zshLineNumbers(src.split("\n"));

suite("zshLineNumbers", () => {
	test("matches zsh LINENO for named, nested, keyword, one-line and anonymous functions", () => {
		const src = [
			'echo "top $LINENO"',
			"foo() {",
			'  echo "foo body1 $LINENO"',
			'  echo "foo body2 $LINENO"',
			"  bar() {",
			'    echo "bar body1 $LINENO"',
			"  }",
			"  bar",
			'  echo "foo after bar $LINENO"',
			"}",
			"function baz {",
			'  echo "baz body1 $LINENO"',
			"}",
			'one() { echo "one-liner $LINENO" }',
			"() {",
			'  echo "anon body1 $LINENO"',
			"}",
			"foo",
			"baz",
			"one",
			'echo "top again $LINENO"',
		].join("\n");
		assert.deepStrictEqual(
			nums(src),
			[1, 2, 1, 2, 3, 1, 2, 6, 7, 8, 11, 1, 2, 14, 15, 1, 2, 18, 19, 20, 21],
		);
	});

	test("counts from the name line when the brace is on the next line", () => {
		assert.deepStrictEqual(
			nums(
				"x=1\nfoo()\n{\n  nope1\n  echo \\\n    $LINENO\n  nope2\n}\nfoo\nnope3",
			),
			[1, 2, 1, 2, 3, 4, 5, 6, 9, 10],
		);
		assert.deepStrictEqual(nums("function foo\n\n{\n  a\n}"), [1, 2, 2, 3, 4]);
	});

	test("accepts function keyword with parens and spacing variants", () => {
		assert.deepStrictEqual(nums("x\nfunction foo() {\n  a\n}"), [1, 2, 1, 2]);
		assert.deepStrictEqual(nums("x\nfoo ()   {\n  a\n}"), [1, 2, 1, 2]);
		assert.deepStrictEqual(nums("x\n  foo-bar.baz() {\n  a\n}"), [1, 2, 1, 2]);
	});

	test("non function braces keep the enclosing numbering", () => {
		assert.deepStrictEqual(nums("a\n{\n  b\n} >&2\nc"), [1, 2, 3, 4, 5]);
		assert.deepStrictEqual(
			// biome-ignore lint/suspicious/noTemplateCurlyInString: zsh source
			nums("f() {\n  {\n    a\n  }\n  echo ${x} {a,b} ${#arr}\n  b\n}"),
			[1, 1, 2, 3, 4, 5, 6],
		);
	});

	test("ignores braces in strings, comments and escapes", () => {
		const src =
			'f() {\n  echo "}" \'}\' \\} # }\n  echo "a\\"}"\n  # }\n  b\n}\nc';
		assert.deepStrictEqual(nums(src), [1, 1, 2, 3, 4, 5, 7]);
	});

	test("does not treat things that only look like headers as functions", () => {
		assert.deepStrictEqual(
			nums("arr=()\nmyfunction x {\n  a\n}\nb"),
			[1, 2, 3, 4, 5],
		);
		// biome-ignore lint/suspicious/noTemplateCurlyInString: zsh source
		assert.deepStrictEqual(nums("echo ${#x}\n# f() {\na"), [1, 2, 3]);
	});

	test("handles empty and malformed input", () => {
		assert.deepStrictEqual(zshLineNumbers([]), []);
		assert.deepStrictEqual(nums(""), [1]);
		assert.deepStrictEqual(nums("}\n}\na"), [1, 2, 3]);
		assert.deepStrictEqual(nums("a\nf() {\n  b\n  c"), [1, 2, 1, 2]);
	});
});
