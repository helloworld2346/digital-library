import { useEffect, useRef } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AUDIO_SPEEDS, useAudioStore } from '../../store/audioStore';
import { formatDuration } from '../../data/mockLibrary';

export function GlobalAudioPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const activeTrack = useAudioStore((s) => s.activeTrack);
  const isPlaying = useAudioStore((s) => s.isPlaying);
  const currentTime = useAudioStore((s) => s.currentTime);
  const duration = useAudioStore((s) => s.duration);
  const speedIdx = useAudioStore((s) => s.speedIdx);
  const muted = useAudioStore((s) => s.muted);
  const isPlayerVisible = useAudioStore((s) => s.isPlayerVisible);
  const isMinimized = useAudioStore((s) => s.isMinimized);
  const seekVersion = useAudioStore((s) => s.seekVersion);

  const togglePlay = useAudioStore((s) => s.togglePlay);
  const seekTo = useAudioStore((s) => s.seekTo);
  const seekBy = useAudioStore((s) => s.seekBy);
  const setCurrentTime = useAudioStore((s) => s.setCurrentTime);
  const setDuration = useAudioStore((s) => s.setDuration);
  const cycleSpeed = useAudioStore((s) => s.cycleSpeed);
  const toggleMute = useAudioStore((s) => s.toggleMute);
  const nextTrack = useAudioStore((s) => s.nextTrack);
  const prevTrack = useAudioStore((s) => s.prevTrack);
  const toggleMinimize = useAudioStore((s) => s.toggleMinimize);
  const closePlayer = useAudioStore((s) => s.closePlayer);

  const playbackRate = AUDIO_SPEEDS[speedIdx];
  const hasRealAudio = Boolean(activeTrack?.audio_url);

  // Sync HTML5 <audio> playback state when real audio file is available
  useEffect(() => {
    const el = audioRef.current;
    if (!el || !hasRealAudio) return;
    el.playbackRate = playbackRate;
    el.muted = muted;
  }, [playbackRate, muted, hasRealAudio, activeTrack?.id]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !hasRealAudio) return;
    if (isPlaying) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [isPlaying, hasRealAudio, activeTrack?.id]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !hasRealAudio) return;
    if (Math.abs(el.currentTime - currentTime) > 0.75) {
      el.currentTime = currentTime;
    }
  }, [seekVersion, hasRealAudio]); // eslint-disable-line react-hooks/exhaustive-deps

  // Background demo timer fallback when no MP3/M4A file is uploaded yet
  useEffect(() => {
    if (!isPlaying || hasRealAudio || !activeTrack) return;
    const interval = window.setInterval(() => {
      const state = useAudioStore.getState();
      const next = state.currentTime + AUDIO_SPEEDS[state.speedIdx];
      if (next >= state.duration) {
        state.nextTrack();
      } else {
        state.setCurrentTime(next);
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isPlaying, hasRealAudio, activeTrack?.id]);

  if (!activeTrack) return null;

  const progressPct = Math.min(100, Math.max(0, (currentTime / (duration || 1)) * 100));

  return (
    <>
      {hasRealAudio && (
        <audio
          ref={audioRef}
          src={activeTrack.audio_url}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => {
            if (e.currentTarget.duration) {
              setDuration(e.currentTarget.duration);
            }
          }}
          onEnded={nextTrack}
        />
      )}

      {isPlayerVisible && (
        isMinimized ? (
          /* Minimized Floating Pill (Bottom-Left) */
          <div className="fixed bottom-5 left-5 z-40 flex items-center gap-2.5 rounded-xl border border-black/[0.1] bg-white/90 px-3 py-2 shadow-apple-lg backdrop-blur-xl">
            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-black/[0.08]">
              <img
                src={activeTrack.cover_url}
                alt={activeTrack.title}
                className="h-full w-full object-cover"
              />
              {isPlaying && (
                <span className="absolute bottom-1 right-1 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-black/40 animate-pulse" />
              )}
            </div>
            <div className="max-w-[160px] sm:max-w-[210px] min-w-0">
              <p className="truncate text-[12.5px] font-semibold text-apple-ink">
                {activeTrack.title}
              </p>
              <p className="text-[11px] font-mono text-apple-muted">
                {formatDuration(Math.floor(currentTime))} / {formatDuration(Math.floor(duration))}
              </p>
            </div>
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Tạm dừng sách nói' : 'Tiếp tục phát sách nói'}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-ruby-700 text-white hover:bg-ruby-800 transition-colors"
            >
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={toggleMinimize}
              aria-label="Mở rộng trình phát"
              title="Mở rộng"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-apple-muted hover:bg-black/[0.06] hover:text-apple-ink transition-colors"
            >
              <ChevronUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={closePlayer}
              aria-label="Đóng trình phát"
              title="Đóng"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-apple-muted hover:bg-black/[0.06] hover:text-apple-ink transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          /* Full Floating Apple Glassmorphism Media Player Bar */
          <div
            role="region"
            aria-label="Trình phát sách nói trong nền"
            className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-[960px] -translate-x-1/2 overflow-hidden rounded-xl border border-black/[0.1] bg-white/92 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.22)] backdrop-blur-xl"
          >
            {/* Top Interactive Progress Scrubber */}
            <div
              role="slider"
              aria-label="Tiến độ phát sách nói"
              aria-valuemin={0}
              aria-valuemax={Math.floor(duration)}
              aria-valuenow={Math.floor(currentTime)}
              tabIndex={0}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                seekTo(ratio * duration);
              }}
              className="group relative h-1.5 w-full cursor-pointer bg-black/[0.07]"
            >
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full bg-gradient-to-r from-ruby-700 to-amber-500 transition-all duration-200"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:flex-nowrap">
              {/* Left: Track Artwork & Info */}
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-black/[0.08] bg-apple-surface">
                  <img
                    src={activeTrack.cover_url}
                    alt={activeTrack.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute bottom-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-ruby-700 text-white">
                    <Headphones className="h-2.5 w-2.5" />
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        isPlaying ? 'bg-emerald-500 animate-pulse' : 'bg-apple-muted/40'
                      }`}
                    />
                    <p className="truncate text-[13px] font-semibold text-apple-ink">
                      {activeTrack.title}
                    </p>
                  </div>
                  <p className="truncate text-[11.5px] text-apple-muted">
                    {activeTrack.author} -{' '}
                    <span className="font-mono text-apple-ink/75">
                      {formatDuration(Math.floor(currentTime))} / {formatDuration(Math.floor(duration))}
                    </span>
                  </p>
                </div>
              </div>

              {/* Center: Transport Controls */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={prevTrack}
                  aria-label="Bài trước"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-apple-ink/70 hover:bg-black/[0.05] hover:text-apple-ink transition-colors"
                >
                  <SkipBack className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => seekBy(-15)}
                  aria-label="Lùi 15 giây"
                  title="Lùi 15 giây"
                  className="hidden sm:flex h-8 items-center gap-0.5 rounded-lg border border-black/[0.08] bg-apple-surface/80 px-2 text-[11.5px] font-medium text-apple-ink hover:border-ruby-700/30 hover:text-ruby-700 transition-colors"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>15s</span>
                </button>

                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Tạm dừng' : 'Phát'}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-ruby-700 text-white shadow-apple-sm transition-transform hover:bg-ruby-800 hover:scale-[1.04]"
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="h-4 w-4 fill-current ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => seekBy(15)}
                  aria-label="Tua nhanh 15 giây"
                  title="Tua nhanh 15 giây"
                  className="hidden sm:flex h-8 items-center gap-0.5 rounded-lg border border-black/[0.08] bg-apple-surface/80 px-2 text-[11.5px] font-medium text-apple-ink hover:border-ruby-700/30 hover:text-ruby-700 transition-colors"
                >
                  <span>15s</span>
                  <RotateCw className="h-3 w-3" />
                </button>

                <button
                  type="button"
                  onClick={nextTrack}
                  aria-label="Bài tiếp theo"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-apple-ink/70 hover:bg-black/[0.05] hover:text-apple-ink transition-colors"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
              </div>

              {/* Right: Speed, Volume, Minimize, Close */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={cycleSpeed}
                  title="Đổi tốc độ phát"
                  className="rounded-lg border border-black/[0.08] bg-apple-surface/80 px-2 py-1 text-[11.5px] font-semibold text-apple-ink hover:border-ruby-700/30 hover:text-ruby-700 transition-colors"
                >
                  {playbackRate}x
                </button>

                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                  className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg text-apple-muted hover:bg-black/[0.05] hover:text-apple-ink transition-colors"
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={toggleMinimize}
                  aria-label="Thu gọn trình phát"
                  title="Thu gọn"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-apple-muted hover:bg-black/[0.05] hover:text-apple-ink transition-colors"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={closePlayer}
                  aria-label="Đóng trình phát"
                  title="Tắt sách nói"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-apple-muted hover:bg-ruby-50 hover:text-ruby-700 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )
      )}
    </>
  );
}
