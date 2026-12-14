import React, { useState } from 'react';
import { Calendar, Flame, Trophy, Award, Clock, Sparkles, TrendingUp, Info } from 'lucide-react';
import { StreakData } from '../types';
import { getTodayDateString, getHeatmapColorClass } from '../utils/streak';

interface JourneyHeatmapProps {
  streakData: StreakData;
  isDimmed?: boolean;
}

interface HeatmapDay {
  dateStr: string; // YYYY-MM-DD
  dayOfWeek: number; // 0: CN, 1: T2, ..., 6: T7
  dayOfMonth: number;
  monthName: string;
  sessionCount: number;
  isToday: boolean;
  isFuture: boolean;
}

export const JourneyHeatmap: React.FC<JourneyHeatmapProps> = ({
  streakData,
  isDimmed = false,
}) => {
  const [hoveredDay, setHoveredDay] = useState<HeatmapDay | null>(null);

  /**
   * ============================================================================
   * LOGIC TẠO MẢNG DỮ LIỆU LƯỚI HEATMAP 70 NGÀY GẦN NHẤT (10 TUẦN)
   * ============================================================================
   * Tính toán lùi từ ngày hôm nay về 70 ngày trước, đảm bảo lưới hiển thị
   * chính xác từng cột tương ứng với các ngày trong tuần (Thứ 2 -> Chủ Nhật).
   */
  const todayStr = getTodayDateString();
  const totalDays = 70; // 10 tuần x 7 ngày
  const heatmapDays: HeatmapDay[] = [];

  const now = new Date();
  for (let i = totalDays - 1; i >= 0; i--) {
    const targetDate = new Date();
    targetDate.setDate(now.getDate() - i);

    const year = targetDate.getFullYear();
    const month = String(targetDate.getMonth() + 1).padStart(2, '0');
    const day = String(targetDate.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;

    const sessionCount = streakData.dailyHistory?.[dateStr] || 0;
    const isToday = dateStr === todayStr;

    heatmapDays.push({
      dateStr,
      dayOfWeek: targetDate.getDay(),
      dayOfMonth: targetDate.getDate(),
      monthName: `Th${targetDate.getMonth() + 1}`,
      sessionCount,
      isToday,
      isFuture: false,
    });
  }

  // Thống kê tổng hợp hành trình
  const activeDaysCount = Object.values(streakData.dailyHistory || {}).filter((count) => Number(count) > 0).length;
  const maxSessionDay = Object.entries(streakData.dailyHistory || {}).reduce(
    (max, [, count]) => Math.max(max, Number(count) || 0),
    0
  );

  return (
    <div
      className={`relative w-full bg-[#111118] border border-slate-800/80 rounded-3xl p-5 sm:p-6 shadow-xl backdrop-blur-xl transition-all duration-500 ${
        isDimmed ? 'opacity-40 hover:opacity-100' : 'opacity-100'
      }`}
    >
      {/* Glow Effect */}
      <div className="absolute top-0 left-1/3 w-64 h-32 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header Nhật ký hành trình */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm sm:text-base text-white">
                Bảng Vàng Thành Tích & Nhật Ký Hành Trình
              </h3>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold font-mono">
                10 Tuần Gần Nhất
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Ghi nhận số phiên Pomodoro hoàn thành mỗi ngày — Càng học nhiều, ô màu càng xanh sáng rực rỡ!
            </p>
          </div>
        </div>

        {/* 3 Metric chips */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="px-3 py-1.5 rounded-xl bg-[#16161e] border border-slate-800 text-xs flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-orange-400 fill-orange-400" />
            <span className="text-slate-400">Đã học:</span>
            <strong className="text-white font-mono">{activeDaysCount} ngày</strong>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-[#16161e] border border-slate-800 text-xs flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-slate-400">Kỷ lục ngày:</span>
            <strong className="text-emerald-300 font-mono">{maxSessionDay} phiên</strong>
          </div>
        </div>
      </div>

      {/* =========================================================================
          LƯỚI BIỂU ĐỒ NHIỆT (GITHUB-LIKE HEATMAP GRID)
          ========================================================================= */}
      <div className="overflow-x-auto pb-2 custom-scrollbar">
        <div className="min-w-[640px]">
          {/* Nhãn Thứ trong tuần & Lưới ô vuông */}
          <div className="flex gap-2 items-start">
            {/* Cột nhãn ngày trong tuần (T2, T4, T6, CN) */}
            <div className="flex flex-col justify-between h-[120px] text-[10px] text-slate-500 font-mono pr-1 select-none pt-1">
              <span>T2</span>
              <span>T4</span>
              <span>T6</span>
              <span>CN</span>
            </div>

            {/* Lưới các ô vuông theo 10 cột (mỗi cột là 1 tuần 7 ngày) */}
            <div className="flex-1 grid grid-flow-col grid-rows-7 gap-1.5">
              {heatmapDays.map((day) => {
                const colorInfo = getHeatmapColorClass(day.sessionCount);
                const isHovered = hoveredDay?.dateStr === day.dateStr;

                return (
                  <div
                    key={day.dateStr}
                    onMouseEnter={() => setHoveredDay(day)}
                    onMouseLeave={() => setHoveredDay(null)}
                    onClick={() => setHoveredDay(day)}
                    className={`relative w-4 h-4 sm:w-4.5 sm:h-4.5 rounded-md border transition-all duration-200 cursor-pointer ${
                      colorInfo.bgClass
                    } ${colorInfo.glowClass} ${
                      day.isToday ? 'ring-2 ring-orange-500 ring-offset-1 ring-offset-[#111118]' : ''
                    } ${isHovered ? 'scale-125 z-20 ring-2 ring-white shadow-lg' : 'hover:scale-110'}`}
                    title={`${day.dateStr}: ${day.sessionCount} phiên`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          HOVER TOOLTIP DETAIL & THANG MÀU CHÚ THÍCH (LEGEND)
          ========================================================================= */}
      <div className="mt-4 pt-3.5 border-t border-slate-800/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        {/* Tooltip chi tiết ngày đang di chuột */}
        <div className="flex items-center gap-2 min-h-[24px]">
          {hoveredDay ? (
            <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs animate-in fade-in duration-150">
              <Clock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>
                <strong>{hoveredDay.dateStr}</strong>
                {hoveredDay.isToday && <span className="text-orange-400 font-bold ml-1">(Hôm nay)</span>}:
              </span>
              <span className="text-emerald-300 font-semibold font-mono">
                {hoveredDay.sessionCount} phiên {(() => {
                  const sessions = streakData.sessions?.filter(session => session.date === hoveredDay.dateStr) ?? [];
                  const minutes = sessions.reduce((sum, session) => sum + session.minutes, 0);
                  return minutes ? ' · ' + minutes + ' phút đã ghi' : '';
                })()}
              </span>
              <span className="text-slate-500">•</span>
            </div>
          ) : (
            <div className="text-slate-500 text-xs flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-slate-500" />
              <span>Di chuột hoặc bấm vào từng ô vuông để xem chi tiết số phiên học trong ngày.</span>
            </div>
          )}
        </div>

        {/* Chú thích màu sắc (Legend) */}
        <div className="flex items-center gap-2 text-[11px] text-slate-400 select-none">
          <span>Ít</span>
          <div className="flex items-center gap-1">
            {/* 0 phiên */}
            <div className="w-3.5 h-3.5 rounded-sm bg-slate-800/40 border border-slate-800" title="0 phiên" />
            {/* 1-2 phiên */}
            <div className="w-3.5 h-3.5 rounded-sm bg-emerald-950 border border-emerald-800/70" title="1-2 phiên" />
            {/* 3-4 phiên */}
            <div className="w-3.5 h-3.5 rounded-sm bg-emerald-700 border border-emerald-500" title="3-4 phiên" />
            {/* >4 phiên */}
            <div className="w-3.5 h-3.5 rounded-sm bg-emerald-400 border border-emerald-300 shadow-[0_0_6px_rgba(16,185,129,0.8)]" title=">4 phiên" />
          </div>
          <span>Nhiều</span>
        </div>
      </div>
    </div>
  );
};
