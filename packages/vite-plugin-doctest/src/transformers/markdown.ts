import { decode } from "@jridgewell/sourcemap-codec";
import MagicString, { SourceMap } from "magic-string";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { transformWithOxc } from "vite";
import { vitestExports } from "./utils";

type OxcTransformOptions = NonNullable<Parameters<typeof transformWithOxc>[2]>;
export type MarkdownTransformOptions = {
	preamble?: string;
};

export const transform = async (
	source: string,
	id: string,
	options: MarkdownTransformOptions = {},
) => {
	const { preamble = "" } = options;
	// MagicString counts LF as a line break. Normalize bare CR without changing offsets.
	const code = source.replace(/\r(?!\n)/g, "\n");
	const ast = unified().use(remarkParse).parse(code);
	const s = new MagicString(code);
	const sourceLines = code.split(/\r?\n/);

	let testCount = 0;
	const tests = await Promise.all(
		ast.children
			.filter((node) => node.type === "code")
			.filter(
				(node) =>
					node.meta?.includes("@import.meta.vitest") ||
					node.lang?.includes("@import.meta.vitest"),
			)
			.map(async (node) => {
				const [lang, namePart] = (node.lang || "ts").split(":", 2);
				const name = namePart?.split("@", 1)[0];
				const testNumber = testCount++;
				const transformResult = await transformWithOxc(
					node.value,
					`${id}?${testNumber}`,
					{ lang: getLoaderFromLang(lang), sourcemap: true },
				);
				const mappings = decode(transformResult.map?.mappings ?? "");
				const bodyLines = node.value.split(/\r?\n/);
				for (const segments of mappings) {
					for (const segment of segments) {
						if (segment.length === 1) continue;
						const bodyLine = segment[2];
						segment[1] = 0;
						segment[2] += node.position?.start.line ?? 0;
						// Remark removes the opening fence's indentation from each body line.
						segment[3] +=
							(sourceLines[segment[2]]?.length ?? 0) -
							(bodyLines[bodyLine]?.length ?? 0);
					}
				}
				return {
					name: name || `${id}#${testNumber}`,
					code: transformResult.code,
					position: node.position,
					mappings,
					names: transformResult.map?.names ?? [],
				};
			}),
	);

	let lineCursor = 1;
	for (const test of tests) {
		const line = test.position?.start?.line ?? lineCursor;
		for (let l = lineCursor; l < line; l++) {
			// comment out lines before test block
			s.appendLeft(getIndexOfLine(code, l), "//");
		}
		// '```js' -> 'import.meta.vitest.test(...'
		const rangeOfCodeBlockStartPos = getRangeOfLine(code, line);
		s.update(
			...rangeOfCodeBlockStartPos,
			`import.meta.vitest.test(${JSON.stringify(test.name)}, async () => {`,
		);
		const bodyStart = rangeOfCodeBlockStartPos[1] + 1;
		const endLine = test.position?.end.line ?? line;
		const openingFence = sourceLines[line - 1]
			.trimStart()
			.match(/^(`{3,}|~{3,})/)?.[1];
		const closingFence = sourceLines[endLine - 1].match(
			/^ {0,3}(`{3,}|~{3,})[ \t]*$/,
		)?.[1];
		if (
			endLine === line ||
			!openingFence ||
			!closingFence?.startsWith(openingFence)
		) {
			// A top-level fence without a closing delimiter consumes the rest of the file.
			if (bodyStart < code.length) s.update(bodyStart, code.length, test.code);
			s.append("\n});");
			lineCursor = sourceLines.length + 1;
			break;
		}
		// '```' -> '});'
		const rangeOfCodeBlockEndPos = getRangeOfLine(code, endLine);
		s.update(...rangeOfCodeBlockEndPos, "});");
		lineCursor = endLine + 1;
		// source code -> transpiled code
		if (bodyStart < rangeOfCodeBlockEndPos[0]) {
			s.update(bodyStart, rangeOfCodeBlockEndPos[0], test.code);
		}
	}
	for (let l = lineCursor; l <= detectLine(code, code.length - 1); l++) {
		// comment out lines after test block
		s.appendLeft(getIndexOfLine(code, l), "//");
	}

	const prefix = `${preamble}\
if (import.meta.vitest) {
const {${vitestExports.join(",")}} = import.meta.vitest;\n`;
	s.prepend(prefix);
	s.append("\n}");
	const map = s.generateDecodedMap({
		hires: true,
		source: id,
	});
	map.sourcesContent = [source];
	let lineOffset = countNewlines(prefix);
	for (const test of tests) {
		const startLine = test.position?.start.line ?? 0;
		const endLine = test.position?.end.line ?? startLine;
		const generatedLines = countNewlines(test.code);
		const nameOffset = map.names.length;
		map.names.push(...test.names);
		// Replace the coarse mappings of s.update() with the compiler's mappings.
		for (let line = 0; line < generatedLines; line++) {
			const segments = test.mappings[line] ?? [];
			for (const segment of segments) {
				if (segment.length === 5) segment[4] += nameOffset;
			}
			map.mappings[startLine + lineOffset + line] = segments;
		}
		lineOffset += generatedLines - (endLine - startLine - 1);
	}
	return {
		code: s.toString(),
		map: new SourceMap(map),
	};
};

function countNewlines(code: string): number {
	return code.split("\n").length - 1;
}

function getLoaderFromLang(lang: string): OxcTransformOptions["lang"] {
	switch (lang.toLowerCase()) {
		case "ts":
		case "typescript":
			return "ts";
		case "tsx":
			return "tsx";
		case "js":
		case "javascript":
			return "js";
		case "jsx":
			return "jsx";
		default:
			return "ts";
	}
}

function detectLine(code: string, index: number): number {
	let line = 1;
	for (let i = 0; i < index; i++) {
		if (code[i] === "\n") line++;
	}
	return line;
}

function getIndexOfLine(code: string, line: number): number {
	let index = 0;
	for (let i = 1; i < line; i++) {
		index = code.indexOf("\n", index) + 1;
	}
	return index;
}

function getRangeOfLine(code: string, line: number): [number, number] {
	const start = getIndexOfLine(code, line);
	const nextLineBreak = code.indexOf("\n", start);
	const end = nextLineBreak < 0 ? code.length : nextLineBreak;
	return [start, end];
}
