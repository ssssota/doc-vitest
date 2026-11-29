import { doctest } from "vite-plugin-doctest";
import { defineConfig } from "vitest/config";

export default defineConfig(({ mode }) => {
	const isInspect = mode === "inspect";
	return {
		// Node doctests run in SSR; the client environment has no test modules.
		devtools: isInspect ? { environments: ["ssr"] } : false,
		plugins: [
			doctest({ markdown: { preamble: 'import { sub } from "./sub";\n' } }),
		],
		test: {
			// DevTools records transform hooks, which a warm filesystem cache skips.
			fsModuleCache: isInspect ? false : undefined,
			includeSource: ["./src/**/*.[jt]s", "./src/**/*.md"],
			reporters: isInspect ? ["default"] : ["json"],
			outputFile: { json: "test-results.json" },
		},
	};
});
