/**
 * ============================================================================
 * ỨNG DỤNG QUẢN LÝ THỜI GIAN HỌC TẬP GAMIFIED POMODORO + HOOK MODEL
 * Giao diện Dark Mode macOS / Ban Đêm Lấp Lánh, Quản lý Task, Bộ đếm linh hoạt,
 * Vòng quay may mắn Gacha, Cơ chế Streak FOMO, Cửa hàng Xu & Nhật ký Heatmap.
 * ============================================================================
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Task, StreakData, ChillMediaSettings, GachaReward, PomodoroSettings, DEFAULT_POMODORO_SETTINGS } from './types';
import { MacHeader } from './components/MacHeader';
import { PomodoroTimer } from './components/PomodoroTimer';
import { TaskList } from './components/TaskList';
import { ChillZoneControls } from './components/ChillZoneControls';
import { GachaWheelModal } from './components/GachaWheel';
import { GamificationStatsModal } from './components/GamificationStatsModal';
import { RewardBreakTimerModal } from './components/RewardBreakTimer';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { InventoryModal } from './components/InventoryModal';
import { JourneyHeatmap } from './components/JourneyHeatmap';
import { loadStreakData, saveStreakData, processCompletedPomodoro, getTodayDateString } from './utils/streak';
import { loadGachaRewards, saveGachaRewards } from './utils/gacha';
import { addGiftTicketToInventory } from './utils/inventory';
import { soundManager } from './utils/audio';
import { ShoppingBag, Sparkles, Snowflake, ShieldCheck, Package } from 'lucide-react';

const TASKS_STORAGE_KEY = 'pomodoro_gamified_tasks_v1';
const CHILL_STORAGE_KEY = 'pomodoro_gamified_chill_v1';
const POMODORO_SETTINGS_STORAGE_KEY = 'FOCUSFLOW_POMODORO_SETTINGS_CONFIG';

export default function App() {
  // 1. Quản lý trạng thái Task (To-do list) lưu trữ LocalStorage
  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      const saved = localStorage.getItem(TASKS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return [
      {
        id: '1',
        text: 'Đọc tài liệu ôn tập và tóm tắt ý chính',
        completed: false,
        createdAt: Date.now(),
        priority: 'high',
        estimatedPomodoros: 2,
        completedPomodoros: 0,
      },
      {
        id: '2',
        text: 'Làm bài tập thực hành chương 3',
        completed: false,
        createdAt: Date.now() - 10000,
        priority: 'medium',
        estimatedPomodoros: 1,
        completedPomodoros: 0,
      },
    ];
  });

  // Task đang được chọn làm mục tiêu trong phiên Pomodoro hiện tại
  const [activeTaskId, setActiveTaskId] = useState<string | null>('1');

  // 2. Quản lý dữ liệu Streak & Gamification (Xu, Level, Băng Bảo Vệ, Mảnh Ghép, Heatmap)
  const [streakData, setStreakData] = useState<StreakData>(() => loadStreakData());

  // 3. Quản lý Cài đặt Pomodoro linh hoạt (Thời gian tập trung, Nghỉ ngắn, Đọc sách)
  const [pomodoroSettings, setPomodoroSettings] = useState<PomodoroSettings>(() => {
    try {
      const saved = localStorage.getItem(POMODORO_SETTINGS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return DEFAULT_POMODORO_SETTINGS;
  });

  // 4. Quản lý Danh sách phần thưởng Gacha động (Lưu trữ LocalStorage)
  const [gachaRewards, setGachaRewards] = useState<GachaReward[]>(() => loadGachaRewards());

  // 5. Quản lý Cài đặt Không gian Chill & Media (Video nền + Nhạc Lofi)
  const [chillSettings, setChillSettings] = useState<ChillMediaSettings>(() => {
    try {
      const saved = localStorage.getItem(CHILL_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return {
      videoUrl: '/video_default.mp4',
      audioUrl: '/music_default.mp3',
      isAudioPlaying: false,
      volume: 0.5,
      ambientType: 'lofi',
      videoPreset: 'lofi_room',
      isVideoEnabled: true,
      videoOpacity: 0.8,
    };
  });

  // Trạng thái hiển thị các Modal
  const [isGachaOpen, setIsGachaOpen] = useState<boolean>(false);
  const [isStatsOpen, setIsStatsOpen] = useState<boolean>(false);
  const [isShopOpen, setIsShopOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isInventoryOpen, setIsInventoryOpen] = useState<boolean>(false);
  const [activeReward, setActiveReward] = useState<GachaReward | null>(null);

  // Thông báo cứu chuỗi tự động khi khởi động
  const [freezeNotice, setFreezeNotice] = useState<string | null>(() => {
    if (streakData.lastFreezeUsedDate === getTodayDateString()) {
      return '🛡️ Băng Bảo Vệ Chuỗi đã tự động kích hoạt bảo toàn Streak của bạn!';
    }
    return null;
  });

  // Trạng thái chế độ tập trung chuyên sâu (ẩn nút thừa để chống xao nhãng)
  const [isFocusRunning, setIsFocusRunning] = useState<boolean>(false);
  const [isFocusModeManual, setIsFocusModeManual] = useState<boolean>(false);

  // Lưu Tasks vào LocalStorage mỗi khi có thay đổi
  useEffect(() => {
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
    } catch (err) {
      console.error('Lỗi khi lưu Tasks vào LocalStorage:', err);
    }
  }, [tasks]);

  // Lưu PomodoroSettings vào LocalStorage mỗi khi thay đổi
  useEffect(() => {
    try {
      localStorage.setItem(POMODORO_SETTINGS_STORAGE_KEY, JSON.stringify(pomodoroSettings));
    } catch (err) {
      console.error('Lỗi khi lưu PomodoroSettings vào LocalStorage:', err);
    }
  }, [pomodoroSettings]);

  // Lưu ChillSettings vào LocalStorage mỗi khi thay đổi
  useEffect(() => {
    try {
      localStorage.setItem(CHILL_STORAGE_KEY, JSON.stringify(chillSettings));
    } catch (err) {
      console.error('Lỗi khi lưu ChillSettings vào LocalStorage:', err);
    }
  }, [chillSettings]);

  // ==========================================
  // XỬ LÝ TO-DO LIST (QUẢN LÝ TASK)
  // ==========================================
  const handleAddTask = useCallback((text: string, priority: 'low' | 'medium' | 'high' = 'medium') => {
    const newTask: Task = {
      id: Date.now().toString(),
      text,
      completed: false,
      createdAt: Date.now(),
      priority,
      estimatedPomodoros: 1,
      completedPomodoros: 0,
    };
    // Luôn thêm nhiệm vụ mới vào cuối danh sách [...prev, newTask]
    setTasks((prev) => [...prev, newTask]);
    setActiveTaskId((prevId) => prevId || newTask.id);
  }, []);

  const handleToggleTask = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      )
    );
  }, []);

  const handleDeleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== id));
    setActiveTaskId((prevId) => (prevId === id ? null : prevId));
  }, []);

  const handleReorderTasks = useCallback((newTasks: Task[]) => {
    setTasks(newTasks);
  }, []);

  // ==========================================
  // XỬ LÝ HOÀN THÀNH PHIÊN POMODORO (20 PHÚT)
  // ==========================================
  const handleCompletePomodoro = useCallback(() => {
    // 1. Cập nhật chuỗi Streak, CỘNG +10 XU, +100 XP, +1 Vé Gacha và ghi nhận dailyHistory
    setStreakData((prev) => processCompletedPomodoro(prev).updatedData);

    // 2. Nếu đang chọn một task cụ thể, cộng số Pomodoro đã hoàn thành cho task đó
    setTasks((prev) => {
      return prev.map((t) =>
        t.id === activeTaskId
          ? { ...t, completedPomodoros: t.completedPomodoros + 1 }
          : t
      );
    });

    // 3. Tự động mở Vòng quay may mắn Gacha theo đúng yêu cầu Hook Model
    setTimeout(() => {
      setIsGachaOpen(true);
    }, 600);
  }, [activeTaskId]);

  // ==========================================
  // XỬ LÝ VÉ QUAY GACHA & NHẬN PHẦN THƯỞNG
  // ==========================================
  const handleUseTicket = useCallback((): boolean => {
    let success = false;
    setStreakData((prev) => {
      if (prev.gachaTickets <= 0) {
        success = false;
        return prev;
      }
      const updated: StreakData = {
        ...prev,
        gachaTickets: prev.gachaTickets - 1,
      };
      saveStreakData(updated);
      success = true;
      return updated;
    });
    return success;
  }, []);

  const handleRewardReceived = useCallback((reward: GachaReward) => {
    // Nếu trúng GiftTicket (Vé Quà Tặng), tự động lưu trữ vào Kho Đồ (Inventory)
    if (reward.type === 'GiftTicket' || (reward.type as string) === 'gift_ticket') {
      addGiftTicketToInventory({
        nameOnUI: reward.label,
        description: reward.description || 'Vé Quà Tặng nhận từ Vòng Quay Gacha',
      });
    }

    setStreakData((prev) => {
      let updatedCoins = prev.coins;
      let updatedXp = prev.xp;

      // Nếu trúng thưởng có bonus xu / bonus xp (như Epic Kho Báu Kỷ Luật)
      if (reward.bonusCoins) {
        updatedCoins = (updatedCoins || 0) + reward.bonusCoins;
      }
      if (reward.bonusXp) {
        updatedXp = (updatedXp || 0) + reward.bonusXp;
      }

      // Lưu lịch sử quay
      const updated: StreakData = {
        ...prev,
        coins: updatedCoins,
        xp: updatedXp,
        spinHistory: [
          { rewardLabel: reward.label, rarity: reward.rarity, timestamp: Date.now() },
          ...(prev.spinHistory || []),
        ].slice(0, 30),
      };
      saveStreakData(updated);
      return updated;
    });

    // Nếu là phần thưởng nghỉ 5p hoặc đọc sách 10p -> kích hoạt bộ đếm thời gian nghỉ
    if (reward.type === 'break' || reward.type === 'reading') {
      setActiveReward(reward);
    }
  }, []);

  const activeTask = tasks.find((t) => t.id === activeTaskId) || null;
  const isImmersive = isFocusRunning || isFocusModeManual;

  return (
    <div className="relative min-h-screen text-slate-200 flex flex-col font-sans selection:bg-orange-500 selection:text-white overflow-x-hidden select-none bg-[#0a0a0c]">
      {/* 
        ========================================================================
        BENTO GRID AMBIENT BACKGROUND GLOWS
        ========================================================================
      */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-orange-600/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-blue-600/10 rounded-full blur-[100px] pointer-events-none" />

      {/* THẺ <video> NỀN LOOP AUTOPLAY MUTED */}
      {chillSettings.isVideoEnabled && (
        <div
          className="fixed inset-0 z-0 pointer-events-none overflow-hidden transition-opacity duration-300"
          style={{ opacity: Math.min(Math.max(chillSettings.videoOpacity ?? 0.8, 0), 1.0) }}
        >
          <video
            src={chillSettings.videoUrl || '/video_default.mp4'}
            autoPlay
            loop
            muted
            playsInline
            onError={() => {
              console.warn('Không tìm thấy file video local. Chuyển sang video nền online...');
              const fallbackOnlineVideo = 'https://assets.mixkit.co/videos/preview/mixkit-girl-studying-with-headphones-at-night-42867-large.mp4';
              if (chillSettings.videoUrl !== fallbackOnlineVideo) {
                setChillSettings((prev) => ({ ...prev, videoUrl: fallbackOnlineVideo }));
              }
            }}
            className="w-full h-full object-cover scale-105 filter blur-[0.5px]"
          />
          <div className="absolute inset-0 backdrop-blur-[2px] bg-[#0a0a0c]/75" />
        </div>
      )}

      {/* Bento Navigation Header */}
      <MacHeader
        streakData={streakData}
        chillSettings={chillSettings}
        onToggleAudio={() =>
          setChillSettings((prev) => ({
            ...prev,
            isAudioPlaying: !prev.isAudioPlaying,
          }))
        }
        onOpenGacha={() => setIsGachaOpen(true)}
        onOpenStats={() => setIsStatsOpen(true)}
        onOpenShop={() => setIsShopOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenInventory={() => setIsInventoryOpen(true)}
        isFocusMode={isImmersive}
        onToggleFocusMode={() => setIsFocusModeManual(!isFocusModeManual)}
      />

      {/* TOAST THÔNG BÁO TỰ ĐỘNG BẢO VỆ CHUỖI (STREAK FREEZE TRIGGERED) */}
      {freezeNotice && (
        <div className="relative z-20 max-w-2xl mx-auto px-4 pt-3">
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-cyan-950/90 border border-cyan-500/60 text-cyan-200 text-xs font-semibold shadow-xl shadow-cyan-950/40 animate-in slide-in-from-top-3 duration-300">
            <div className="flex items-center gap-2.5">
              <Snowflake className="w-4 h-4 text-cyan-300 animate-spin" style={{ animationDuration: '8s' }} />
              <span>{freezeNotice}</span>
            </div>
            <button
              onClick={() => setFreezeNotice(null)}
              className="px-2.5 py-1 rounded-lg bg-cyan-900/60 hover:bg-cyan-800 text-cyan-300 text-[10px] font-bold"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}

      {/* Main Bento Grid Layout Container */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-8">
        {/* Bento Grid: 
            Khu vực 1: Quản lý Task (Bên trái - 4 Cột)
            Khu vực 2: Pomodoro Trung tâm linh hoạt (Bên giữa - 5 Cột)
            Khu vực 3: Không gian Chill & Gacha Hub (Bên phải - 3 Cột)
        */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[650px] min-h-[650px] overflow-hidden">
          {/* BENTO CELL 1 (4 Cột): To-do List (Quản lý Task) */}
          <div
            className={`lg:col-span-4 flex flex-col h-full min-h-0 transition-all duration-500 ${
              isImmersive ? 'lg:opacity-30 lg:hover:opacity-100' : 'opacity-100'
            }`}
          >
            <TaskList
              tasks={tasks}
              onAddTask={handleAddTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
              onReorderTasks={handleReorderTasks}
              activeTaskId={activeTaskId}
              onSetActiveTask={(id) => setActiveTaskId(id)}
              isDimmed={isImmersive}
            />
          </div>

          {/* BENTO CELL 2 (5 Cột): Bộ đếm Pomodoro linh hoạt (Trọng tâm) */}
          <div className="lg:col-span-5 flex flex-col h-full min-h-0">
            <PomodoroTimer
              onCompletePomodoro={handleCompletePomodoro}
              activeTask={activeTask}
              isFocusRunning={isFocusRunning}
              setIsFocusRunning={setIsFocusRunning}
              pomodoroSettings={pomodoroSettings}
              onOpenSettings={() => setIsSettingsOpen(true)}
            />
          </div>

          {/* BENTO CELL 3 (3 Cột): Khu vực Chill & Gacha Hub */}
          <div
            className={`lg:col-span-3 flex flex-col h-full min-h-0 space-y-4 transition-all duration-500 ${
              isImmersive ? 'lg:opacity-30 lg:hover:opacity-100' : 'opacity-100'
            }`}
          >
            {/* Chill Zone Audio & Video Controls (Co giãn linh hoạt hoặc cố định vừa vặn) */}
            <div className="shrink-0">
              <ChillZoneControls
                settings={chillSettings}
                onUpdateSettings={(newVals) =>
                  setChillSettings((prev) => ({ ...prev, ...newVals }))
                }
                isFocusDimmed={isImmersive}
              />
            </div>

            {/* Bento Quick Gacha & Rewards Launcher Card */}
            <div className="bg-[#111118] border border-slate-800/80 rounded-3xl p-5 sm:p-6 pb-6 shadow-xl backdrop-blur-xl flex flex-col justify-between relative overflow-hidden flex-1 min-h-0">
              <div className="absolute top-0 right-0 w-32 h-32 bg-purple-600/10 rounded-full blur-2xl pointer-events-none" />

              <div className="overflow-hidden">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-purple-400 uppercase tracking-wider">
                    Phần Thưởng Biến Đổi
                  </span>
                  <span className="text-xs px-3 py-1 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/30 font-bold shadow-[0_0_10px_rgba(168,85,247,0.15)]">
                    {streakData.gachaTickets} Vé quay
                  </span>
                </div>
                <h3 className="font-bold text-sm sm:text-base text-white mb-1">
                  Vòng Quay May Mắn
                </h3>
                <p className="text-xs text-slate-400 mb-3 leading-relaxed line-clamp-3">
                  Hoàn thành mỗi phiên {pomodoroSettings.focusDuration || 20} phút để nhận <strong>+10 Xu</strong> và <strong>+1 Vé quay Gacha</strong>!
                </p>
              </div>

              <div className="space-y-2 shrink-0 mt-auto">
                <button
                  id="main-open-gacha-btn"
                  onClick={() => {
                    soundManager.playClick();
                    setIsGachaOpen(true);
                  }}
                  className="w-full py-3 px-5 rounded-full bg-gradient-to-r from-orange-500 via-purple-600 to-indigo-600 hover:from-orange-600 hover:via-purple-700 hover:to-indigo-700 text-white text-xs font-bold shadow-lg shadow-purple-950/40 transition-all flex items-center justify-center gap-2 transform active:scale-95 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Mở thẻ phần thưởng</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    id="main-open-shop-btn"
                    onClick={() => {
                      soundManager.playClick();
                      setIsShopOpen(true);
                    }}
                    className="py-2.5 px-3 rounded-full bg-slate-900/80 hover:bg-slate-800 text-amber-300 text-xs font-bold border border-amber-500/30 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />
                    <span>Cửa Hàng</span>
                  </button>

                  <button
                    id="main-open-inventory-btn"
                    onClick={() => {
                      soundManager.playClick();
                      setIsInventoryOpen(true);
                    }}
                    className="py-2.5 px-3 rounded-full bg-slate-900/80 hover:bg-slate-800 text-purple-300 text-xs font-bold border border-purple-500/30 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Package className="w-3.5 h-3.5 text-purple-400" />
                    <span>Kho Đồ</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BẢNG VÀNG THÀNH TÍCH & NHẬT KÝ HÀNH TRÌNH (HEATMAP) */}
        <div className="w-full mt-6">
          <JourneyHeatmap streakData={streakData} isDimmed={isImmersive} />
        </div>
      </main>

      {/* Bento Footer Status */}
      <footer className="relative z-10 w-full py-3.5 px-6 border-t border-slate-800/80 bg-[#0a0a0c]/80 backdrop-blur-md text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-slate-400 font-medium">FOCUSFLOW Gamified Pomodoro</span>
          <span>•</span>
          <span>Hook Model: Kích hoạt ➔ Hành động ➔ Thưởng biến đổi ➔ Đầu tư</span>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => {
              soundManager.playClick();
              setIsShopOpen(true);
            }}
            className="text-amber-400 hover:text-amber-300 font-semibold transition-colors"
          >
            🪙 Cửa Hàng ({streakData.coins ?? 0} Xu)
          </button>
          <span>•</span>
          <button
            onClick={() => {
              soundManager.playClick();
              setIsInventoryOpen(true);
            }}
            className="text-purple-400 hover:text-purple-300 font-semibold transition-colors"
          >
            🎒 Kho Đồ
          </button>
          <span>•</span>
          <button
            onClick={() => {
              soundManager.playClick();
              setIsSettingsOpen(true);
            }}
            className="text-slate-400 hover:text-orange-400 font-semibold transition-colors"
          >
            ⚙️ Cài đặt
          </button>
          <span>•</span>
          <button
            onClick={() => {
              soundManager.playClick();
              setIsStatsOpen(true);
            }}
            className="text-slate-400 hover:text-orange-400 font-semibold transition-colors"
          >
            Hồ sơ & Chuỗi Streak
          </button>
        </div>
      </footer>

      {/* MODAL: Vòng Quay May Mắn (Gacha) */}
      <GachaWheelModal
        isOpen={isGachaOpen}
        onClose={() => setIsGachaOpen(false)}
        ticketCount={streakData.gachaTickets}
        onUseTicket={handleUseTicket}
        onRewardReceived={handleRewardReceived}
        rewards={gachaRewards}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenInventory={() => {
          setIsGachaOpen(false);
          setIsInventoryOpen(true);
        }}
      />

      {/* MODAL: Kho Đồ (Inventory Modal) */}
      <InventoryModal
        isOpen={isInventoryOpen}
        onClose={() => setIsInventoryOpen(false)}
      />

      {/* MODAL: Cửa Hàng & Túi Đồ (Shop Modal) */}
      <ShopModal
        isOpen={isShopOpen}
        onClose={() => setIsShopOpen(false)}
        streakData={streakData}
        onUpdateStreakData={(newData) => {
          setStreakData(newData);
          saveStreakData(newData);
        }}
        onOpenGacha={() => {
          setIsShopOpen(false);
          setIsGachaOpen(true);
        }}
      />

      {/* MODAL: Hồ Sơ Gamification & Streak FOMO */}
      <GamificationStatsModal
        isOpen={isStatsOpen}
        onClose={() => setIsStatsOpen(false)}
        streakData={streakData}
        onOpenGacha={() => {
          setIsStatsOpen(false);
          setIsGachaOpen(true);
        }}
        onOpenShop={() => {
          setIsStatsOpen(false);
          setIsShopOpen(true);
        }}
      />

      {/* MODAL: Bộ Đếm Thời Gian Thưởng (Nghỉ 5p hoặc Đọc sách 10p) */}
      <RewardBreakTimerModal
        reward={activeReward}
        onClose={() => setActiveReward(null)}
      />

      {/* MODAL: Cài Đặt Toàn Diện (Pomodoro, Quản Lý Phần Thưởng Gacha, Hướng Dẫn Assets) */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        pomodoroSettings={pomodoroSettings}
        onUpdatePomodoroSettings={(newSettings) => setPomodoroSettings(newSettings)}
        gachaRewards={gachaRewards}
        onUpdateGachaRewards={(newRewards) => {
          setGachaRewards(newRewards);
          saveGachaRewards(newRewards);
        }}
        chillSettings={chillSettings}
        onUpdateChillSettings={(newChill) =>
          setChillSettings((prev) => ({ ...prev, ...newChill }))
        }
      />
    </div>
  );
}

