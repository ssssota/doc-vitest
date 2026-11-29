import { decode } from "@jridgewell/sourcemap-codec";
import { expect, it } from "vitest";
import { transform } from "./markdown";

it("should generate testcode", async () => {
	const { code } = await transform(
		`~~~ts @import.meta.vitest
expect(1 + 1).toBe(2);
~~~
`,
		"add.ts",
		{ preamble: "" },
	);

	expect(code).toMatchInlineSnapshot(`
    "if (import.meta.vitest) {
    const {assert,chai,createExpect,expect,getRunningMode,isWatchMode,should,vi,vitest} = import.meta.vitest;
    import.meta.vitest.test("add.ts#0", async () => {
    expect(1 + 1).toBe(2);
    });

    }"
  `);
});

it("should generate testcode when file ends with closing code fence", async () => {
	const { code } = await transform(
		`~~~ts @import.meta.vitest
expect(1 + 1).toBe(2);
~~~`,
		"add.ts",
		{ preamble: "" },
	);

	expect(code).toMatchInlineSnapshot(`
    "if (import.meta.vitest) {
    const {assert,chai,createExpect,expect,getRunningMode,isWatchMode,should,vi,vitest} = import.meta.vitest;
    import.meta.vitest.test("add.ts#0", async () => {
    expect(1 + 1).toBe(2);
    });
    }"
  `);
});

it("should not include @import.meta.vitest in filename", async () => {
	const { code } = await transform(
		`~~~ts:add.ts@import.meta.vitest
expect(1 + 1).toBe(2);
~~~`,
		"add.ts",
		{ preamble: "" },
	);

	expect(code).toMatchInlineSnapshot(`
    "if (import.meta.vitest) {
    const {assert,chai,createExpect,expect,getRunningMode,isWatchMode,should,vi,vitest} = import.meta.vitest;
    import.meta.vitest.test("add.ts", async () => {
    expect(1 + 1).toBe(2);
    });
    }"
  `);
});

it("should generate testcode with text on final line", async () => {
	const { code } = await transform(
		`~~~ts @import.meta.vitest
expect(1 + 1).toBe(2);
~~~
Extra text`,
		"add.ts",
		{ preamble: "" },
	);

	expect(code).toMatchInlineSnapshot(`
    "if (import.meta.vitest) {
    const {assert,chai,createExpect,expect,getRunningMode,isWatchMode,should,vi,vitest} = import.meta.vitest;
    import.meta.vitest.test("add.ts#0", async () => {
    expect(1 + 1).toBe(2);
    });
    //Extra text
    }"
  `);
});

it.each([
	["js", "const course = 'Gliese';"],
	["ts", "type Course = string;\nconst course: Course = 'Gliese';"],
	["tsx", "const element = <div />;\nconst course: string = 'Gliese';"],
])(
	"should map a multiline %s doctest to its original assertion",
	async (lang, setup) => {
		const source = [
			"# Repro",
			"",
			`\`\`\`${lang} @import.meta.vitest`,
			setup,
			"",
			"expect(course.length).toBe(7);",
			"```",
		].join("\n");
		const result = await transform(source, "README.md");
		expectMappedPosition(result, source, "expect(course.length)");
		expect(result.map.sourcesContent).toEqual([source]);
	},
);

it("should map multiple blocks after compilation changes their line counts", async () => {
	const source = [
		"# Deep",
		"",
		"```ts @import.meta.vitest",
		"enum Kind { First, Second }",
		"const a: Kind = Kind.First;",
		"expect(a).toBe(Kind.Second);",
		"```",
		"",
		"An untested block:",
		"```js",
		"expect(false).toBe(true);",
		"```",
		"",
		"```js @import.meta.vitest",
		"const b = 2;",
		"",
		"expect(b).toBe(3);",
		"```",
		"Trailing text",
	].join("\n");
	const result = await transform(source, "deep.md", {
		preamble: 'import path from "node:path";\n\n',
	});
	expectMappedPosition(result, source, "expect(a)");
	expectMappedPosition(result, source, "expect(b)");
});

it.each(["\n", "\r\n", "\r"])(
	"should map indented fences with %j line endings",
	async (newline) => {
		const source = [
			"# Indented",
			"",
			"  ~~~ts @import.meta.vitest",
			"  const course: string = 'こんにちは😀';",
			"  expect(course.length).toBe(0);",
			"  expect(course).toBe('');",
			"  ~~~",
		].join(newline);
		const result = await transform(source, "indented.md");
		expectMappedPosition(result, source, "expect(course.length)");
		expectMappedPosition(result, source, "expect(course)");
		expect(result.map.sourcesContent).toEqual([source]);
	},
);

it.each(["", "\n"])(
	"should compile a fence closed by EOF with %j after the body",
	async (ending) => {
		const source = [
			"```ts @import.meta.vitest",
			"```",
			"",
			"~~~ts @import.meta.vitest",
			"const value: number = 1;",
			`expect(value).toBe(1);${ending}`,
		].join("\n");
		const result = await transform(source, "fences.md");
		expect(result.code).toContain(
			'import.meta.vitest.test("fences.md#0", async () => {\n});',
		);
		expect(
			() =>
				new Function(result.code.replaceAll("import.meta.vitest", "vitest")),
		).not.toThrow();
		expectMappedPosition(result, source, "expect(value)");
	},
);

function expectMappedPosition(
	result: Awaited<ReturnType<typeof transform>>,
	source: string,
	assertion: string,
) {
	const generatedIndex = result.code.indexOf(assertion);
	expect(generatedIndex).toBeGreaterThanOrEqual(0);
	const generatedLines = result.code.slice(0, generatedIndex).split("\n");
	const generatedColumn = generatedLines[generatedLines.length - 1].length;
	const segments = decode(result.map.mappings)[generatedLines.length - 1];
	const segment = segments.findLast(([column]) => column <= generatedColumn);
	const originalLines = source
		.slice(0, source.indexOf(assertion))
		.split(/\r\n?|\n/);
	expect(segment?.slice(1, 4)).toEqual([
		0,
		originalLines.length - 1,
		originalLines[originalLines.length - 1].length,
	]);
}
