# Publication doctrine — Model A selected

**Status: AUTHORIZED DESIGN — implementation submitted for human review.**

**Cross-repository policy:** the seven-gate TWGT Integration Assurance Standard is proposed in [TWGT PR #203](https://github.com/lifestyle3nergy-web/TWGT-/pull/203). It is not binding until human-approved and merged by the appropriate authority.

## Human authorization

- **Decision:** Model A — strict read-only collector with a separate human-triggered publication workflow.
- **Authorized by:** User instruction in the ChatGPT conversation.
- **Date:** 2026-12-01.
- **Implementation scope:** `twgt-bridge` only.
- **Integration policy scope:** every future TWGT repository/service/device/data/workflow integration, subject to human adoption of TWGT PR #203.
- **Not authorized:** merge, approval, admission, changes to source repositories, credential expansion, or policy bypass.

## Model A

- The scheduled collector uses `READ_TOKEN` with read-only permissions.
- The harvest workflow token is limited to `contents: read`.
- Checkout credential persistence is disabled.
- The collector uses GET requests only.
- Evidence is uploaded as a GitHub Actions artifact with finite retention.
- The publisher records source workflow run ID/attempt/path, source branch and commit SHA, workflow timestamps/URL, artifact ID/digest/size/expiry, and SHA-256 hashes for published JSON evidence files.
- Evidence manifests use deterministic recursive key ordering; evidence format 1.1.0 rejects legacy manifest versions and missing immutable source commit provenance.
- A separate `workflow_dispatch` workflow accepts a harvest run ID, verifies the originating workflow and successful result, downloads the artifact, checks `EVIDENCE_READY` and manifest integrity, and commits the evidence to a new `evidence/manual/<run-id>` branch in this repository only.
- A human reviews the evidence branch and decides whether to open a PR.
- The publication workflow does not open, approve, or merge a PR.

## Authority separation

| Capability | Collector | Human-triggered publisher | Human authority |
|---|---:|---:|---:|
| Read source repository evidence | Yes | No | As separately authorized |
| Produce `EVIDENCE_READY` or `HELD` | Yes | No | Reviews result |
| Upload temporary workflow artifact | Yes | No | May inspect |
| Commit artifact to bridge evidence branch | No | Yes, after dispatch | May dispatch |
| Open or approve PR | No | No | Yes |
| Merge | No | No | Yes, under repository policy |
| Grant admission | No | No | Yes, under governance policy |

## Failure behaviour

- Missing, expired, inaccessible, malformed, or unsuccessful source run: publication stops.
- Missing artifact: publication stops.
- Any evidence decision other than `EVIDENCE_READY`: publication stops.
- Manifest mismatch: publication stops.
- Branch collision or push rejection: publication stops; no force push or overwrite is permitted.
- No failure path is allowed to fall back to `main`, an existing evidence branch, or a source repository.

## Compatibility and migration

This changes the evidence transport from automatic scheduled branch publication to a finite-retention Actions artifact followed by a manually dispatched publication step. Consumers must not assume `evidence/auto` is refreshed. Historical evidence branches and records are preserved; this change does not delete or rewrite them.

## Human review checklist

- Confirm source run ID and originating harvest workflow.
- Confirm source run is successful and on `main`.
- Inspect artifact timestamp, source SHAs, decision and manifest.
- Review the new `evidence/manual/<run-id>` branch.
- Open a PR only if appropriate.
- Evaluate the evidence independently before any admission decision.

## Decision record

Model A was explicitly selected by the user on 2026-12-01. This document records that authorization; it does not authorize a merge or an admission decision.

## Provenance and validation changes in this implementation

- Canonical JSON sorts object keys recursively and preserves array order. Unsupported values and non-finite numbers fail closed.
- Evidence manifest version 1.1.0 binds the payload digest, source repository, default branch, immutable head SHA, collector version, collection timestamp, and entry count.
- Publisher provenance records are stored beside the payload. They identify the originating harvest run and artifact metadata and include per-file SHA-256 hashes.
- CI tests cover canonical key-order invariance, array-order sensitivity, unsupported values, source SHA binding, tampering, and legacy-version rejection.
- The GitHub artifact digest is recorded from the Actions API. This workflow does not independently recompute the digest of the original ZIP after extraction; that remains a validation limitation and must not be described as verified ZIP-digest equality.

## Seven approval gates

The bridge integration must satisfy the seven gates in the TWGT Integration Assurance Standard: authority separation, credential isolation, evidence provenance, publication safety, CI/test enforcement, supply-chain/runtime security, and human review/admission boundary. The canonical policy is proposed in TWGT PR #203; the bridge implementation remains subject to human review and does not itself adopt or enforce that organization-wide policy.
