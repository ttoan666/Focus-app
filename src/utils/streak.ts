/**
 * ============================================================================
 * CƠ CHẾ STREAK, HỆ THỐNG TIỀN TỆ (XU), CỬA HÀNG & BẢO VỆ CHUỖI (HOOK MODEL)
 * ============================================================================
 * File này xử lý:
 * 1. Lưu trữ và kiểm tra chuỗi học tập liên tục (Streak).
 * 2. Tự động kích hoạt vật phẩm "Đóng băng chuỗi" (Streak Freeze) khi bỏ lỡ > 24h.
 * 3. Hệ thống Tiền tệ: +10 Xu (Coins) mỗi phiên hoàn thành 20 phút.
 * 4. Nhật ký hành trình (dailyHistory) ghi nhận số phiên hoàn thành mỗi ngày cụ thể (YYYY-MM-DD).
 */

import { StreakData } from '../types';

const STREAK_STORAGE_KEY = 'pomodoro_gamified_streak_v2';

/**
 * Lấy chuỗi định dạng ngày hiện tại YYYY-MM-DD theo giờ địa phương
 */
export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Lấy chuỗi định dạng ngày hôm qua YYYY-MM-DD
 */
export function getYesterdayDateString(): string {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const year = yesterday.getFullYear();
  const month = String(yesterday.getMonth() + 1).padStart(2, '0');
  const day = String(yesterday.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Tính toán khoảng cách số ngày giữa 2 chuỗi ngày YYYY-MM-DD
 */
export function getDayDifference(dateStr1: string, dateStr2: string): number {
  if (!dateStr1 || !dateStr2) return 999;
  const d1 = new Date(dateStr1);
  const d2 = new Date(dateStr2);
  const diffTime = Math.abs(d2.getTime() - d1.getTime());
  return Math.floor(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Danh hiệu cấp độ tương ứng với XP
 */
export const LEVEL_RANKS = [
  { level: 1, minXp: 0, title: 'Tân Binh Tập Sự', icon: '🌱' },
  { level: 2, minXp: 200, title: 'Người Kiên Trì', icon: '⚡' },
  { level: 3, minXp: 500, title: 'Chiến Binh Tập Trung', icon: '🛡️' },
  { level: 4, minXp: 1000, title: 'Cao Thủ Pomodoro', icon: '⚔️' },
  { level: 5, minXp: 2000, title: 'Bậc Thầy Kỷ Luật', icon: '👑' },
  { level: 6, minXp: 3500, title: 'Huyền Thoại Trí Tuệ', icon: '🌌' },
];

export function calculateLevel(xp: number): { level: number; title: string; icon: string; nextLevelXp: number; progressPercent: number } {
  let currentRank = LEVEL_RANKS[0];
  let nextRank = LEVEL_RANKS[1];

  for (let i = 0; i < LEVEL_RANKS.length; i++) {
    if (xp >= LEVEL_RANKS[i].minXp) {
      currentRank = LEVEL_RANKS[i];
      nextRank = LEVEL_RANKS[i + 1] || { level: currentRank.level + 1, minXp: currentRank.minXp + 2000, title: 'Tối Thượng', icon: '✨' };
    }
  }

  const currentLevelMin = currentRank.minXp;
  const nextLevelMin = nextRank.minXp;
  const progressPercent = Math.min(100, Math.max(0, Math.round(((xp - currentLevelMin) / (nextLevelMin - currentLevelMin)) * 100)));

  return {
    level: currentRank.level,
    title: currentRank.title,
    icon: currentRank.icon,
    nextLevelXp: nextLevelMin,
    progressPercent
  };
}

/**
 * Lấy dữ liệu Streak từ LocalStorage (hoặc khởi tạo mặc định nếu là lần đầu)
 * Tự động migrate dữ liệu từ các phiên bản cũ và khởi tạo các trường mới.
 */
export function loadStreakData(): StreakData {
  try {
    // Thử đọc từ key v2
    let saved = localStorage.getItem(STREAK_STORAGE_KEY);
    // Nếu chưa có, thử fallback từ key v1 cũ
    if (!saved) {
      saved = localStorage.getItem('pomodoro_gamified_streak_v1');
    }

    if (saved) {
      const parsed: Partial<StreakData> = JSON.parse(saved);
      const rawData: StreakData = {
        ...parsed,
        currentStreak: Number(parsed.currentStreak) || 0,
        bestStreak: Number(parsed.bestStreak) || 0,
        lastActiveDate: parsed.lastActiveDate || '',
        lastCompletedTimestamp: Number(parsed.lastCompletedTimestamp) || 0,
        totalPomodorosCompleted: Number(parsed.totalPomodorosCompleted) || 0,
        totalMinutesFocused: Number(parsed.totalMinutesFocused) || 0,
        xp: Number(parsed.xp) || 0,
        level: Number(parsed.level) || 1,
        gachaTickets: Number(parsed.gachaTickets) || 0,
        coins: typeof parsed.coins === 'number' ? parsed.coins : 20, // Tặng khởi điểm 20 Xu chào mừng
        streakFreezes: typeof parsed.streakFreezes === 'number' ? parsed.streakFreezes : 0, // Túi đồ Streak Freeze
        dailyHistory: parsed.dailyHistory || {},
        lastFreezeUsedDate: parsed.lastFreezeUsedDate,
        spinHistory: Array.isArray(parsed.spinHistory) ? parsed.spinHistory : []
      };

      // Tự động kiểm tra và áp dụng bảo vệ Streak Freeze nếu người dùng lỡ quên học > 24h
      return checkAndAutoApplyStreakFreeze(rawData);
    }
  } catch (err) {
    console.error('Lỗi khi đọc Streak từ LocalStorage:', err);
  }

  // Dữ liệu ban đầu mặc định
  const defaultData: StreakData = {
    currentStreak: 0,
    bestStreak: 0,
    lastActiveDate: '',
    lastCompletedTimestamp: 0,
    totalPomodorosCompleted: 0,
    totalMinutesFocused: 0,
    xp: 0,
    level: 1,
    gachaTickets: 1, // Tặng 1 vé khởi đầu
    coins: 20, // Tặng 20 Xu khởi đầu trải nghiệm
    streakFreezes: 1, // Tặng 1 Khiên Băng Bảo Vệ Chuỗi khởi đầu để an tâm học tập
    dailyHistory: {},
    spinHistory: []
  };

  saveStreakData(defaultData);
  return defaultData;
}

/**
 * Lưu dữ liệu Streak vào LocalStorage
 */
export function saveStreakData(data: StreakData): boolean {
  try {
    localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (err) {
    console.error('Lỗi khi lưu Streak vào LocalStorage:', err);
    return false;
  }
}

/**
 * ============================================================================
 * LOGIC TỰ ĐỘNG DÙNG "ĐÓNG BĂNG CHUỖI" (STREAK FREEZE AUTO-CONSUMPTION)
 * ============================================================================
 * 
 * Mô tả hoạt động:
 * 1. Hàm kiểm tra khoảng cách ngày giữa `lastActiveDate` và `today`.
 * 2. Nếu khoảng cách > 1 ngày (nghĩa là đã qua 1 hoặc nhiều ngày không học):
 *    - Trường hợp 1: Nếu trong túi đồ CÓ `streakFreezes > 0` VÀ `currentStreak > 0`:
 *      => Tự động tiêu hao 1 vật phẩm `streakFreezes = streakFreezes - 1`.
 *      => Giữ nguyên `currentStreak` (không bị reset về 0).
 *      => Cập nhật `lastActiveDate` về ngày HÔM QUA (yesterday) để chuỗi tiếp tục hợp lệ cho ngày hôm nay!
 *      => Ghi lại nhật ký `lastFreezeUsedDate = today` để hiển thị thông báo cứu chuỗi cho người dùng.
 *    - Trường hợp 2: Nếu không có Streak Freeze nào trong túi đồ (`streakFreezes === 0`):
 *      => Chuỗi bị đứt, reset `currentStreak = 0`.
 * 
 * @param data Dữ liệu streak hiện tại
 * @returns Dữ liệu streak đã được cập nhật an toàn
 */
export function checkAndAutoApplyStreakFreeze(data: StreakData): StreakData {
  if (!data.lastActiveDate || data.currentStreak <= 0) {
    return data;
  }

  const today = getTodayDateString();
  const dayDiff = getDayDifference(data.lastActiveDate, today);

  // Nếu cách > 1 ngày (đã bỏ lỡ ít nhất 1 ngày học)
  if (dayDiff > 1) {
    if (data.streakFreezes > 0) {
      // TỰ ĐỘNG TIÊU HAO 1 VẬT PHẨM ĐÓNG BĂNG CHUỖI ĐỂ CỨU STREAK
      const yesterday = getYesterdayDateString();
      const updatedData: StreakData = {
        ...data,
        streakFreezes: data.streakFreezes - 1, // Trừ 1 Băng Bảo Vệ Chuỗi
        lastActiveDate: yesterday, // Đặt lùi về hôm qua để hôm nay học tiếp sẽ tăng chuỗi bình thường
        lastFreezeUsedDate: today, // Đánh dấu ngày vừa được cứu chuỗi
      };
      saveStreakData(updatedData);
      return updatedData;
    } else {
      // Không có Băng Bảo Vệ Chuỗi -> Chuỗi học tập bị reset về 0
      const resetData: StreakData = {
        ...data,
        currentStreak: 0,
      };
      saveStreakData(resetData);
      return resetData;
    }
  }

  return data;
}

/**
 * ============================================================================
 * HÀM XỬ LÝ HOÀN THÀNH 1 PHIÊN POMODORO (20 PHÚT)
 * ============================================================================
 * 
 * Logic kinh tế và phần thưởng:
 * 1. Tiền tệ (Coins): CỘNG THÊM +10 XU mỗi phiên Pomodoro 20 phút.
 * 2. Vé Gacha: CỘNG THÊM +1 Vé quay thưởng may mắn.
 * 3. Điểm kinh nghiệm: CỘNG THÊM +100 XP để nâng Cấp độ (Level).
 * 4. Nhật ký hành trình (Heatmap): Ghi nhận `dailyHistory[today] += 1` để hiển thị biểu đồ nhiệt GitHub.
 * 5. Chuỗi học tập (Streak):
 *    - Nếu hôm nay đã học: Giữ nguyên chuỗi hôm nay.
 *    - Nếu học liên tiếp từ hôm qua: Tăng `currentStreak = currentStreak + 1`.
 *    - Nếu lỡ nghỉ > 1 ngày nhưng có Streak Freeze: Tự động dùng 1 Freeze và tăng tiếp chuỗi!
 *    - Nếu lỡ nghỉ > 1 ngày và không có Freeze: Bắt đầu chuỗi mới `currentStreak = 1`.
 */
export function processCompletedPomodoro(currentData: StreakData, minutes = 20, bonusXp = 0): {
  updatedData: StreakData;
  isStreakIncreased: boolean;
  streakWasReset: boolean;
  streakSavedByFreeze: boolean;
  xpEarned: number;
  coinsEarned: number;
} {
  const today = getTodayDateString();
  const lastDate = currentData.lastActiveDate;
  let newStreak = currentData.currentStreak;
  let newStreakFreezes = currentData.streakFreezes;
  let isStreakIncreased = false;
  let streakWasReset = false;
  let streakSavedByFreeze = false;

  const xpEarned = 100 + bonusXp; // Nhận 100 XP mỗi phiên 20 phút
  const coinsEarned = 10; // LOGIC: Nhận 10 Xu (Coins) mỗi phiên 20 phút

  if (!lastDate) {
    // Lần đầu tiên học trên hệ thống
    newStreak = 1;
    isStreakIncreased = true;
  } else if (lastDate === today) {
    // Đã hoàn thành 1 phiên trước đó trong ngày hôm nay -> giữ vững chuỗi
    newStreak = currentData.currentStreak === 0 ? 1 : currentData.currentStreak;
  } else {
    const dayDiff = getDayDifference(lastDate, today);

    if (dayDiff === 1) {
      // Học ngày liền kề (hôm qua học, hôm nay tiếp tục) -> Tăng streak!
      newStreak = currentData.currentStreak + 1;
      isStreakIncreased = true;
    } else {
      // Bỏ lỡ > 1 ngày (>24h): Kiểm tra túi đồ có Streak Freeze không
      if (currentData.streakFreezes > 0 && currentData.currentStreak > 0) {
        // Tự động tiêu hao 1 Băng Bảo Vệ Chuỗi
        newStreakFreezes = currentData.streakFreezes - 1;
        newStreak = currentData.currentStreak + 1; // Chuỗi không bị mất mà còn được nối dài!
        isStreakIncreased = true;
        streakSavedByFreeze = true;
      } else {
        // Không có Streak Freeze -> Reset chuỗi về 1
        streakWasReset = currentData.currentStreak > 0;
        newStreak = 1;
        isStreakIncreased = true;
      }
    }
  }

  const newBestStreak = Math.max(currentData.bestStreak, newStreak);
  const newXp = currentData.xp + xpEarned;
  const levelInfo = calculateLevel(newXp);
  const newCoins = currentData.coins + coinsEarned; // CỘNG +10 XU VÀO TÀI KHOẢN

  // CẬP NHẬT NHẬT KÝ HÀNH TRÌNH (HEATMAP)
  const currentDayCount = currentData.dailyHistory[today] || 0;
  const updatedDailyHistory: Record<string, number> = {
    ...currentData.dailyHistory,
    [today]: currentDayCount + 1,
  };

  const updatedData: StreakData = {
    ...currentData,
    currentStreak: newStreak,
    bestStreak: newBestStreak,
    lastActiveDate: today,
    lastCompletedTimestamp: Date.now(),
    totalPomodorosCompleted: currentData.totalPomodorosCompleted + 1,
    totalMinutesFocused: currentData.totalMinutesFocused + minutes,
    xp: newXp,
    level: levelInfo.level,
    gachaTickets: currentData.gachaTickets + 1, // Tặng 1 lượt quay Gacha
    coins: newCoins, // Lưu biến coins vào LocalStorage
    streakFreezes: newStreakFreezes,
    dailyHistory: updatedDailyHistory,
  };

  return {
    updatedData,
    isStreakIncreased,
    streakWasReset,
    streakSavedByFreeze,
    xpEarned,
    coinsEarned,
  };
}

/**
 * ============================================================================
 * HÀM XỬ LÝ GIAO DỊCH MUA VẬT PHẨM TRONG CỬA HÀNG (SHOP ECONOMY)
 * ============================================================================
 * 
 * @param currentData Dữ liệu streak hiện tại
 * @param itemId Mã định danh vật phẩm (ví dụ: 'streak_freeze', 'extra_ticket', 'puzzle_shard')
 * @param itemPrice Giá của vật phẩm tính bằng Xu (Coins)
 * @returns { success: boolean, updatedData: StreakData, message: string }
 */
export function buyShopItem(
  currentData: StreakData,
  itemId: string,
  itemPrice: number
): { success: boolean; updatedData: StreakData; message: string } {
  // 1. Kiểm tra số dư Xu
  if (currentData.coins < itemPrice) {
    return {
      success: false,
      updatedData: currentData,
      message: `Bạn không đủ Xu! Cần ${itemPrice} Xu nhưng chỉ có ${currentData.coins} Xu.`,
    };
  }

  // 2. Trừ Xu và cấp phát vật phẩm tương ứng
  let updated = { ...currentData, coins: currentData.coins - itemPrice };

  if (itemId === 'streak_freeze') {
    // Mua vật phẩm "Đóng băng chuỗi" (50 Xu)
    updated.streakFreezes = (updated.streakFreezes || 0) + 1;
    return {
      success: true,
      updatedData: updated,
      message: '❄️ Đã mua thành công "Đóng băng chuỗi" (Streak Freeze)! Chuỗi của bạn sẽ được bảo vệ an toàn.',
    };
  }

  if (itemId === 'extra_ticket') {
    // Mua vé quay Gacha (25 Xu)
    updated.gachaTickets = (updated.gachaTickets || 0) + 1;
    return {
      success: true,
      updatedData: updated,
      message: '🎟️ Đã mua thành công 1 Vé Quay Gacha!',
    };
  }

  return {
    success: false,
    updatedData: currentData,
    message: 'Vật phẩm không hợp lệ.',
  };
}

/**
 * ============================================================================
 * HÀM TÔ MÀU VÀ TÍNH TOÁN DỮ LIỆU BIỂU ĐỒ NHIỆT (HEATMAP CALCULATION)
 * ============================================================================
 * 
 * Logic phân cấp màu xanh GitHub Heatmap dựa trên số phiên học hoàn thành:
 * - 0 phiên: '#16161e' / 'bg-slate-900/60' (Xám đen)
 * - 1-2 phiên: '#065f46' / 'bg-emerald-900/70 border-emerald-700/50' (Xanh ngọc nhạt)
 * - 3-4 phiên: '#059669' / 'bg-emerald-600 border-emerald-500/60' (Xanh ngọc vừa)
 * - 5+ phiên: '#10b981' / 'bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.8)]' (Xanh đậm rực rỡ)
 */
export function getHeatmapColorClass(sessionCount: number): {
  bgClass: string;
  glowClass: string;
  tooltipText: string;
} {
  if (sessionCount <= 0) {
    return {
      bgClass: 'bg-slate-800/40 border-slate-800 text-slate-500',
      glowClass: '',
      tooltipText: '0 phiên Pomodoro',
    };
  }
  if (sessionCount <= 2) {
    return {
      bgClass: 'bg-emerald-950 border-emerald-800/70 text-emerald-400',
      glowClass: 'shadow-[0_0_4px_rgba(16,185,129,0.15)]',
      tooltipText: `${sessionCount} phiên Pomodoro (${sessionCount * 20}p)`,
    };
  }
  if (sessionCount <= 4) {
    return {
      bgClass: 'bg-emerald-700/90 border-emerald-500 text-white',
      glowClass: 'shadow-[0_0_8px_rgba(16,185,129,0.4)]',
      tooltipText: `🔥 ${sessionCount} phiên Pomodoro (${sessionCount * 20}p)`,
    };
  }
  // 5 phiên trở lên (Đỉnh cao kỷ luật)
  return {
    bgClass: 'bg-emerald-400 border-emerald-300 text-slate-950 font-bold',
    glowClass: 'shadow-[0_0_12px_rgba(52,211,153,0.8)] animate-pulse',
    tooltipText: `⚡ Xuất sắc! ${sessionCount} phiên Pomodoro (${sessionCount * 20}p)`,
  };
}

/**
 * Kiểm tra trạng thái Streak hiện tại (dùng để hiển thị cảnh báo FOMO trên thanh trạng thái)
 */
export function getStreakStatusInfo(streakData: StreakData): {
  isStreakActiveToday: boolean;
  isStreakAtRisk: boolean;
  warningMessage: string;
} {
  const today = getTodayDateString();
  const lastDate = streakData.lastActiveDate;

  if (streakData.currentStreak === 0) {
    return {
      isStreakActiveToday: false,
      isStreakAtRisk: false,
      warningMessage: '⚡ Bắt đầu 1 phiên Pomodoro ngay để kích hoạt chuỗi học tập!',
    };
  }

  if (lastDate === today) {
    return {
      isStreakActiveToday: true,
      isStreakAtRisk: false,
      warningMessage: `🔥 Tuyệt vời! Bạn đã bảo vệ chuỗi ${streakData.currentStreak} ngày thành công hôm nay!`,
    };
  }

  const dayDiff = getDayDifference(lastDate, today);

  if (dayDiff === 1) {
    const freezeHint = streakData.streakFreezes > 0 ? ' (🛡️ Đã có Băng bảo vệ)' : '';
    return {
      isStreakActiveToday: false,
      isStreakAtRisk: true,
      warningMessage: `🔥 Bạn đang giữ chuỗi ${streakData.currentStreak} ngày, hãy hoàn thành 1 phiên để duy trì!${freezeHint}`,
    };
  }

  // Quá hạn > 1 ngày
  return {
    isStreakActiveToday: false,
    isStreakAtRisk: true,
    warningMessage: streakData.streakFreezes > 0
      ? '🛡️ Băng bảo vệ chuỗi đã tự động kích hoạt bảo vệ Streak của bạn!'
      : '⚠️ Chuỗi học tập của bạn đã bị ngắt quãng. Hãy bắt đầu lại ngay hôm nay!',
  };
}
