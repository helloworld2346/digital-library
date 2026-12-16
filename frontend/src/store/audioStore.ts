import { create } from 'zustand';
import type { Resource } from '../types/api';
import {
  estimateSpeechDurationSeconds,
  splitTextIntoSpeechChunks,
} from '../utils/ttsEngine';

export const AUDIO_SPEEDS = [0.85, 1, 1.25, 1.5, 1.75, 2] as const;

export type PlaybackMode = 'audio' | 'tts';

interface AudioState {
  playlist: Resource[];
  activeTrack: Resource | null;
  playbackMode: PlaybackMode;
  ttsChunks: string[];
  ttsChunkIndex: number;
  ttsVoiceURI: string | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  speedIdx: number;
  muted: boolean;
  isPlayerVisible: boolean;
  isMinimized: boolean;
  seekVersion: number;

  setPlaylist: (tracks: Resource[]) => void;
  playTrack: (track: Resource, playlist?: Resource[], ttsText?: string) => void;
  playTtsResource: (resource: Resource, fullText: string) => void;
  setTtsChunkIndex: (idx: number) => void;
  setTtsVoiceURI: (uri: string | null) => void;
  togglePlay: () => void;
  pause: () => void;
  pauseForVideo: () => void;
  seekTo: (seconds: number) => void;
  seekBy: (deltaSeconds: number) => void;
  setCurrentTime: (seconds: number) => void;
  setDuration: (seconds: number) => void;
  cycleSpeed: () => void;
  toggleMute: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  toggleMinimize: () => void;
  closePlayer: () => void;
}

