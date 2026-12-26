import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlaybackTrack, Reciter, RepeatMode, TtsVoice } from '../types/content';
import { buildSurahUrl } from '../utils/arabic';

interface UseAudioPlayerOptions {
  reciter: Reciter;
  ttsVoice: TtsVoice['id'];
}

export function useAudioPlayer({ reciter, ttsVoice }: UseAudioPlayerOptions) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobCacheRef = useRef<Map<string, string>>(new Map());
  const abortControllerRef = useRef<AbortController | null>(null);
  const preloadAudioRef = useRef<HTMLAudioElement | null>(null);
  const repeatCounterRef = useRef<number>(0);

  const [queue, setQueue] = useState<PlaybackTrack[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');
  const [repeatRemaining, setRepeatRemaining] = useState<number | null>(null);

  const queueRef = useRef(queue);
  const currentIndexRef = useRef(currentIndex);
  const repeatModeRef = useRef(repeatMode);
  const reciterRef = useRef(reciter);
  const ttsVoiceRef = useRef(ttsVoice);
  const playbackRateRef = useRef(playbackRate);

  queueRef.current = queue;
  currentIndexRef.current = currentIndex;
  repeatModeRef.current = repeatMode;
  reciterRef.current = reciter;
  ttsVoiceRef.current = ttsVoice;
  playbackRateRef.current = playbackRate;

  const currentTrack = currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;

  const ensureAudio = useCallback((): HTMLAudioElement => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.preload = 'auto';
    }
    return audioRef.current;
  }, []);

  const preloadNextTrack = useCallback((idx: number, activeQueue: PlaybackTrack[]) => {
    const next = activeQueue[idx + 1];
    if (!next || next.kind !== 'ayah' || !next.surah) {
      return;
    }
    const url = buildSurahUrl(reciterRef.current.surahServerUrl, next.surah);
    if (!preloadAudioRef.current) {
      preloadAudioRef.current = new Audio();
      preloadAudioRef.current.preload = 'auto';
    }
    preloadAudioRef.current.src = url;
  }, []);

  const loadAndPlayIndex = useCallback(
    async (index: number, activeQueue: PlaybackTrack[], startPlaying = true) => {
      const track = activeQueue[index];
      if (!track) {
        return;
      }

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }

      const audio = ensureAudio();
      audio.pause();
      setError(null);
      setCurrentTime(0);
      setDuration(0);
      setCurrentIndex(index);

      if (track.kind === 'radio' && track.streamUrl) {
        setIsLoading(true);
        audio.src = track.streamUrl;
        audio.playbackRate = 1;
        if (startPlaying) {
          try {
            await audio.play();
            setIsPlaying(true);
          } catch (err) {
            if ((err as { name?: string })?.name !== 'AbortError') {
              setError('تعذر الاتصال ببث الإذاعة المباشر. حاول اختيار قناة أخرى أو أعد المحاولة.');
              setIsPlaying(false);
            }
          } finally {
            setIsLoading(false);
          }
        } else {
          setIsLoading(false);
        }
        return;
      }

      if (track.kind === 'ayah' && track.surah) {
        const url = buildSurahUrl(reciterRef.current.surahServerUrl, track.surah);
        setIsLoading(true);
        audio.src = url;
        audio.playbackRate = playbackRateRef.current;
        if (startPlaying) {
          try {
            await audio.play();
            setIsPlaying(true);
            preloadNextTrack(index, activeQueue);
          } catch (err) {
            if ((err as { name?: string })?.name !== 'AbortError') {
              setError('تعذر تشغيل التلاوة القرآنية. تأكد من الاتصال بالإنترنت ثم أعد المحاولة.');
              setIsPlaying(false);
            }
          } finally {
            setIsLoading(false);
          }
        } else {
          setIsLoading(false);
        }
        return;
      }

      if (track.kind === 'dua' && track.text) {
        const cacheKey = `${ttsVoiceRef.current}:${track.id}`;
        const cachedBlobUrl = blobCacheRef.current.get(cacheKey);
        if (cachedBlobUrl) {
          audio.src = cachedBlobUrl;
          audio.playbackRate = playbackRateRef.current;
          if (startPlaying) {
            try {
              await audio.play();
              setIsPlaying(true);
            } catch {
              setError('تعذر تشغيل الصوت.');
              setIsPlaying(false);
            }
          }
          return;
        }

        const controller = new AbortController();
        abortControllerRef.current = controller;
        setIsLoading(true);
        setIsPlaying(false);

        try {
          const response = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text: track.text,
              voice: ttsVoiceRef.current,
              cacheKey: track.id,
            }),
            signal: controller.signal,
          });

          if (!response.ok) {
            const payload = (await response.json().catch(() => null)) as { error?: string } | null;
            throw new Error(payload?.error || 'تعذر توليد القراءة الصوتية للدعاء.');
          }

          const blob = await response.blob();
          const blobUrl = URL.createObjectURL(blob);
          blobCacheRef.current.set(cacheKey, blobUrl);

          if (controller.signal.aborted) {
            return;
          }

          audio.src = blobUrl;
          audio.playbackRate = playbackRateRef.current;
          if (startPlaying) {
            await audio.play();
            setIsPlaying(true);
          }
        } catch (err) {
          if ((err as { name?: string })?.name === 'AbortError') {
            return;
          }
          const msg = err instanceof Error ? err.message : 'تعذر تشغيل القراءة الصوتية للدعاء.';
          setError(msg);
          setIsPlaying(false);
        } finally {
          if (!controller.signal.aborted) {
            setIsLoading(false);
          }
        }
      }
    },
    [ensureAudio, preloadNextTrack],
  );

  const playQueue = useCallback(
    (newQueue: PlaybackTrack[], startIndex = 0) => {
      if (newQueue.length === 0) {
        return;
      }
      const clampedIndex = Math.max(0, Math.min(startIndex, newQueue.length - 1));
      setQueue(newQueue);
      queueRef.current = newQueue;
      repeatCounterRef.current = 0;
      if (repeatModeRef.current === '3') {
        setRepeatRemaining(3);
      } else if (repeatModeRef.current === '7') {
        setRepeatRemaining(7);
      } else {
        setRepeatRemaining(null);
      }
      void loadAndPlayIndex(clampedIndex, newQueue, true);
    },
    [loadAndPlayIndex],
  );

  const togglePlayPause = useCallback(() => {
    const audio = ensureAudio();
    if (!currentTrack || isLoading) {
      return;
    }
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else if (audio.src && !currentTrack.isLive) {
      void audio
        .play()
        .then(() => {
          setError(null);
          setIsPlaying(true);
        })
        .catch(() => {
          void loadAndPlayIndex(currentIndexRef.current, queueRef.current, true);
        });
    } else {
      void loadAndPlayIndex(currentIndexRef.current, queueRef.current, true);
    }
  }, [currentTrack, ensureAudio, isLoading, isPlaying, loadAndPlayIndex]);

  const handleNext = useCallback(() => {
    const activeQueue = queueRef.current;
    const idx = currentIndexRef.current;
    if (activeQueue.length === 0) {
      return;
    }
    if (idx + 1 < activeQueue.length) {
      repeatCounterRef.current = 0;
      void loadAndPlayIndex(idx + 1, activeQueue, true);
    } else if (repeatModeRef.current === 'infinite' || activeQueue[0]?.kind === 'radio') {
      void loadAndPlayIndex(0, activeQueue, true);
    } else {
      setIsPlaying(false);
    }
  }, [loadAndPlayIndex]);

  const handlePrev = useCallback(() => {
    const activeQueue = queueRef.current;
    const idx = currentIndexRef.current;
    const audio = ensureAudio();
    if (activeQueue.length === 0) {
      return;
    }
    if (!activeQueue[idx]?.isLive && audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    if (idx > 0) {
      repeatCounterRef.current = 0;
      void loadAndPlayIndex(idx - 1, activeQueue, true);
    } else if (!activeQueue[idx]?.isLive) {
      audio.currentTime = 0;
    }
  }, [ensureAudio, loadAndPlayIndex]);

  const seekTo = useCallback(
    (time: number) => {
      const audio = ensureAudio();
      const track = queueRef.current[currentIndexRef.current];
      if (track?.isLive) {
        return;
      }
      if (Number.isFinite(time) && audio.duration > 0) {
        audio.currentTime = Math.max(0, Math.min(time, audio.duration));
        setCurrentTime(audio.currentTime);
      }
    },
    [ensureAudio],
  );

  const cycleRepeatMode = useCallback(() => {
    setRepeatMode((prev) => {
      const order: RepeatMode[] = ['off', '3', '7', 'infinite'];
      const next = order[(order.indexOf(prev) + 1) % order.length];
      repeatCounterRef.current = 0;
      setRepeatRemaining(next === '3' ? 3 : next === '7' ? 7 : null);
      return next;
    });
  }, []);

  const cyclePlaybackRate = useCallback(() => {
    setPlaybackRate((prev) => {
      const rates = [0.75, 1, 1.25];
      const next = rates[(rates.indexOf(prev) + 1) % rates.length];
      const track = queueRef.current[currentIndexRef.current];
      if (audioRef.current && !track?.isLive) {
        audioRef.current.playbackRate = next;
      }
      return next;
    });
  }, []);

  const stopAndClose = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    setIsPlaying(false);
    setIsLoading(false);
    setError(null);
    setQueue([]);
    setCurrentIndex(-1);
    setCurrentTime(0);
    setDuration(0);
    repeatCounterRef.current = 0;
    setRepeatRemaining(null);
  }, []);

  useEffect(() => {
    const audio = ensureAudio();

    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onLoadedMetadata = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const onPause = () => {
      if (!audio.ended) {
        setIsPlaying(false);
      }
    };
    const onPlay = () => setIsPlaying(true);
    const onEnded = () => {
      const activeQueue = queueRef.current;
      const idx = currentIndexRef.current;
      const track = activeQueue[idx];
      if (!track || track.kind === 'radio') {
        setIsPlaying(false);
        return;
      }

      const nextTrack = activeQueue[idx + 1];
      const isLastTrackInEntry = !nextTrack || nextTrack.entryId !== track.entryId;

      if (isLastTrackInEntry && repeatModeRef.current !== 'off') {
        if (repeatModeRef.current === 'infinite') {
          const entryStartIdx = activeQueue.findIndex((t) => t.entryId === track.entryId);
          void loadAndPlayIndex(entryStartIdx >= 0 ? entryStartIdx : 0, activeQueue, true);
          return;
        }

        const targetCount = repeatModeRef.current === '3' ? 3 : 7;
        repeatCounterRef.current += 1;
        if (repeatCounterRef.current < targetCount) {
          setRepeatRemaining(targetCount - repeatCounterRef.current);
          const entryStartIdx = activeQueue.findIndex((t) => t.entryId === track.entryId);
          void loadAndPlayIndex(entryStartIdx >= 0 ? entryStartIdx : 0, activeQueue, true);
          return;
        } else {
          repeatCounterRef.current = 0;
          setRepeatRemaining(targetCount);
        }
      }

      if (idx + 1 < activeQueue.length) {
        void loadAndPlayIndex(idx + 1, activeQueue, true);
      } else {
        setIsPlaying(false);
        setCurrentTime(0);
      }
    };
    const onError = () => {
      if (!audio.src) {
        return;
      }
      setIsLoading(false);
      setIsPlaying(false);
      const track = queueRef.current[currentIndexRef.current];
      setError(
        track?.kind === 'radio'
          ? 'تعذر الاتصال بهذه القناة الإذاعية حالياً. يرجى تجربة قناة أخرى.'
          : 'تعذر تحميل الملف الصوتي. يرجى المحاولة مرة أخرى.',
      );
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
  }, [ensureAudio, loadAndPlayIndex]);

  // Reload active Surah when Sudanese reciter changes
  const prevReciterIdRef = useRef(reciter.id);
  useEffect(() => {
    if (prevReciterIdRef.current !== reciter.id) {
      prevReciterIdRef.current = reciter.id;
      const track = queueRef.current[currentIndexRef.current];
      if (track && track.kind === 'ayah') {
        void loadAndPlayIndex(currentIndexRef.current, queueRef.current, isPlaying);
      }
    }
  }, [reciter.id, isPlaying, loadAndPlayIndex]);

  // Reload active dua when TTS voice changes
  const prevVoiceRef = useRef(ttsVoice);
  useEffect(() => {
    if (prevVoiceRef.current !== ttsVoice) {
      prevVoiceRef.current = ttsVoice;
      const track = queueRef.current[currentIndexRef.current];
      if (track && track.kind === 'dua') {
        void loadAndPlayIndex(currentIndexRef.current, queueRef.current, isPlaying);
      }
    }
  }, [ttsVoice, isPlaying, loadAndPlayIndex]);

  useEffect(() => {
    const cache = blobCacheRef.current;
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, []);

  return {
    currentTrack,
    currentIndex,
    queueLength: queue.length,
    isPlaying,
    isLoading,
    error,
    currentTime,
    duration,
    playbackRate,
    repeatMode,
    repeatRemaining,
    playQueue,
    togglePlayPause,
    handleNext,
    handlePrev,
    seekTo,
    cycleRepeatMode,
    cyclePlaybackRate,
    stopAndClose,
    clearError: () => setError(null),
  };
}
