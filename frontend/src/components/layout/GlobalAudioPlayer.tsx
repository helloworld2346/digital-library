import { useEffect, useMemo, useRef } from 'react';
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

  const waveBars = useMemo(
    () => [32, 58, 42, 86, 64, 92, 48, 76, 38, 84, 62, 45, 72, 52, 88, 40, 68, 54],
    [],
  );

  // Sync HTMLAudioElement source & play/pause
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !hasRealAudio || !activeTrack?.audio_url) return;

    if (audio.src !== new URL(activeTrack.audio_url, window.location.origin).href) {
      audio.src = activeTrack.audio_url;
      audio.load();
    }
    audio.playbackRate = playbackRate;
    audio.muted = muted;

    if (isPlaying) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [activeTrack?.id, activeTrack?.audio_url, hasRealAudio, isPlaying, playbackRate, muted]);

  // Sync explicit seek requests
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !hasRealAudio) return;
    if (Math.abs(audio.currentTime - currentTime) > 1.2) {
      audio.currentTime = currentTime;
    }
  }, [seekVersion, hasRealAudio]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isPlayerVisible || !activeTrack || !hasRealAudio) {
    return null;
  }

  const progressPct =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <>
      <audio
        ref={audioRef}
        preload="metadata"
        onTimeUpdate={(e) => {
          setCurrentTime(Math.floor(e.currentTarget.currentTime));
        }}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
            setDuration(Math.floor(e.currentTarget.duration));
          }
        }}
        onEnded={() => {
          nextTrack();
        }}
      />

      {isMinimized ? (
        <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2.5 rounded-2xl border border-black/[0.1] bg-white/95 px-3 py-2 shadow-[0_14px_34px_rgba(0,0,0,0.16)] backdrop-blur-xl">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Tạm dừng' : 'Phát'}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-ruby-700 text-white hover:bg-ruby-800 transition-colors"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={toggleMinimize}
            className="flex items-center gap-2 text-left max-w-[180px]"
          >
            <div className="min-w-0">
              <p className="truncate text-[12px] font-semibold text-apple-ink">
                {activeTrack.title}
              </p>
              <p className="truncate text-[10.5px] text-apple-muted">
                {formatDuration(currentTime)} / {formatDuration(duration)}
              </p>
            </div>
            <ChevronUp className="h-4 w-4 shrink-0 text-apple-muted" />
          </button>

          <button
            type="button"
            onClick={closePlayer}
            aria-label="Đóng trình phát"
            className="rounded-lg p-1 text-apple-muted hover:bg-black/5 hover:text-apple-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="fixed inset-x-0 bottom-0 z-50 border-t border-black/[0.08] bg-white/92 backdrop-blur-2xl shadow-[0_-10px_36px_rgba(0,0,0,0.1)]">
          <div className="mx-auto max-w-[1440px] px-4 py-2.5 sm:px-6 lg:px-10">
            {/* Progress scrubber */}
            <div className="mb-2 flex items-center gap-2.5">
              <span className="w-10 text-right font-mono text-[11px] text-apple-muted">
                {formatDuration(currentTime)}
              </span>
              <div className="relative flex-1 h-1.5 rounded-full bg-black/[0.08] overflow-hidden cursor-pointer">
                <div
                  className="h-full rounded-full bg-ruby-700 transition-all duration-150"
                  style={{ width: `${progressPct}%` }}
                />
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, duration)}
                  value={currentTime}
                  onChange={(e) => seekTo(Number(e.target.value))}
                  aria-label="Tiến độ phát"
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </div>
              <span className="w-10 font-mono text-[11px] text-apple-muted">
                {formatDuration(duration)}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Left: Track info */}
              <div className="flex min-w-0 items-center gap-3 sm:max-w-[34%]">
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-black/[0.08] bg-apple-bg">
                  {activeTrack.cover_url ? (
                    <img
                      src={activeTrack.cover_url}
                      alt={activeTrack.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-ruby-700">
                      <Headphones className="h-5 w-5" />
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-semibold text-apple-ink">
                    {activeTrack.title}
                  </p>
                  <p className="truncate text-[11.5px] text-apple-muted">
                    {activeTrack.author || 'Sách nói thư viện'}
                  </p>
                </div>

                {/* Mini animated waveform */}
                <div className="hidden md:flex items-end gap-[2px] h-5 pl-2">
                  {waveBars.map((h, i) => (
                    <span
                      key={i}
                      style={{
                        height: `${isPlaying ? h : 24}%`,
                        transitionDelay: `${(i % 5) * 35}ms`,
                      }}
                      className={`w-[2.5px] rounded-full transition-all duration-300 ${
                        isPlaying ? 'bg-ruby-600' : 'bg-black/15'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Center: Transport controls */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={prevTrack}
                  aria-label="Bài trước"
                  title="Bài trước"
                  className="rounded-lg p-2 text-apple-muted hover:bg-black/5 hover:text-apple-ink transition-colors"
                >
                  <SkipBack className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => seekBy(-15)}
                  aria-label="Lùi 15 giây"
                  title="Lùi 15 giây"
                  className="inline-flex items-center gap-0.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-apple-muted hover:bg-black/5 hover:text-apple-ink transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>15s</span>
                </button>

                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Tạm dừng' : 'Phát'}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-ruby-700 text-white shadow-sm hover:bg-ruby-800 transition-colors"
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
                  className="inline-flex items-center gap-0.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-apple-muted hover:bg-black/5 hover:text-apple-ink transition-colors"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>15s</span>
                </button>

                <button
                  type="button"
                  onClick={nextTrack}
                  aria-label="Bài tiếp theo"
                  title="Bài tiếp theo"
                  className="rounded-lg p-2 text-apple-muted hover:bg-black/5 hover:text-apple-ink transition-colors"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
              </div>

              {/* Right: Speed, Mute, Minimize, Close */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={cycleSpeed}
                  className="rounded-lg border border-black/[0.08] bg-apple-bg px-2.5 py-1 font-mono text-[11.5px] font-semibold text-apple-ink hover:border-ruby-700/30 hover:text-ruby-700 transition-colors"
                >
                  {playbackRate}x
                </button>

                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                  className="rounded-lg p-2 text-apple-muted hover:bg-black/5 hover:text-apple-ink transition-colors"
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={toggleMinimize}
                  aria-label="Thu gọn trình phát"
                  className="rounded-lg p-2 text-apple-muted hover:bg-black/5 hover:text-apple-ink transition-colors"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={closePlayer}
                  aria-label="Đóng trình phát"
                  className="rounded-lg p-2 text-apple-muted hover:bg-black/5 hover:text-apple-ink transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