export const useAudioStore = create<AudioState>((set, get) => ({
  playlist: [],
  activeTrack: null,
  playbackMode: 'audio',
  ttsChunks: [],
  ttsChunkIndex: 0,
  ttsVoiceURI: null,
  isPlaying: false,
  currentTime: 0,
  duration: 1200,
  speedIdx: 1, // 1.0x default
  muted: false,
  isPlayerVisible: false,
  isMinimized: false,
  seekVersion: 0,

  setPlaylist: (tracks) => {
    const state = get();
    if (tracks.length === 0) return;
    if (!state.activeTrack) {
      set({
        playlist: tracks,
        activeTrack: tracks[0],
        playbackMode: tracks[0].audio_url ? 'audio' : 'tts',
        duration: tracks[0].duration_seconds || 1200,
      });
    } else {
      set({ playlist: tracks });
    }
  },

  playTrack: (track, playlist, ttsText) => {
    const state = get();
    const nextPlaylist = playlist && playlist.length > 0 ? playlist : state.playlist;
    const isSameTrack = state.activeTrack?.id === track.id;

    // If track has no real audio file and ttsText is supplied, use offline TTS reader
    const shouldUseTts = !track.audio_url && Boolean(ttsText && ttsText.trim().length > 0);

    if (isSameTrack && (!shouldUseTts || state.playbackMode === 'tts')) {
      set({
        playlist: nextPlaylist,
        isPlaying: !state.isPlaying,
        isPlayerVisible: true,
      });
      return;
    }

    if (shouldUseTts && ttsText) {
      const chunks = splitTextIntoSpeechChunks(ttsText);
      const estDuration = estimateSpeechDurationSeconds(chunks);
      set({
        playlist: nextPlaylist,
        activeTrack: track,
        playbackMode: 'tts',
        ttsChunks: chunks,
        ttsChunkIndex: 0,
        isPlaying: true,
        currentTime: 0,
        duration: estDuration,
        isPlayerVisible: true,
        isMinimized: false,
        seekVersion: state.seekVersion + 1,
      });
      return;
    }

    set({
      playlist: nextPlaylist,
      activeTrack: track,
      playbackMode: 'audio',
      ttsChunks: [],
      ttsChunkIndex: 0,
      isPlaying: true,
      currentTime: 0,
      duration: track.duration_seconds || 1200,
      isPlayerVisible: true,
      isMinimized: false,
      seekVersion: state.seekVersion + 1,
    });
  },

  playTtsResource: (resource, fullText) => {
    const state = get();
    const isSameTts =
      state.activeTrack?.id === resource.id &&
      state.playbackMode === 'tts' &&
      state.ttsChunks.length > 0;

    if (isSameTts) {
      set({
        isPlaying: !state.isPlaying,
        isPlayerVisible: true,
      });
      return;
    }

    const chunks = splitTextIntoSpeechChunks(fullText);
    const estDuration = estimateSpeechDurationSeconds(chunks);
    set({
      activeTrack: resource,
      playbackMode: 'tts',
      ttsChunks: chunks,
      ttsChunkIndex: 0,
      isPlaying: true,
      currentTime: 0,
      duration: estDuration,
      isPlayerVisible: true,
      isMinimized: false,
      seekVersion: state.seekVersion + 1,
    });
  },

  setTtsChunkIndex: (idx) => {
    const { ttsChunks, duration } = get();
    if (ttsChunks.length === 0) return;
    const clamped = Math.min(ttsChunks.length - 1, Math.max(0, idx));
    const estimatedSec = Math.round((clamped / Math.max(1, ttsChunks.length)) * duration);
    set({ ttsChunkIndex: clamped, currentTime: estimatedSec });
  },

  setTtsVoiceURI: (uri) => set((state) => ({ ttsVoiceURI: uri, seekVersion: state.seekVersion + 1 })),

  togglePlay: () => {
    const state = get();
    if (!state.activeTrack && state.playlist.length > 0) {
      const first = state.playlist[0];
      set({
        activeTrack: first,
        playbackMode: first.audio_url ? 'audio' : 'tts',
        duration: first.duration_seconds || 1200,
        isPlaying: true,
        isPlayerVisible: true,
      });
      return;
    }
    if (!state.activeTrack) return;
    set({
      isPlaying: !state.isPlaying,
      isPlayerVisible: true,
    });
  },

  pause: () => set({ isPlaying: false }),

  pauseForVideo: () => {
    if (get().isPlaying) {
      set({ isPlaying: false });
    }
  },

  seekTo: (seconds) => {
    const { duration, seekVersion, playbackMode, ttsChunks } = get();
    const clamped = Math.min(duration, Math.max(0, seconds));
    if (playbackMode === 'tts' && ttsChunks.length > 0) {
      const ratio = duration > 0 ? clamped / duration : 0;
      const targetChunk = Math.min(ttsChunks.length - 1, Math.max(0, Math.floor(ratio * ttsChunks.length)));
      set({
        currentTime: clamped,
        ttsChunkIndex: targetChunk,
        seekVersion: seekVersion + 1,
      });
      return;
    }
    set({ currentTime: clamped, seekVersion: seekVersion + 1 });
  },

  seekBy: (deltaSeconds) => {
    const { currentTime, duration, seekVersion, playbackMode, ttsChunks, ttsChunkIndex } = get();
    if (playbackMode === 'tts' && ttsChunks.length > 0) {
      const deltaChunks = deltaSeconds > 0 ? 1 : -1;
      const targetChunk = Math.min(
        ttsChunks.length - 1,
        Math.max(0, ttsChunkIndex + deltaChunks)
      );
      const estSec = Math.round((targetChunk / Math.max(1, ttsChunks.length)) * duration);
      set({
        ttsChunkIndex: targetChunk,
        currentTime: estSec,
        seekVersion: seekVersion + 1,
      });
      return;
    }
    const clamped = Math.min(duration, Math.max(0, currentTime + deltaSeconds));
    set({ currentTime: clamped, seekVersion: seekVersion + 1 });
  },

  setCurrentTime: (seconds) => set({ currentTime: seconds }),

  setDuration: (seconds) => {
    if (Number.isFinite(seconds) && seconds > 0) {
      set({ duration: seconds });
    }
  },

  cycleSpeed: () =>
    set((state) => ({
      speedIdx: (state.speedIdx + 1) % AUDIO_SPEEDS.length,
      seekVersion: state.playbackMode === 'tts' ? state.seekVersion + 1 : state.seekVersion,
    })),

  toggleMute: () =>
    set((state) => ({
      muted: !state.muted,
      seekVersion: state.playbackMode === 'tts' ? state.seekVersion + 1 : state.seekVersion,
    })),

  nextTrack: () => {
    const { playlist, activeTrack, isPlaying, seekVersion, playbackMode, ttsChunks, ttsChunkIndex } =
      get();
    if (playbackMode === 'tts' && ttsChunks.length > 0 && ttsChunkIndex + 1 < ttsChunks.length) {
      const nextIdx = ttsChunkIndex + 1;
      const { duration } = get();
      set({
        ttsChunkIndex: nextIdx,
        currentTime: Math.round((nextIdx / ttsChunks.length) * duration),
        seekVersion: seekVersion + 1,
      });
      return;
    }
    if (playlist.length === 0) {
      set({ isPlaying: false });
      return;
    }
    const idx = activeTrack ? playlist.findIndex((t) => t.id === activeTrack.id) : -1;
    const next = playlist[(idx + 1) % playlist.length];
    set({
      activeTrack: next,
      playbackMode: 'audio',
      ttsChunks: [],
      ttsChunkIndex: 0,
      currentTime: 0,
      duration: next.duration_seconds || 1200,
      isPlaying,
      isPlayerVisible: true,
      seekVersion: seekVersion + 1,
    });
  },

  prevTrack: () => {
    const { playlist, activeTrack, isPlaying, seekVersion, playbackMode, ttsChunks, ttsChunkIndex } =
      get();
    if (playbackMode === 'tts' && ttsChunks.length > 0 && ttsChunkIndex > 0) {
      const prevIdx = ttsChunkIndex - 1;
      const { duration } = get();
      set({
        ttsChunkIndex: prevIdx,
        currentTime: Math.round((prevIdx / ttsChunks.length) * duration),
        seekVersion: seekVersion + 1,
      });
      return;
    }
    if (playlist.length === 0) return;
    const idx = activeTrack ? playlist.findIndex((t) => t.id === activeTrack.id) : 0;
    const prev = playlist[(idx - 1 + playlist.length) % playlist.length];
    set({
      activeTrack: prev,
      playbackMode: 'audio',
      ttsChunks: [],
      ttsChunkIndex: 0,
      currentTime: 0,
      duration: prev.duration_seconds || 1200,
      isPlaying,
      isPlayerVisible: true,
      seekVersion: seekVersion + 1,
    });
  },

  toggleMinimize: () => set((state) => ({ isMinimized: !state.isMinimized })),

  closePlayer: () =>
    set({
      isPlaying: false,
      isPlayerVisible: false,
      isMinimized: false,
    }),
}));
