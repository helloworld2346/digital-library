import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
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
  X,
} from 'lucide-react';
import { AUDIO_SPEEDS, useAudioStore } from '../../store/audioStore';
import { formatDuration } from '../../data/mockLibrary';
import {
  ensureVoicesLoaded,
  isTtsSupported,
  listTtsVoices,
  resolveTtsVoice,
  type TtsVoiceOption,
} from '../../utils/ttsEngine';

export function GlobalAudioPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ttsRunIdRef = useRef(0);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const voicePickerRef = useRef<HTMLDivElement | null>(null);

  const [voices, setVoices] = useState<TtsVoiceOption[]>([]);
  const [voicesReady, setVoicesReady] = useState(false);
  const [voiceMenuOpen, setVoiceMenuOpen] = useState(false);
  const [missingViWarning, setMissingViWarning] = useState(false);

  const activeTrack = useAudioStore((s) => s.activeTrack);
  const playbackMode = useAudioStore((s) => s.playbackMode);
  const ttsChunks = useAudioStore((s) => s.ttsChunks);
  const ttsChunkIndex = useAudioStore((s) => s.ttsChunkIndex);
  const ttsVoiceURI = useAudioStore((s) => s.ttsVoiceURI);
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
  const setTtsVoiceURI = useAudioStore((s) => s.setTtsVoiceURI);
  const cycleSpeed = useAudioStore((s) => s.cycleSpeed);
  const toggleMute = useAudioStore((s) => s.toggleMute);
  const nextTrack = useAudioStore((s) => s.nextTrack);
  const prevTrack = useAudioStore((s) => s.prevTrack);
  const toggleMinimize = useAudioStore((s) => s.toggleMinimize);
  const closePlayer = useAudioStore((s) => s.closePlayer);

  const playbackRate = AUDIO_SPEEDS[speedIdx];
  const isTtsMode = playbackMode === 'tts' && ttsChunks.length > 0;
  const hasRealAudio = !isTtsMode && Boolean(activeTrack?.audio_url);
  const ttsAvailable = isTtsSupported();

  // Discover local OS / browser TTS voices (offline-safe, async-safe for Chrome/Safari)
  useEffect(() => {
    if (!ttsAvailable) return;
    let mounted = true;
    const syncVoices = () => {
      if (!mounted) return;
      const list = listTtsVoices();
      setVoices(list);
      if (list.length > 0) setVoicesReady(true);
    };
    syncVoices();
    ensureVoicesLoaded(700).then(() => {
      if (!mounted) return;
      setVoices(listTtsVoices());
      setVoicesReady(true);
    });
    window.speechSynthesis.addEventListener?.('voiceschanged', syncVoices);
    return () => {
      mounted = false;
      window.speechSynthesis.removeEventListener?.('voiceschanged', syncVoices);
    };
  }, [ttsAvailable]);

  // Close voice picker on outside click or Escape
  useEffect(() => {
    if (!voiceMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (voicePickerRef.current && !voicePickerRef.current.contains(e.target as Node)) {
        setVoiceMenuOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setVoiceMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [voiceMenuOpen]);

  // Cancel TTS cleanly on unmount
  useEffect(() => {
    return () => {
      activeUtteranceRef.current = null;
      if (isTtsSupported()) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Offline Web Speech API playback loop (awaits voices + prevents Chrome cancel/GC bugs)
  useEffect(() => {
    if (!isTtsMode) {
      setMissingViWarning(false);
      if (isTtsSupported()) {
        ttsRunIdRef.current += 1;
        activeUtteranceRef.current = null;
        window.speechSynthesis.cancel();
      }
      return;
    }

    if (!ttsAvailable) return;

    const runId = ++ttsRunIdRef.current;
    let speakTimer: number | null = null;
    activeUtteranceRef.current = null;
    window.speechSynthesis.cancel();

    if (!isPlaying) return;

    const startSpeaking = async () => {
      await ensureVoicesLoaded(700);
      if (ttsRunIdRef.current !== runId) return;

      // Refresh visible voice list once loaded
      const latestList = listTtsVoices();
      setVoices(latestList);
      setVoicesReady(true);

      const storeAtStart = useAudioStore.getState();
      const resolved = resolveTtsVoice(storeAtStart.ttsVoiceURI);

      // Do NOT silently speak Vietnamese with an English/foreign voice if user didn't choose one
      if (!resolved.voice && !resolved.hasAnyVietnameseVoice) {
        setMissingViWarning(true);
        storeAtStart.pause();
        return;
      }

      setMissingViWarning(false);

      const speakChunk = (idx: number) => {
        if (ttsRunIdRef.current !== runId) return;
        const store = useAudioStore.getState();
        if (!store.isPlaying || store.playbackMode !== 'tts') return;
        if (idx >= store.ttsChunks.length) {
          activeUtteranceRef.current = null;
          store.pause();
          return;
        }

        store.setTtsChunkIndex(idx);
        const text = store.ttsChunks[idx];
        const utterance = new SpeechSynthesisUtterance(text);
        const currentResolved = resolveTtsVoice(store.ttsVoiceURI);

        if (currentResolved.voice) {
          utterance.voice = currentResolved.voice;
          // Normalize macOS "vi_VN" to BCP-47 "vi-VN" so Chrome/Safari applies Vietnamese prosody cleanly
          utterance.lang = currentResolved.isVietnamese
            ? 'vi-VN'
            : (currentResolved.voice.lang || 'vi-VN').replace(/_/g, '-');
        } else {
          utterance.lang = 'vi-VN';
        }

        utterance.rate = AUDIO_SPEEDS[store.speedIdx];
        utterance.pitch = 1;
        utterance.volume = store.muted ? 0 : 1;

        utterance.onend = () => {
          if (ttsRunIdRef.current !== runId) return;
          speakChunk(idx + 1);
        };

        utterance.onerror = (ev) => {
          if (ttsRunIdRef.current !== runId) return;
          if (ev.error === 'interrupted' || ev.error === 'canceled') return;
          speakChunk(idx + 1);
        };

        // Hold reference so Chrome's GC never drops active utterance mid-sentence
        activeUtteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
      };

      // Small 60ms delay after speechSynthesis.cancel() fixes Chrome/macOS dropped-voice bug
      speakTimer = window.setTimeout(() => {
        if (ttsRunIdRef.current !== runId) return;
        speakChunk(useAudioStore.getState().ttsChunkIndex);
      }, 60);
    };

    startSpeaking();

    return () => {
      ttsRunIdRef.current += 1;
      if (speakTimer !== null) window.clearTimeout(speakTimer);
      activeUtteranceRef.current = null;
      window.speechSynthesis.cancel();
    };
  }, [isTtsMode, isPlaying, activeTrack?.id, seekVersion, ttsAvailable]);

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

  // Background demo timer fallback when in audio mode without MP3/M4A uploaded yet
  useEffect(() => {
    if (!isPlaying || hasRealAudio || isTtsMode || !activeTrack) return;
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
  }, [isPlaying, hasRealAudio, isTtsMode, activeTrack?.id]);

  const viVoices = useMemo(() => voices.filter((v) => v.isVietnamese), [voices]);
  const otherVoices = useMemo(() => voices.filter((v) => !v.isVietnamese), [voices]);

  if (!activeTrack) return null;

  const progressPct = isTtsMode
    ? Math.min(100, Math.max(0, ((ttsChunkIndex + 1) / Math.max(1, ttsChunks.length)) * 100))
    : Math.min(100, Math.max(0, (currentTime / (duration || 1)) * 100));

  const currentSpokenSnippet = isTtsMode ? ttsChunks[ttsChunkIndex] || '' : '';

  const activeVoiceOption =
    voices.find((v) => v.voiceURI === ttsVoiceURI) || viVoices[0] || null;
  const selectedVoiceLabel = activeVoiceOption
    ? `${activeVoiceOption.name}${activeVoiceOption.isVietnamese ? ' (Tiếng Việt)' : ''}`
    : voicesReady
      ? 'Chưa có giọng Tiếng Việt'
      : 'Đang kiểm tra giọng đọc...';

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
          <div className="fixed bottom-5 left-5 z-40 flex items-center gap-2.5 rounded-xl border border-black/[0.1] bg-white/92 px-3 py-2 shadow-apple-lg backdrop-blur-xl">
            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-black/[0.08] bg-apple-surface">
              {activeTrack.cover_url ? (
                <img
                  src={activeTrack.cover_url}
                  alt={activeTrack.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-ruby-700 text-white">
                  <Radio className="h-4 w-4" />
                </div>
              )}
              {isPlaying && (
                <span className="absolute bottom-1 right-1 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-black/40 animate-pulse" />
              )}
            </div>
            <div className="max-w-[165px] sm:max-w-[220px] min-w-0">
              <p className="truncate text-[12.5px] font-semibold text-apple-ink">
                {activeTrack.title}
              </p>
              <p className="text-[11px] font-mono text-apple-muted">
                {isTtsMode
                  ? `Đọc tự động - Đoạn ${ttsChunkIndex + 1}/${ttsChunks.length}`
                  : `${formatDuration(Math.floor(currentTime))} / ${formatDuration(Math.floor(duration))}`}
              </p>
            </div>
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Tạm dừng' : 'Tiếp tục phát'}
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
            aria-label="Trình phát sách nói và đọc tự động trong nền"
            className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-[980px] -translate-x-1/2 rounded-xl border border-black/[0.1] bg-white/94 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.22)] backdrop-blur-xl"
          >
            {/* Top Interactive Progress Scrubber */}
            <div
              role="slider"
              aria-label="Tiến độ phát"
              aria-valuemin={0}
              aria-valuemax={Math.floor(duration)}
              aria-valuenow={Math.floor(currentTime)}
              tabIndex={0}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                seekTo(ratio * duration);
              }}
              className="group relative h-1.5 w-full cursor-pointer overflow-hidden rounded-t-xl bg-black/[0.07]"
            >
              <div
                style={{ width: `${progressPct}%` }}
                className={`h-full transition-all duration-200 ${
                  isTtsMode
                    ? 'bg-gradient-to-r from-indigo-600 via-ruby-700 to-amber-500'
                    : 'bg-gradient-to-r from-ruby-700 to-amber-500'
                }`}
              />
            </div>

            {/* Actionable Warning when Client OS has NO Vietnamese TTS Voice installed */}
            {isTtsMode && missingViWarning && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/25 bg-amber-50 px-4 py-2 text-[11.5px] text-amber-950">
                <div className="flex items-start gap-2 min-w-0 flex-1">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong>Máy tính này chưa kích hoạt giọng Tiếng Việt Offline</strong> (hệ thống đã tự dừng để tránh đọc sai bằng giọng tiếng Anh). Hãy bật giọng miễn phí có sẵn:{' '}
                    <span className="font-medium">
                      macOS: Cài đặt -&gt; Trợ năng -&gt; Nội dung được đọc -&gt; Tải giọng Tiếng Việt (Linh)
                    </span>{' '}
                    hoặc{' '}
                    <span className="font-medium">
                      Windows: Settings -&gt; Time &amp; Language -&gt; Speech -&gt; Thêm Vietnamese
                    </span>
                    , rồi tải lại trang.
                  </p>
                </div>
              </div>
            )}

            {/* Live TTS Spoken Line Sub-strip */}
            {isTtsMode && (
              <div className="flex items-center justify-between gap-3 border-b border-black/[0.06] bg-apple-surface/70 px-4 py-1.5 text-[11.5px]">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded px-2 py-0.5 text-[10.5px] font-semibold ${
                      activeVoiceOption?.isVietnamese
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-indigo-50 text-indigo-700'
                    }`}
                  >
                    <Radio className="h-3 w-3" />
                    {activeVoiceOption?.isVietnamese
                      ? 'Giọng Tiếng Việt Offline'
                      : 'Giọng đọc tự động'}
                  </span>
                  <p className="truncate text-apple-muted">
                    {ttsAvailable
                      ? currentSpokenSnippet || 'Đang chuẩn bị nội dung đọc...'
                      : 'Trình duyệt chưa hỗ trợ đọc văn bản tự động.'}
                  </p>
                </div>

                {voices.length > 0 && (
                  <div ref={voicePickerRef} className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setVoiceMenuOpen((v) => !v)}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                        activeVoiceOption?.isVietnamese
                          ? 'border-emerald-600/25 bg-white text-emerald-900 hover:border-emerald-600/45'
                          : 'border-amber-500/40 bg-amber-50 text-amber-900 hover:border-amber-600/60'
                      }`}
                    >
                      <span className="max-w-[175px] truncate">{selectedVoiceLabel}</span>
                      <ChevronUp
                        className={`h-3 w-3 shrink-0 transition-transform ${
                          voiceMenuOpen ? '' : 'rotate-180'
                        }`}
                      />
                    </button>

                    {voiceMenuOpen && (
                      <div className="absolute bottom-full right-0 mb-2 max-h-72 w-72 overflow-y-auto overscroll-contain rounded-xl border border-black/[0.1] bg-white p-1.5 shadow-[0_16px_40px_-10px_rgba(0,0,0,0.24)] z-[80]">
                        {/* Group 1: Vietnamese Voices */}
                        <p className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-emerald-700">
                          Giọng Tiếng Việt ({viVoices.length})
                        </p>
                        {viVoices.length === 0 ? (
                          <p className="px-2.5 py-1.5 text-[11.5px] text-amber-800 bg-amber-50/80 rounded-lg mb-1">
                            Chưa tìm thấy giọng Tiếng Việt trên trình duyệt này. Vui lòng bật gói giọng Tiếng Việt (Linh / Microsoft An) trong cài đặt máy.
                          </p>
                        ) : (
                          viVoices.map((v) => {
                            const isSelected = activeVoiceOption?.voiceURI === v.voiceURI;
                            return (
                              <button
                                key={v.voiceURI}
                                type="button"
                                onClick={() => {
                                  setMissingViWarning(false);
                                  setTtsVoiceURI(v.voiceURI);
                                  setVoiceMenuOpen(false);
                                }}
                                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] transition-colors ${
                                  isSelected
                                    ? 'bg-emerald-50 font-semibold text-emerald-800'
                                    : 'text-apple-ink hover:bg-apple-surface'
                                }`}
                              >
                                <span className="truncate">{v.name}</span>
                                <span className="inline-flex shrink-0 items-center gap-1 text-[10px] text-apple-muted">
                                  <span>{v.isLocal ? 'Offline' : 'Mạng'}</span>
                                  {isSelected && <Check className="h-3.5 w-3.5 text-emerald-700" />}
                                </span>
                              </button>
                            );
                          })
                        )}

                        {/* Group 2: Other Clean Human Language Voices */}
                        {otherVoices.length > 0 && (
                          <>
                            <p className="mt-2 border-t border-black/[0.06] px-2.5 pt-2 pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-apple-muted">
                              Ngôn ngữ khác ({otherVoices.length})
                            </p>
                            {otherVoices.map((v) => {
                              const isSelected = ttsVoiceURI === v.voiceURI;
                              return (
                                <button
                                  key={v.voiceURI}
                                  type="button"
                                  onClick={() => {
                                    setMissingViWarning(false);
                                    setTtsVoiceURI(v.voiceURI);
                                    setVoiceMenuOpen(false);
                                  }}
                                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] transition-colors ${
                                    isSelected
                                      ? 'bg-ruby-50 font-semibold text-ruby-700'
                                      : 'text-apple-ink hover:bg-apple-surface'
                                  }`}
                                >
                                  <span className="truncate">{v.name}</span>
                                  <span className="shrink-0 text-[10px] text-apple-muted">
                                    {v.langLabel}
                                  </span>
                                </button>
                              );
                            })}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:flex-nowrap">
              {/* Left: Track Artwork & Info */}
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-black/[0.08] bg-apple-surface">
                  {activeTrack.cover_url ? (
                    <img
                      src={activeTrack.cover_url}
                      alt={activeTrack.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-ruby-700 text-white">
                      <Radio className="h-5 w-5" />
                    </div>
                  )}
                  <div
                    className={`absolute bottom-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full text-white ${
                      isTtsMode ? 'bg-indigo-600' : 'bg-ruby-700'
                    }`}
                  >
                    {isTtsMode ? (
                      <Radio className="h-2.5 w-2.5" />
                    ) : (
                      <Headphones className="h-2.5 w-2.5" />
                    )}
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
                    {activeTrack.author || activeTrack.issuing_agency || 'Thư viện Số'} -{' '}
                    <span className="font-mono text-apple-ink/75">
                      {isTtsMode
                        ? `Đoạn ${ttsChunkIndex + 1}/${ttsChunks.length} (~${formatDuration(Math.floor(duration))})`
                        : `${formatDuration(Math.floor(currentTime))} / ${formatDuration(Math.floor(duration))}`}
                    </span>
                  </p>
                </div>
              </div>

              {/* Center: Transport Controls */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={prevTrack}
                  aria-label={isTtsMode ? 'Đoạn trước' : 'Bài trước'}
                  title={isTtsMode ? 'Đoạn trước' : 'Bài trước'}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-apple-ink/70 hover:bg-black/[0.05] hover:text-apple-ink transition-colors"
                >
                  <SkipBack className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => seekBy(-15)}
                  aria-label={isTtsMode ? 'Lùi 1 đoạn' : 'Lùi 15 giây'}
                  title={isTtsMode ? 'Lùi 1 đoạn' : 'Lùi 15 giây'}
                  className="hidden sm:flex h-8 items-center gap-0.5 rounded-lg border border-black/[0.08] bg-apple-surface/80 px-2 text-[11.5px] font-medium text-apple-ink hover:border-ruby-700/30 hover:text-ruby-700 transition-colors"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>{isTtsMode ? '1 đoạn' : '15s'}</span>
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
                  aria-label={isTtsMode ? 'Tới 1 đoạn' : 'Tua nhanh 15 giây'}
                  title={isTtsMode ? 'Tới 1 đoạn' : 'Tua nhanh 15 giây'}
                  className="hidden sm:flex h-8 items-center gap-0.5 rounded-lg border border-black/[0.08] bg-apple-surface/80 px-2 text-[11.5px] font-medium text-apple-ink hover:border-ruby-700/30 hover:text-ruby-700 transition-colors"
                >
                  <span>{isTtsMode ? '1 đoạn' : '15s'}</span>
                  <RotateCw className="h-3 w-3" />
                </button>

                <button
                  type="button"
                  onClick={nextTrack}
                  aria-label={isTtsMode ? 'Đoạn tiếp' : 'Bài tiếp theo'}
                  title={isTtsMode ? 'Đoạn tiếp' : 'Bài tiếp theo'}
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
                  title="Đổi tốc độ đọc/phát"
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
                  onClick={() => {
                    setVoiceMenuOpen(false);
                    closePlayer();
                  }}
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
