/**
 * Verse-by-verse Sanskrit audio player powered by `expo-audio` with automatic
 * offline fallback to `expo-speech` TTS.
 *
 * Streams traditional Sanskrit chanting MP3s from `gita/gita` (The Unlicense)
 * so the app bundle stays small while every verse of all 18 chapters can be
 * played on demand or continuously across a chapter.
 */

import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import { create } from 'zustand';

import type { Verse } from '@/data';

export type PlaybackSpeed = 0.85 | 1 | 1.25;
export const PLAYBACK_SPEEDS: PlaybackSpeed[] = [0.85, 1, 1.25];

export type AudioState = {
  /** Ref currently loaded/playing ("2.47"), or null when idle. */
  activeRef: string | null;
  playing: boolean;
  loading: boolean;
  /** True when playing via on-device TTS fallback instead of chanted MP3. */
  usingSpeech: boolean;
  speed: PlaybackSpeed;
  /** Chapter queue refs when playing sequentially, empty for single-verse play. */
  queue: Verse[];
  queueIndex: number;
  error: string | null;
};

export const useAudioState = create<AudioState>(() => ({
  activeRef: null,
  playing: false,
  loading: false,
  usingSpeech: false,
  speed: 1,
  queue: [],
  queueIndex: -1,
  error: null,
}));

let player: AudioPlayer | null = null;
let statusSub: { remove: () => void } | null = null;
let audioModeReady = false;
let sessionToken = 0;

async function ensureAudioMode() {
  if (audioModeReady) return;
  audioModeReady = true;
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: 'duckOthers',
    });
  } catch {
    audioModeReady = false;
  }
}

function disposePlayer() {
  try {
    statusSub?.remove();
  } catch {
    // ignore listener cleanup errors
  }
  statusSub = null;
  if (player) {
    try {
      player.pause();
      player.remove();
    } catch {
      // ignore release errors
    }
    player = null;
  }
}

function advanceQueue(token: number) {
  if (token !== sessionToken) return;
  const { queue, queueIndex } = useAudioState.getState();
  if (queue.length > 0 && queueIndex + 1 < queue.length) {
    const nextIndex = queueIndex + 1;
    useAudioState.setState({ queueIndex: nextIndex });
    void startVersePlayback(queue[nextIndex], true, token);
  } else {
    disposePlayer();
    useAudioState.setState({
      activeRef: null,
      playing: false,
      loading: false,
      usingSpeech: false,
      queue: [],
      queueIndex: -1,
    });
  }
}

function fallbackToSpeech(verse: Verse, token: number) {
  if (token !== sessionToken) return;
  disposePlayer();
  const { speed } = useAudioState.getState();
  const spokenText = verse.iast || verse.devanagari;
  useAudioState.setState({
    activeRef: verse.ref,
    playing: true,
    loading: false,
    usingSpeech: true,
    error: null,
  });

  try {
    Speech.speak(spokenText, {
      language: 'hi-IN',
      rate: speed * 0.9,
      onDone: () => advanceQueue(token),
      onStopped: () => {
        if (token === sessionToken) {
          useAudioState.setState({ playing: false, loading: false });
        }
      },
      onError: () => {
        if (token === sessionToken) {
          useAudioState.setState({
            playing: false,
            loading: false,
            usingSpeech: false,
            error: 'Audio unavailable offline',
          });
        }
      },
    });
  } catch {
    useAudioState.setState({
      playing: false,
      loading: false,
      usingSpeech: false,
      error: 'Audio unavailable on this device',
    });
  }
}

async function startVersePlayback(verse: Verse, keepQueue: boolean, existingToken?: number) {
  const token = existingToken ?? ++sessionToken;
  disposePlayer();
  void Speech.stop().catch(() => {});

  const prev = useAudioState.getState();
  useAudioState.setState({
    activeRef: verse.ref,
    playing: false,
    loading: true,
    usingSpeech: false,
    error: null,
    ...(keepQueue ? {} : { queue: [], queueIndex: -1 }),
  });

  if (!verse.audioUrl) {
    fallbackToSpeech(verse, token);
    return;
  }

  await ensureAudioMode();
  if (token !== sessionToken) return;

  try {
    const nextPlayer = createAudioPlayer(verse.audioUrl, { updateInterval: 250 });
    nextPlayer.setPlaybackRate(prev.speed);
    player = nextPlayer;

    statusSub = nextPlayer.addListener('playbackStatusUpdate', (status) => {
      if (token !== sessionToken) return;
      if (status.didJustFinish) {
        advanceQueue(token);
        return;
      }
      useAudioState.setState({
        playing: status.playing,
        loading: status.isBuffering && !status.playing,
      });
    });

    nextPlayer.play();
    useAudioState.setState({ playing: true, loading: false });
  } catch {
    fallbackToSpeech(verse, token);
  }
}

