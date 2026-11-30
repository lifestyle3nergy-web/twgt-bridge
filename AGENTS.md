# Agents

This file documents every automated agent that interacts with this repository, the credential each one uses, and the actions each one is forbidden from taking. It contains no credentials; credentials remain in repository secrets.

## Read-only agents

### `harvest`

- **Location**: `.github/workflows/harvest.yml`
- **Trigger**: cron every 6 hours, plus manual dispatch
- **Credential**: `READ_TOKEN` — a fine-grained PAT scoped to the required source repositories. Permissions are read-only: Actions read, Contents read, Metadata read, and Pull requests read. No write scope.
- **Does**: collects repository metadata, refs, trees, pull-request metadata and workflow metadata; verifies every configured pin; uploads the resulting evidence directory as a GitHub Actions artifact with 14-day retention.
- **Forbidden from**: creating or updating refs, files, commits, pull requests, comments, reviews, labels, releases, settings, workflow runs, or secrets; using a write-scoped credential; publishing to any branch; calling a non-GET GitHub API method.
- **Enforcement**: workflow token has `contents: read`; checkout credential persistence is disabled; the collector uses GET requests only. Evidence is an Actions artifact, not a repository commit.

## Human-triggered publication

### `publish-evidence`

- **Location**: `.github/workflows/publish-evidence.yml`
- **Trigger**: `workflow_dispatch` only. A human with permission to dispatch workflows must provide the source harvest run ID.
- **Credential**: the workflow-scoped `GITHUB_TOKEN`, with `actions: read` and `contents: write` in this repository only. It is not passed to the collector and is never used against another repository.
- **Does**: verifies that the selected successful run came from `.github/workflows/harvest.yml` on `main`; downloads that run's evidence artifact; validates that the evidence state is `EVIDENCE_READY` and that its manifest matches the payload; commits the artifact to a new `evidence/manual/<run-id>` branch in this repository.
- **Forbidden from**: running on a schedule or on push/PR events; writing to `main`; updating an existing evidence branch; writing to any other repository; opening, commenting on, approving, or merging a pull request; granting authorization or admission; changing permissions or secrets.
- **Human responsibility**: after publication, a human reviews the evidence branch and decides whether to open a PR. The workflow does not create or approve that PR. Human review and admission remain separate decisions.

## Offline tools

### `bin/pin-registry.mjs`

- **Location**: `bin/pin-registry.mjs`
- **Trigger**: manual, by a human
- **Credential**: none. Reads a trusted local checkout.
- **Does**: writes `pins/twgt-schema-gate.json` with SHA256 hashes of every schema at a specific commit.
- **Forbidden from**: running in CI. The pin is a reviewed human act.

### `bin/verify-registry.mjs` and `bin/verify-all.mjs`

- **Location**: `bin/`
- **Trigger**: manual, or called by `harvest`
- **Credential**: `GITHUB_TOKEN` supplied to the read-only collector in CI
- **Does**: fetches pinned files and compares SHA256.
- **Forbidden from**: any remote write.

### `bin/hold.mjs`

- **Location**: `bin/hold.mjs`
- **Trigger**: manual
- **Credential**: none. Fully offline.
- **Does**: re-runs the fail-closed evidence checks against an evidence file already on disk.
- **Forbidden from**: any network call.

## Repository-wide prohibitions

No agent in `twgt-bridge` can:

- Create or modify a branch in any repository other than `twgt-bridge`
- Write to `main`
- Open, comment on, approve, or merge a pull request
- Delete a branch
- Modify a ruleset, branch protection, repository settings, or secrets
- Rotate, reveal, or print a credential
- Grant authorization or admission

Any change that adds one of the above to an agent is a governance change. It requires a reviewed PR and an explicit human authorization. It cannot be a silent expansion.

## Adding a new agent

Open a PR that:

1. Adds the agent to this file with its credential, scope, and prohibitions
2. Documents the data it can read and the exact resources it can write
3. Adds a fail-closed test for the failure mode it exists to catch
4. States, in the PR description, what it cannot do

If any of those items is missing, the change does not merge.

## Prohibition: no admission state in the bridge

The bridge is an evidence producer. It must not define, emit, return, or accept an `ADMITTED` state under any name or synonym.

Concretely:

- `lib/admission.mjs` exports `evaluate()` and defines `EVIDENCE_READY`, not `admit()` and not `ADMITTED`.
- `bin/hold.mjs`, `bin/collect.mjs`, `bin/verify-all.mjs`, and `bin/verify-registry.mjs` return `EVIDENCE_READY` or `HELD`.
- No workflow, script, or agent running inside this repository may promote a state to `ADMITTED` on behalf of a reviewer.

Evidence readiness is not authorization, verification of the underlying change, or admission. Admission is a human act performed by the consuming repository's review authority.

`tests/no-admission-state.test.mjs` enforces this boundary.
