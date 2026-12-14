import type { StreakData } from '../types';

const button = 'rounded-lg px-3 py-2 text-sm hover:bg-slate-700/70 aria-pressed:bg-slate-700';

export function MacHeader({ zen, onZen, audioPlaying, onAudio, hasAudio, data, onProgress, onSettings, onRewards }: {
  zen: boolean;
  onZen: () => void;
  audioPlaying: boolean;
  onAudio: () => void;
  hasAudio: boolean;
  data: StreakData;
  onProgress: () => void;
  onSettings: () => void;
  onRewards: () => void;
}) {
  return (
    <header className="relative z-10 border-b border-slate-700 bg-slate-950/90">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2">
        <span className="font-semibold tracking-tight text-white">TFocus</span>
        <nav aria-label="Điều khiển TFocus" className="flex flex-wrap items-center gap-1">
          {!zen && <>
            <button className={button} onClick={onProgress}>Tiến trình</button>
            <button className={button} onClick={onRewards}>Phần thưởng{data.pendingPack ? ' · 1 chờ' : ''}</button>
            <button className={button} onClick={onSettings}>Cài đặt</button>
            <button className={button} onClick={onAudio} disabled={!hasAudio} aria-pressed={audioPlaying} aria-label={audioPlaying ? 'Tạm dừng nhạc' : 'Phát nhạc'}>Nhạc {audioPlaying ? 'đang phát' : ''}</button>
          </>}
          <button className={button} onClick={onZen} aria-pressed={zen} aria-keyshortcuts="Meta+Shift+F">{zen ? 'Thoát Zen' : 'Zen'}</button>
        </nav>
      </div>
    </header>
  );
}
