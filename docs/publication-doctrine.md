# Publication doctrine — Model A selected

**Status: AUTHORIZED DESIGN — implementation submitted for human review.**

## Human authorization

- **Decision:** Model A — strict read-only collector with a separate human-triggered publication workflow.
- **Authorized by:** User instruction in the ChatGPT conversation.
- **Date:** 2026-12-01.
- **Scope:** `twgt-bridge` repository only.
- **Not authorized:** merge, approval, admission, changes to source repositories, credential expansion, or policy bypass.

## Model A

- The scheduled collector uses `READ_TOKEN` with read-only permissions.
- The harvest workflow token is limited to `contents: read`.
- Checkout credential persistence is disabled.
- The collector uses GET requests only.
- Evidence is uploaded as a GitHub Actions artifact with finite retention.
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
