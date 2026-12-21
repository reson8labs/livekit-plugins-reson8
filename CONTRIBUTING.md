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

### Live voice test

`npm run test:e2e` plays a recording into a LiveKit room, where a real agent
session transcribes it with the built plugin and the Reson8 API. The LLM is a
stub. Set `RESON8_API_KEY` in `ts/.env` and start a local LiveKit server:

```sh
docker run -d --rm --name reson8-e2e-livekit -p 127.0.0.1:7880:7880 -p 127.0.0.1:7881:7881 -p 127.0.0.1:7882:7882/udp livekit/livekit-server:v1.14.1 --dev --bind 0.0.0.0 --node-ip 127.0.0.1 --udp-port 7882
npm run test:e2e
docker stop reson8-e2e-livekit
```

[TS CI](.github/workflows/ts-ci.yml) runs **Test E2E** with the versions in
the pull request's `ts/package-lock.json`. This includes Dependabot updates.
Fork pull requests skip it. Configure `RESON8_E2E_API_KEY` in both Actions
and Dependabot secrets.

## Packaging

Run `npm pack --dry-run` from `ts/` after building to inspect the files that
will ship. CI checks the ESM and CommonJS entry points, TypeScript declarations
and package layout on Node.js 22, 24 and 26.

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
under `ts/` on `main`. A `fix` triggers a patch release, a `feat` a minor release
and a breaking change a major release. Leave version bumps to the release PR.

1. Review the generated `ts/CHANGELOG.md` and version updates in
   `ts/package.json`, `ts/package-lock.json`, `ts/src/version.ts` and the
   release manifest. If GitHub asks for approval to run CI on the bot's PR,
   select **Approve workflows to run**.
2. Merge the release PR when ready to stage the package. The [Release workflow](.github/workflows/release-please.yml)
   creates the GitHub Release and tag (for example, `agents-plugin-reson8-v0.4.1`).
3. All three Node.js versions run CI against the tag. Once they pass, a designated
   reviewer must approve the `npm` deployment in GitHub Actions. The workflow
   then stages the tarball from the Node.js 24 build on npm with provenance.
4. An npm maintainer reviews the version, dist-tag and tarball checksum in
   **Staged Packages** on npmjs.com. Select **Approve** and complete 2FA to
   publish the version, or run `npm stage approve <stage-id>` with 2FA.

If staging fails, check for both staged and published versions on npm before
retrying. If neither exists, fix the cause and select **Re-run failed jobs**
on the original Release run.
