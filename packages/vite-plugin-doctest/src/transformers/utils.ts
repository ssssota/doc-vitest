export const vitestExports = [
	// "afterAll", // lifecycle hooks are not supported
	// "afterEach", // lifecycle hooks are not supported
	"assert",
	// "assertType", // typechecks are not supported
	// "beforeAll", // lifecycle hooks are not supported
	// "beforeEach", // lifecycle hooks are not supported
	// "bench", // benchmarking is not supported
	"chai",
	"createExpect",
	// "describe", // suite is not supported
	"expect",
	// "expectTypeOf", // typechecks are not supported
	"getRunningMode",
	// "isFirstRun", // run-once feature is not supported
	"isWatchMode",
	// "it", // test is not supported
	// "onTestFailed", // lifecycle hooks are not supported
	// "runOnce", // run-once feature is not supported
	"should",
	// "suite", // suite is not supported
	// "test", // test is not supported
	"vi",
	"vitest",
];

type TestCode = {
	name?: string;
	code: string;
	lineOffset: number;
};

export function extractCode(md: string): TestCode[] {
	return Array.from(md.matchAll(/```(.+?)\n(.+?)\n```/gs)).flatMap((match) => {
		const [, lang, code] = match;
		if (!lang.includes("@import.meta.vitest")) return [];
		const name = lang.split(":", 2)[1]?.trim();
		const start = match.index + 3 + lang.length + 1;
		const lineOffset = md.slice(0, start).split("\n").length - 1;
		return { name, code, lineOffset };
	});
}
