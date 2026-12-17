import { initializeLogger, voice } from '@livekit/agents';
import {
  AudioFrame,
  AudioSource,
  LocalAudioTrack,
  Room,
  TrackPublishOptions,
  TrackSource,
  dispose,
} from '@livekit/rtc-node';
import { STT, type STTModel } from '@reson8-labs/agents-plugin-reson8';
import { AccessToken } from 'livekit-server-sdk';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { afterAll, describe, expect, it, vi } from 'vitest';

// Defaults match `livekit-server --dev`.
const LIVEKIT_URL = process.env.E2E_LIVEKIT_URL ?? 'ws://127.0.0.1:7880';
const LIVEKIT_API_KEY = process.env.E2E_LIVEKIT_API_KEY ?? 'devkey';
const LIVEKIT_API_SECRET = process.env.E2E_LIVEKIT_API_SECRET ?? 'secret';

const SAMPLE_RATE = 16_000;
const FRAME_SAMPLES = SAMPLE_RATE / 50;

const MODELS: STTModel[] = ['rumble-2', 'resonant-1'];

initializeLogger({ pretty: false, level: process.env.E2E_LOG_LEVEL ?? 'warn' });

class EchoLLM extends voice.testing.FakeLLM {
  override lookup(input: string): voice.testing.FakeLLMResponse {
    return { input, content: `You said: ${input}` };
  }
}

type Entry = { ms: number; kind: 'preflight' | 'final' | 'reply' | 'error'; text: string };

async function joinRoom(name: string, identity: string): Promise<Room> {
  const token = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, { identity });
  token.addGrant({ roomJoin: true, room: name });
  const room = new Room();
  await room.connect(LIVEKIT_URL, await token.toJwt(), { autoSubscribe: true, dynacast: false });
  return room;
}

async function readSpeech(): Promise<Int16Array> {
  const wav = await readFile(new URL('./fixtures/turn-taking.wav', import.meta.url));
  const data = wav.indexOf('data', 12, 'latin1');
  const bytes = wav.subarray(data + 8, data + 8 + wav.readUInt32LE(data + 4));
  return new Int16Array(new Uint8Array(bytes).buffer);
}

/** Publishes the clip in real time, then silence like an open microphone. */
async function speak(room: Room, speech: Int16Array, signal: AbortSignal, onStart: () => void) {
  const source = new AudioSource(SAMPLE_RATE, 1, 100);
  const track = LocalAudioTrack.createAudioTrack('microphone', source);
  const options = new TrackPublishOptions();
  options.source = TrackSource.SOURCE_MICROPHONE;
  const publication = await room.localParticipant!.publishTrack(track, options);
  await publication.waitForSubscription();

  onStart();
  for (let offset = 0; !signal.aborted; offset += FRAME_SAMPLES) {
    const samples = new Int16Array(FRAME_SAMPLES);
    samples.set(speech.subarray(offset, offset + FRAME_SAMPLES));
    await source.captureFrame(new AudioFrame(samples, SAMPLE_RATE, 1, FRAME_SAMPLES));
  }
  await track.close();
}

async function runConversation(model: STTModel) {
  const roomName = `reson8-e2e-${randomUUID()}`;
  const timeline: Entry[] = [];
  let startedAt = Date.now();
  const record = (kind: Entry['kind'], text: string) =>
    timeline.push({ ms: Date.now() - startedAt, kind, text });

  const session = new voice.AgentSession({
    stt: new STT({ model }),
    llm: new EchoLLM(),
    turnHandling: { turnDetection: 'stt', preemptiveGeneration: { enabled: true } },
  });
  session.on(voice.AgentSessionEventTypes.UserInputTranscribed, (ev) =>
    record(ev.isFinal ? 'final' : 'preflight', ev.transcript),
  );
  session.on(voice.AgentSessionEventTypes.ConversationItemAdded, ({ item }) => {
    if (item.type === 'message' && item.role === 'assistant') record('reply', item.textContent ?? '');
  });
  session.on(voice.AgentSessionEventTypes.Error, ({ error }) => record('error', String(error)));

  const stop = new AbortController();
  const agentRoom = await joinRoom(roomName, 'agent');
  const callerRoom = await joinRoom(roomName, 'caller');
  try {
    await session.start({
      agent: new voice.Agent({ instructions: 'Reply to the caller.' }),
      room: agentRoom,
      inputOptions: { participantIdentity: 'caller' },
      outputOptions: { audioEnabled: false },
      record: false,
    });
    const speaking = speak(callerRoom, await readSpeech(), stop.signal, () => {
      startedAt = Date.now();
    }).catch((error) => record('error', `caller: ${String(error)}`));
    await vi
      .waitUntil(
        () =>
          timeline.some((e) => e.kind === 'error') ||
          timeline.some((e) => e.kind === 'reply' && /\blife\b/i.test(e.text)),
        { timeout: 40_000, interval: 100 },
      )
      // The assertions on the timeline explain a timeout better.
      .catch(() => undefined);
    stop.abort();
    await speaking;
  } finally {
    stop.abort();
    await session.close();
    await callerRoom.disconnect();
    await agentRoom.disconnect();
  }
  return timeline;
}

describe('voice agent in a LiveKit room', () => {
  afterAll(() => dispose());

  it.each(MODELS)('transcribes and answers both turns with %s', async (model) => {
    const timeline = await runConversation(model);
    console.log(
      [model, ...timeline.map((e) => `${(e.ms / 1000).toFixed(2).padStart(6)}s  ${e.kind.padEnd(9)}  ${e.text}`)].join('\n'),
    );

    expect(timeline.filter((e) => e.kind === 'error')).toEqual([]);

    const finals = timeline.filter((e) => e.kind === 'final');
    expect(finals.length).toBeGreaterThanOrEqual(2);
    expect(finals[0]!.text).toMatch(/thoughts.*hope/is);
    expect(finals[0]!.text).not.toMatch(/express/i);
    expect(finals.slice(1).map((e) => e.text).join(' ')).toMatch(/express.*life/is);

    // Each turn runs preflight, final, reply.
    let previous = -1;
    for (const final of finals) {
      const index = timeline.indexOf(final);
      const next = finals[finals.indexOf(final) + 1];
      const end = next ? timeline.indexOf(next) : timeline.length;
      expect(timeline.slice(previous + 1, index).map((e) => e.kind)).toContain('preflight');
      expect(timeline.slice(index + 1, end).map((e) => e.kind)).toContain('reply');
      previous = index;
    }
  });
});
