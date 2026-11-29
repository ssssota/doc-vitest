import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import * as fs from "node:fs/promises";
import * as process from "node:process";
import { fileURLToPath } from "node:url";

const resultsFile = new URL("./test-results.json", import.meta.url);

await run();

async function run() {
	await fs.rm(resultsFile, { force: true });
	await runVitest();
	const results = await loadTestResults();

	assert.equal(results.success, true, "Vitest reported an unsuccessful run");
	assert.equal(results.numTotalTests, 9, "Incorrect number of total tests");
	assert.equal(results.numPassedTests, 9, "Incorrect number of passed tests");
	assert.equal(results.numFailedTests, 0, "Incorrect number of failed tests");
}

function runVitest() {
	const cli = fileURLToPath(
		new URL("./vitest.mjs", import.meta.resolve("vitest/package.json")),
	);
	return new Promise((resolve, reject) => {
		const p = spawn(process.execPath, [cli, "run"], {
			stdio: "inherit",
			cwd: import.meta.dirname,
		});
		p.once("close", (code, signal) => {
			if (code === 0) resolve();
			else {
				reject(
					new Error(
						signal
							? `Vitest terminated by signal ${signal}`
							: `Vitest exited with code ${code}`,
					),
				);
			}
		});
		p.once("error", reject);
	});
}

async function loadTestResults() {
	const text = await fs.readFile(resultsFile, "utf8");
	/** @type {import("vitest/reporters").JsonTestResults} */
	const json = JSON.parse(text);
	return json;
}
