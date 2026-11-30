# twgt-bridge

**Read-only evidence collector. The scheduled collector performs no GitHub writes. It has no merge or admission authority.**

The bridge retrieves repository metadata, refs, trees, pull-request metadata, commit metadata, workflow metadata and pinned-file evidence. It writes evidence files only to the runner's temporary workspace during collection, then uploads them as a short-lived GitHub Actions artifact.

The scheduled `harvest` workflow uses a read-only `READ_TOKEN`, declares `contents: read`, disables checkout credential persistence, and does not create branches, commits, pull requests, comments or merges.

## Why read-only first

A collector that can also write cannot prove that its reads are trustworthy, because it may have modified the thing it was reading. The collector is therefore isolated from publication authority. Its only remote API operations are GET requests.

## What it collects

- Repository metadata (owner, name, default branch, visibility)
- Current HEAD SHA of the default branch
- The recursive tree of the HEAD commit
- Pull-request metadata (state, number, head SHA, base ref)
- Workflow run metadata (status, conclusion, event, head SHA, timestamps)
- Commit metadata and pinned-file integrity results

## Evidence lifecycle

1. `harvest` collects and validates evidence using read-only credentials.
2. The workflow uploads `evidence/` as an Actions artifact, including HELD evidence when collection or pin verification fails.
3. A human with workflow-dispatch permission may run `publish-evidence` and provide the successful harvest run ID.
4. The publication workflow verifies the source run and artifact, requires `EVIDENCE_READY`, checks the manifest hash, and commits the artifact to a new `evidence/manual/<run-id>` branch in this repository only.
5. A human reviews the branch and, if appropriate, opens a pull request. The workflow does not open or approve a PR.
6. Human authorization and admission occur outside the bridge in the consuming governance authority.

Publication is not admission. `EVIDENCE_READY` means only that the bridge's configured evidence checks completed successfully.

## Credentials and permissions

The collector's `READ_TOKEN` must be fine-grained and read-only for the repositories it needs to inspect: Contents read, Pull requests read, Actions read, and Metadata read as applicable. Do not grant write scopes.

The separate human-triggered publisher receives a workflow-scoped `GITHUB_TOKEN` with `actions: read` and `contents: write` in this repository only. That credential is not passed to the collector and is not used against source repositories. Do not add credentials to files, logs, artifacts, or chat.

## What the bridge never does

- Writes to any source repository
- Gives the collector a write-scoped credential
- Automatically publishes evidence on a schedule
- Writes to `main`
- Opens, comments on, approves, or merges pull requests
- Grants authorization or admission
- Changes repository permissions, rulesets, settings, or secrets

## Evidence format

Every evidence record includes:

- `bridge_version` — collector version
- `collected_at` — ISO 8601 UTC timestamp
- `source` — repository and ref information, including exact SHAs where collected
- `payload` — retrieved data

The manifest binds the batch with a SHA-256 digest. A digest proves byte-level integrity of the collected payload; it does not prove that the source claim is true or that a human has admitted it.

## Tests

The CI workflow executes the fail-closed unit and contract tests, including the Model A workflow-boundary tests and the no-admission-state tests.

## License

MIT — see `LICENSE`.

## Boundary

This repository produces evidence. It does not admit.

The bridge returns `EVIDENCE_READY` or `HELD`. It never returns `ADMITTED`, never decides whether the underlying change should be accepted, and never substitutes automation for human review.
