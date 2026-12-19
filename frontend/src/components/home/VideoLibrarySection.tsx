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
import { SectionHeading } from '../common/SectionHeading';

interface VideoLibrarySectionProps {
  videos: Resource[];
}

export function VideoLibrarySection({ videos }: VideoLibrarySectionProps) {
  const navigate = useNavigate();
  const pauseAudioForVideo = useAudioStore((s) => s.pauseForVideo);

  const initialVideo = videos.find((v) => v.is_featured) || videos[0] || null;
  const [selectedId, setSelectedId] = useState<string | null>(initialVideo?.id ?? null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [muted, setMuted] = useState(false);

  const activeVideo = videos.find((v) => v.id === selectedId) || initialVideo;
  const gridVideos = activeVideo
    ? videos.filter((v) => v.id !== activeVideo.id).slice(0, 4)
    : [];

  const duration = activeVideo?.duration_seconds || 600;
  const hasRealVideo = Boolean(activeVideo?.video_url);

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
    setIsPlaying(true);
  };

  return (
    <section
      className="relative overflow-hidden border-y border-black/[0.06] py-9 sm:py-10 text-apple-ink"
      style={{
        background:
          'linear-gradient(180deg, #F1F5F9 0%, #FFFFFF 55%, #F4F6F9 100%)',
        backgroundImage:
          'radial-gradient(rgba(15, 23, 42, 0.05) 1px, transparent 1px), linear-gradient(180deg, #F1F5F9 0%, #FFFFFF 55%, #F4F6F9 100%)',
        backgroundSize: '24px 24px, 100% 100%',
      }}
    >
      <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <SectionHeading
          eyebrow="Phòng chiếu Tư liệu & Bài giảng trực quan"
          title="Thư viện Videos"
          icon={<Tv className="h-3.5 w-3.5" />}
        />

        {/* Spotlight Split Card: Inline Player (Left) + Editorial Info (Right) */}
        <div className="mt-5 grid grid-cols-1 overflow-hidden rounded-lg border border-black/[0.08] bg-white shadow-apple-md lg:grid-cols-12">
          {/* Left: 16:9 Inline Video Stage */}
          <div className="lg:col-span-7 relative aspect-[16/9] w-full bg-black">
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
                {activeVideo.cover_url ? (
                  <img
                    src={activeVideo.cover_url}
                    alt={activeVideo.title}
                    onClick={toggleVideoPlay}
                    className="h-full w-full cursor-pointer object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-slate-900 text-slate-500">
                    <Film className="h-12 w-12" />
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

                {!isPlaying && (
                  <button
                    type="button"
                    onClick={toggleVideoPlay}
                    aria-label="Phát video"
                    className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-ruby-700/95 text-white shadow-lg ring-4 ring-white/20 backdrop-blur-sm transition-transform hover:scale-105 hover:bg-ruby-800"
                  >
                    <Play className="ml-0.5 h-6 w-6 fill-white" />
                  </button>
                )}

                {/* Sleek Floating Control Bar */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/65 to-transparent px-4 pb-3 pt-7 text-white">
                  <div className="mb-2 h-1 w-full overflow-hidden rounded-full bg-white/25">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#EF4444] to-[#F59E0B] transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={toggleVideoPlay}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 hover:bg-ruby-700 transition-colors"
                      >
                        {isPlaying ? (
                          <Pause className="h-3.5 w-3.5" />
                        ) : (
                          <Play className="ml-0.5 h-3.5 w-3.5 fill-white" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCurrentTime((t) => Math.max(0, t - 10))}
                        className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 hover:bg-white/20"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span className="font-mono text-[10px]">10s</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCurrentTime((t) => Math.min(duration, t + 10))}
                        className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 hover:bg-white/20"
                      >
                        <RotateCw className="h-3 w-3" />
                        <span className="font-mono text-[10px]">10s</span>
                      </button>
                      <span className="font-mono text-[10.5px] text-white/85">
                        {formatDuration(currentTime)} / {formatDuration(duration)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setMuted((m) => !m)}
                      className="rounded-md bg-white/10 p-1.5 hover:bg-white/20"
                      aria-label={muted ? 'Bật tiếng' : 'Tắt tiếng'}
                    >
                      {muted ? (
                        <VolumeX className="h-3.5 w-3.5 text-amber-300" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Right: Editorial Details Panel */}
          <div className="lg:col-span-5 flex flex-col justify-between p-5 sm:p-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {activeVideo.is_featured && (
                  <span className="rounded bg-ruby-700 px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-white">
                    Nổi bật
                  </span>
                )}
                <span className="rounded bg-apple-surface px-2 py-0.5 text-[11px] font-semibold text-ruby-700">
                  {activeVideo.category_name || 'Video tư liệu'}
                </span>
              </div>

              <h3 className="mt-3 text-lg font-bold leading-snug text-apple-ink sm:text-xl">
                {activeVideo.title}
              </h3>

              {activeVideo.summary && (
                <p className="mt-2.5 line-clamp-3 text-[13.5px] leading-relaxed text-apple-muted">
                  {activeVideo.summary}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-4 text-[12px] text-apple-muted">
                {activeVideo.author && (
                  <span className="font-medium text-apple-ink/85">
                    {activeVideo.author}
                  </span>
                )}
                {activeVideo.duration_seconds ? (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-ruby-700" />
                    {formatDuration(activeVideo.duration_seconds)}
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5 text-ruby-700" />
                  {(activeVideo.view_count || 0).toLocaleString('vi-VN')} lượt xem
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-black/[0.06] pt-4">
              <button
                type="button"
                onClick={toggleVideoPlay}
                className="inline-flex items-center gap-1.5 rounded-lg bg-ruby-700 px-4 py-2 text-[13px] font-semibold text-white shadow-apple-sm hover:bg-ruby-800 transition-colors"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-white" />}
                <span>{isPlaying ? 'Tạm dừng' : 'Phát ngay'}</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/library/videos')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-black/[0.1] bg-white px-3.5 py-2 text-[13px] font-medium text-apple-ink hover:border-ruby-700/30 hover:text-ruby-700 transition-colors"
              >
                <span>Mở kho video</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom 4-Column Video Grid */}
        {gridVideos.length > 0 && (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {gridVideos.map((vid) => (
              <button
                key={vid.id}
                type="button"
                onClick={() => handleSelectVideo(vid)}
                className="group flex flex-col overflow-hidden rounded-lg border border-black/[0.08] bg-white text-left shadow-apple-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-ruby-700/35 hover:shadow-apple-md"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-black">
                  {vid.cover_url ? (
                    <img
                      src={vid.cover_url}
                      alt={vid.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-white/40">
                      <Film className="h-6 w-6" />
                    </div>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-90 transition-opacity group-hover:opacity-100">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white ring-1 ring-white/40 transition-transform group-hover:scale-110 group-hover:bg-ruby-700">
                      <Play className="ml-0.5 h-4 w-4 fill-white" />
                    </span>
                  </div>
                  {vid.duration_seconds ? (
                    <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] text-white">
                      {formatDuration(vid.duration_seconds)}
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-1 flex-col p-3.5">
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-ruby-700">
                    {vid.category_name || 'Video'}
                  </span>
                  <h4 className="mt-1 line-clamp-2 text-[13.5px] font-semibold leading-snug text-apple-ink group-hover:text-ruby-700 transition-colors">
                    {vid.title}
                  </h4>
                  <p className="mt-auto pt-2 text-[11.5px] text-apple-muted">
                    {vid.author || 'Truyền hình Sư đoàn 5'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
