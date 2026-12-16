# Contributing

## Local development

Use the Node.js version in [`ts/.node-version`](ts/.node-version). From the
repository root, run the following commands.

```sh
cd ts
npm ci
npm run typecheck
npm test
npm run build
```

Use `npm run test:watch` while developing. The tests use a local WebSocket
server and do not require a Reson8 API key.

## Packaging

Run `npm pack --dry-run` from `ts/` after building to inspect the files that
will ship. CI checks the ESM and CommonJS entry points, TypeScript declarations
and package layout on Node.js 22 and 24.

For a release, update the version in `ts/package.json`, `ts/package-lock.json`
and `ts/src/version.ts` together. The test suite checks that the exported
version matches the package version.

## Pull requests

We squash-merge PRs. Use a [Conventional Commit](https://www.conventionalcommits.org/)
title so the resulting commit describes the change.

- `fix(ts): preserve audio during reconnects`
- `feat(ts): add a transcription option`
- `docs: update the voice agent example`

For breaking changes, add `!` after the type or scope and describe the migration
in the PR.
