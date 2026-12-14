import { useEffect, useRef, useState } from 'react';
import type { ChillMediaSettings } from '../types';
import { backgroundForScene, resolveMediaUrl } from '../utils/mediaSources';

function useMediaUrl(source: string, retry: number) {
  const [result, setResult] = useState({ source: '', url: '', failed: false });
  useEffect(() => {
    if (!source) return;
    let active = true;
    let objectUrl = '';
    resolveMediaUrl(source).then(url => {
      if (url.startsWith('blob:')) objectUrl = url;
      if (active) setResult({ source, url, failed: false });
      else if (objectUrl) URL.revokeObjectURL(objectUrl);
    }, () => {
      if (active) setResult({ source, url: '', failed: true });
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [source, retry]);
  return result.source === source ? result : { url: '', failed: false };
}

export function BackgroundMedia({ settings, onRetry, retry, onPlaying }: {
  settings: ChillMediaSettings;
  retry: number;
  onRetry: () => void;
  onPlaying: (playing: boolean) => void;
}) {
  const [reduceMotion, setReduceMotion] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduceMotion(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return (
    <>
      <div className="pointer-events-none fixed inset-0" aria-hidden="true" style={{ background: backgroundForScene(settings.sceneId) }} />
      <MediaPlayers key={JSON.stringify([settings.audioUrl, settings.videoUrl, settings.isVideoEnabled, retry, reduceMotion])}
        settings={settings} retry={retry} onRetry={onRetry} reduceMotion={reduceMotion} onPlaying={onPlaying} />
    </>
  );
}

function MediaPlayers({ settings, retry, onRetry, reduceMotion, onPlaying }: {
  settings: ChillMediaSettings;
  retry: number;
  onRetry: () => void;
  reduceMotion: boolean;
  onPlaying: (playing: boolean) => void;
}) {
  const [videoFailed, setVideoFailed] = useState(false);
  const [audioFailed, setAudioFailed] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const video = useMediaUrl(settings.isVideoEnabled && !reduceMotion ? settings.videoUrl || '/video_default.mp4' : '', retry);
  const music = useMediaUrl(settings.audioUrl, retry);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.volume = Math.min(Math.max(settings.volume, 0), 1);
  }, [music.url, settings.volume, audioFailed]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !settings.isAudioPlaying) {
      audio?.pause();
      setAutoplayBlocked(false);
      onPlaying(false);
      return;
    }
    let current = true;
    audio.play().then(() => {
      if (current) setAutoplayBlocked(false);
    }, error => {
      if (current && error.name === 'NotAllowedError') setAutoplayBlocked(true);
    });
    return () => { current = false; };
  }, [music.url, settings.isAudioPlaying, audioFailed, onPlaying]);

  return (
    <>
      {video.url && !videoFailed && <video aria-hidden="true" className="pointer-events-none fixed inset-0 h-full w-full object-cover"
        style={{ opacity: (settings.videoOpacity ?? 0.8) * 0.55 }} src={video.url} autoPlay loop muted playsInline onError={() => setVideoFailed(true)} />}
      {music.url && !audioFailed && <audio ref={audioRef} src={music.url} preload="none" loop
        onPlaying={() => onPlaying(true)} onPause={() => onPlaying(false)} onError={() => { onPlaying(false); setAudioFailed(true); }} />}
      {(videoFailed || video.failed || audioFailed || music.failed || autoplayBlocked) && (
        <div role="status" className="relative z-10 mx-auto mt-2 flex w-fit flex-wrap items-center gap-2 rounded-lg border border-slate-600 bg-slate-950 px-3 py-1.5 text-xs">
          {(videoFailed || video.failed) && <span>Video lỗi · đang dùng nền tĩnh.</span>}
          {(audioFailed || music.failed) && <span>Nhạc lỗi · đang phát im lặng.</span>}
          {autoplayBlocked && <span>WebView đang chờ thao tác để phát nhạc.</span>}
          <button className="rounded px-2 py-1 underline" onClick={() => {
            if (autoplayBlocked) void audioRef.current?.play().then(() => setAutoplayBlocked(false)).catch(() => {});
            else onRetry();
          }}>Thử lại</button>
        </div>
      )}
    </>
  );
}
