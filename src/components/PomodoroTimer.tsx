import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, RotateCcw, Sparkles, CheckCircle2, Flame, Sliders } from 'lucide-react';
import { soundManager } from '../utils/audio';
import { FocusSession, Task, PomodoroSettings, DEFAULT_POMODORO_SETTINGS } from '../types';

interface PomodoroTimerProps {
  onCompletePomodoro: (session: FocusSession) => void;
  onCancelPomodoro: () => void;
  onStartFocus: () => void;
  sessionCountToday: number;
  zen: boolean;
  breakRequest: number;
  activeTask: Task | null;
  onSelectNextTask?: () => void;
  isFocusRunning: boolean;
  setIsFocusRunning: (running: boolean) => void;
  pomodoroSettings?: PomodoroSettings;
  onOpenSettings?: () => void;
}

export const PomodoroTimer: React.FC<PomodoroTimerProps> = React.memo(({
  onCompletePomodoro,
  onCancelPomodoro,
  onStartFocus,
  sessionCountToday,
  zen,
  breakRequest,
  activeTask,
  isFocusRunning,
  setIsFocusRunning,
  pomodoroSettings = DEFAULT_POMODORO_SETTINGS,
  onOpenSettings,
}) => {
  const [timerMode, setTimerMode] = useState<'focus' | 'short_break' | 'reading_break'>('focus');

  
  // Tính số giây theo cài đặt động
  const getDurationForMode = useCallback((mode: 'focus' | 'short_break' | 'reading_break') => {
    if (mode === 'focus') return (pomodoroSettings.focusDuration || 20) * 60;
    if (mode === 'short_break') return (pomodoroSettings.shortBreakDuration || 5) * 60;
    if (mode === 'reading_break') return (pomodoroSettings.readingBreakDuration || 10) * 60;
    return 20 * 60;
  }, [pomodoroSettings]);

  const [totalSeconds, setTotalSeconds] = useState<number>(getDurationForMode('focus'));
  const [remainingSeconds, setRemainingSeconds] = useState<number>(getDurationForMode('focus'));
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const session = useRef<FocusSession | null>(null);
  const sessionTask = useRef<Task | null>(null);
  const deadline = useRef(0);
  const pausedMs = useRef(0);

  useEffect(() => {
    if (session.current || isRunning || pausedMs.current) return;
    const seconds = getDurationForMode(timerMode);
    setTotalSeconds(seconds);
    setRemainingSeconds(seconds);
  }, [getDurationForMode, timerMode]);

  useEffect(() => {
    setIsFocusRunning(isRunning && timerMode === 'focus');
  }, [isRunning, timerMode, setIsFocusRunning]);

  useEffect(() => {
    if (!isRunning) return;
    const tick = () => {
      if (!deadline.current) return;
      const seconds = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setRemainingSeconds(seconds);
      if (seconds) return;
      deadline.current = 0;
      setIsRunning(false);
      soundManager.playPomodoroComplete();
      const completed = session.current;
      session.current = null;
      if (completed) onCompletePomodoro(completed);
      else {
        setTimerMode('focus');
        const focusSeconds = getDurationForMode('focus');
        setTotalSeconds(focusSeconds);
        setRemainingSeconds(focusSeconds);
      }
    };
    const interval = window.setInterval(tick, 250);
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', tick);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [isRunning, onCompletePomodoro, getDurationForMode]);

  const toggleStartPause = () => {
    soundManager.playClick();
    if (isRunning) {
      if (deadline.current <= Date.now()) return;
      pausedMs.current = deadline.current - Date.now();
      deadline.current = 0;
      setIsRunning(false);
      return;
    }
    const seconds = pausedMs.current ? totalSeconds : getDurationForMode(timerMode);
    if (timerMode === 'focus' && !session.current) {
      onStartFocus();
      sessionTask.current = activeTask;
      session.current = { id: crypto.randomUUID(), taskId: activeTask?.id ?? null, minutes: seconds / 60 };
    }
    const duration = pausedMs.current || seconds * 1000;
    pausedMs.current = 0;
    deadline.current = Date.now() + duration;
    setTotalSeconds(seconds);
    setRemainingSeconds(Math.ceil(duration / 1000));
    setIsRunning(true);
  };

  const switchMode = (mode: typeof timerMode) => {
    if (session.current) onCancelPomodoro();
    session.current = null;
    deadline.current = 0;
    pausedMs.current = 0;
    setIsRunning(false);
    setTimerMode(mode);
    const seconds = getDurationForMode(mode);
    setTotalSeconds(seconds);
    setRemainingSeconds(seconds);
  };
  const handleReset = () => switchMode(timerMode);

  const lastBreak = useRef(breakRequest);
  useEffect(() => {
    if (lastBreak.current === breakRequest) return;
    lastBreak.current = breakRequest;
    if (session.current) return;
    pausedMs.current = 0;
    const seconds = getDurationForMode('short_break');
    setTimerMode('short_break');
    setTotalSeconds(seconds);
    setRemainingSeconds(seconds);
    deadline.current = Date.now() + seconds * 1000;
    setIsRunning(true);
  }, [breakRequest, getDurationForMode]);

  const shownTask = session.current ? sessionTask.current : activeTask;

  // Tính toán phút & giây hiển thị
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  // Tính % tiến độ vẽ vòng tròn SVG
  const progressPercent = totalSeconds > 0 ? ((totalSeconds - remainingSeconds) / totalSeconds) * 100 : 0;
  const strokeDashoffset = 100 - progressPercent;

  return (
    <div className={`relative flex flex-col items-center justify-between p-4 sm:p-5 focus-panel border border-slate-700 rounded-2xl shadow-xl backdrop-blur-xl overflow-hidden w-full h-full`}>
      {/* Top Bento Linear Progress Bar */}
      <div className="absolute top-0 left-0 w-full h-1.5 bg-slate-800/80">
        <div
          className={`h-full transition-all duration-1000 ${
            timerMode === 'focus'
              ? 'bg-gradient-to-r from-orange-500 to-amber-500 shadow-[0_0_12px_rgba(249,115,22,0.6)]'
              : 'bg-gradient-to-r from-blue-500 to-indigo-500 shadow-[0_0_12px_rgba(59,130,246,0.6)]'
          }`}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Dynamic Ambient Background Glow (Static and clean) */}
      <div
        className={`absolute -inset-1 rounded-3xl opacity-15 blur-3xl transition-all duration-700 pointer-events-none ${
          isRunning
            ? timerMode === 'focus'
              ? 'bg-orange-500'
              : 'bg-blue-500'
            : 'bg-slate-700'
        }`}
      />

      {/* Mode Switches & Quick Duration Settings */}
      <div className="w-full flex flex-col items-center gap-3 z-10 mb-2">
        {!zen && !isFocusRunning ? (
          <div className="flex flex-wrap items-center justify-center gap-1.5 p-1 bg-[#16161e] border border-slate-800 rounded-full text-xs transition-all">
            <button
              id="timer-mode-focus-btn"
              onClick={() => switchMode('focus')}
              className={`px-3.5 py-1.5 rounded-full font-bold transition-all ${
                timerMode === 'focus'
                  ? 'bg-orange-500 text-white shadow-md shadow-orange-950/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              🎯 Học {pomodoroSettings.focusDuration || 20}P
            </button>
            <button
              id="timer-mode-short-break-btn"
              onClick={() => switchMode('short_break')}
              className={`px-3.5 py-1.5 rounded-full font-bold transition-all ${
                timerMode === 'short_break'
                  ? 'bg-blue-500 text-white shadow-md shadow-blue-950/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              ☕ Nghỉ {pomodoroSettings.shortBreakDuration || 5}P
            </button>
            <button
              id="timer-mode-reading-break-btn"
              onClick={() => switchMode('reading_break')}
              className={`px-3.5 py-1.5 rounded-full font-bold transition-all ${
                timerMode === 'reading_break'
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-950/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              📖 Đọc {pomodoroSettings.readingBreakDuration || 10}P
            </button>

            {onOpenSettings && (
              <button
                id="timer-quick-settings-btn"
                onClick={() => {
                  soundManager.playClick();
                  onOpenSettings();
                }}
                className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-all ml-0.5"
                title="Cài đặt thời gian Pomodoro và Phần thưởng"
                aria-label="Cài đặt thời gian"
              >
                <Sliders className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
         ) : !zen ? (
          <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/30 text-orange-400 text-xs">
            <span className="w-2 h-2 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.8)]" />
            <span className="font-bold tracking-wide">
              ĐANG TẬP TRUNG ({totalSeconds / 60} PHÚT)
            </span>
          </div>
        ) : null}

        {/* Selected Task Bento Chip */}
        {shownTask ? (
          <div className="w-full max-w-sm px-4 py-2 rounded-full bg-[#16161e] border border-slate-800 flex items-center justify-between text-xs text-slate-200 shadow-sm">
            <div className="flex items-center gap-2 truncate">
              <CheckCircle2 className="w-4 h-4 text-orange-400 shrink-0" />
              <span className="truncate font-medium">{shownTask.text}</span>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/20 shrink-0 ml-2">
              Focus
            </span>
          </div>
        ) : (
          <div className="text-[11px] text-slate-500">
            Chọn một task trong danh sách để gắn vào phiên
          </div>
        )}
      </div>

      {/* Center Circular & Huge Monospace Number Display */}
      <div className="relative size-48 sm:size-52 flex items-center justify-center my-4 select-none z-10">
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
          {/* Background circle track */}
          <circle
            cx="50"
            cy="50"
            r="44"
            className="stroke-slate-800/80 fill-none"
            strokeWidth="3"
          />
          {/* Animated Progress Circle with Bento Accent */}
          <circle
            cx="50"
            cy="50"
            r="44"
            className={`fill-none transition-all duration-1000 ${
              timerMode === 'focus' ? 'stroke-orange-500' : 'stroke-blue-400'
            }`}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray="276.46"
            style={{
              strokeDashoffset: (276.46 * strokeDashoffset) / 100,
            }}
          />
        </svg>

        {/* Center Digital Clock Display */}
        <div className="absolute flex flex-col items-center justify-center text-center">
          <span className="font-mono tabular-nums text-5xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white drop-shadow-[0_0_20px_rgba(249,115,22,0.15)]">
            {formattedTime}
          </span>
          <span className="text-[11px] font-bold text-slate-400 mt-1 tracking-wider uppercase bg-[#16161e] border border-slate-800 px-3 py-0.5 rounded-full">
            {timerMode === 'focus' ? 'Phiên Pomodoro' : 'Thời Gian Nghỉ'}
          </span>
        </div>
      </div>

      {/* Bento Controls: Play / Pause / Reset */}
      <div className="flex items-center gap-3.5 z-10 mt-2">
        <button
          id="pomodoro-toggle-btn"
          onClick={toggleStartPause}
          className={`flex items-center gap-2.5 px-8 py-3.5 rounded-full font-bold text-sm sm:text-base transition-all transform active:scale-95 shadow-lg ${
            isRunning
              ? 'bg-amber-500 hover:bg-amber-600 text-black shadow-amber-500/25'
              : 'focus-start shadow-orange-500/25'
          }`}
        >
          {isRunning ? (
            <>
              <Pause className="w-4 h-4 fill-current" />
              <span>Tạm dừng</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" />
              <span>{remainingSeconds > 0 && remainingSeconds < totalSeconds ? 'Tiếp tục' : `Bắt đầu ${Math.ceil(totalSeconds / 60)} phút`}</span>
            </>
          )}
        </button>

        {/* Reset Button */}
        {(!isFocusRunning || zen) && (
          <button
            id="pomodoro-reset-btn"
            onClick={handleReset}
            className="w-12 h-12 rounded-full bg-[#16161e] hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-slate-700 transition-all active:scale-95 flex items-center justify-center shadow-md"
            title="Đặt lại thời gian"
            aria-label="Đặt lại thời gian"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Bento Bottom Stats Pills */}
      <div className={zen ? "hidden" : "flex flex-wrap items-center justify-center gap-2 mt-4 z-10 text-xs"}>
        <div className="flex items-center gap-1.5 bg-[#16161e] border border-slate-800 px-3 py-1.5 rounded-full text-slate-300">
          <Flame className="w-3.5 h-3.5 text-orange-500" />
          <span>Hôm nay: <strong className="text-white">{sessionCountToday}</strong> phiên</span>
        </div>
        <div className="flex items-center gap-1.5 bg-[#16161e] border border-slate-800 px-3 py-1.5 rounded-full text-slate-300">
          <Sparkles className="w-3.5 h-3.5 text-purple-400" />
          <span>Thưởng: <strong className="text-white">+1 Vé & +100 XP</strong></span>
        </div>
      </div>
    </div>
  );
});
