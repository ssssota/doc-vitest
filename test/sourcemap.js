import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { stripVTControlCharacters } from "node:util";

const fixtures = {
	"multiline.md": [
		"# Repro",
		"",
		"```ts @import.meta.vitest",
		'const course: string = "Gliese";',
		"expect(course.length).toBe(7);",
		"```",
		"",
		"```js @import.meta.vitest",
		"const a = 1;",
		"const b = 2;",
		"",
		"expect(a + b).toBe(4);",
		"```",
	].join("\n"),
	"compiled.md": [
		"# Changing line counts",
		"",
		"```ts @import.meta.vitest",
		"type Value = number;",
		"enum Kind { First, Second }",
		"const value: Value = Kind.First;",
		"expect(value).toBe(Kind.Second);",
		"```",
	].join("\n"),
	"indented.md": [
		"# Indented CRLF",
		"",
		"  ~~~ts @import.meta.vitest",
		'  const text: string = "こんにちは😀";',
		"  expect(text.length).toBe(0);",
		"  ~~~",
	].join("\r\n"),
	"eof.md": [
		"# Empty fence followed by an unclosed fence",
		"",
		"```js @import.meta.vitest",
		"```",
		"",
		"~~~ts @import.meta.vitest",
		"const value: number = 1;",
		"expect(value).toBe(2);",
	].join("\n"),
	"bare-cr.md": [
		"# CR line endings",
		"",
		"```js @import.meta.vitest",
		"const value = 1;",
		"expect(value).toBe(2);",
		"```",
	].join("\r"),
	"jsdoc.ts": [
		"export class Calculator {",
		"  /**",
		"   * @example 足し算 😀",
		"   * ```ts @import.meta.vitest",
		"   * const total: number = new Calculator().add(1, 2);",
		"   * expect(total).toBe(4);",
		"   * ```",
		"   */",
		"  add(a: number, b: number) { return a + b; }",
		"}",
	].join("\r\n"),
};

const directory = await mkdtemp(join(tmpdir(), "doctest-sourcemap-"));
try {
	for (const [filename, source] of Object.entries(fixtures)) {
		await writeFile(join(directory, filename), source);
	}
	const config = join(directory, "vitest.config.mjs");
	await writeFile(
		config,
		`import { doctest } from ${JSON.stringify(import.meta.resolve("vite-plugin-doctest"))};
export default {
  plugins: [doctest({ markdown: { preamble: 'import path from "node:path";\\n\\n' } })],
  test: { include: [], includeSource: ['*.md', '*.ts'], maxWorkers: 1 },
};`,
	);
	const cli = fileURLToPath(
		new URL("./vitest.mjs", import.meta.resolve("vitest/package.json")),
	);
	const result = spawnSync(process.execPath, [cli, "run", "--config", config], {
		cwd: directory,
		encoding: "utf8",
		timeout: 30_000,
		env: { ...process.env, NO_COLOR: "1" },
	});
	const output = stripVTControlCharacters(`${result.stdout}\n${result.stderr}`);
	assert.ifError(result.error);
	assert.equal(result.status, 1, output);
	assert.match(output, /Tests\s+7 failed \| 1 passed \(8\)/);
	for (const [filename, source] of Object.entries(fixtures)) {
		for (const [index, line] of source.split(/\r\n?|\n/).entries()) {
			if (!/^\s*(?:\* )?expect\(/.test(line)) continue;
			assert.ok(
				output.includes(`${filename}:${index + 1}:`),
				`Expected the failing assertion at ${filename}:${index + 1}\n${output}`,
			);
		}
	}
	console.log("Doctest failure locations verified (7 assertions in 6 files)");
} finally {
	await rm(directory, { recursive: true, force: true });
}
