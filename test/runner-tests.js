import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const passingReport = {
	success: true,
	numTotalTests: 9,
	numPassedTests: 9,
	numFailedTests: 0,
};

const writeReport = (report) =>
	`writeFileSync("test-results.json", ${JSON.stringify(JSON.stringify(report))});`;

async function runFixture(t, cli, { staleReport = false } = {}) {
	// Spaces also exercise CLI path handling without relying on a shell.
	const directory = await mkdtemp(join(tmpdir(), "doctest runner "));
	t.after(() => rm(directory, { recursive: true, force: true }));
	const runner = join(directory, "test.mjs");
	await copyFile(new URL("./test.js", import.meta.url), runner);
	const vitest = join(directory, "node_modules", "vitest");
	await mkdir(vitest, { recursive: true });
	await writeFile(
		join(vitest, "package.json"),
		JSON.stringify({
			name: "vitest",
			type: "module",
			exports: { "./package.json": "./package.json" },
		}),
	);
	await writeFile(
		join(vitest, "vitest.mjs"),
		[
			'import assert from "node:assert/strict";',
			'import { existsSync, writeFileSync } from "node:fs";',
			'assert.deepEqual(process.argv.slice(2), ["run"]);',
			'assert.equal(existsSync("test-results.json"), false);',
			cli,
		].join("\n"),
	);
	if (staleReport) {
		await writeFile(
			join(directory, "test-results.json"),
			JSON.stringify(passingReport),
		);
	}
	const result = spawnSync(process.execPath, [runner], {
		cwd: tmpdir(),
		encoding: "utf8",
		timeout: 10_000,
	});
	assert.ifError(result.error);
	assert.equal(result.signal, null);
	return result;
}

test("accepts a fresh passing report from the local Vitest CLI", async (t) => {
	const result = await runFixture(t, writeReport(passingReport), {
		staleReport: true,
	});
	assert.equal(result.status, 0, result.stderr);
});

test("rejects a nonzero exit even when the report passes", async (t) => {
	const result = await runFixture(
		t,
		`${writeReport(passingReport)}\nprocess.exitCode = 1;`,
	);
	assert.equal(result.status, 1, result.stderr);
	assert.match(result.stderr, /Vitest exited with code 1/);
});

test("rejects a startup failure with a stale passing report", async (t) => {
	const result = await runFixture(t, 'throw new Error("Startup failed");', {
		staleReport: true,
	});
	assert.equal(result.status, 1, result.stderr);
	assert.match(result.stderr, /Startup failed/);
	assert.match(result.stderr, /Vitest exited with code 1/);
});

test("requires a new report even when the CLI exits successfully", async (t) => {
	const result = await runFixture(t, "", { staleReport: true });
	assert.equal(result.status, 1, result.stderr);
	assert.match(result.stderr, /ENOENT/);
});

test("rejects a report marked unsuccessful even when test counts pass", async (t) => {
	const result = await runFixture(
		t,
		writeReport({ ...passingReport, success: false }),
	);
	assert.equal(result.status, 1, result.stderr);
	assert.match(result.stderr, /Vitest reported an unsuccessful run/);
});

test("rejects an incomplete set of discovered doctests", async (t) => {
	const result = await runFixture(
		t,
		writeReport({ ...passingReport, numTotalTests: 8, numPassedTests: 8 }),
	);
	assert.equal(result.status, 1, result.stderr);
	assert.match(result.stderr, /Incorrect number of total tests/);
});
