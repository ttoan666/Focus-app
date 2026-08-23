import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, RotateCcw, Sparkles, CheckCircle2, Flame, BellRing, Sliders, Settings } from 'lucide-react';
import { soundManager } from '../utils/audio';
import { Task, PomodoroSettings, DEFAULT_POMODORO_SETTINGS } from '../types';

interface PomodoroTimerProps {
  onCompletePomodoro: () => void;
  activeTask: Task | null;
  onSelectNextTask?: () => void;
  isFocusRunning: boolean;
  setIsFocusRunning: (running: boolean) => void;
  pomodoroSettings?: PomodoroSettings;
  onOpenSettings?: () => void;
}

export const PomodoroTimer: React.FC<PomodoroTimerProps> = React.memo(({
  onCompletePomodoro,
  activeTask,
  isFocusRunning,
  setIsFocusRunning,
  pomodoroSettings = DEFAULT_POMODORO_SETTINGS,
  onOpenSettings,
}) => {
  const [timerMode, setTimerMode] = useState<'focus' | 'short_break' | 'reading_break'>('focus');
  const [isShaking, setIsShaking] = useState(false);
  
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
  const [sessionCountToday, setSessionCountToday] = useState<number>(0);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const prevDurationRef = useRef(getDurationForMode(timerMode));

  // Khi cài đặt thời gian thay đổi, chỉ cập nhật lại số giây nếu timer chưa bắt đầu đếm lùi
  useEffect(() => {
    const newDuration = getDurationForMode(timerMode);
    setTotalSeconds(newDuration);
    setRemainingSeconds((prevRemaining) => {
      if (prevRemaining === prevDurationRef.current) {
        return newDuration;
      }
      return prevRemaining;
    });
    prevDurationRef.current = newDuration;
  }, [getDurationForMode, timerMode]);

  // Đồng bộ trạng thái chạy ra ngoài để ẩn bớt nút phân tâm
  useEffect(() => {
    setIsFocusRunning(isRunning && timerMode === 'focus');
  }, [isRunning, timerMode, setIsFocusRunning]);

  // Xử lý khi hết giờ
  const handleTimerComplete = useCallback(() => {
    soundManager.playPomodoroComplete();
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 1000); // Lắc trong 1s để tạo cảm giác "Done!"

    if (timerMode === 'focus') {
      setSessionCountToday((prev) => prev + 1);
      // Tự động kích hoạt cơ chế nhận thưởng Gacha
      onCompletePomodoro();
    } else {
      // Hết giờ nghỉ ngơi/đọc sách -> quay lại chế độ tập trung
      setTimerMode('focus');
      const focusSecs = (pomodoroSettings.focusDuration || 20) * 60;
      setTotalSeconds(focusSecs);
      setRemainingSeconds(focusSecs);
    }
  }, [timerMode, onCompletePomodoro, pomodoroSettings.focusDuration]);

  // Xử lý đếm ngược thời gian (được tối ưu hóa, không lạm dụng state trigger re-render ồ ạt)
  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setRemainingSeconds((prev) => {
          if (prev <= 1) {
            // Đã hoàn thành đếm ngược!
            clearInterval(timerRef.current!);
            setIsRunning(false);
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, handleTimerComplete]);

  const toggleStartPause = useCallback(() => {
    soundManager.playClick();
    if (remainingSeconds === 0) {
      setRemainingSeconds(totalSeconds);
    }
    setIsRunning(prev => !prev);
  }, [remainingSeconds, totalSeconds]);

  const handleReset = useCallback(() => {
    soundManager.playClick();
    setIsRunning(false);
    setRemainingSeconds(totalSeconds);
  }, [totalSeconds]);

  const switchMode = useCallback((mode: 'focus' | 'short_break' | 'reading_break') => {
    soundManager.playClick();
    setIsRunning(false);
    setTimerMode(mode);
    const secs = getDurationForMode(mode);
    setTotalSeconds(secs);
    setRemainingSeconds(secs);
  }, [getDurationForMode]);

  // Tính toán phút & giây hiển thị
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  // Tính % tiến độ vẽ vòng tròn SVG
  const progressPercent = totalSeconds > 0 ? ((totalSeconds - remainingSeconds) / totalSeconds) * 100 : 0;
  const strokeDashoffset = 100 - progressPercent;

  return (
    <div className={`relative flex flex-col items-center justify-between p-6 sm:p-8 pb-6 sm:pb-7 bg-[#111118] border border-slate-800/80 rounded-3xl shadow-xl backdrop-blur-xl transition-all duration-300 overflow-hidden w-full h-full ${isShaking ? 'animate-bounce border-orange-500 shadow-[0_0_30px_rgba(249,115,22,0.4)]' : ''}`}>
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
        {!isFocusRunning ? (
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
              >
                <Sliders className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/30 text-orange-400 text-xs">
            <span className="w-2 h-2 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.8)]" />
            <span className="font-bold tracking-wide">
              ĐANG TẬP TRUNG CHUYÊN SÂU ({pomodoroSettings.focusDuration || 20} PHÚT)
            </span>
          </div>
        )}

        {/* Selected Task Bento Chip */}
        {activeTask ? (
          <div className="w-full max-w-sm px-4 py-2 rounded-full bg-[#16161e] border border-slate-800 flex items-center justify-between text-xs text-slate-200 shadow-sm">
            <div className="flex items-center gap-2 truncate">
              <CheckCircle2 className="w-4 h-4 text-orange-400 shrink-0" />
              <span className="truncate font-medium">{activeTask.text}</span>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/20 shrink-0 ml-2">
              Focus
            </span>
          </div>
        ) : (
          <div className="text-[11px] text-slate-500">
            Chọn một mục tiêu bên trái để tập trung
          </div>
        )}
      </div>

      {/* Center Circular & Huge Monospace Number Display */}
      <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center my-4 select-none z-10">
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
          <span className="font-mono text-5xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white drop-shadow-[0_0_20px_rgba(249,115,22,0.15)]">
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
              : 'bg-orange-500 hover:bg-orange-600 text-white shadow-orange-500/25'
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
              <span>{remainingSeconds < totalSeconds ? 'Tiếp tục' : `Bắt đầu ${Math.ceil(totalSeconds / 60)} phút`}</span>
            </>
          )}
        </button>

        {/* Reset Button */}
        {!isFocusRunning && (
          <button
            id="pomodoro-reset-btn"
            onClick={handleReset}
            className="w-12 h-12 rounded-full bg-[#16161e] hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-slate-700 transition-all active:scale-95 flex items-center justify-center shadow-md"
            title="Đặt lại thời gian"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Bento Bottom Stats Pills */}
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mt-6 z-10 text-xs">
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
