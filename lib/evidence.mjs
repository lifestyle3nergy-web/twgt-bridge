import { createHash } from "node:crypto";

export const EVIDENCE_VERSION = "1.1.0";
export const CANONICALIZATION = "twgt-canonical-json-v1";
export const FailureClass = Object.freeze({
  EXECUTION_FAILED: "execution_failed",
  COLLECTION_FAILED: "collection_failed",
  OBSERVATION_FAILED: "observation_failed",
  VALIDATION_FAILED: "validation_failed",
  INACCESSIBLE: "inaccessible",
  UNKNOWN: "unknown",
});

// Recursively sort object keys while preserving array order. This gives the
// same byte representation for semantically identical JSON objects regardless
// of insertion order. Undefined, functions, BigInt, and non-finite numbers are
// rejected rather than silently omitted or normalized.
function normalize(value, path = "$") {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new TypeError(`Non-finite number at ${path}`);
    return value;
  }
  if (Array.isArray(value)) return value.map((item, index) => normalize(item, `${path}[${index}]`));
  if (typeof value === "object") {
    const result = {};
    for (const key of Object.keys(value).sort()) {
      const item = value[key];
      if (item === undefined || typeof item === "function" || typeof item === "bigint") {
        throw new TypeError(`Unsupported JSON value at ${path}.${key}`);
      }
      result[key] = normalize(item, `${path}.${key}`);
    }
    return result;
  }
  throw new TypeError(`Unsupported JSON value at ${path}`);
}

export function canonicalJson(value) {
  return JSON.stringify(normalize(value));
}

export function digestEvidence(batch) {
  return "sha256:" + createHash("sha256").update(canonicalJson(batch), "utf8").digest("hex");
}

export function makeEvidenceManifest(batch, decision) {
  if (!batch || typeof batch !== "object" || Array.isArray(batch) || !decision) {
    throw new Error("batch and decision are required");
  }
  if (!batch.source || typeof batch.source !== "object" || !batch.source.owner || !batch.source.repo || !batch.source.head_sha || !batch.source.default_branch || !batch.bridge_version || !batch.collected_at) {
    throw new Error("source owner, repo, default_branch, head_sha, bridge_version, and collected_at are required for provenance");
  }
  return {
    evidence_version: EVIDENCE_VERSION,
    canonicalization: CANONICALIZATION,
    bridge_version: batch.bridge_version,
    collected_at: batch.collected_at,
    source: batch.source,
    decision: { state: decision.state, reason: decision.reason },
    payload_hash: digestEvidence(batch),
    entry_count: Array.isArray(batch.entries) ? batch.entries.length : 0,
  };
}

export function validateManifest(manifest, batch, decision) {
  if (!manifest || manifest.evidence_version !== EVIDENCE_VERSION) return { state: "HELD", reason: "UNSUPPORTED_EVIDENCE_VERSION" };
  if (manifest.canonicalization !== CANONICALIZATION) return { state: "HELD", reason: "UNSUPPORTED_CANONICALIZATION" };
  if (!batch || manifest.payload_hash !== digestEvidence(batch)) return { state: "HELD", reason: "EVIDENCE_HASH_MISMATCH" };
  if (!decision || manifest.decision?.state !== decision.state || manifest.decision?.reason !== decision.reason) return { state: "HELD", reason: "DECISION_PROVENANCE_MISMATCH" };
  if (manifest.bridge_version !== batch.bridge_version) return { state: "HELD", reason: "BRIDGE_VERSION_MISMATCH" };
  if (manifest.collected_at !== batch.collected_at) return { state: "HELD", reason: "COLLECTION_TIME_MISMATCH" };
  if (canonicalJson(manifest.source) !== canonicalJson(batch.source)) return { state: "HELD", reason: "SOURCE_PROVENANCE_MISMATCH" };
  if (manifest.entry_count !== (Array.isArray(batch.entries) ? batch.entries.length : 0)) return { state: "HELD", reason: "ENTRY_COUNT_MISMATCH" };
  return { state: "VALIDATED", reason: "EVIDENCE_MANIFEST_OK" };
}
