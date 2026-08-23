import React from 'react';
import { X, Flame, Award, Trophy, Zap, Clock, Sparkles, ShieldCheck, Coins, Snowflake, Ticket, ShoppingBag } from 'lucide-react';
import { StreakData } from '../types';
import { calculateLevel, getStreakStatusInfo } from '../utils/streak';
import { soundManager } from '../utils/audio';

interface GamificationStatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  streakData: StreakData;
  onOpenGacha: () => void;
  onOpenShop?: () => void;
}

export const GamificationStatsModal: React.FC<GamificationStatsModalProps> = ({
  isOpen,
  onClose,
  streakData,
  onOpenGacha,
  onOpenShop,
}) => {
  if (!isOpen) return null;

  const levelInfo = calculateLevel(streakData.xp);
  const statusInfo = getStreakStatusInfo(streakData);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl bg-[#111118] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto custom-scrollbar">
        {/* Close Button */}
        <button
          onClick={() => {
            soundManager.playClick();
            onClose();
          }}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-orange-500/10 border border-orange-500/30 text-orange-300 text-xs font-bold mb-2">
            <Flame className="w-3.5 h-3.5 fill-orange-400 text-orange-400" />
            <span>Hệ Thống Gamification & Kỷ Luật</span>
          </div>
          <h2 className="text-2xl font-black text-white">
            Hồ Sơ Tiến Trình Học Tập
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Ứng dụng tâm lý học hành vi (Hook Model) giúp duy trì thói quen học tập bền bỉ.
          </p>
        </div>

        {/* FOMO Streak Alert Card */}
        <div
          className={`p-4 rounded-2xl border mb-6 transition-all ${
            statusInfo.isStreakAtRisk
              ? 'bg-rose-950/30 border-rose-800/80 text-rose-200'
              : 'bg-orange-950/30 border-orange-800/80 text-orange-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#16161e] border border-orange-700/50 shrink-0">
              <Flame className="w-6 h-6 text-orange-400 fill-orange-400 animate-pulse" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-white flex items-center gap-2">
                Chuỗi Hiện Tại: {streakData.currentStreak} Ngày
                {streakData.currentStreak >= streakData.bestStreak && streakData.currentStreak > 0 && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-300 border border-orange-600/40 font-bold">
                    Kỷ lục mới!
                  </span>
                )}
              </h4>
              <p className="text-xs mt-0.5 opacity-90">{statusInfo.warningMessage}</p>
            </div>
          </div>
        </div>

        {/* Level Progression Card */}
        <div className="p-4 rounded-2xl bg-[#16161e] border border-slate-800 mb-6">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{levelInfo.icon}</span>
              <div>
                <span className="text-xs text-slate-400 font-medium">Cấp độ {levelInfo.level}</span>
                <h3 className="text-sm font-bold text-white">{levelInfo.title}</h3>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs font-mono font-bold text-orange-400">{streakData.xp} XP</span>
              <p className="text-[10px] text-slate-500">Mục tiêu: {levelInfo.nextLevelXp} XP</p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden mb-1">
            <div
              className="h-full bg-gradient-to-r from-orange-500 to-amber-400 rounded-full transition-all duration-500"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>
          <span className="text-[10px] text-slate-400 block text-right font-mono">
            {levelInfo.progressPercent}% đến cấp tiếp theo
          </span>
        </div>

        {/* Inventory & Economy Row */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="p-3 rounded-2xl bg-[#16161e] border border-amber-500/30 flex flex-col items-center justify-center text-center">
            <Coins className="w-5 h-5 text-amber-400 mb-1" />
            <span className="font-bold text-sm text-amber-300 font-mono">
              {streakData.coins ?? 0}
            </span>
            <span className="text-[10px] text-slate-400">Xu Tích Lũy</span>
          </div>

          <div className="p-3 rounded-2xl bg-[#16161e] border border-cyan-500/30 flex flex-col items-center justify-center text-center">
            <Snowflake className="w-5 h-5 text-cyan-400 mb-1" />
            <span className="font-bold text-sm text-cyan-300 font-mono">
              {streakData.streakFreezes ?? 0}
            </span>
            <span className="text-[10px] text-slate-400">Băng Bảo Vệ</span>
          </div>

          <div className="p-3 rounded-2xl bg-[#16161e] border border-purple-500/30 flex flex-col items-center justify-center text-center">
            <Ticket className="w-5 h-5 text-purple-400 mb-1" />
            <span className="font-bold text-sm text-purple-300 font-mono">
              {streakData.gachaTickets ?? 0}
            </span>
            <span className="text-[10px] text-slate-400">Vé Quay Gacha</span>
          </div>
        </div>

        {/* 4 Bento Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 text-center">
          <div className="p-3.5 rounded-2xl bg-[#16161e] border border-slate-800">
            <Clock className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
            <span className="font-bold text-base text-white">
              {streakData.totalMinutesFocused}
            </span>
            <p className="text-[10px] text-slate-400">Phút tập trung</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#16161e] border border-slate-800">
            <Zap className="w-4 h-4 text-amber-400 mx-auto mb-1" />
            <span className="font-bold text-base text-white">
              {streakData.totalPomodorosCompleted}
            </span>
            <p className="text-[10px] text-slate-400">Phiên hoàn thành</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#16161e] border border-slate-800">
            <Trophy className="w-4 h-4 text-orange-400 mx-auto mb-1" />
            <span className="font-bold text-base text-white">
              {streakData.bestStreak}
            </span>
            <p className="text-[10px] text-slate-400">Chuỗi tốt nhất</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#16161e] border border-slate-800">
            <Sparkles className="w-4 h-4 text-purple-400 mx-auto mb-1" />
            <span className="font-bold text-base text-white">
              {streakData.gachaTickets}
            </span>
            <p className="text-[10px] text-slate-400">Vé quay khả dụng</p>
          </div>
        </div>

        {/* Hook Model Explanation Footer */}
        <div className="p-4 rounded-2xl bg-[#16161e] border border-slate-800 mb-6 text-xs text-slate-400 space-y-1.5">
          <h5 className="font-bold text-slate-200 flex items-center gap-1.5 mb-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Mô hình Hook Model trong ứng dụng:
          </h5>
          <p className="text-[11px] leading-relaxed">
            1. <strong>Kích hoạt (Trigger):</strong> Cảnh báo Streak FOMO & Nhạc Lofi tạo cảm xúc bắt đầu.
          </p>
          <p className="text-[11px] leading-relaxed">
            2. <strong>Hành động (Action):</strong> Học tập 20 phút không xao nhãng (+10 Xu, +100 XP).
          </p>
          <p className="text-[11px] leading-relaxed">
            3. <strong>Phần thưởng biến đổi (Variable Reward):</strong> Vòng quay Gacha (60% Common, 30% Rare, 10% Epic).
          </p>
          <p className="text-[11px] leading-relaxed">
            4. <strong>Đầu tư (Investment):</strong> Mua Băng Bảo Vệ Chuỗi, nâng cấp danh hiệu và tối ưu năng suất học tập.
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex items-center justify-end gap-3">
          {onOpenShop && (
            <button
              onClick={() => {
                soundManager.playClick();
                onClose();
                onOpenShop();
              }}
              className="flex items-center gap-2 px-5 py-3 rounded-full bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs border border-amber-500/30 transition-all active:scale-95 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-amber-400" />
              <span>Vào Cửa Hàng ({streakData.coins ?? 0} Xu)</span>
            </button>
          )}

          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
              onOpenGacha();
            }}
            className="flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-orange-500 to-purple-600 hover:from-orange-600 hover:to-purple-700 text-white font-bold text-xs shadow-lg shadow-purple-950/40 transition-all active:scale-95 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Mở Vòng Quay Gacha</span>
          </button>
        </div>
      </div>
    </div>
  );
};