/** Play or toggle a single verse's Sanskrit chanting audio. */
export async function toggleVerseAudio(verse: Verse) {
  const state = useAudioState.getState();
  if (state.activeRef === verse.ref && (state.playing || state.loading)) {
    await stopAudio();
    return;
  }
  await startVersePlayback(verse, false);
}

/** Start continuous sequential playback across a chapter or study list. */
export async function playVerseQueue(verses: Verse[], startIndex = 0) {
  if (verses.length === 0) return;
  const clamped = Math.max(0, Math.min(startIndex, verses.length - 1));
  const token = ++sessionToken;
  useAudioState.setState({ queue: verses, queueIndex: clamped });
  await startVersePlayback(verses[clamped], true, token);
}

export async function skipNextInQueue() {
  const { queue, queueIndex } = useAudioState.getState();
  if (queue.length === 0 || queueIndex + 1 >= queue.length) return;
  const nextIndex = queueIndex + 1;
  const token = ++sessionToken;
  useAudioState.setState({ queueIndex: nextIndex });
  await startVersePlayback(queue[nextIndex], true, token);
}

export async function skipPrevInQueue() {
  const { queue, queueIndex } = useAudioState.getState();
  if (queue.length === 0 || queueIndex <= 0) return;
  const prevIndex = queueIndex - 1;
  const token = ++sessionToken;
  useAudioState.setState({ queueIndex: prevIndex });
  await startVersePlayback(queue[prevIndex], true, token);
}

export function setPlaybackSpeed(speed: PlaybackSpeed) {
  useAudioState.setState({ speed });
  try {
    player?.setPlaybackRate(speed);
  } catch {
    // ignore if player not initialized
  }
}

/** Speak a verse's English translation out loud using device TTS. */
export async function speakTranslation(verse: Verse, text: string) {
  const token = ++sessionToken;
  disposePlayer();
  await Speech.stop().catch(() => {});

  const { speed } = useAudioState.getState();
  useAudioState.setState({
    activeRef: verse.ref,
    playing: true,
    loading: false,
    usingSpeech: true,
    queue: [],
    queueIndex: -1,
    error: null,
  });

  Speech.speak(text, {
    language: 'en-US',
    rate: speed,
    onDone: () => {
      if (token === sessionToken) {
        useAudioState.setState({ activeRef: null, playing: false, usingSpeech: false });
      }
    },
    onStopped: () => {
      if (token === sessionToken) {
        useAudioState.setState({ activeRef: null, playing: false, usingSpeech: false });
      }
    },
    onError: () => {
      if (token === sessionToken) {
        useAudioState.setState({
          activeRef: null,
          playing: false,
          usingSpeech: false,
          error: 'Speech unavailable',
        });
      }
    },
  });
}

export async function stopAudio() {
  sessionToken += 1;
  disposePlayer();
  await Speech.stop().catch(() => {});
  useAudioState.setState({
    activeRef: null,
    playing: false,
    loading: false,
    usingSpeech: false,
    queue: [],
    queueIndex: -1,
    error: null,
  });
}

export type WordGloss = {
  sanskrit: string;
  meaning: string;
};

/**
 * Parses `gita/gita` word-by-word strings like
 * `"karmaṇi—in prescribed duties; eva—only; adhikāraḥ—right"`
 * into structured chips for clean rendering in `VerseCard`.
 */
export function parseWordMeanings(raw?: string): WordGloss[] {
  if (!raw) return [];
  const entries = raw
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean);

  const parsed: WordGloss[] = [];
  for (const entry of entries) {
    const dashIndex = entry.indexOf('—');
    const sepIndex = dashIndex >= 0 ? dashIndex : entry.indexOf(' - ');
    if (sepIndex <= 0) continue;
    const sanskrit = entry.slice(0, sepIndex).trim();
    const meaning = entry.slice(sepIndex + (dashIndex >= 0 ? 1 : 3)).trim();
    if (sanskrit && meaning) parsed.push({ sanskrit, meaning });
  }
  return parsed;
}
