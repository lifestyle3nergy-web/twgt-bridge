import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(ROOT, path), "utf8");

test("scheduled harvest has read-only repository permissions", () => {
  const workflow = read(".github/workflows/harvest.yml");
  assert.match(workflow, /permissions:\s*\n\s+contents:\s+read/);
  assert.doesNotMatch(workflow, /contents:\s*write|git\s+push|git\s+commit|git\s+checkout\s+-B/);
  assert.match(workflow, /persist-credentials:\s*false/);
  assert.match(workflow, /actions\/upload-artifact@v4/);
  assert.match(workflow, /retention-days:\s*14/);
});

test("publisher is human-triggered and validates the originating harvest", () => {
  const workflow = read(".github/workflows/publish-evidence.yml");
  assert.match(workflow, /workflow_dispatch:/);
  assert.doesNotMatch(workflow, /^\s+(schedule|push|pull_request):/m);
  assert.match(workflow, /actions:\s*read/);
  assert.match(workflow, /contents:\s*write/);
  assert.match(workflow, /\.github\/workflows\/harvest\.yml/);
  assert.match(workflow, /\.head_branch == "main"/);
  assert.match(workflow, /\.conclusion == "success"/);
  assert.match(workflow, /\.head_sha != null/);
  assert.match(workflow, /run_attempt >= 1/);
  assert.match(workflow, /actions\/runs\/\$SOURCE_RUN_ID\/artifacts/);
  assert.match(workflow, /\.digest != null/);
  assert.match(workflow, /decision\?\.state !== "EVIDENCE_READY"/);
  assert.match(workflow, /validateManifest\(record\.manifest, record\.batch\)/);
  assert.match(workflow, /evidence\/manual\//);
  assert.match(workflow, /git push origin "\$BRANCH"/);
  assert.match(workflow, /workflow-provenance\.json/);
  assert.match(workflow, /artifact-provenance\.json/);
  assert.match(workflow, /file-hashes\.sha256/);
  assert.doesNotMatch(workflow, /git push --force|git push -f|gh pr create|pulls\/.*merge|ADMITTED/);
});

test("publisher only writes a new evidence review branch", () => {
  const workflow = read(".github/workflows/publish-evidence.yml");
  assert.match(workflow, /git switch -c "\$BRANCH"/);
  assert.match(workflow, /published\/\$SOURCE_RUN_ID/);
  assert.doesNotMatch(workflow, /git switch main\s*\n\s*git push origin main/);
});
