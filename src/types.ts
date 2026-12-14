/**
 * Định nghĩa kiểu dữ liệu cho toàn bộ ứng dụng
 * Quản lý thời gian học tập Gamified Pomodoro + Hook Model
 */

export interface Task {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
  priority: 'low' | 'medium' | 'high';
  estimatedPomodoros: number;
  completedPomodoros: number;
  appliedSessionIds?: string[];
}

export interface PomodoroSettings {
  focusDuration: number; // Thời gian tập trung (phút), mặc định 20 hoặc tùy chọn 15, 25, 45...
  shortBreakDuration: number; // Thời gian nghỉ ngắn (phút), mặc định 5
  readingBreakDuration: number; // Thời gian đọc sách/nghỉ dài (phút), mặc định 10
  autoStartBreaks?: boolean;
  autoZen?: boolean;
}

export const DEFAULT_POMODORO_SETTINGS: PomodoroSettings = {
  focusDuration: 20,
  shortBreakDuration: 5,
  readingBreakDuration: 10,
  autoStartBreaks: false,
};

export type GachaRewardType = 'break' | 'reading' | 'luck' | 'bonus_xp' | 'GiftTicket' | 'gift_ticket' | 'custom';
export type GachaRarity = 'common' | 'rare' | 'epic';

export interface InventoryGiftItem {
  id: string;
  type: 'GiftTicket' | string;
  nameOnUI: string;
  description: string;
  code?: string;
  acquiredAt: number;
  used?: boolean;
  usedAt?: number;
}

export interface GachaReward {
  id: string;
  label: string;
  description: string;
  probability: number; // Tỉ lệ % dạng số thực float (hỗ trợ đến 0.00%, ví dụ: 0.02, 15.5, 30.00)
  icon: string;
  color: string;
  textColor: string;
  durationMinutes?: number; // Số phút nếu là phần thưởng nghỉ/đọc sách
  type: GachaRewardType;
  rarity: GachaRarity; // Độ hiếm: common, rare, epic
  quote?: string;
  bonusCoins?: number; // Thưởng thêm xu nếu có
  bonusXp?: number; // Thưởng thêm XP nếu có
  giftTicket?: {
    nameOnUI: string;
    description: string;
    code?: string;
  };
}

export interface FocusSession {
  id: string;
  taskId: string | null;
  minutes: number;
}

export interface CompletedSession extends FocusSession {
  date: string;
}

export interface StreakData {
  sessions?: CompletedSession[];
  combo?: { date: string; count: number };
  quest?: { date: string; goal: 'sessions' | 'task'; taskId?: string; claimed?: boolean };
  pendingPack?: { id: string; reward: GachaReward };
  ownedCosmetics?: string[];
  equippedCosmetics?: Record<string, string>;
  currentStreak: number;
  bestStreak: number;
  lastActiveDate: string; // Định dạng YYYY-MM-DD
  lastCompletedTimestamp: number;
  totalPomodorosCompleted: number;
  totalMinutesFocused: number;
  xp: number;
  level: number;
  gachaTickets: number;
  coins: number; // Hệ thống tiền tệ Xu (Mỗi phiên +10 Xu)
  streakFreezes: number; // Số lượng vật phẩm Đóng băng chuỗi sở hữu trong túi đồ (50 Xu/cái)
  dailyHistory: Record<string, number>; // Nhật ký số phiên hoàn thành mỗi ngày: {"2026-08-22": 4}
  lastFreezeUsedDate?: string; // Ngày gần nhất tự động kích hoạt Đóng băng chuỗi
  spinHistory: {
    rewardLabel: string;
    rarity?: GachaRarity;
    timestamp: number;
  }[];
}

export interface ChillMediaItem {
  id: string;
  name: string; // Tên hiển thị trên giao diện
  filename: string; // Tên file trong thư mục assets (vd: video_nen_2.mp4) hoặc URL
  url: string; // Đường dẫn thực tế src="assets/..." hoặc https://...
  isOnline?: boolean;
}

export interface ChillMediaSettings {
  sceneId?: string;
  videoUrl: string; // Hỗ trợ assets/video_nen.mp4 hoặc link online
  audioUrl: string; // Hỗ trợ assets/nhac_nen.mp3 hoặc link online
  isAudioPlaying: boolean;
  volume: number; // 0 -> 1
  ambientType: 'lofi' | 'rain' | 'cafe' | 'synthwave' | 'custom' | 'none';
  videoPreset: 'lofi_room' | 'rain_window' | 'cozy_cafe' | 'cyberpunk' | 'custom' | 'particles';
  isVideoEnabled: boolean;
  videoOpacity: number; // 0.1 -> 1.0
}
