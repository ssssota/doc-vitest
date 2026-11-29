import MagicString, { SourceMap } from "magic-string";
import { parseSync } from "oxc-parser";
import { extractExamples } from "./jsdoc";
import { extractCode, vitestExports } from "./utils";
export async function transform(code: string, id: string) {
	const comments = parseSync(id, code).comments.flatMap((comment) => {
		if (comment.type !== "Block" || !comment.value.startsWith("*")) return [];
		return [
			{
				sourceText: code.slice(comment.start, comment.end),
				start: comment.start,
			},
		];
	});
	if (comments.length === 0) return code;

	const tests = (await extractExamples(comments)).flatMap(({ body, start }) =>
		extractCode(body).map((test) => ({ ...test, start })),
	);
	if (tests.length === 0) return code;

	const sourceLines = code.split("\n");
	const generated = [
		"",
		"if (import.meta.vitest) {",
		`const {${vitestExports.join(",")}} = import.meta.vitest;`,
	];
	const mappings: ReturnType<MagicString["generateDecodedMap"]>["mappings"] =
		[];
	let exampleLine = 0;
	let sourceLineStart = 0;
	for (const [i, test] of tests.entries()) {
		const testName = JSON.stringify(test.name || `${id}#${i}`);
		generated.push(`import.meta.vitest.test(${testName}, async () => {`);
		if (test.start !== null) {
			// Comments and their examples are visited in source order.
			while (sourceLineStart + sourceLines[exampleLine].length < test.start) {
				sourceLineStart += sourceLines[exampleLine].length + 1;
				exampleLine++;
			}
		}
		for (const [index, line] of test.code.split("\n").entries()) {
			if (test.start !== null && line.length > 0) {
				const originalLine = exampleLine + test.lineOffset + index;
				const original = sourceLines[originalLine]?.trimEnd();
				// The parser removes JSDoc prefixes and trims trailing whitespace.
				if (original?.endsWith(line)) {
					const column = original.length - line.length;
					mappings[generated.length] = Array.from(
						{ length: line.length },
						(_, offset) => [offset, 0, originalLine, column + offset],
					);
				}
			}
			generated.push(line);
		}
		generated.push("});");
	}
	generated.push("}");
	const s = new MagicString(code);
	s.append(generated.join("\n"));
	const map = s.generateDecodedMap({
		hires: true,
		source: id,
		includeContent: true,
	});
	mappings.forEach((segments, line) => {
		map.mappings[sourceLines.length - 1 + line] = segments;
	});

	return {
		code: s.toString(),
		map: new SourceMap(map),
	};
}
