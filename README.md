# Reson8 for LiveKit Agents

Use [Reson8](https://reson8.dev) speech-to-text in a TypeScript or JavaScript
agent with [LiveKit Agents for Node.js](https://github.com/livekit/agents-js).
The plugin streams audio with server-side turn detection and transcribes
recorded audio in batch.

## Quick start

```sh
npm install @reson8-labs/agents-plugin-reson8 @livekit/agents @livekit/rtc-node
```

Set `RESON8_API_KEY` in your environment. We recommend selecting `rumble-2`
explicitly. If you omit the model, the server chooses it.

```ts
import { STT } from '@reson8-labs/agents-plugin-reson8';

const stt = new STT({ model: 'rumble-2' });
```

Pass `stt` to your LiveKit agent session. See the [voice agent example](ts/examples/voiceAgent.ts)
and the [TypeScript package guide](ts/README.md) for configuration and usage.

## Development

The npm package lives in [`ts/`](ts/). See [Contributing](CONTRIBUTING.md)
for setup, tests and packaging checks.

## Python

LiveKit maintains the [Python plugin in the LiveKit Agents repository](https://github.com/livekit/agents/tree/main/livekit-plugins/livekit-plugins-reson8).
Please send Python issues and contributions there.
