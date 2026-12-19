import { create } from 'zustand';
import type { Resource } from '../types/api';

export const AUDIO_SPEEDS = [0.85, 1, 1.25, 1.5, 1.75, 2] as const;

interface AudioState {
  playlist: Resource[];
  activeTrack: Resource | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  speedIdx: number;
  muted: boolean;
  isPlayerVisible: boolean;
  isMinimized: boolean;
  seekVersion: number;

  setPlaylist: (tracks: Resource[]) => void;
  playTrack: (track: Resource, playlist?: Resource[]) => void;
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
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  speedIdx: 1,
  muted: false,
  isPlayerVisible: false,
  isMinimized: false,
  seekVersion: 0,

  setPlaylist: (tracks) => {
    const current = get().activeTrack;
    if (!current && tracks.length > 0) {
      set({
        playlist: tracks,
        activeTrack: tracks[0],
        duration: tracks[0].duration_seconds || 1200,
      });
    } else {
      set({ playlist: tracks });
    }
  },

  playTrack: (track, playlist) => {
    const state = get();
    const nextPlaylist = playlist && playlist.length > 0 ? playlist : state.playlist;
    const isSameTrack = state.activeTrack?.id === track.id;

    if (isSameTrack) {
      set({
        playlist: nextPlaylist,
        isPlaying: !state.isPlaying,
        isPlayerVisible: true,
      });
      return;
    }

    set({
      playlist: nextPlaylist,
      activeTrack: track,
      isPlaying: true,
      currentTime: 0,
      duration: track.duration_seconds || 1200,
      isPlayerVisible: true,
      isMinimized: false,
      seekVersion: state.seekVersion + 1,
    });
  },

  togglePlay: () => {
    const state = get();
    if (!state.activeTrack && state.playlist.length > 0) {
      const first = state.playlist[0];
      set({
        activeTrack: first,
        duration: first.duration_seconds || 1200,
        isPlaying: true,
        isPlayerVisible: true,
      });
      return;
    }
    set({ isPlaying: !state.isPlaying, isPlayerVisible: true });
  },

  pause: () => set({ isPlaying: false }),

  pauseForVideo: () => {
    if (get().isPlaying) {
      set({ isPlaying: false });
    }
  },

  seekTo: (seconds) => {
    const { duration, seekVersion } = get();
    const clamped = Math.max(0, Math.min(seconds, duration || seconds));
    set({ currentTime: clamped, seekVersion: seekVersion + 1 });
  },

  seekBy: (deltaSeconds) => {
    const { currentTime, duration, seekVersion } = get();
    const next = Math.max(0, Math.min(currentTime + deltaSeconds, duration || currentTime + deltaSeconds));
    set({ currentTime: next, seekVersion: seekVersion + 1 });
  },

  setCurrentTime: (seconds) => set({ currentTime: seconds }),

  setDuration: (seconds) => set({ duration: seconds }),

  cycleSpeed: () =>
    set((state) => ({
      speedIdx: (state.speedIdx + 1) % AUDIO_SPEEDS.length,
    })),

  toggleMute: () => set((state) => ({ muted: !state.muted })),

  nextTrack: () => {
    const { playlist, activeTrack, isPlaying, seekVersion } = get();
    if (playlist.length === 0) return;
    const idx = activeTrack ? playlist.findIndex((t) => t.id === activeTrack.id) : -1;
    const next = playlist[(idx + 1) % playlist.length];
    set({
      activeTrack: next,
      currentTime: 0,
      duration: next.duration_seconds || 1200,
      isPlaying: isPlaying || true,
      seekVersion: seekVersion + 1,
    });
  },

  prevTrack: () => {
    const { playlist, activeTrack, isPlaying, seekVersion } = get();
    if (playlist.length === 0) return;
    const idx = activeTrack ? playlist.findIndex((t) => t.id === activeTrack.id) : 0;
    const prev = playlist[(idx - 1 + playlist.length) % playlist.length];
    set({
      activeTrack: prev,
      currentTime: 0,
      duration: prev.duration_seconds || 1200,
      isPlaying: isPlaying || true,
      seekVersion: seekVersion + 1,
    });
  },

  toggleMinimize: () => set((state) => ({ isMinimized: !state.isMinimized })),

  closePlayer: () =>
    set({
      isPlaying: false,
      isPlayerVisible: false,
    }),
}));
