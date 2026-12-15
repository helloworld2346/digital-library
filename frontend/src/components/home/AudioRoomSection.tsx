import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Headphones,
  Pause,
  Play,
  Radio,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Resource } from '../../types/api';
import { formatDuration } from '../../data/mockLibrary';
import { AUDIO_SPEEDS, useAudioStore } from '../../store/audioStore';

interface AudioRoomSectionProps {
  audios: Resource[];
}

const WAVE_HEIGHTS = [
  32, 54, 72, 46, 84, 62, 92, 40, 68, 88, 52, 76, 95, 58, 44, 82, 66, 90, 48, 74, 86, 56, 38, 78,
  94, 60, 70, 50, 84, 64, 42, 76, 58, 46, 68, 36, 52, 78, 64, 44,
];

export function AudioRoomSection({ audios }: AudioRoomSectionProps) {
  const navigate = useNavigate();

  const storeActiveTrack = useAudioStore((s) => s.activeTrack);
  const isPlaying = useAudioStore((s) => s.isPlaying);
  const currentTime = useAudioStore((s) => s.currentTime);
  const storeDuration = useAudioStore((s) => s.duration);
  const speedIdx = useAudioStore((s) => s.speedIdx);
  const muted = useAudioStore((s) => s.muted);

  const setPlaylist = useAudioStore((s) => s.setPlaylist);
  const playTrack = useAudioStore((s) => s.playTrack);
  const togglePlay = useAudioStore((s) => s.togglePlay);
  const seekBy = useAudioStore((s) => s.seekBy);
  const seekTo = useAudioStore((s) => s.seekTo);
  const cycleSpeed = useAudioStore((s) => s.cycleSpeed);
  const toggleMute = useAudioStore((s) => s.toggleMute);
  const nextTrack = useAudioStore((s) => s.nextTrack);
  const prevTrack = useAudioStore((s) => s.prevTrack);

  useEffect(() => {
    if (audios.length > 0) {
      setPlaylist(audios);
    }
  }, [audios, setPlaylist]);

  if (audios.length === 0) return null;

  const activeTrack =
    (storeActiveTrack && audios.find((a) => a.id === storeActiveTrack.id)) ||
    storeActiveTrack ||
    audios[0];

  const activeIndex = Math.max(
    0,
    audios.findIndex((a) => a.id === activeTrack.id),
  );
  const isThisTrackCurrent = storeActiveTrack?.id === activeTrack.id;
  const displayedTime = isThisTrackCurrent ? currentTime : 0;
  const duration = isThisTrackCurrent
    ? storeDuration || activeTrack.duration_seconds || 1200
    : activeTrack.duration_seconds || 1200;
  const playbackRate = AUDIO_SPEEDS[speedIdx];
  const progressPct = Math.min(100, Math.max(0, (displayedTime / (duration || 1)) * 100));

  const handleToggleMainPlay = () => {
    if (!isThisTrackCurrent) {
      playTrack(activeTrack, audios);
    } else {
      togglePlay();
    }
  };

  return (
    <section
      className="relative overflow-hidden border-y border-[#E5DEC9] py-16 text-apple-ink"
      style={{
        background:
          'linear-gradient(135deg, #FBF8F2 0%, #F4EFE4 55%, #ECE4D4 100%)',
      }}
    >
      {/* Subtle Warm Acoustic Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 14% 22%, rgba(16, 86, 77, 0.08) 0%, transparent 46%), radial-gradient(circle at 86% 78%, rgba(201, 152, 68, 0.14) 0%, transparent 44%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-widest text-[#14534B]">
              <Radio className="h-3.5 w-3.5" />
              <span>Không gian Sách nói &amp; Phát thanh nội bộ</span>
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-apple-ink sm:text-[26px]">
              Phòng Audio Studio
            </h2>
            <p className="mt-1 text-[13px] text-apple-muted">
              Hỗ trợ phát trong nền khi duyệt sách và tài liệu - tự động tạm dừng khi xem video.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/library/audio')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#14534B]/25 bg-white/85 px-3.5 py-1.5 text-[13px] font-medium text-[#14534B] shadow-apple-sm hover:bg-[#14534B] hover:text-white transition-colors"
          >
            <span>Mở kho sách nói</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Deep Heritage Emerald-Teal Acoustic Console */}
          <div
            className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-[#1D5B53]/40 p-6 text-white shadow-[0_24px_50px_-18px_rgba(13,46,44,0.45)]"
            style={{
              background:
                'linear-gradient(145deg, #0D2E2C 0%, #133E3A 56%, #1B4E47 100%)',
            }}
          >
            {/* Track Info */}
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-xl border border-amber-200/25 bg-black/25 shadow-lg">
                <img
                  src={activeTrack.cover_url}
                  alt={activeTrack.title}
                  className="h-full w-full object-cover"
                />
                <div className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#D9A952] text-[#0D2E2C] shadow-md">
                  <Headphones className="h-3.5 w-3.5" />
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-amber-300/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 border border-amber-300/25">
                    {activeTrack.category_name || 'Sách nói'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-emerald-100/90">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isPlaying && isThisTrackCurrent
                          ? 'bg-emerald-300 animate-pulse'
                          : 'bg-white/30'
                      }`}
                    />
                    {isPlaying && isThisTrackCurrent ? 'Đang phát trong nền' : 'Sẵn sàng phát'}
                  </span>
                </div>
                <h3 className="line-clamp-2 font-serif text-xl font-semibold leading-snug text-white">
                  {activeTrack.title}
                </h3>
                <p className="text-[13px] font-medium text-emerald-100/85">{activeTrack.author}</p>
                <p className="line-clamp-2 text-[12.5px] leading-relaxed text-emerald-100/65">
                  {activeTrack.summary}
                </p>
              </div>
            </div>

            {/* Interactive Acoustic Waveform Visualizer */}
            <div className="mt-6 rounded-xl border border-white/10 bg-black/20 px-4 py-4">
              <div
                className="flex h-16 items-center justify-between gap-[3px] cursor-pointer"
                role="slider"
                aria-label="Thanh sóng âm và tua tiến độ"
                aria-valuemin={0}
                aria-valuemax={Math.floor(duration)}
                aria-valuenow={Math.floor(displayedTime)}
                tabIndex={0}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                  if (!isThisTrackCurrent) {
                    playTrack(activeTrack, audios);
                  }
                  seekTo(ratio * duration);
                }}
              >
                {WAVE_HEIGHTS.map((h, i) => {
                  const barPct = ((i + 1) / WAVE_HEIGHTS.length) * 100;
                  const isPlayed = barPct <= progressPct;
                  return (
                    <span
                      key={i}
                      style={{
                        height: `${h}%`,
                        animationDelay: `${(i % 9) * 0.11}s`,
                        animationDuration: `${0.75 + (i % 5) * 0.16}s`,
                      }}
                      className={`flex-1 rounded-full transition-colors duration-200 ${
                        isPlayed
                          ? 'bg-gradient-to-t from-amber-500 to-amber-200'
                          : 'bg-white/20 hover:bg-amber-200/50'
                      } ${isPlaying && isThisTrackCurrent ? 'audio-wave-bar' : ''}`}
                    />
                  );
                })}
              </div>

              <div className="mt-2.5 flex items-center justify-between text-[11.5px] font-mono text-emerald-100/65">
                <span className="text-amber-200">{formatDuration(Math.floor(displayedTime))}</span>
                <span>{formatDuration(Math.floor(duration))}</span>
              </div>
            </div>

            {/* Transport Controls */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              {/* Speed & Volume */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cycleSpeed}
                  className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-[12px] font-semibold text-white hover:border-amber-300/50 hover:text-amber-200 transition-colors"
                  title="Đổi tốc độ phát"
                >
                  {playbackRate}x
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-emerald-100 hover:text-amber-200 transition-colors"
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              </div>

              {/* Center Transport */}
              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={prevTrack}
                  aria-label="Bài trước"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-emerald-100/80 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <SkipBack className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => seekBy(-15)}
                  aria-label="Lùi 15 giây"
                  title="Lùi 15 giây"
                  className="flex h-9 items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 text-[12px] font-medium text-white hover:border-amber-300/50 hover:text-amber-200 transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>15s</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleMainPlay}
                  aria-label={isPlaying && isThisTrackCurrent ? 'Tạm dừng' : 'Phát sách nói'}
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-[#D9A952] text-[#0D2E2C] shadow-[0_0_24px_rgba(217,169,82,0.45)] transition-all duration-200 ease-apple hover:bg-amber-300 hover:scale-[1.05]"
                >
                  {isPlaying && isThisTrackCurrent ? (
                    <Pause className="h-5 w-5 fill-current" />
                  ) : (
                    <Play className="h-5 w-5 fill-current ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => seekBy(15)}
                  aria-label="Tua nhanh 15 giây"
                  title="Tua nhanh 15 giây"
                  className="flex h-9 items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 text-[12px] font-medium text-white hover:border-amber-300/50 hover:text-amber-200 transition-colors"
                >
                  <span>15s</span>
                  <RotateCw className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={nextTrack}
                  aria-label="Bài tiếp theo"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-emerald-100/80 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
              </div>

              <span className="hidden sm:inline-block text-[12px] font-medium text-emerald-100/70">
                {activeIndex + 1} / {audios.length}
              </span>
            </div>
          </div>

          {/* Right: Warm Ivory Playlist Card */}
          <div className="lg:col-span-5 flex flex-col rounded-xl border border-[#DFD6C3] bg-white/95 p-4 shadow-apple-sm">
            <div className="mb-3 flex items-center justify-between px-1">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-[#14534B]">
                Danh sách phát ({audios.length})
              </span>
              <span className="text-[11.5px] text-apple-muted">Bấm để phát nền</span>
            </div>

            <div className="space-y-2">
              {audios.map((item) => {
                const isSelected = item.id === activeTrack.id;
                const isItemPlaying = isSelected && isPlaying && isThisTrackCurrent;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => playTrack(item, audios)}
                    className={`group flex w-full items-center gap-3.5 rounded-lg border p-3 text-left transition-all duration-200 ease-apple ${
                      isSelected
                        ? 'border-[#14534B]/35 bg-[#EFF7F5] shadow-apple-sm'
                        : 'border-black/[0.06] bg-[#FAF8F4] hover:border-[#14534B]/25 hover:bg-white'
                    }`}
                  >
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-black/[0.08] bg-apple-surface">
                      <img
                        src={item.cover_url}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                      <div
                        className={`absolute inset-0 flex items-center justify-center transition-colors ${
                          isSelected
                            ? 'bg-[#0D2E2C]/75 text-amber-200'
                            : 'bg-black/30 text-white opacity-85 group-hover:bg-[#0D2E2C]/70'
                        }`}
                      >
                        {isItemPlaying ? (
                          <Pause className="h-4 w-4 fill-current" />
                        ) : (
                          <Play className="h-4 w-4 fill-current ml-0.5" />
                        )}
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`line-clamp-1 text-[13.5px] font-semibold ${
                          isSelected
                            ? 'text-[#0D2E2C]'
                            : 'text-apple-ink group-hover:text-[#14534B]'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="mt-0.5 truncate text-[12px] text-apple-muted">{item.author}</p>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-apple-muted">
                        <span className="font-medium text-[#14534B]">
                          {item.category_name || 'Audio'}
                        </span>
                        <span>-</span>
                        <span className="font-mono">{formatDuration(item.duration_seconds)}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
