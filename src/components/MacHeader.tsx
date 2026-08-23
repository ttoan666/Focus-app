import React, { useState, useEffect } from 'react';
import { Flame, Sparkles, Award, Volume2, VolumeX, Maximize2, Minimize2, Timer, Zap, Settings, Coins, Snowflake, ShoppingBag, Package } from 'lucide-react';
import { StreakData, ChillMediaSettings } from '../types';
import { calculateLevel, getStreakStatusInfo } from '../utils/streak';
import { soundManager } from '../utils/audio';

interface MacHeaderProps {
  streakData: StreakData;
  chillSettings: ChillMediaSettings;
  onToggleAudio: () => void;
  onOpenGacha: () => void;
  onOpenStats: () => void;
  onOpenShop?: () => void;
  onOpenSettings?: () => void;
  onOpenInventory?: () => void;
  isFocusMode: boolean;
  onToggleFocusMode: () => void;
}

export const MacHeader: React.FC<MacHeaderProps> = ({
  streakData,
  chillSettings,
  onToggleAudio,
  onOpenGacha,
  onOpenStats,
  onOpenShop,
  onOpenSettings,
  onOpenInventory,
  isFocusMode,
  onToggleFocusMode,
}) => {
  const [timeString, setTimeString] = useState<string>('');
  const levelInfo = calculateLevel(streakData.xp);
  const statusInfo = getStreakStatusInfo(streakData);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeString(
        now.toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="w-full bg-[#0a0a0c]/90 backdrop-blur-xl border-b border-slate-800/80 px-4 sm:px-6 py-2.5 flex items-center justify-between z-30 select-none text-xs">
      {/* Bento App Branding */}
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 shadow-[0_0_12px_rgba(249,115,22,0.15)]">
          <Timer className="w-4 h-4" />
        </div>
        <div className="flex items-center gap-2">
          <span className="font-bold text-sm tracking-wider text-white">
            FOCUS<span className="text-orange-500">FLOW</span>
          </span>
        </div>
      </div>

      {/* Center: Live FOMO / Streak Banner */}
      <div className="hidden lg:flex items-center gap-2">
        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#16161e] border border-slate-800 text-slate-300 text-[11px]">
          <span className="text-orange-400 font-semibold animate-pulse flex items-center gap-1.5">
            <Flame className="w-3 h-3 text-orange-500 fill-orange-500" />
            {statusInfo.warningMessage}
          </span>
          <span className="text-slate-600">•</span>
          <span className="text-slate-400 font-mono">{timeString}</span>
        </div>
      </div>

      {/* Right: Gamification Badges, Shop, Gacha, Audio Toggle, Settings, Fullscreen */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* SHOP & COINS BADGE (Hệ thống tiền tệ) */}
        {onOpenShop && (
          <button
            id="mac-header-shop-badge"
            onClick={() => {
              soundManager.playClick();
              onOpenShop();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#16161e] border border-amber-500/40 text-amber-300 hover:border-amber-400 hover:shadow-[0_0_15px_rgba(245,158,11,0.25)] transition-all text-xs font-mono cursor-pointer"
            title="Mở Cửa Hàng (Đổi Xu mua Băng Bảo Vệ Chuỗi & Quà)"
          >
            <Coins className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span className="font-bold text-amber-300">{streakData.coins ?? 0}</span>
            <span className="hidden sm:inline text-[10px] font-semibold opacity-80">Xu</span>
          </button>
        )}

        {/* Streak Bento Badge with Glowing Flame */}
        <button
          id="mac-header-streak-badge"
          onClick={() => {
            soundManager.playClick();
            onOpenStats();
          }}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full transition-all border shadow-[0_0_15px_rgba(249,115,22,0.1)] cursor-pointer ${
            streakData.currentStreak > 0
              ? 'bg-[#16161e] border-orange-500/40 text-orange-400 hover:border-orange-500 hover:shadow-[0_0_20px_rgba(249,115,22,0.25)]'
              : 'bg-[#16161e] border-slate-800 text-slate-400 hover:border-slate-700'
          }`}
          title="Xem chi tiết chuỗi ngày học liên tục"
        >
          <Flame
            className={`w-3.5 h-3.5 ${
              streakData.currentStreak > 0 ? 'text-orange-500 fill-orange-500 animate-bounce' : 'text-slate-500'
            }`}
          />
          <span className="text-xs font-bold text-orange-400">
            {streakData.currentStreak} <span className="hidden sm:inline text-[11px] font-semibold">NGÀY</span>
          </span>
          {streakData.streakFreezes > 0 && (
            <span className="flex items-center text-cyan-300 text-[10px] bg-cyan-500/20 px-1.5 py-0.5 rounded-full border border-cyan-500/40" title={`Đang có ${streakData.streakFreezes} Băng Bảo Vệ Chuỗi`}>
              <Snowflake className="w-2.5 h-2.5 mr-0.5" />
              {streakData.streakFreezes}
            </span>
          )}
        </button>

        {/* Level & XP Bento Badge */}
        <button
          id="mac-header-level-badge"
          onClick={() => {
            soundManager.playClick();
            onOpenStats();
          }}
          className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#16161e] border border-slate-800 text-slate-300 hover:border-slate-700 transition-all text-xs cursor-pointer"
          title={`Cấp độ ${levelInfo.level}: ${levelInfo.title} (${streakData.xp} XP)`}
        >
          <Award className="w-3.5 h-3.5 text-blue-400" />
          <span className="font-bold text-slate-200">Lv.{levelInfo.level}</span>
          <div className="w-10 h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all duration-500"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>
        </button>

        {/* Gacha Tickets Badge */}
        <button
          id="mac-header-gacha-button"
          onClick={() => {
            soundManager.playClick();
            onOpenGacha();
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#16161e] border border-purple-500/30 text-purple-300 hover:border-purple-500/60 transition-all text-xs shadow-[0_0_12px_rgba(168,85,247,0.15)] cursor-pointer"
          title="Vòng quay may mắn (Gacha)"
        >
          <Sparkles className="w-3.5 h-3.5 text-purple-400 animate-spin" style={{ animationDuration: '8s' }} />
          <span className="font-bold text-purple-300">{streakData.gachaTickets}</span>
          <span className="hidden md:inline text-[11px] text-purple-400 font-medium">Vé</span>
        </button>

        {/* Inventory (Kho Đồ) Badge */}
        {onOpenInventory && (
          <button
            id="mac-header-inventory-button"
            onClick={() => {
              soundManager.playClick();
              onOpenInventory();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#16161e] border border-purple-500/30 text-purple-300 hover:border-purple-400 hover:shadow-[0_0_12px_rgba(168,85,247,0.2)] transition-all text-xs cursor-pointer"
            title="Mở Kho Đồ (Quản lý các Vé Quà Tặng Gift Ticket đã trúng)"
          >
            <Package className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden sm:inline font-bold text-purple-300 text-xs">Kho Đồ</span>
          </button>
        )}

        {/* Quick Audio Mute/Unmute */}
        <button
          id="mac-header-audio-toggle"
          onClick={() => {
            soundManager.playClick();
            onToggleAudio();
          }}
          className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
            chillSettings.isAudioPlaying
              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
              : 'bg-[#16161e] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
          }`}
          title={chillSettings.isAudioPlaying ? 'Tắt nhạc Lofi' : 'Bật nhạc Lofi'}
        >
          {chillSettings.isAudioPlaying ? (
            <Volume2 className="w-3.5 h-3.5" />
          ) : (
            <VolumeX className="w-3.5 h-3.5" />
          )}
        </button>

        {/* Settings Button */}
        {onOpenSettings && (
          <button
            id="mac-header-settings-toggle"
            onClick={() => {
              soundManager.playClick();
              onOpenSettings();
            }}
            className="w-8 h-8 rounded-full flex items-center justify-center border border-slate-800 bg-[#16161e] text-slate-400 hover:text-slate-200 hover:border-slate-700 transition-all cursor-pointer"
            title="Cài đặt Pomodoro, Phần thưởng và Hướng dẫn Assets"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Focus Mode Toggle */}
        <button
          id="mac-header-focus-toggle"
          onClick={() => {
            soundManager.playClick();
            onToggleFocusMode();
          }}
          className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
            isFocusMode
              ? 'bg-orange-500/20 border-orange-500/40 text-orange-400 shadow-[0_0_10px_rgba(249,115,22,0.2)]'
              : 'bg-[#16161e] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
          }`}
          title={isFocusMode ? 'Thoát chế độ Tập trung cực đại' : 'Bật chế độ Tập trung cực đại (Ẩn bớt phân tâm)'}
        >
          {isFocusMode ? (
            <Minimize2 className="w-3.5 h-3.5" />
          ) : (
            <Maximize2 className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </header>
  );
};

