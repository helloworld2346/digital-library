import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Eye,
  Film,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Tv,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Resource } from '../../types/api';
import { formatDuration } from '../../data/mockLibrary';
import { useAudioStore } from '../../store/audioStore';

interface VideoLibrarySectionProps {
  videos: Resource[];
}

export function VideoLibrarySection({ videos }: VideoLibrarySectionProps) {
  const navigate = useNavigate();
  const pauseAudioForVideo = useAudioStore((s) => s.pauseForVideo);

  // Pick Admin-featured video first, otherwise latest video (index 0)
  const initialVideo = videos.find((v) => v.is_featured) || videos[0] || null;
  const [selectedId, setSelectedId] = useState<string | null>(initialVideo?.id ?? null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [muted, setMuted] = useState(false);

  const activeVideo = videos.find((v) => v.id === selectedId) || initialVideo;
  const playlistVideos = activeVideo ? videos.filter((v) => v.id !== activeVideo.id) : [];

  const duration = activeVideo?.duration_seconds || 600;
  const hasRealVideo = Boolean(activeVideo?.video_url);

  // Inline demo playback simulation when no MP4 is uploaded yet
  useEffect(() => {
    if (!isPlaying || hasRealVideo || !activeVideo) return;
    const timer = window.setInterval(() => {
      setCurrentTime((prev) => {
        if (prev + 1 >= duration) {
          setIsPlaying(false);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying, hasRealVideo, duration, activeVideo]);

  if (!activeVideo) return null;

  const progressPct = Math.min(100, Math.max(0, (currentTime / duration) * 100));

  const toggleVideoPlay = () => {
    setIsPlaying((prev) => {
      const next = !prev;
      if (next) {
        pauseAudioForVideo();
      }
      return next;
    });
  };

  const handleSelectVideo = (video: Resource) => {
    pauseAudioForVideo();
    setSelectedId(video.id);
    setCurrentTime(0);
    setIsPlaying(true); // Play immediately inline without modal
  };

  return (
    <section
      className="relative overflow-hidden border-y border-white/10 py-16 text-white"
      style={{
        background:
          'linear-gradient(135deg, #0E1626 0%, #152238 55%, #1A2842 100%)',
      }}
    >
      {/* Subtle Slate-Blue Cinema Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 18% 25%, rgba(56, 189, 248, 0.12) 0%, transparent 45%), radial-gradient(circle at 82% 80%, rgba(200, 30, 30, 0.14) 0%, transparent 48%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {/* Cinema Section Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-widest text-sky-300">
              <Tv className="h-3.5 w-3.5" />
              <span>Phòng chiếu Tư liệu &amp; Bài giảng trực quan</span>
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-[26px]">
              Thư viện Videos
            </h2>
          </div>

          <button
            type="button"
            onClick={() => navigate('/library/videos')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[13px] font-medium text-sky-200 hover:bg-white/[0.12] transition-colors"
          >
            <span>Mở kho video</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Cinema Theater Stage: Widescreen Player (Left) + Numbered Up-Next Queue (Right) */}
        <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Frameless Widescreen Inline Player */}
          <div className="lg:col-span-8 flex flex-col overflow-hidden rounded-xl border border-white/[0.12] bg-[#090F1A] shadow-[0_28px_60px_-20px_rgba(0,0,0,0.65)]">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-black">
              {hasRealVideo ? (
                <video
                  key={activeVideo.id}
                  src={activeVideo.video_url}
                  poster={activeVideo.cover_url}
                  controls
                  autoPlay={isPlaying}
                  muted={muted}
                  playsInline
                  onPlay={() => {
                    pauseAudioForVideo();
                    setIsPlaying(true);
                  }}
                  onPause={() => setIsPlaying(false)}
                  className="h-full w-full object-contain bg-black"
                />
              ) : (
                <>
                  <img
                    src={activeVideo.cover_url}
                    alt={activeVideo.title}
                    className={`h-full w-full object-cover transition-all duration-700 ${
                      isPlaying ? 'scale-[1.03] opacity-65' : 'opacity-85'
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#090F1A]/95 via-black/25 to-black/25" />

                  {/* Top Cinema Status Badges */}
                  <div className="absolute left-4 top-4 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-ruby-700/95 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
                      <Film className="h-3 w-3" />
                      {activeVideo.is_featured ? 'Tiêu điểm phòng chiếu' : 'Đang chiếu trực tiếp'}
                    </span>
                    {isPlaying && (
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-black/65 px-2.5 py-1 text-[11px] font-medium text-sky-200 backdrop-blur-sm">
                        <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                        Đang phát
                      </span>
                    )}
                  </div>

                  {/* Center Play/Pause Overlay Button */}
                  <button
                    type="button"
                    onClick={toggleVideoPlay}
                    aria-label={isPlaying ? 'Tạm dừng video' : 'Phát video'}
                    className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-ruby-700 shadow-apple-lg transition-all duration-300 ease-apple hover:scale-105 ${
                      isPlaying ? 'opacity-0 hover:opacity-100' : 'opacity-100'
                    }`}
                  >
                    {isPlaying ? (
                      <Pause className="h-7 w-7 fill-current" />
                    ) : (
                      <Play className="h-7 w-7 fill-current ml-1" />
                    )}
                  </button>

                  {/* Inline Bottom Media Controls Bar */}
                  <div className="absolute inset-x-0 bottom-0 px-4 pb-3.5 pt-6">
                    <div
                      role="slider"
                      aria-label="Tiến độ video"
                      aria-valuemin={0}
                      aria-valuemax={duration}
                      aria-valuenow={currentTime}
                      tabIndex={0}
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                        setCurrentTime(Math.floor(ratio * duration));
                      }}
                      className="group mb-3 h-1.5 w-full cursor-pointer overflow-hidden rounded-full bg-white/20"
                    >
                      <div
                        style={{ width: `${progressPct}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 to-ruby-500 transition-all duration-200"
                      />
                    </div>

                    <div className="flex items-center justify-between text-white">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={toggleVideoPlay}
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 hover:bg-white/25 transition-colors"
                          aria-label={isPlaying ? 'Tạm dừng' : 'Phát'}
                        >
                          {isPlaying ? (
                            <Pause className="h-4 w-4 fill-current" />
                          ) : (
                            <Play className="h-4 w-4 fill-current ml-0.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentTime((t) => Math.max(0, t - 10))}
                          className="flex h-8 items-center gap-1 rounded-lg bg-white/10 px-2 text-[11.5px] hover:bg-white/20 transition-colors"
                          title="Lùi 10 giây"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>10s</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentTime((t) => Math.min(duration, t + 10))}
                          className="flex h-8 items-center gap-1 rounded-lg bg-white/10 px-2 text-[11.5px] hover:bg-white/20 transition-colors"
                          title="Tua 10 giây"
                        >
                          <span>10s</span>
                          <RotateCw className="h-3.5 w-3.5" />
                        </button>
                        <span className="ml-1 font-mono text-[12px] text-white/85">
                          {formatDuration(currentTime)} / {formatDuration(duration)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setMuted((m) => !m)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
                        aria-label={muted ? 'Bật tiếng' : 'Tắt tiếng'}
                      >
                        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Dark Cinema Caption Bar */}
            <div className="border-t border-white/[0.08] bg-white/[0.03] px-5 py-4">
              <div className="flex flex-wrap items-center gap-2.5 text-[12px] text-slate-300">
                <span className="rounded-md bg-sky-400/15 px-2.5 py-0.5 font-semibold text-sky-200 border border-sky-400/25">
                  {activeVideo.category_name || 'Video'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {formatDuration(activeVideo.duration_seconds)}
                </span>
                <span className="text-slate-500">-</span>
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5 text-slate-400" />
                  {activeVideo.view_count.toLocaleString('vi-VN')} lượt xem
                </span>
                {activeVideo.author && (
                  <>
                    <span className="text-slate-500">-</span>
                    <span className="text-slate-300">{activeVideo.author}</span>
                  </>
                )}
              </div>

              <h3 className="mt-2.5 text-lg font-semibold leading-snug text-white">
                {activeVideo.title}
              </h3>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-300/80">
                {activeVideo.summary}
              </p>
            </div>
          </div>

          {/* Right: Numbered Up-Next Cinema Queue */}
          <div className="lg:col-span-4 flex flex-col rounded-xl border border-white/[0.1] bg-white/[0.04] p-4 backdrop-blur-md">
            <div className="mb-3 flex items-center justify-between border-b border-white/[0.08] pb-2.5 px-1">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-sky-200">
                Chiếu tiếp theo ({playlistVideos.length})
              </span>
              <span className="text-[11.5px] text-slate-400">Bấm để đổi &amp; phát ngay</span>
            </div>

            <div className="space-y-2.5 overflow-y-auto lg:max-h-[475px] pr-0.5">
              {playlistVideos.map((vid, idx) => (
                <button
                  key={vid.id}
                  type="button"
                  onClick={() => handleSelectVideo(vid)}
                  className="group flex w-full items-start gap-3 rounded-lg border border-white/[0.07] bg-white/[0.03] p-2.5 text-left transition-all duration-200 ease-apple hover:border-sky-400/35 hover:bg-white/[0.09]"
                >
                  <span className="mt-1 w-5 shrink-0 font-mono text-[11px] font-semibold text-slate-400 group-hover:text-sky-300">
                    {String(idx + 1).padStart(2, '0')}
                  </span>

                  <div className="relative aspect-[16/10] w-28 shrink-0 overflow-hidden rounded-md bg-black/60 border border-white/10">
                    <img
                      src={vid.cover_url}
                      alt={vid.title}
                      className="h-full w-full object-cover opacity-85 transition-transform duration-300 group-hover:scale-105 group-hover:opacity-100"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-ruby-700/45 transition-colors">
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-ruby-700 shadow-sm">
                        <Play className="h-3 w-3 fill-current ml-0.5" />
                      </div>
                    </div>
                    <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-white">
                      {formatDuration(vid.duration_seconds)}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-sky-300">
                      {vid.category_name || 'Video'}
                    </p>
                    <h4 className="mt-0.5 line-clamp-2 text-[13px] font-semibold leading-snug text-white group-hover:text-sky-200 transition-colors">
                      {vid.title}
                    </h4>
                    <p className="mt-1 truncate text-[11px] text-slate-400">{vid.author}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
