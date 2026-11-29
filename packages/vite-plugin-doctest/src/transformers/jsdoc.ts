import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { RemoteJsdocTag, RemoteJsdocTagName } from "@ox-jsdoc/decoder";
import type { BatchItem, BatchParseResult } from "ox-jsdoc";

type BatchParser = (
	items: BatchItem[],
) => BatchParseResult & { free?: () => void };

let parser: Promise<BatchParser> | undefined;

async function loadParser(): Promise<BatchParser> {
	try {
		return (await import("ox-jsdoc")).parseBatch;
	} catch (nativeError) {
		try {
			const wasm = await import("@ox-jsdoc/wasm");
			const require = createRequire(import.meta.url);
			const entry = pathToFileURL(require.resolve("@ox-jsdoc/wasm"));
			// The default initializer fetches a file: URL, which Node.js cannot load.
			const bytes = await readFile(
				new URL("../pkg/ox_jsdoc_wasm_bg.wasm", entry),
			);
			await wasm.initWasm(bytes);
			return wasm.parseBatch;
		} catch (wasmError) {
			throw new Error(
				"Unable to load the ox-jsdoc native or WASM parser. " +
					"On platforms without native bindings, install the optional peer dependency: " +
					"npm install --save-dev @ox-jsdoc/wasm@0.0.19",
				{ cause: new AggregateError([nativeError, wasmError]) },
			);
		}
	}
}

export async function extractExamples(
	items: (BatchItem & { start: number })[],
) {
	parser ??= loadParser();
	const parseBatch = await parser;
	const jsDocs = parseBatch(items);
	try {
		return jsDocs.asts.flatMap((jsDoc, index) =>
			(jsDoc?.tags ?? []).flatMap((tag) => {
				if (!(tag instanceof RemoteJsdocTag)) return [];
				const name = tag.tag;
				if (!(name instanceof RemoteJsdocTagName) || name.value !== "example") {
					return [];
				}
				// descriptionText() treats the opening code fence as a tag name value.
				// rawBody retains the complete example, including code indentation.
				const body = tag.rawBody;
				if (body == null) return [];
				const bodyStart = tag.body?.range[0];
				// The decoder's ranges are UTF-8 byte offsets relative to the comment.
				const prefix =
					bodyStart === undefined
						? null
						: tag.sourceFile.sliceSourceText(tag.rootIndex, 0, bodyStart);
				return [
					{
						body,
						start: prefix === null ? null : items[index].start + prefix.length,
					},
				];
			}),
		);
	} finally {
		jsDocs.free?.();
	}
}
