import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Eye,
  Film,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Star,
  Tv,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useResources } from '../../api/library';
import { formatDuration } from '../../data/mockLibrary';
import { useAudioStore } from '../../store/audioStore';
import { QuickLookupColumn } from './QuickLookupColumn';

const SPEED_OPTIONS = [1, 1.25, 1.5, 2];

function formatReadCount(count: number): string {
  if (count >= 1000) {
    const k = (count / 1000).toFixed(1).replace(/\.0$/, '');
    return `${k}K`;
  }
  return count.toLocaleString('vi-VN');
}

export function HomeTopSection() {
  const navigate = useNavigate();
  const pauseAudioForVideo = useAudioStore((s) => s.pauseForVideo);

  const { data: videos = [] } = useResources({ section: 'videos', limit: 12 });
  const { data: books = [] } = useResources({ section: 'books', limit: 24 });

  const displayVideos = [...videos].sort(
    (a, b) => Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured))
  );
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const playerShellRef = useRef<HTMLDivElement>(null);
  const videoElRef = useRef<HTMLVideoElement>(null);

  const activeVideo =
    displayVideos.find((v) => v.id === selectedVideoId) || displayVideos[0] || null;
  const trackVideos =
    displayVideos.length > 0 ? [...displayVideos, ...displayVideos] : [];

  const effectiveDuration = duration || activeVideo?.duration_seconds || 0;
  const progressPercent =
    effectiveDuration > 0 ? Math.min(100, (currentTime / effectiveDuration) * 100) : 0;

  useEffect(() => {
    setCurrentTime(0);
    setDuration(activeVideo?.duration_seconds || 0);
  }, [activeVideo?.id, activeVideo?.duration_seconds]);

  useEffect(() => {
    const v = videoElRef.current;
    if (!v) return;
    v.playbackRate = playbackRate;
    v.volume = isMuted ? 0 : volume;
    v.muted = isMuted;
  }, [playbackRate, volume, isMuted, activeVideo?.id, isPlaying]);

  useEffect(() => {
    if (!isPlaying || activeVideo?.video_url) return;
    const id = window.setInterval(() => {
      setCurrentTime((t) => {
        const next = t + playbackRate;
        if (effectiveDuration > 0 && next >= effectiveDuration) {
          setIsPlaying(false);
          return effectiveDuration;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, activeVideo?.video_url, playbackRate, effectiveDuration]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Auto-scrolling video carousel (left-to-right, pause on hover, mouse drag)
  const carouselRef = useRef<HTMLDivElement>(null);
  const isHoveredRef = useRef(false);
  const isDraggingRef = useRef(false);
  const dragDistanceRef = useRef(0);
  const startXRef = useRef(0);
  const startScrollLeftRef = useRef(0);
  const [draggingUI, setDraggingUI] = useState(false);

  useEffect(() => {
    const el = carouselRef.current;
    if (!el || displayVideos.length === 0) return;

    if (el.scrollLeft === 0 && el.scrollWidth > el.clientWidth) {
      el.scrollLeft = el.scrollWidth / 2;
    }

    let rafId = 0;
    const speed = 0.45;

    const tick = () => {
      if (!isHoveredRef.current && !isDraggingRef.current) {
        el.scrollLeft -= speed;
        const half = el.scrollWidth / 2;
        if (half > 0 && el.scrollLeft <= 0) {
          el.scrollLeft += half;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [displayVideos.length]);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = carouselRef.current;
    if (!el) return;
    isDraggingRef.current = true;
    setDraggingUI(true);
    dragDistanceRef.current = 0;
    startXRef.current = e.pageX - el.offsetLeft;
    startScrollLeftRef.current = el.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || !carouselRef.current) return;
    e.preventDefault();
    const x = e.pageX - carouselRef.current.offsetLeft;
    const delta = x - startXRef.current;
    dragDistanceRef.current = Math.abs(delta);
    carouselRef.current.scrollLeft = startScrollLeftRef.current - delta * 1.15;
  };

  const stopDrag = () => {
    isDraggingRef.current = false;
    setDraggingUI(false);
  };

  const topBooks = [...books]
    .sort((a, b) => (b.view_count || 0) - (a.view_count || 0))
    .slice(0, 5);
  const topOneBook = topBooks[0] || null;
  const runnerUpBooks = topBooks.slice(1);

  const handleSelectVideo = (id: string) => {
    if (dragDistanceRef.current > 6) return;
    pauseAudioForVideo();
    setSelectedVideoId(id);
    setIsPlaying(true);
  };

  const togglePlay = () => {
    setIsPlaying((prev) => {
      const next = !prev;
      if (next) {
        pauseAudioForVideo();
        videoElRef.current?.play().catch(() => {});
      } else {
        videoElRef.current?.pause();
      }
      return next;
    });
  };

  const skipBy = (seconds: number) => {
    const next = Math.max(0, Math.min(effectiveDuration || 0, currentTime + seconds));
    if (videoElRef.current) {
      videoElRef.current.currentTime = next;
    }
    setCurrentTime(next);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    if (videoElRef.current) {
      videoElRef.current.currentTime = next;
    }
    setCurrentTime(next);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    setVolume(next);
    if (next > 0 && isMuted) setIsMuted(false);
    if (next === 0) setIsMuted(true);
  };

  const cycleSpeed = () => {
    setPlaybackRate((prev) => {
      const idx = SPEED_OPTIONS.indexOf(prev);
      return SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    });
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (playerShellRef.current?.requestFullscreen) {
        await playerShellRef.current.requestFullscreen();
      }
    } catch {
      // Ignore if browser blocks fullscreen
    }
  };

  return (
    <section className="relative overflow-hidden border-b border-black/[0.06] bg-gradient-to-b from-[#F5F5F7] to-white py-4 sm:py-5">
      {/* Subtle Heritage Trong Dong Watermarks */}
      <img
        src="/assets/trong-dong.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -left-36 top-4 h-[420px] w-[420px] select-none object-contain opacity-[0.045]"
      />
      <img
        src="/assets/trong-dong.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -right-36 bottom-0 h-[420px] w-[420px] select-none object-contain opacity-[0.045]"
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 divide-y divide-black/[0.06] rounded-lg border border-black/[0.08] bg-white shadow-apple-sm lg:grid-cols-[240px_minmax(0,1fr)_270px] lg:divide-x lg:divide-y-0 xl:grid-cols-[260px_minmax(0,1fr)_290px]">
          {/* Left Column */}
          <QuickLookupColumn />

          {/* Center Column (Inline Video Player Only — No Mini-Player) */}
          <div className="flex flex-col bg-white p-3 sm:p-3.5">
            {activeVideo ? (
              <div className="flex flex-1 flex-col justify-between gap-2.5">
                <div
                  ref={playerShellRef}
                  className="relative flex aspect-[16/9] w-full flex-col overflow-hidden rounded-[4px] bg-black"
                >
                  <div className="relative flex-1 min-h-0 w-full bg-black">
                    {activeVideo.video_url ? (
                      <video
                        ref={videoElRef}
                        key={activeVideo.id}
                        src={activeVideo.video_url}
                        poster={activeVideo.cover_url}
                        playsInline
                        onClick={togglePlay}
                        onPlay={() => {
                          pauseAudioForVideo();
                          setIsPlaying(true);
                        }}
                        onPause={() => setIsPlaying(false)}
                        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                        onLoadedMetadata={(e) => {
                          if (Number.isFinite(e.currentTarget.duration)) {
                            setDuration(e.currentTarget.duration);
                          }
                        }}
                        className="h-full w-full cursor-pointer object-contain bg-black"
                      />
                    ) : (
                      <>
                        {activeVideo.cover_url ? (
                          <img
                            src={activeVideo.cover_url}
                            alt={activeVideo.title}
                            onClick={togglePlay}
                            className="h-full w-full cursor-pointer object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-slate-900 text-slate-500">
                            <Tv className="h-12 w-12" />
                          </div>
                        )}
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                      </>
                    )}

                    {!isPlaying && (
                      <button
                        type="button"
                        onClick={togglePlay}
                        aria-label="Phát video"
                        className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-ruby-700/95 text-white shadow-lg ring-4 ring-white/20 backdrop-blur-sm transition-transform hover:scale-105 hover:bg-ruby-800"
                      >
                        <Play className="ml-0.5 h-6 w-6 fill-white" />
                      </button>
                    )}
                  </div>

                  {/* Sleek Apple TV+ / Plyr-Inspired Floating Control Dock */}
                  <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/65 to-transparent px-3.5 pb-2.5 pt-8 text-white">
                    {/* Interactive Progress Track with Glowing Thumb */}
                    <div className="group/seek relative mb-2 flex h-3 items-center">
                      <div className="h-1 w-full overflow-hidden rounded-full bg-white/25 transition-all group-hover/seek:h-1.5">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#EF4444] to-[#F59E0B]"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                      <span
                        aria-hidden="true"
                        style={{ left: `calc(${progressPercent}% - 5px)` }}
                        className="pointer-events-none absolute h-2.5 w-2.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.85)] opacity-0 transition-opacity group-hover/seek:opacity-100"
                      />
                      <input
                        type="range"
                        min={0}
                        max={effectiveDuration || 100}
                        step={1}
                        value={Math.min(currentTime, effectiveDuration || 100)}
                        onChange={handleSeek}
                        aria-label="Tua video"
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={togglePlay}
                          title={isPlaying ? 'Tạm dừng' : 'Phát'}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-[#B91C1C]"
                        >
                          {isPlaying ? (
                            <Pause className="h-3.5 w-3.5" />
                          ) : (
                            <Play className="ml-0.5 h-3.5 w-3.5 fill-white" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => skipBy(-10)}
                          title="Lùi lại 10 giây"
                          className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-white/90 backdrop-blur-sm transition-colors hover:bg-white/20 hover:text-white"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span className="font-mono text-[10px]">10s</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => skipBy(10)}
                          title="Tiến tới 10 giây"
                          className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-white/90 backdrop-blur-sm transition-colors hover:bg-white/20 hover:text-white"
                        >
                          <RotateCw className="h-3 w-3" />
                          <span className="font-mono text-[10px]">10s</span>
                        </button>

                        <span className="hidden sm:inline rounded-md bg-black/40 px-2 py-0.5 font-mono text-[10.5px] text-white/85 ml-1">
                          {formatDuration(Math.floor(currentTime))} /{' '}
                          {formatDuration(Math.floor(effectiveDuration))}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Custom Styled Volume Slider */}
                        <div className="flex items-center gap-1.5 rounded-md bg-white/10 px-2 py-1 backdrop-blur-sm">
                          <button
                            type="button"
                            onClick={() => setIsMuted((m) => !m)}
                            title={isMuted ? 'Bật tiếng' : 'Tắt tiếng'}
                            className="text-white/90 hover:text-white"
                          >
                            {isMuted || volume === 0 ? (
                              <VolumeX className="h-3.5 w-3.5 text-amber-300" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                          </button>

                          <div className="relative hidden sm:flex h-3 w-14 items-center">
                            <div className="h-1 w-full overflow-hidden rounded-full bg-white/25">
                              <div
                                className="h-full rounded-full bg-white"
                                style={{ width: `${(isMuted ? 0 : volume) * 100}%` }}
                              />
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={1}
                              step={0.05}
                              value={isMuted ? 0 : volume}
                              onChange={handleVolumeChange}
                              aria-label="Âm lượng"
                              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={cycleSpeed}
                          title="Đổi tốc độ phát"
                          className="rounded-md bg-white/10 px-2 py-1 font-mono text-[10.5px] font-semibold text-amber-200 backdrop-blur-sm transition-colors hover:bg-white/20"
                        >
                          {playbackRate}x
                        </button>

                        <button
                          type="button"
                          onClick={toggleFullscreen}
                          title={isFullscreen ? 'Thu nhỏ màn hình' : 'Phóng to toàn màn hình'}
                          className="flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-white/90 backdrop-blur-sm transition-colors hover:bg-white/20 hover:text-white"
                        >
                          {isFullscreen ? (
                            <Minimize2 className="h-3.5 w-3.5" />
                          ) : (
                            <Maximize2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Active Video Info Row */}
                <div className="flex items-center justify-between gap-3 px-0.5">
                  <div className="min-w-0">
                    <h2 className="truncate text-[14px] font-semibold text-apple-ink">
                      {activeVideo.title}
                    </h2>
                    <p className="truncate text-[11.5px] text-apple-muted">
                      {activeVideo.author || 'Truyền hình Sư đoàn 5'}
                      {activeVideo.category_name ? ` - ${activeVideo.category_name}` : ''}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-[4px] bg-apple-surface px-2 py-0.5 text-[11px] font-medium text-apple-muted">
                    <Eye className="h-3 w-3 text-ruby-700" />
                    {(activeVideo.view_count || 0).toLocaleString('vi-VN')}
                  </span>
                </div>

                {/* Auto-Scrolling Video Carousel (Left-to-Right) */}
                {trackVideos.length > 0 && (
                  <div
                    ref={carouselRef}
                    onMouseEnter={() => {
                      isHoveredRef.current = true;
                    }}
                    onMouseLeave={() => {
                      isHoveredRef.current = false;
                      stopDrag();
                    }}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={stopDrag}
                    className={`flex gap-2 overflow-x-auto select-none pb-0.5 no-scrollbar ${
                      draggingUI ? 'cursor-grabbing' : 'cursor-grab'
                    }`}
                  >
                    {trackVideos.map((vid, idx) => {
                      const originalIndex = idx % displayVideos.length;
                      const isActiveVid = activeVideo.id === vid.id;
                      return (
                        <button
                          key={`${vid.id}-${idx}`}
                          type="button"
                          onClick={() => handleSelectVideo(vid.id)}
                          className={`group w-[180px] shrink-0 rounded-[4px] border p-1.5 text-left transition-colors ${
                            isActiveVid
                              ? 'border-ruby-700/45 bg-ruby-50/60'
                              : 'border-black/[0.08] bg-apple-surface/60 hover:border-ruby-700/30 hover:bg-white'
                          }`}
                        >
                          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[3px] bg-black">
                            {vid.cover_url ? (
                              <img
                                src={vid.cover_url}
                                alt={vid.title}
                                draggable={false}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-white/35">
                                <Film className="h-4 w-4" />
                              </div>
                            )}
                            <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-white ring-1 ring-white/40 transition-transform group-hover:scale-110">
                                <Play className="ml-0.5 h-2.5 w-2.5 fill-white" />
                              </span>
                            </div>
                            {vid.duration_seconds ? (
                              <span className="absolute bottom-1 right-1 rounded-[2px] bg-black/80 px-1 py-0.5 font-mono text-[9.5px] text-white">
                                {formatDuration(vid.duration_seconds)}
                              </span>
                            ) : null}
                          </div>
                          <p
                            className={`mt-1 line-clamp-1 text-[11.5px] font-medium transition-colors ${
                              isActiveVid
                                ? 'text-ruby-700 font-semibold'
                                : 'text-apple-ink/90 group-hover:text-ruby-700'
                            }`}
                          >
                            {String(originalIndex + 1).padStart(2, '0')}. {vid.title}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-1 items-center justify-center p-10 text-sm text-apple-muted">
                Chưa có video nổi bật nào.
              </div>
            )}
          </div>

          {/* Right Column: Clean Apple Leaderboard */}
          <div className="flex flex-col bg-[#FAFAFB]/70 lg:rounded-r-lg">
            <div className="flex items-center justify-between border-b border-black/[0.06] px-3.5 py-3">
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-ruby-700">
                  Bảng xếp hạng
                </span>
                <h2 className="mt-0.5 text-[15px] font-semibold tracking-tight text-apple-ink">
                  Sách đọc nhiều
                </h2>
              </div>
              <span className="rounded-[4px] bg-white px-2 py-0.5 font-mono text-[10.5px] font-semibold text-apple-muted ring-1 ring-black/[0.06]">
                TOP 5
              </span>
            </div>

            <div className="flex flex-1 flex-col">
              {topOneBook && (
                <button
                  type="button"
                  onClick={() => navigate(`/resource/${topOneBook.id}`)}
                  className="group flex items-center gap-3 border-b border-black/[0.06] bg-apple-surface/60 p-3 text-left transition-colors hover:bg-apple-surface"
                >
                  <div className="relative h-[78px] w-[55px] shrink-0 overflow-hidden rounded-[4px] border border-black/[0.08] bg-white shadow-apple-sm">
                    <img
                      src={topOneBook.cover_url}
                      alt={topOneBook.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute left-0.5 top-0.5 rounded-[2px] bg-ruby-700 px-1 py-0.5 font-mono text-[9.5px] font-bold text-white">
                      01
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded-[3px] bg-ruby-700/10 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-ruby-700">
                      Nổi bật nhất
                    </span>
                    <h3 className="mt-1 line-clamp-2 text-[13px] font-semibold leading-snug text-apple-ink group-hover:text-ruby-700">
                      {topOneBook.title}
                    </h3>
                    <p className="mt-0.5 truncate text-[11px] text-apple-muted">
                      {topOneBook.author}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-ruby-700">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      <span>{formatReadCount(topOneBook.view_count || 0)} lượt</span>
                    </p>
                  </div>
                </button>
              )}

              <div className="flex flex-1 flex-col divide-y divide-black/[0.06] px-3">
                {runnerUpBooks.map((book, idx) => {
                  const rank = String(idx + 2).padStart(2, '0');
                  return (
                    <button
                      key={book.id}
                      type="button"
                      onClick={() => navigate(`/resource/${book.id}`)}
                      className="group flex flex-1 items-center gap-2.5 py-2 text-left transition-colors hover:text-ruby-700"
                    >
                      <span className="w-5 shrink-0 font-serif text-[16px] font-bold text-apple-muted/60 group-hover:text-ruby-700">
                        {rank}
                      </span>

                      <div className="h-[44px] w-[32px] shrink-0 overflow-hidden rounded-[3px] border border-black/[0.08] bg-apple-surface">
                        <img
                          src={book.cover_url}
                          alt={book.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="line-clamp-1 text-[12.5px] font-semibold text-apple-ink group-hover:text-ruby-700">
                          {book.title}
                        </h3>
                        <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-apple-muted">
                          <span className="truncate">{book.author}</span>
                          <span className="shrink-0 font-mono font-medium">
                            {formatReadCount(book.view_count || 0)}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
