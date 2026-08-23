import React, { useState, useEffect, useRef } from 'react';
import { Coffee, BookOpen, X, Play, Pause, RotateCcw, Check } from 'lucide-react';
import { GachaReward } from '../types';
import { soundManager } from '../utils/audio';

interface RewardBreakTimerModalProps {
  reward: GachaReward | null;
  onClose: () => void;
}

export const RewardBreakTimerModal: React.FC<RewardBreakTimerModalProps> = ({
  reward,
  onClose,
}) => {
  if (!reward || (reward.type !== 'break' && reward.type !== 'reading')) {
    return null;
  }

  const durationMinutes = reward.durationMinutes || (reward.type === 'break' ? 5 : 10);
  const totalSeconds = durationMinutes * 60;

  const [remainingSeconds, setRemainingSeconds] = useState<number>(totalSeconds);
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [isFinished, setIsFinished] = useState<boolean>(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setRemainingSeconds(totalSeconds);
    setIsRunning(true);
    setIsFinished(false);
  }, [reward, totalSeconds]);

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setRemainingSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            setIsRunning(false);
            setIsFinished(true);
            soundManager.playPomodoroComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning]);

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const progressPercent = ((totalSeconds - remainingSeconds) / totalSeconds) * 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-[#111118] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col items-center text-center">
        <button
          onClick={() => {
            soundManager.playClick();
            onClose();
          }}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Icon */}
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center mb-3 shadow-lg"
          style={{ backgroundColor: reward.color }}
        >
          {reward.type === 'break' ? (
            <Coffee className="w-8 h-8 text-white" />
          ) : (
            <BookOpen className="w-8 h-8 text-white" />
          )}
        </div>

        <span className="text-xs font-bold text-orange-400 tracking-wider uppercase mb-1">
          Phần Thưởng Đang Thực Hiện
        </span>
        <h3 className="text-xl font-black text-white mb-1">{reward.label}</h3>
        <p className="text-xs text-slate-400 mb-6">{reward.description}</p>

        {/* Digital Countdown */}
        <div className="w-full bg-[#16161e] p-6 rounded-2xl border border-slate-800 mb-6 flex flex-col items-center justify-center">
          <span className="font-mono text-5xl font-black text-white">
            {formattedTime}
          </span>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden mt-4">
            <div
              className="h-full bg-gradient-to-r from-orange-500 to-amber-400 rounded-full transition-all duration-1000"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              soundManager.playClick();
              setIsRunning(!isRunning);
            }}
            className="flex items-center gap-2 px-6 py-3 rounded-full bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs transition-all shadow-md shadow-orange-950/50"
          >
            {isRunning ? (
              <>
                <Pause className="w-4 h-4" />
                <span>Tạm dừng</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>Tiếp tục nghỉ</span>
              </>
            )}
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="px-5 py-3 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition-all border border-slate-700"
          >
            {isFinished ? 'Hoàn thành & Tiếp tục học' : 'Kết thúc sớm'}
          </button>
        </div>
      </div>
    </div>
  );
};
