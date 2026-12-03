import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { demoteHeadings, getSourceGroup } from "../src/build.js";
import { parseRuleFile } from "../src/parser.js";

const rulesDir = join("skills", "demo", "rules");

test("classifies rules under react/ as react", () => {
	const filePath = join(rulesDir, "react", "core", "rule.md");
	assert.equal(getSourceGroup(filePath, rulesDir), "react");
});

test("classifies rules under shared/ as shared", () => {
	const filePath = join(rulesDir, "shared", "core", "rule.md");
	assert.equal(getSourceGroup(filePath, rulesDir), "shared");
});

test("classifies rules under non-react/ as non-react", () => {
	const filePath = join(rulesDir, "non-react", "core", "rule.md");
	assert.equal(getSourceGroup(filePath, rulesDir), "non-react");
});

test("classifies flat-layout rules (no source group dir) as shared", () => {
	const filePath = join(rulesDir, "core", "rule.md");
	assert.equal(getSourceGroup(filePath, rulesDir), "shared");
});

test("classifies unrecognized top-level dirs as shared", () => {
	const filePath = join(rulesDir, "misc", "rule.md");
	assert.equal(getSourceGroup(filePath, rulesDir), "shared");
});

test("demoteHeadings demotes headings outside code fences", () => {
	const input = "## Title\n\n### Sub\n\n#### Deep\n";
	const output = demoteHeadings(input);
	assert.match(output, /^#### Title$/m);
	assert.match(output, /^#### Sub$/m);
	assert.match(output, /^##### Deep$/m);
});

test("demoteHeadings leaves fenced code untouched", () => {
	const input = "```md\n## not a heading\n```\n\n## Real\n";
	const output = demoteHeadings(input);
	assert.match(output, /```md\n## not a heading\n```/);
	assert.match(output, /#### Real/);
});

test("demoteHeadings handles CRLF line endings", () => {
	const input = "## Title\r\n\r\n### Sub\r\n";
	const output = demoteHeadings(input);
	assert.match(output, /#### Title/);
	assert.match(output, /#### Sub/);
	assert.ok(!output.includes("\r"));
});

test("parseRuleFile normalizes CRLF line endings in rule body", () => {
	const dir = mkdtempSync(join(tmpdir(), "skills-build-"));
	const categoryDir = join(dir, "core");
	mkdirSync(categoryDir);
	const file = join(categoryDir, "rule.md");
	writeFileSync(
		file,
		"---\r\ntitle: Demo Rule\r\nimpact: HIGH\r\n---\r\n\r\n## Demo Rule\r\n\r\nSome explanation text here.\r\n\r\n### Details\r\n\r\nMore text.\r\n",
		"utf-8",
	);

	const result = parseRuleFile(file, { core: 1 });
	assert.equal(result.success, true);
	assert.ok(result.rule);
	assert.ok(!result.rule.body.includes("\r"));
	assert.match(result.rule.body, /### Details/);
});
