# @reson8-labs/agents-plugin-reson8

[![TypeScript CI](https://github.com/reson8labs/livekit-plugins-reson8/actions/workflows/ts-ci.yml/badge.svg?branch=main&event=push)](https://github.com/reson8labs/livekit-plugins-reson8/actions/workflows/ts-ci.yml)
[![npm version](https://img.shields.io/npm/v/@reson8-labs/agents-plugin-reson8)](https://www.npmjs.com/package/@reson8-labs/agents-plugin-reson8)
[![Monthly npm downloads](https://img.shields.io/npm/dm/@reson8-labs/agents-plugin-reson8)](https://www.npmjs.com/package/@reson8-labs/agents-plugin-reson8)
[![Apache 2.0 license](https://img.shields.io/npm/l/@reson8-labs/agents-plugin-reson8)](https://github.com/reson8labs/livekit-plugins-reson8/blob/main/LICENSE)

[Reson8](https://reson8.dev) STT plugin for
[LiveKit Agents for Node.js](https://github.com/livekit/agents-js).

A single `reson8.STT` class that adapts to how LiveKit uses it:

- **Streaming** (`stream()`, used by voice agents) connects to the turn-aware
  [Turns](https://docs.reson8.dev/speech-to-text/turns/) endpoint. Reson8
  sends a *preflight* transcript (`PREFLIGHT_TRANSCRIPT`) so your agent can
  prepare a reply. If the speaker continues, a newer candidate replaces the
  previous one. Wait for `FINAL_TRANSCRIPT` before playing the reply.
- **Batch** (`recognize()`) transcribes
  [pre-recorded](https://docs.reson8.dev/speech-to-text/prerecorded/) audio and
  returns the full transcript.

## Model

We recommend setting `model` to `rumble-2` explicitly. Omitting it leaves
model selection to the server.

```ts
new reson8.STT({ model: 'rumble-2' });
```

See [Models](https://docs.reson8.dev/speech-to-text/models/).

## Languages

`rumble-2` supports `af` `ar` `az` `be` `bg` `bn` `bs` `ca` `ceb` `cs` `da` `de`
`el` `en` `es` `et` `eu` `fa` `fi` `fil` `fr` `fy` `gl` `hi` `hr` `hu` `id` `is`
`it` `ja` `jv` `ko` `lt` `lv` `mk` `mr` `ms` `mt` `nb` `nl` `pl` `pt` `ro` `ru`
`sk` `sl` `sq` `sr` `sv` `ta` `th` `tr` `uk` `vi` `yue` `zh` — see
[Languages](https://docs.reson8.dev/speech-to-text/features/languages/).

Leave `language` unset to auto-detect each utterance, or pin a code for better
quality. A comma-separated list restricts auto-detection to those languages.

```ts
new reson8.STT({ model: 'rumble-2' });                    // auto-detect
new reson8.STT({ model: 'rumble-2', language: 'nl' });    // Dutch
new reson8.STT({ model: 'rumble-2', language: 'nl,en' }); // auto-detect, restricted to these
```

## Installation

```bash
npm install @reson8-labs/agents-plugin-reson8
# peer dependencies (provided by your agent app):
npm install @livekit/agents @livekit/rtc-node
```

## Usage

Set `RESON8_API_KEY` in your environment. The plugin reads it automatically.

```ts
import * as reson8 from '@reson8-labs/agents-plugin-reson8';

const stt = new reson8.STT({ model: 'rumble-2' });
```

### With a Voice Agent

To run this example, install `@livekit/agents-plugin-openai` and set `OPENAI_API_KEY`.
Set `turnDetection` to `'stt'` to let Reson8 decide when the speaker is done.

```ts
import { voice } from '@livekit/agents';
import * as openai from '@livekit/agents-plugin-openai';
import * as reson8 from '@reson8-labs/agents-plugin-reson8';

const session = new voice.AgentSession({
  stt: new reson8.STT({ model: 'rumble-2' }), // streaming + server-side turn detection
  llm: new openai.LLM(),
  tts: new openai.TTS(),
  turnHandling: {
    turnDetection: 'stt',
    preemptiveGeneration: { enabled: true },
  },
});
```

### Transcribing audio frames

Pass a LiveKit `AudioFrame` or an array of frames as `audioBuffer`.

```ts
const event = await new reson8.STT({ model: 'rumble-2' }).recognize(audioBuffer);
console.log(event.alternatives?.[0]?.text);
```

## Configuration

| Option | Env var | Default |
|---|---|---|
| `apiKey` | `RESON8_API_KEY` | *required* |
| `apiUrl` | `RESON8_API_URL` | `https://api.reson8.dev` |
| `model` | — | Server default. Set `"rumble-2"` explicitly. |
| `language` | — | `null` (auto-detect; one or more [supported codes](https://docs.reson8.dev/speech-to-text/features/languages/), e.g. `"nl"` or `"nl,en"`) |
| `sampleRate` | — | `16000` |
| `encoding` | — | `"pcm_s16le"` (the only supported LiveKit frame format) |
| `channels` | — | `1` |
| `customModelId` | — | `null` (custom model for recognition biasing) |
| `includeTimestamps` | — | `false` |
| `includeWords` | — | `false` |
| `includeConfidence` | — | `false` (batch only, automatically requests words) |
| `includeLanguage` | — | `false` (report detected language while streaming) |
| `eagerTurnProbability` | — | Model default (`0.3` for `rumble-2`) |
| `finalTurnProbability` | — | Model default (`0.5` for `rumble-2`) |

LiveKit delivers 16-bit PCM frames. The plugin forwards the samples without
transcoding. For streaming, match `channels` to the input frames. Batch
recognition reads the sample rate and channel count from the frames.

Both [turn thresholds](https://docs.reson8.dev/speech-to-text/turns/) apply
only to streaming. Keep `eagerTurnProbability` below `finalTurnProbability`
to give the agent time to prepare a reply before the turn ends.

`STT.updateOptions({ ... })` changes settings at runtime. Active streams reconnect
only when one of their streaming settings changes. Updating `includeConfidence`
affects future batch requests only.

## Development

From the repository's `ts/` directory, run the following checks.

```bash
npm ci
npm run typecheck
npm test
npm run build
```

See the [changelog](https://github.com/reson8labs/livekit-plugins-reson8/blob/main/ts/CHANGELOG.md)
for release notes. To report a vulnerability privately, follow our
[security policy](https://github.com/reson8labs/livekit-plugins-reson8/blob/main/SECURITY.md).
