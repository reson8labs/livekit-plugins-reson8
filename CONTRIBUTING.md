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

## Pull requests

We squash-merge PRs. Use a [Conventional Commit](https://www.conventionalcommits.org/)
title so the resulting commit describes the change.

- `fix(ts): preserve audio during reconnects`
- `feat(ts): add a transcription option`
- `docs: update the voice agent example`

For breaking changes, add `!` after the type or scope and describe the migration
in the PR.

## Releases

[Release Please](https://github.com/googleapis/release-please) tracks changes
under `ts/` on `main`. A `fix` triggers a patch release and a `feat` triggers a
minor release. Before 1.0, breaking changes also trigger a minor release.
Leave version bumps to the release PR.

1. Review the generated `ts/CHANGELOG.md` and version updates in
   `ts/package.json`, `ts/package-lock.json`, `ts/src/version.ts` and the
   release manifest. If GitHub asks for approval to run CI on the bot's PR,
   select **Approve workflows to run**.
2. Merge the release PR when ready to stage the package. The [Release workflow](.github/workflows/release-please.yml)
   creates the GitHub Release and tag (for example, `agents-plugin-reson8-v0.4.1`).
3. Both Node.js versions run CI against the tag. Once both pass, a designated
   reviewer other than the person who triggered the run must approve the
   `npm` deployment in GitHub Actions. The workflow then stages the tarball
   from the Node.js 24 build on npm with provenance.
4. An npm maintainer reviews the version, dist-tag and tarball checksum in
   **Staged Packages** on npmjs.com. Select **Approve** and complete 2FA to
   publish the version, or run `npm stage approve <stage-id>` with 2FA.

If staging fails, check for both staged and published versions on npm before
retrying. If neither exists, fix the cause and select **Re-run failed jobs**
on the original Release run.

### One-time maintainer setup

- In GitHub **Settings → Actions → General**, allow GitHub Actions to create
  and approve pull requests.
- In **Settings → Environments**, create `npm` before the first release.
  Add trusted maintainers as required reviewers, enable **Prevent self-review**
  and disable administrator bypass. Under **Selected branches and tags**, add
  only the branch `main`. The workflow runs on a push to `main` even though
  CI checks out the release tag.
- In the npm settings for `@reson8-labs/agents-plugin-reson8`, add a
  [GitHub Actions trusted publisher](https://docs.npmjs.com/trusted-publishers/).
  Use organization `reson8labs`, repository `livekit-plugins-reson8`,
  workflow filename `release-please.yml` and environment `npm`. Leave
  `npm publish` and `npm dist-tag` unchecked. The workflow uses OIDC for
  [staged publishing](https://docs.npmjs.com/staged-publishing/) and needs
  no npm token.
