import test from "node:test";
import assert from "node:assert/strict";
import { canonicalJson, digestEvidence, makeEvidenceManifest, validateManifest } from "../lib/evidence.mjs";

test("evidence manifest binds exact batch and provenance", () => {
  const batch = { bridge_version: "0.1.0", collected_at: "2026-09-29T00:00:00.000Z", source: { owner: "o", repo: "r", default_branch: "main", head_sha: "abc123" }, entries: [] };
  const decision = { state: "EVIDENCE_READY", reason: "ALL_CHECKS_PASSED" };
  const manifest = makeEvidenceManifest(batch, decision);
  assert.match(manifest.payload_hash, /^sha256:[0-9a-f]{64}$/);
  assert.equal(validateManifest(manifest, batch, decision).state, "VALIDATED");
  assert.equal(validateManifest({ ...manifest, decision: { state: "HELD", reason: "ALTERED" } }, batch, decision).reason, "DECISION_PROVENANCE_MISMATCH");
  assert.equal(validateManifest(manifest, { ...batch, source: { ...batch.source, head_sha: "rewritten" } }, decision).reason, "EVIDENCE_HASH_MISMATCH");
  assert.equal(validateManifest({ ...manifest, source: { owner: "other", repo: "r", default_branch: "main", head_sha: "abc123" } }, batch, decision).reason, "SOURCE_PROVENANCE_MISMATCH");
  const tampered = { ...batch, entries: [{ name: "tampered" }] };
  assert.equal(validateManifest(manifest, tampered, decision).state, "HELD");
});

test("canonical serialization is stable across object key insertion order", () => {
  const a = { z: 1, nested: { y: 2, x: 3 }, list: [{ b: 2, a: 1 }] };
  const b = { list: [{ a: 1, b: 2 }], nested: { x: 3, y: 2 }, z: 1 };
  assert.equal(canonicalJson(a), canonicalJson(b));
  assert.equal(digestEvidence(a), digestEvidence(b));
});

test("canonical serialization preserves array order", () => {
  assert.notEqual(digestEvidence({ values: [1, 2] }), digestEvidence({ values: [2, 1] }));
});

test("unsupported values fail closed", () => {
  assert.throws(() => canonicalJson({ value: undefined }), /Unsupported JSON value/);
  assert.throws(() => canonicalJson({ value: Number.NaN }), /Non-finite number/);
});

test("legacy or tampered manifest versions are held", () => {
  const batch = { bridge_version: "0.1.0", collected_at: "2026-09-29T00:00:00.000Z", source: { owner: "o", repo: "r", default_branch: "main", head_sha: "abc123" }, entries: [] };
  const manifest = makeEvidenceManifest(batch, { state: "EVIDENCE_READY", reason: "ALL_CHECKS_PASSED" });
  assert.equal(validateManifest({ ...manifest, evidence_version: "1.0.0" }, batch, { state: "EVIDENCE_READY", reason: "ALL_CHECKS_PASSED" }).reason, "UNSUPPORTED_EVIDENCE_VERSION");
});
